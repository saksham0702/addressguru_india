import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError, ConflictError, NotFoundError } from "../../common/errors/app-error.js";
import { requireAuth, requireRoles } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validate-request.js";
import { prisma } from "../../lib/prisma.js";
import {
  cleanSlug,
  getCanonicalMapForCity,
  getCanonicalUrlForCategoryCity,
  normalizePagePath,
  syncAllMissingSeoPages,
} from "./surl.service.js";

export const surlRouter = Router();

const SQLI_REGEX =
  /(\bselect\b|\bsleep\b|\bwaitfor\b|\bunion\b|\bpg_sleep\b|sysdate|concat\(|--|\/\*|\*\/|\(\)|[;'<>\\])/i;

const createSeoPageSchema = z.object({
  url: z.string().trim().min(2, "URL path is required").max(300),
  module: z.enum(["business", "property", "marketplace", "job"]).default("business"),
  categoryId: z.coerce.number().int().positive().optional().nullable(),
  cityId: z.coerce.number().int().positive().optional().nullable(),
  locality: z.string().trim().max(200).optional().nullable(),
  metaTitle: z.string().trim().max(200).optional().nullable(),
  metaDescription: z.string().trim().max(500).optional().nullable(),
  status: z.boolean().optional(),
  isCanonical: z.boolean().optional(),
});

const updateSeoPageSchema = z.object({
  url: z.string().trim().min(2).max(300).optional(),
  module: z.enum(["business", "property", "marketplace", "job"]).optional(),
  categoryId: z.coerce.number().int().positive().optional().nullable(),
  cityId: z.coerce.number().int().positive().optional().nullable(),
  locality: z.string().trim().max(200).optional().nullable(),
  metaTitle: z.string().trim().max(200).optional().nullable(),
  metaDescription: z.string().trim().max(500).optional().nullable(),
  status: z.boolean().optional(),
  isCanonical: z.boolean().optional(),
});

// ─── Public Stats ────────────────────────────────────────────────────────────
surlRouter.get(
  "/stats",
  asyncHandler(async (_req: Request, res: Response) => {
    const [total, active, legacy, auto, byPattern] = await Promise.all([
      prisma.seoUrl.count({ where: { isValid: true } }),
      prisma.seoUrl.count({ where: { isValid: true, status: true } }),
      prisma.seoUrl.count({ where: { isValid: true, isLegacy: true } }),
      prisma.seoUrl.count({ where: { isValid: true, pattern: "auto_top_cat_city" } }),
      prisma.seoUrl.groupBy({
        by: ["pattern"],
        where: { isValid: true },
        _count: { id: true },
      }),
    ]);
    sendSuccess(res, { total, active, legacy, auto, byPattern }, "SEO URL stats retrieved");
  })
);

// ─── Fast Canonical Lookup for 301 Redirect Middleware ───────────────────────
surlRouter.get(
  "/canonical",
  asyncHandler(async (req: Request, res: Response) => {
    const cat = String(req.query["cat"] ?? "").trim();
    const city = String(req.query["city"] ?? "").trim();
    const moduleKey = String(req.query["module"] ?? "business").trim().toLowerCase();
    if (!cat || !city) throw new BadRequestError("cat and city query parameters are required");

    const data = await getCanonicalUrlForCategoryCity(cat, city, moduleKey);
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    sendSuccess(res, data, "Canonical URL lookup completed");
  })
);

// ─── Fast City-Wide Category Canonical Map (Direct Links on Website) ─────────
surlRouter.get(
  "/canonical-map",
  asyncHandler(async (req: Request, res: Response) => {
    const city = String(req.query["city"] ?? "").trim();
    const moduleKey = String(req.query["module"] ?? "business").trim().toLowerCase();
    if (!city) {
      sendSuccess(res, { map: {} }, "Empty city canonical map");
      return;
    }
    const map = await getCanonicalMapForCity(city, moduleKey);
    res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
    sendSuccess(res, { city, module: moduleKey, map }, "City canonical map retrieved");
  })
);

// ─── Lightweight Redirect Map for Middleware (True HTTP 301) ─────────────────
surlRouter.get(
  "/redirect-map",
  asyncHandler(async (_req: Request, res: Response) => {
    const [withHistory, nonCanon] = await Promise.all([
      prisma.seoUrl.findMany({
        where: { isValid: true, NOT: { redirectFrom: { equals: [] } } },
        select: { url: true, redirectFrom: true },
      }),
      prisma.seoUrl.findMany({
        where: { isValid: true, isCanonical: false, categoryId: { not: null }, cityId: { not: null } },
        select: { url: true, normalizedPath: true, module: true, categoryId: true, cityId: true },
      }),
    ]);

    const redirects: Record<string, string> = {};
    for (const row of withHistory) {
      for (const oldPath of row.redirectFrom || []) {
        if (oldPath && oldPath !== row.url) {
          redirects[oldPath.toLowerCase()] = row.url;
          redirects[normalizePagePath(oldPath).toLowerCase()] = row.url;
        }
      }
    }

    if (nonCanon.length > 0) {
      const catIds = Array.from(new Set(nonCanon.map((r) => r.categoryId!).filter(Boolean)));
      const cityIds = Array.from(new Set(nonCanon.map((r) => r.cityId!).filter(Boolean)));
      const winners = await prisma.seoUrl.findMany({
        where: {
          isValid: true,
          isCanonical: true,
          categoryId: { in: catIds },
          cityId: { in: cityIds },
          OR: [{ locality: null }, { locality: "" }],
        },
        orderBy: [{ isLegacy: "desc" }, { id: "asc" }],
        select: { url: true, module: true, categoryId: true, cityId: true },
      });
      const winnerMap = new Map<string, string>();
      for (const w of winners) {
        const k = `${w.module}:${w.categoryId}:${w.cityId}`;
        if (!winnerMap.has(k)) winnerMap.set(k, w.url);
      }
      for (const nc of nonCanon) {
        const winner = winnerMap.get(`${nc.module}:${nc.categoryId}:${nc.cityId}`);
        if (winner && winner !== nc.url) {
          redirects[nc.url.toLowerCase()] = winner;
          if (nc.normalizedPath) redirects[nc.normalizedPath.toLowerCase()] = winner;
        }
      }
    }

    res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    sendSuccess(res, { redirects }, "SEO redirect map retrieved");
  })
);

// ─── Resolve Any Legacy / Auto / Custom / Redirected SEO URL ─────────────────
surlRouter.get(
  "/resolve",
  asyncHandler(async (req: Request, res: Response) => {
    const rawPath = String(req.query["path"] ?? "").trim();
    if (!rawPath) throw new BadRequestError("path query parameter is required");
    if (SQLI_REGEX.test(rawPath)) throw new NotFoundError("Invalid URL path");

    let decodedPath = rawPath;
    try {
      decodedPath = decodeURIComponent(rawPath);
    } catch {
      decodedPath = rawPath;
    }
    const normalized = normalizePagePath(decodedPath);
    const rawNormalized = "/" + rawPath.replace(/^\/+|\/+$/g, "");

    // Permanently removed: all /list-of* URLs return 404
    if (/^\/list[-_ ]?of/i.test(normalized) || /^\/list[-_ ]?of/i.test(rawNormalized)) {
      throw new NotFoundError("This list-of URL has been permanently removed");
    }

    // 1. Direct match in seo_urls (exact url or normalizedPath)
    let hit = await prisma.seoUrl.findFirst({
      where: {
        isValid: true,
        OR: [
          { normalizedPath: normalized },
          { normalizedPath: rawNormalized },
          { url: normalized },
          { url: rawPath },
          { url: rawNormalized },
        ],
      },
      include: {
        category: { select: { id: true, name: true, slug: true, type: true } },
        city: { select: { id: true, name: true, slug: true } },
      },
    });

    // 2. Match case-insensitively on auto_top / custom paths OR match inside redirectFrom[]
    if (!hit) {
      hit = await prisma.seoUrl.findFirst({
        where: {
          isValid: true,
          OR: [
            { redirectFrom: { has: normalized } },
            { redirectFrom: { has: rawNormalized } },
            { normalizedPath: { equals: normalized, mode: "insensitive" } },
          ],
        },
        include: {
          category: { select: { id: true, name: true, slug: true, type: true } },
          city: { select: { id: true, name: true, slug: true } },
        },
      });

      if (hit && hit.redirectFrom.some((r) => r.toLowerCase() === normalized.toLowerCase() || r.toLowerCase() === rawNormalized.toLowerCase())) {
        sendSuccess(
          res,
          {
            matched: true,
            redirectTo: hit.url,
            httpStatus: 301,
            reason: "slug_updated",
          },
          "Redirecting to updated canonical SEO URL"
        );
        return;
      }
    }

    if (hit && hit.category) {
      // If hit is a non-canonical duplicate (e.g., trailing space / wrong casing duplicate), 301 to winner
      if (!hit.isCanonical && hit.categoryId && hit.cityId && (!hit.locality || !hit.locality.trim())) {
        const winner = await prisma.seoUrl.findFirst({
          where: {
            module: hit.module,
            categoryId: hit.categoryId,
            cityId: hit.cityId,
            isCanonical: true,
            isValid: true,
            OR: [{ locality: null }, { locality: "" }],
          },
          orderBy: [{ isLegacy: "desc" }, { id: "asc" }],
          select: { url: true },
        });
        if (winner && winner.url !== hit.url) {
          sendSuccess(
            res,
            {
              matched: true,
              redirectTo: winner.url,
              httpStatus: 301,
              reason: "canonical_duplicate",
            },
            "Redirecting to canonical SEO URL"
          );
          return;
        }
      }

      // If casing differs from canonical stored URL (for auto/custom slugs), 301 to exact stored url
      if (hit.url !== normalized && hit.url !== rawNormalized) {
        const sameIgnoreCase = hit.url.toLowerCase() === normalized.toLowerCase();
        if (sameIgnoreCase && !hit.isLegacy) {
          sendSuccess(
            res,
            {
              matched: true,
              redirectTo: hit.url,
              httpStatus: 301,
              reason: "case_canonical",
            },
            "Redirecting to exact canonical URL"
          );
          return;
        }
      }

      sendSuccess(
        res,
        {
          matched: true,
          source: hit.isLegacy ? "seo_urls_legacy" : "seo_urls_auto",
          module: hit.module || "business",
          url: hit.url,
          pattern: hit.pattern,
          isLegacy: hit.isLegacy,
          isCanonical: hit.isCanonical,
          category: hit.category,
          city: hit.city ?? (hit.citySlug ? { id: null, name: hit.cityName, slug: hit.citySlug } : null),
          locality: hit.locality,
          limitCount: hit.limitCount,
          metaTitle: hit.metaTitle,
          metaDescription: hit.metaDescription,
          // Self-canonical! Preserves exact ranked legacy URL OR top-<cat>-in-<city>
          canonicalPath: hit.url,
        },
        "SEO URL resolved"
      );
      return;
    }

    // 3. Dynamic fallback for valid Base64 legacy URLs NOT in DB (excludes /list-of-/)
    const parts = normalized.replace(/^\/+/, "").split("/").filter(Boolean);
    if (parts.length >= 3) {
      const p0Lower = parts[0]!.toLowerCase();
      if (/^list[-_ ]?of/i.test(p0Lower)) {
        throw new NotFoundError("This list-of URL has been permanently removed");
      }

      const last = parts[parts.length - 1]!;
      let decoded = "";
      try {
        decoded = Buffer.from(last, "base64").toString("utf8");
      } catch {
        decoded = "";
      }
      if (/^\d+$/.test(decoded)) {
        const legacyCatId = Number(decoded);
        const cat = await prisma.category.findFirst({
          where: { legacyCatId, parentId: null, isDeleted: false },
          select: { id: true, name: true, slug: true, type: true },
        });
        if (cat) {
          let cityName = parts[1]!;
          let locality: string | null = null;
          let limitCount: number | null = null;
          let pattern = "cat_city";
          let filterToken: string | null = null;
          const filters: Record<string, any> = {};

          if (p0Lower === "top" && (parts.length === 5 || parts.length === 4)) {
            pattern = "top_filter_cat_city";
            filterToken = parts[1]!.replace(/-/g, " ").trim();
            cityName = parts.length === 5 ? parts[3]! : "";
          } else if (p0Lower === "top-of-" && parts.length === 5) {
            pattern = "top_n_cat_city";
            const n = Number(parts[1]);
            limitCount = Number.isFinite(n) && n > 0 && n <= 100 ? n : null;
            cityName = parts[3]!;
          } else if (parts.length === 4) {
            pattern = "cat_locality_city";
            locality = parts[1]!;
            cityName = parts[2]!;
          }

          if (filterToken) {
            const ftSlug = cleanSlug(filterToken);
            const subMatch = await prisma.category.findFirst({
              where: {
                parentId: cat.id,
                isDeleted: false,
                OR: [
                  { name: { equals: filterToken, mode: "insensitive" } },
                  { name: { contains: filterToken, mode: "insensitive" } },
                  { slug: { endsWith: ftSlug, mode: "insensitive" } },
                ],
              },
              select: { id: true, name: true, slug: true },
            });

            if (subMatch) {
              filters["subCategory"] = subMatch.slug;
            } else if (
              cat.slug === "hostel" &&
              /^(boys|girls|working|pg|paying guest)$/i.test(filterToken)
            ) {
              filters["onlyFor"] = /^(pg|paying guest)$/i.test(filterToken)
                ? "Paying Guest"
                : filterToken.charAt(0).toUpperCase() + filterToken.slice(1).toLowerCase();
            } else {
              const onlyForHit = await prisma.businessListing.findFirst({
                where: {
                  categoryId: cat.id,
                  isDeleted: false,
                  status: "APPROVED",
                  isPublished: true,
                  onlyFor: { contains: filterToken, mode: "insensitive" },
                },
                select: { id: true },
              });
              if (onlyForHit) {
                filters["onlyFor"] = filterToken;
              } else {
                const featHit = await prisma.feature.findFirst({
                  where: {
                    isDeleted: false,
                    isActive: true,
                    OR: [
                      { name: { equals: filterToken, mode: "insensitive" } },
                      { slug: { equals: ftSlug, mode: "insensitive" } },
                      { name: { startsWith: filterToken, mode: "insensitive" } },
                    ],
                  },
                  select: { id: true, type: true, name: true, slug: true },
                });
                if (featHit) {
                  const stripped = featHit.slug.replace(/-(course|facility|service|payment[_-]mode)$/i, "");
                  if (featHit.type === "COURSE") filters["courses"] = [stripped];
                  else if (featHit.type === "SERVICE") filters["services"] = [stripped];
                  else if (featHit.type === "FACILITY") filters["facilities"] = [stripped];
                  else filters["search"] = filterToken;
                } else {
                  filters["search"] = filterToken;
                }
              }
            }
          }

          const cSlug = cityName ? cleanSlug(cityName) : "";
          const city = cSlug
            ? await prisma.location.findFirst({
                where: { slug: cSlug, type: "CITY", deletedAt: null },
                select: { id: true, name: true, slug: true },
              })
            : null;
          sendSuccess(
            res,
            {
              matched: true,
              source: "dynamic_base64",
              module: "business",
              url: normalized,
              pattern,
              isLegacy: true,
              isCanonical: true,
              category: cat,
              city: city ?? (cSlug ? { id: null, name: cityName, slug: cSlug } : null),
              locality,
              limitCount,
              filterToken,
              filters,
              canonicalPath: normalized,
            },
            "Legacy Base64 SEO URL resolved"
          );
          return;
        }
      }
    }

    // 4. Dynamic fallback for valid /top-<category>[-properties|-marketplace|-jobs]-in-<city>
    //    pages that have 0 listings yet (no seo_urls row). Renders a clean "Be the first to list!"
    //    directory page instead of 404 — OR 301-redirects if a ranked legacy surl exists.
    if (parts.length === 1) {
      const topMatch = /^top-(.+?)(?:-(properties|marketplace|jobs))?-in-(.+)$/i.exec(parts[0]!);
      if (topMatch && topMatch[1] && topMatch[3]) {
        const rawCatSlug = cleanSlug(topMatch[1]);
        const suffix = (topMatch[2] || "").toLowerCase();
        const rawCitySlug = cleanSlug(topMatch[3]);
        const expectedType =
          suffix === "properties"
            ? "PROPERTY"
            : suffix === "marketplace"
              ? "MARKETPLACE"
              : suffix === "jobs"
                ? "JOB"
                : null;

        const [catMatches, cityMatches] = await Promise.all([
          prisma.category.findMany({
            where: {
              isDeleted: false,
              parentId: null,
              slug: { equals: rawCatSlug, mode: "insensitive" },
              ...(expectedType ? { type: expectedType as any } : {}),
            },
            select: { id: true, name: true, slug: true, type: true },
          }),
          prisma.location.findMany({
            where: {
              type: "CITY",
              deletedAt: null,
              OR: [
                { slug: { equals: rawCitySlug, mode: "insensitive" } },
                { name: { equals: rawCitySlug.replace(/-/g, " "), mode: "insensitive" } },
              ],
            },
            orderBy: [{ id: "asc" }],
            select: { id: true, name: true, slug: true },
          }),
        ]);

        const cat =
          catMatches.find((c) => String(c.type).toUpperCase() === "BUSINESS") || catMatches[0] || null;
        const city = cityMatches[0] || null;

        if (cat && city) {
          const moduleKey =
            String(cat.type || "BUSINESS").toLowerCase() === "property"
              ? "property"
              : String(cat.type || "BUSINESS").toLowerCase() === "marketplace"
                ? "marketplace"
                : String(cat.type || "BUSINESS").toLowerCase() === "job"
                  ? "job"
                  : "business";
          const cityIds = cityMatches.map((m) => m.id);

          // If a ranked legacy URL (or existing canonical page) exists for this pair, 301 there!
          const existingCanon = await prisma.seoUrl.findFirst({
            where: {
              module: moduleKey,
              categoryId: cat.id,
              isCanonical: true,
              isValid: true,
              pattern: { not: "top_n_cat_city" },
              AND: [
                { OR: [{ locality: null }, { locality: "" }] },
                {
                  OR: [
                    { cityId: { in: cityIds } },
                    { citySlug: { equals: rawCitySlug, mode: "insensitive" } },
                  ],
                },
              ],
            },
            orderBy: [{ isLegacy: "desc" }, { id: "asc" }],
            select: { url: true },
          });

          if (existingCanon && existingCanon.url.toLowerCase() !== normalized.toLowerCase()) {
            sendSuccess(
              res,
              {
                matched: true,
                redirectTo: existingCanon.url,
                httpStatus: 301,
                reason: "legacy_canonical",
              },
              "Redirecting to existing canonical SEO URL"
            );
            return;
          }

          sendSuccess(
            res,
            {
              matched: true,
              source: "dynamic_top_empty",
              module: moduleKey,
              url: normalized,
              pattern: "auto_top_cat_city",
              isLegacy: false,
              isCanonical: true,
              category: cat,
              city,
              locality: null,
              limitCount: null,
              metaTitle: null,
              metaDescription: null,
              canonicalPath: normalized,
            },
            "Dynamic empty category+city SEO page resolved"
          );
          return;
        }
      }
    }

    throw new NotFoundError(`SEO URL '${rawPath}' could not be resolved`);
  })
);

// ─── Admin SEO Pages CRUD & Sync ─────────────────────────────────────────────
surlRouter.get(
  "/admin",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(async (req: Request, res: Response) => {
    const page = Math.max(1, Number(req.query["page"]) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query["limit"]) || 25));
    const skip = (page - 1) * limit;

    const moduleFilter = String(req.query["module"] ?? "all").trim().toLowerCase();
    const categoryIdRaw = Number(req.query["categoryId"]) || 0;
    const cityIdRaw = Number(req.query["cityId"]) || 0;
    const typeFilter = String(req.query["type"] ?? "all").trim().toLowerCase();
    const statusFilter = String(req.query["status"] ?? "all").trim().toLowerCase();
    const search = String(req.query["search"] ?? "").trim();

    const baseWhere: any = { isValid: true };
    if (moduleFilter && moduleFilter !== "all") baseWhere.module = moduleFilter;
    if (categoryIdRaw > 0) baseWhere.categoryId = categoryIdRaw;
    if (cityIdRaw > 0) baseWhere.cityId = cityIdRaw;
    if (statusFilter === "active") baseWhere.status = true;
    if (statusFilter === "inactive") baseWhere.status = false;

    const where: any = { ...baseWhere };
    if (typeFilter === "legacy") {
      where.isLegacy = true;
    } else if (typeFilter === "auto") {
      where.pattern = "auto_top_cat_city";
    } else if (typeFilter === "custom") {
      where.pattern = "custom";
    } else if (typeFilter === "canonical") {
      where.isCanonical = true;
    } else if (typeFilter === "redirects") {
      where.OR = [
        { isCanonical: false },
        { NOT: { redirectFrom: { equals: [] } } },
      ];
    }

    if (search) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { url: { contains: search, mode: "insensitive" } },
            { cityName: { contains: search, mode: "insensitive" } },
            { locality: { contains: search, mode: "insensitive" } },
            { metaTitle: { contains: search, mode: "insensitive" } },
            { category: { name: { contains: search, mode: "insensitive" } } },
          ],
        },
      ];
    }

    const [pages, total, totalAll, legacyCount, autoCount, customCount, redirectCount] =
      await Promise.all([
        prisma.seoUrl.findMany({
          where,
          include: {
            category: { select: { id: true, name: true, slug: true, type: true } },
            city: { select: { id: true, name: true, slug: true } },
          },
          orderBy: [{ isCanonical: "desc" }, { listingCount: "desc" }, { id: "asc" }],
          skip,
          take: limit,
        }),
        prisma.seoUrl.count({ where }),
        prisma.seoUrl.count({ where: { isValid: true } }),
        prisma.seoUrl.count({ where: { isValid: true, isLegacy: true } }),
        prisma.seoUrl.count({ where: { isValid: true, pattern: "auto_top_cat_city" } }),
        prisma.seoUrl.count({ where: { isValid: true, pattern: "custom" } }),
        prisma.seoUrl.count({
          where: {
            isValid: true,
            OR: [{ isCanonical: false }, { NOT: { redirectFrom: { equals: [] } } }],
          },
        }),
      ]);

    sendSuccess(
      res,
      {
        pages,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        stats: {
          total: totalAll,
          legacy: legacyCount,
          auto: autoCount,
          custom: customCount,
          redirects: redirectCount,
        },
      },
      "Admin SEO pages retrieved"
    );
  })
);

surlRouter.post(
  "/admin/sync",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(async (_req: Request, res: Response) => {
    const result = await syncAllMissingSeoPages();
    sendSuccess(res, result, `Synced SEO pages. Created ${result.created} new page(s).`);
  })
);

surlRouter.post(
  "/admin",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: createSeoPageSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const cleanUrl = normalizePagePath(req.body.url);
    if (/^\/list[-_ ]?of/i.test(cleanUrl)) {
      throw new BadRequestError("list-of URLs are not allowed.");
    }
    const existing = await prisma.seoUrl.findFirst({
      where: { OR: [{ url: cleanUrl }, { normalizedPath: cleanUrl }] },
      select: { id: true },
    });
    if (existing) throw new ConflictError(`A page with URL '${cleanUrl}' already exists.`);

    let cityName: string | null = null;
    let citySlug: string | null = null;
    if (req.body.cityId) {
      const city = await prisma.location.findUnique({ where: { id: req.body.cityId }, select: { name: true, slug: true } });
      if (city) {
        cityName = city.name;
        citySlug = city.slug;
      }
    }

    const created = await prisma.seoUrl.create({
      data: {
        url: cleanUrl,
        normalizedPath: cleanUrl,
        module: req.body.module || "business",
        categoryId: req.body.categoryId ?? null,
        cityId: req.body.cityId ?? null,
        cityName,
        citySlug,
        locality: req.body.locality ?? null,
        metaTitle: req.body.metaTitle ?? null,
        metaDescription: req.body.metaDescription ?? null,
        status: req.body.status ?? true,
        isCanonical: req.body.isCanonical ?? true,
        pattern: "custom",
        isLegacy: false,
        isValid: true,
      },
      include: {
        category: { select: { id: true, name: true, slug: true, type: true } },
        city: { select: { id: true, name: true, slug: true } },
      },
    });
    sendSuccess(res, created, "SEO page created successfully", 201);
  })
);

surlRouter.patch(
  "/admin/:id",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: updateSeoPageSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) throw new BadRequestError("Invalid SEO page ID");

    const existing = await prisma.seoUrl.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("SEO page not found");

    const data: Record<string, any> = {};
    if (req.body.url !== undefined) {
      const newUrl = normalizePagePath(req.body.url);
      if (/^\/list[-_ ]?of/i.test(newUrl)) {
        throw new BadRequestError("list-of URLs are not allowed.");
      }
      if (newUrl !== existing.url) {
        const collision = await prisma.seoUrl.findFirst({
          where: { id: { not: id }, OR: [{ url: newUrl }, { normalizedPath: newUrl }] },
          select: { id: true },
        });
        if (collision) {
          throw new ConflictError(`Another page already uses URL '${newUrl}'.`);
        }
        // Preserve old URL in redirectFrom[] so it permanently 301-redirects to newUrl
        const prevRedirects = Array.isArray(existing.redirectFrom) ? existing.redirectFrom : [];
        const nextRedirects = Array.from(
          new Set([...prevRedirects, existing.url].filter((r) => r && r !== newUrl))
        );
        data.url = newUrl;
        data.normalizedPath = newUrl;
        data.redirectFrom = nextRedirects;
        if (!existing.isLegacy) data.pattern = "custom";
      }
    }
    if (req.body.module !== undefined) data.module = req.body.module;
    if (req.body.categoryId !== undefined) data.categoryId = req.body.categoryId;
    if (req.body.cityId !== undefined) {
      data.cityId = req.body.cityId;
      if (req.body.cityId) {
        const city = await prisma.location.findUnique({ where: { id: req.body.cityId }, select: { name: true, slug: true } });
        data.cityName = city?.name ?? null;
        data.citySlug = city?.slug ?? null;
      } else {
        data.cityName = null;
        data.citySlug = null;
      }
    }
    if (req.body.locality !== undefined) data.locality = req.body.locality;
    if (req.body.metaTitle !== undefined) data.metaTitle = req.body.metaTitle;
    if (req.body.metaDescription !== undefined) data.metaDescription = req.body.metaDescription;
    if (req.body.status !== undefined) data.status = req.body.status;
    if (req.body.isCanonical !== undefined) data.isCanonical = req.body.isCanonical;

    const updated = await prisma.seoUrl.update({
      where: { id },
      data,
      include: {
        category: { select: { id: true, name: true, slug: true, type: true } },
        city: { select: { id: true, name: true, slug: true } },
      },
    });
    sendSuccess(
      res,
      updated,
      data.url ? `Slug updated! Old URL '${existing.url}' now 301-redirects to '${data.url}'.` : "SEO page updated."
    );
  })
);

surlRouter.delete(
  "/admin/:id",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) throw new BadRequestError("Invalid SEO page ID");
    const existing = await prisma.seoUrl.findUnique({ where: { id }, select: { id: true } });
    if (!existing) throw new NotFoundError("SEO page not found");
    await prisma.seoUrl.delete({ where: { id } });
    sendSuccess(res, { deleted: true }, "SEO page deleted");
  })
);
