import { pgPool, prisma } from "../../lib/prisma.js";
import { logger } from "../../lib/logger.js";

function cleanSlug(input: string): string {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizePagePath(raw: string): string {
  let decoded = String(raw || "").trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    decoded = String(raw || "").trim();
  }
  const trimmed = decoded.replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}` : "/";
}

function buildAutoPath(moduleKey: string, catSlug: string, citySlug: string): string {
  const cSlug = cleanSlug(catSlug);
  const ctSlug = cleanSlug(citySlug);
  if (moduleKey === "business") {
    return `/top-${cSlug}-in-${ctSlug}`;
  }
  const suffix =
    moduleKey === "property"
      ? "properties"
      : moduleKey === "marketplace"
        ? "marketplace"
        : "jobs";
  return `/top-${cSlug}-${suffix}-in-${ctSlug}`;
}

async function getMatchingCityIds(citySlugOrName: string): Promise<{ ids: number[]; primary: { id: number; name: string; slug: string } | null }> {
  const ctSlug = cleanSlug(citySlugOrName);
  if (!ctSlug) return { ids: [], primary: null };
  const matches = await prisma.location.findMany({
    where: {
      type: "CITY",
      deletedAt: null,
      OR: [
        { slug: { equals: ctSlug, mode: "insensitive" } },
        { name: { equals: citySlugOrName.replace(/-/g, " "), mode: "insensitive" } },
      ],
    },
    orderBy: [{ id: "asc" }],
    select: { id: true, name: true, slug: true },
  });
  return { ids: matches.map((m) => m.id), primary: matches[0] ?? null };
}

export async function ensureSeoPageForListing(
  moduleKey: "business" | "property" | "marketplace" | "job",
  categoryId?: number | null,
  cityId?: number | null
): Promise<void> {
  if (!categoryId || !cityId) return;
  try {
    const city = await prisma.location.findFirst({
      where: { id: Number(cityId), deletedAt: null },
      select: { id: true, slug: true, name: true },
    });
    if (!city) return;

    const { ids: sameSlugCityIds } = await getMatchingCityIds(city.slug || city.name);
    const cityIds = sameSlugCityIds.length > 0 ? sameSlugCityIds : [Number(cityId)];

    const existing = await prisma.seoUrl.findFirst({
      where: {
        module: moduleKey,
        categoryId: Number(categoryId),
        isCanonical: true,
        isValid: true,
        AND: [
          { OR: [{ locality: null }, { locality: "" }] },
          {
            OR: [
              { cityId: { in: cityIds } },
              { citySlug: { equals: cleanSlug(city.slug), mode: "insensitive" } },
            ],
          },
        ],
      },
      orderBy: [{ isLegacy: "desc" }, { id: "asc" }],
      select: { id: true },
    });

    const tbl =
      moduleKey === "property"
        ? "property_listings"
        : moduleKey === "marketplace"
          ? "marketplace_listings"
          : moduleKey === "job"
            ? "job_listings"
            : "business_listings";

    const cntRes = await pgPool.query(
      `SELECT COUNT(*)::int AS cnt FROM "${tbl}"
       WHERE "categoryId" = $1 AND "cityId" = ANY($2::int[]) AND "isDeleted" = false AND status = 'APPROVED' AND "isPublished" = true`,
      [Number(categoryId), cityIds]
    );
    const liveCount = Number(cntRes.rows[0]?.cnt || 0);

    if (existing) {
      await prisma.seoUrl.update({
        where: { id: existing.id },
        data: { listingCount: liveCount },
      });
      return;
    }

    if (liveCount <= 0) return;

    const cat = await prisma.category.findFirst({
      where: { id: Number(categoryId), isDeleted: false },
      select: { slug: true },
    });
    if (!cat) return;

    let path = `/top-${cleanSlug(cat.slug)}-in-${cleanSlug(city.slug)}`;
    const collision = await prisma.seoUrl.findFirst({
      where: { OR: [{ url: path }, { normalizedPath: path }] },
      select: { id: true },
    });
    if (collision) {
      path = buildAutoPath(moduleKey, cat.slug, city.slug);
    }
    const collision2 = await prisma.seoUrl.findFirst({
      where: { OR: [{ url: path }, { normalizedPath: path }] },
      select: { id: true },
    });
    if (collision2) return;

    await prisma.seoUrl.create({
      data: {
        url: path,
        normalizedPath: path,
        module: moduleKey,
        status: true,
        isCanonical: true,
        categoryId: Number(categoryId),
        cityId: Number(cityId),
        cityName: city.name,
        citySlug: city.slug,
        pattern: "auto_top_cat_city",
        isValid: true,
        isLegacy: false,
        listingCount: liveCount,
      },
    });
  } catch (err) {
    logger.warn({ err, moduleKey, categoryId, cityId }, "[SEO] ensureSeoPageForListing skipped");
  }
}

export async function getCanonicalUrlForCategoryCity(
  catSlug: string,
  citySlug: string,
  moduleKey = "business"
): Promise<{
  found: boolean;
  canonicalPath: string | null;
  pattern: string | null;
  isLegacy: boolean;
  category: { id: number; name: string; slug: string; type: string } | null;
  city: { id: number; name: string; slug: string } | null;
}> {
  const cSlug = cleanSlug(catSlug);
  const ctSlug = cleanSlug(citySlug);
  if (!cSlug || !ctSlug || ctSlug === "india" || ctSlug === "all") {
    return { found: false, canonicalPath: null, pattern: null, isLegacy: false, category: null, city: null };
  }

  const [cat, cityMatches] = await Promise.all([
    prisma.category.findFirst({
      where: { slug: { equals: catSlug, mode: "insensitive" }, isDeleted: false },
      select: { id: true, name: true, slug: true, type: true },
    }),
    getMatchingCityIds(citySlug),
  ]);

  if (!cat || cityMatches.ids.length === 0) {
    return { found: false, canonicalPath: null, pattern: null, isLegacy: false, category: null, city: null };
  }

  const catCityRow = await prisma.seoUrl.findFirst({
    where: {
      module: moduleKey.toLowerCase(),
      categoryId: cat.id,
      isCanonical: true,
      isValid: true,
      pattern: "cat_city",
      AND: [
        { OR: [{ locality: null }, { locality: "" }] },
        {
          OR: [
            { cityId: { in: cityMatches.ids } },
            { citySlug: { equals: ctSlug, mode: "insensitive" } },
          ],
        },
      ],
    },
    orderBy: [{ isLegacy: "desc" }, { status: "desc" }, { id: "asc" }],
    select: { url: true, pattern: true, isLegacy: true },
  });

  if (catCityRow) {
    return {
      found: true,
      canonicalPath: catCityRow.url,
      pattern: catCityRow.pattern,
      isLegacy: catCityRow.isLegacy,
      category: cat,
      city: cityMatches.primary,
    };
  }

  const row = await prisma.seoUrl.findFirst({
    where: {
      module: moduleKey.toLowerCase(),
      categoryId: cat.id,
      isCanonical: true,
      isValid: true,
      status: true,
      pattern: { not: "top_n_cat_city" },
      AND: [
        { OR: [{ locality: null }, { locality: "" }] },
        {
          OR: [
            { cityId: { in: cityMatches.ids } },
            { citySlug: { equals: ctSlug, mode: "insensitive" } },
          ],
        },
      ],
    },
    orderBy: [{ isLegacy: "desc" }, { id: "asc" }],
    select: { url: true, pattern: true, isLegacy: true },
  });

  if (row) {
    return {
      found: true,
      canonicalPath: row.url,
      pattern: row.pattern,
      isLegacy: row.isLegacy,
      category: cat,
      city: cityMatches.primary,
    };
  }

  return { found: false, canonicalPath: null, pattern: null, isLegacy: false, category: cat, city: cityMatches.primary };
}

export async function getCanonicalMapForCity(
  citySlug: string,
  moduleKey = "business"
): Promise<Record<string, string>> {
  const ctSlug = cleanSlug(citySlug);
  if (!ctSlug || ctSlug === "india" || ctSlug === "all") return {};

  const { ids: cityIds } = await getMatchingCityIds(citySlug);
  if (cityIds.length === 0) return {};

  const rows = await prisma.seoUrl.findMany({
    where: {
      module: moduleKey.toLowerCase(),
      isCanonical: true,
      isValid: true,
      pattern: { not: "top_n_cat_city" },
      category: { isNot: null },
      AND: [
        { OR: [{ locality: null }, { locality: "" }] },
        {
          OR: [
            { cityId: { in: cityIds } },
            { citySlug: { equals: ctSlug, mode: "insensitive" } },
          ],
        },
      ],
    },
    orderBy: [{ isLegacy: "desc" }, { id: "asc" }],
    select: {
      url: true,
      pattern: true,
      category: { select: { slug: true } },
    },
  });

  // Always prefer exact `cat_city` legacy pages over any other pattern (never `/top-of-/15/...`)
  rows.sort((a, b) => {
    const aExact = a.pattern === "cat_city" ? 0 : 1;
    const bExact = b.pattern === "cat_city" ? 0 : 1;
    return aExact - bExact;
  });

  const map: Record<string, string> = {};
  for (const r of rows) {
    const slug = r.category?.slug;
    if (slug && !map[slug]) {
      map[slug] = r.url;
    }
  }
  return map;
}

export async function syncAllMissingSeoPages() {
  const existingRows = await pgPool.query(`
    SELECT s.url, s."normalizedPath", s.module, s."categoryId", s."cityId",
           LOWER(COALESCE(loc.slug, s."citySlug", '')) AS city_slug_lower,
           s.pattern, s.locality
    FROM "seo_urls" s
    LEFT JOIN locations loc ON loc.id = s."cityId"
    WHERE s."isValid" = true
  `);
  const usedUrls = new Set<string>();
  const canonicalKeysBySlug = new Set<string>();
  for (const r of existingRows.rows) {
    usedUrls.add(String(r.url || "").toLowerCase());
    usedUrls.add(String(r.normalizedPath || "").toLowerCase());
    const hasLocality = Boolean(String(r.locality || "").trim());
    if (r.categoryId && r.city_slug_lower && !hasLocality) {
      canonicalKeysBySlug.add(`${r.module || "business"}:${r.categoryId}:${r.city_slug_lower}`);
    }
  }

  const moduleConfigs = [
    { key: "business", table: "business_listings" },
    { key: "property", table: "property_listings" },
    { key: "marketplace", table: "marketplace_listings" },
    { key: "job", table: "job_listings" },
  ];

  const toInsert: any[] = [];
  for (const cfg of moduleConfigs) {
    const pairs = await pgPool.query(`
      SELECT
        l."categoryId",
        MIN(l."cityId")::int AS "cityId",
        c.slug AS cat_slug,
        LOWER(loc.slug) AS city_slug,
        MIN(loc.name) AS city_name,
        COUNT(*)::int AS cnt
      FROM "${cfg.table}" l
      JOIN categories c ON c.id = l."categoryId" AND c."isDeleted" = false
      JOIN locations loc ON loc.id = l."cityId" AND loc."deletedAt" IS NULL
      WHERE l."isDeleted" = false AND l.status = 'APPROVED' AND l."isPublished" = true
        AND l."categoryId" IS NOT NULL AND l."cityId" IS NOT NULL
      GROUP BY l."categoryId", c.slug, LOWER(loc.slug)
    `);

    for (const p of pairs.rows) {
      const k = `${cfg.key}:${p.categoryId}:${p.city_slug}`;
      if (canonicalKeysBySlug.has(k)) continue;
      let path = `/top-${cleanSlug(p.cat_slug)}-in-${cleanSlug(p.city_slug)}`;
      if (usedUrls.has(path.toLowerCase())) {
        path = buildAutoPath(cfg.key, p.cat_slug, p.city_slug);
      }
      if (usedUrls.has(path.toLowerCase())) continue;
      usedUrls.add(path.toLowerCase());
      canonicalKeysBySlug.add(k);
      toInsert.push({
        url: path,
        normalizedPath: path,
        module: cfg.key,
        status: true,
        isCanonical: true,
        categoryId: Number(p.categoryId),
        cityId: Number(p.cityId),
        cityName: String(p.city_name || ""),
        citySlug: String(p.city_slug || ""),
        pattern: "auto_top_cat_city",
        isValid: true,
        isLegacy: false,
        listingCount: Number(p.cnt || 0),
      });
    }

    // Aggregate listing counts by (categoryId, LOWER(city_slug)) so duplicate city rows still roll up cleanly
    await pgPool.query(
      `
      WITH counts AS (
        SELECT l."categoryId", LOWER(loc.slug) AS city_slug, COUNT(*)::int AS cnt
        FROM "${cfg.table}" l
        JOIN locations loc ON loc.id = l."cityId" AND loc."deletedAt" IS NULL
        WHERE l."isDeleted" = false AND l.status = 'APPROVED' AND l."isPublished" = true
          AND l."categoryId" IS NOT NULL AND l."cityId" IS NOT NULL
        GROUP BY 1, 2
      )
      UPDATE "seo_urls" s
      SET "listingCount" = COALESCE(c.cnt, 0)
      FROM locations sloc
      JOIN counts c ON LOWER(sloc.slug) = c.city_slug
      WHERE s.module = $1 AND s."cityId" = sloc.id AND s."categoryId" = c."categoryId"
      `,
      [cfg.key]
    );
  }

  let created = 0;
  for (let i = 0; i < toInsert.length; i += 500) {
    const r = await prisma.seoUrl.createMany({
      data: toInsert.slice(i, i + 500),
      skipDuplicates: true,
    });
    created += r.count;
  }

  return { created };
}

export { normalizePagePath, cleanSlug };
