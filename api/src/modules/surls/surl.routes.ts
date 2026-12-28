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
    // /Category/City/Base64(legacyCatId), /Category/Locality/City/Base64, /list-of-/N/Category/City/Base64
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
          if ((parts[0] === "list-of-" || parts[0] === "top-of-") && parts.length === 5) {
            pattern = parts[0] === "top-of-" ? "top_n_cat_city" : "list_n_cat_city";
            const n = Number(parts[1]);
            limitCount = Number.isFinite(n) && n > 0 && n <= 100 ? n : null;
            cityName = parts[3]!;
          } else if (parts.length === 4) {
            pattern = "cat_locality_city";
            locality = parts[1]!;
            cityName = parts[2]!;
          }
          const cSlug = slugify(cityName);
          const city = await prisma.location.findFirst({
            where: { slug: cSlug, type: "CITY", deletedAt: null },
            select: { id: true, name: true, slug: true },
          });
          sendSuccess(
            res,
            {
              matched: true,
              source: "dynamic_base64",
              url: normalized,
              pattern,
              category: cat,
              city: city ?? { id: null, name: cityName, slug: cSlug },
              locality,
              limitCount,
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
