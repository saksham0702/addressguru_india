import { Router, type Request, type Response } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError, NotFoundError } from "../../common/errors/app-error.js";
import { prisma } from "../../lib/prisma.js";

export const surlRouter = Router();

const SQLI_REGEX =
  /(\bselect\b|\bsleep\b|\bwaitfor\b|\bunion\b|\bpg_sleep\b|sysdate|concat\(|--|\/\*|\*\/|\(\)|[;'<>\\])/i;

function slugify(input: string): string {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

surlRouter.get(
  "/stats",
  asyncHandler(async (_req: Request, res: Response) => {
    const [total, active, byPattern] = await Promise.all([
      prisma.seoUrl.count({ where: { isValid: true } }),
      prisma.seoUrl.count({ where: { isValid: true, status: true } }),
      prisma.seoUrl.groupBy({
        by: ["pattern"],
        where: { isValid: true },
        _count: { id: true },
      }),
    ]);
    sendSuccess(res, { total, active, byPattern }, "SEO URL stats retrieved");
  })
);

surlRouter.get(
  "/resolve",
  asyncHandler(async (req: Request, res: Response) => {
    const rawPath = String(req.query["path"] ?? "").trim();
    if (!rawPath) throw new BadRequestError("path query parameter is required");
    if (SQLI_REGEX.test(rawPath)) {
      throw new NotFoundError("Invalid URL path");
    }

    let decodedPath = rawPath;
    try {
      decodedPath = decodeURIComponent(rawPath);
    } catch {
      decodedPath = rawPath;
    }
    const normalized = "/" + decodedPath.replace(/^\/+|\/+$/g, "");
    const rawNormalized = "/" + rawPath.replace(/^\/+|\/+$/g, "");

    const hit = await prisma.seoUrl.findFirst({
      where: {
        isValid: true,
        OR: [{ normalizedPath: normalized }, { normalizedPath: rawNormalized }, { url: rawPath }],
      },
      include: {
        category: { select: { id: true, name: true, slug: true, type: true } },
        city: { select: { id: true, name: true, slug: true } },
      },
    });

    if (hit && hit.category) {
      sendSuccess(
        res,
        {
          matched: true,
          source: "seo_urls",
          url: hit.url,
          pattern: hit.pattern,
          category: hit.category,
          city: hit.city ?? (hit.citySlug ? { id: null, name: hit.cityName, slug: hit.citySlug } : null),
          locality: hit.locality,
          limitCount: hit.limitCount,
          canonicalPath: hit.city?.slug
            ? `/${hit.category.slug}/${hit.city.slug}`
            : `/${hit.category.slug}`,
        },
        "Legacy SEO URL resolved"
      );
      return;
    }

    // Dynamic fallback for clean Base64 legacy URLs not in DB table:
    //   /Category/City/Base64(legacyCatId)
    //   /Category/Locality/City/Base64(legacyCatId)
    //   /list-of-/N/Category/City/Base64(legacyCatId)
    //   /top-of-/N/Category/City/Base64(legacyCatId)
    //   /top/<FilterToken>/<Category>/<City>/Base64(legacyCatId)   (e.g. /top/Boys/Hostel/Dehradun/Mg==)
    //   /top/<FilterToken>/<Category>/Base64(legacyCatId)
    const parts = normalized.replace(/^\/+/, "").split("/").filter(Boolean);
    if (parts.length >= 3) {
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

          const p0Lower = parts[0]!.toLowerCase();
          if (p0Lower === "top" && (parts.length === 5 || parts.length === 4)) {
            pattern = "top_filter_cat_city";
            filterToken = parts[1]!.replace(/-/g, " ").trim();
            cityName = parts.length === 5 ? parts[3]! : "";
          } else if ((p0Lower === "list-of-" || p0Lower === "top-of-") && parts.length === 5) {
            pattern = p0Lower === "top-of-" ? "top_n_cat_city" : "list_n_cat_city";
            const n = Number(parts[1]);
            limitCount = Number.isFinite(n) && n > 0 && n <= 100 ? n : null;
            cityName = parts[3]!;
          } else if (parts.length === 4) {
            pattern = "cat_locality_city";
            locality = parts[1]!;
            cityName = parts[2]!;
          }

          // Map /top/<filterToken>/... to real DB filter (subCategory -> onlyFor -> feature -> search)
          if (filterToken) {
            const ftLower = filterToken.toLowerCase();
            const ftSlug = slugify(filterToken);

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
                  const cleanSlug = featHit.slug.replace(/-(course|facility|service|payment[_-]mode)$/i, "");
                  if (featHit.type === "COURSE") filters["courses"] = [cleanSlug];
                  else if (featHit.type === "SERVICE") filters["services"] = [cleanSlug];
                  else if (featHit.type === "FACILITY") filters["facilities"] = [cleanSlug];
                  else filters["search"] = filterToken;
                } else if (ftLower) {
                  filters["search"] = filterToken;
                }
              }
            }
          }

          const cSlug = cityName ? slugify(cityName) : "";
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
              url: normalized,
              pattern,
              category: cat,
              city: city ?? (cSlug ? { id: null, name: cityName, slug: cSlug } : null),
              locality,
              limitCount,
              filterToken,
              filters,
              canonicalPath: city?.slug ? `/${cat.slug}/${city.slug}` : `/${cat.slug}`,
            },
            "Legacy Base64 SEO URL resolved"
          );
          return;
        }
      }
    }

    throw new NotFoundError(`Legacy SEO URL '${rawPath}' could not be resolved`);
  })
);
