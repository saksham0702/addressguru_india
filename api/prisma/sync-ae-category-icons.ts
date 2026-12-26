import "dotenv/config";
import { prisma, pgPool } from "../src/lib/prisma.js";

function normalizeName(s: string): string {
  return String(s || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function singularize(s: string): string {
  return s
    .split(" ")
    .map((w) => {
      if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
      if (w.endsWith("es") && w.length > 4) return w.slice(0, -2);
      if (w.endsWith("s") && w.length > 3) return w.slice(0, -1);
      return w;
    })
    .join(" ");
}

/**
 * Semantic / synonym mappings from India category keywords -> AE category names/slugs
 */
const SIMILAR_MAP: Record<string, string[]> = {
  "coaching institute": ["tuition", "training", "colleges", "universities"],
  "coaching": ["tuition", "training", "colleges", "universities"],
  "tuition": ["tuition", "colleges", "universities"],
  "computer training": ["training", "colleges", "internet"],
  "computer rent": ["electronics", "internet"],
  "schools": ["colleges", "universities", "hobby"],
  "colleges": ["colleges", "universities"],
  "bike and car rental": ["car rental", "automobile", "taxi", "bicycle"],
  "car rental": ["car rental", "automobile", "taxi"],
  "real estate": ["real estate", "property", "villa", "apartments"],
  "architect": ["interior", "furniture", "construction"],
  "photographer": ["event", "makeup", "hand-craft"],
  "chemists": ["clinic", "hospital"],
  "cinema": ["dj", "event", "mall"],
  "trekking": ["tour", "travel"],
  "camping and rafting": ["tour", "travel"],
  "yoga": ["yoga", "gym"],
  "furniture": ["furniture"],
  "electronics": ["electronics", "mobile"],
  "digital marketing": ["internet", "marketing"],
  "taxi": ["taxi", "automobile"],
  "gym": ["gym", "yoga"],
  "salon": ["salon", "makeup"],
  "cafe": ["cafe", "bakery"],
  "restaurant": ["restaurant", "cafe", "tiffin"],
  "hotel": ["hotel", "banquet"],
};

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const overwrite = process.argv.includes("--overwrite");

  console.log("Fetching AE categories from https://addressguru.ae/api/categories/get-categories ...");
  const res = await fetch("https://addressguru.ae/api/categories/get-categories");
  const json: any = await res.json();
  const aeRaw: any[] = Array.isArray(json)
    ? json
    : Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.categories)
        ? json.categories
        : [];

  const aeCats = aeRaw
    .map((c) => ({
      name: String(c.name || ""),
      slug: String(c.slug || ""),
      iconSvg: String(c.iconSvg || c.icon_svg || c.svg || "").trim(),
    }))
    .filter((c) => c.iconSvg.startsWith("<svg"));

  console.log(`AE total categories: ${aeRaw.length}, with valid <svg> iconSvg: ${aeCats.length}`);

  const inCats = await prisma.category.findMany({
    where: { isDeleted: false },
    select: { id: true, name: true, slug: true, type: true, iconSvg: true, parentId: true },
    orderBy: { id: "asc" },
  });

  console.log(`India total categories: ${inCats.length}, already having iconSvg: ${inCats.filter((c) => c.iconSvg).length}`);

  const findBestAeMatch = (inName: string, inSlug: string) => {
    const normIn = normalizeName(inName);
    const singIn = singularize(normIn);
    const slugIn = normalizeName(inSlug);

    // 1. Exact slug or normalized name match
    let match = aeCats.find(
      (a) =>
        normalizeName(a.slug) === slugIn ||
        normalizeName(a.name) === normIn ||
        singularize(normalizeName(a.name)) === singIn
    );
    if (match) return { match, reason: "exact" };

    // 2. Semantic / similar mapping
    for (const [key, targets] of Object.entries(SIMILAR_MAP)) {
      if (normIn.includes(key) || slugIn.includes(key)) {
        for (const t of targets) {
          match = aeCats.find(
            (a) => normalizeName(a.name).includes(t) || normalizeName(a.slug).includes(t)
          );
          if (match) return { match, reason: `similar(${key}->${t})` };
        }
      }
    }

    // 3. Word-overlap similarity (excluding generic nouns like shop/service/studio)
    const STOP = new Set([
      "and", "for", "the", "shop", "store", "service", "services", "studio",
      "center", "centers", "centre", "centres", "company", "companies",
      "point", "points", "room", "rooms", "dealer", "dealers", "home",
    ]);
    const inWords = new Set(singIn.split(" ").filter((w) => w.length > 2 && !STOP.has(w)));
    let bestScore = 0;
    let bestAe: (typeof aeCats)[number] | null = null;
    for (const a of aeCats) {
      const aeWords = singularize(normalizeName(a.name))
        .split(" ")
        .filter((w) => w.length > 2 && !STOP.has(w));
      if (aeWords.length === 0 || inWords.size === 0) continue;
      let common = 0;
      for (const w of aeWords) {
        if (inWords.has(w)) common++;
      }
      const score = common / Math.max(inWords.size, aeWords.length);
      if (score > bestScore && score >= 0.5) {
        bestScore = score;
        bestAe = a;
      }
    }
    if (bestAe) return { match: bestAe, reason: `token(${bestScore.toFixed(2)})` };

    return null;
  };

  let matchedCount = 0;
  let updatedCount = 0;
  const unmatched: string[] = [];

  for (const cat of inCats) {
    if (cat.iconSvg && !overwrite) continue;
    const found = findBestAeMatch(cat.name, cat.slug);
    if (found) {
      matchedCount++;
      console.log(`  [${found.reason}] India "${cat.name}" (${cat.type}) <- AE "${found.match.name}"`);
      if (!dryRun) {
        await prisma.category.update({
          where: { id: cat.id },
          data: { iconSvg: found.match.iconSvg },
        });
        updatedCount++;
      }
    } else if (!cat.parentId) {
      unmatched.push(`${cat.name} (${cat.type})`);
    }
  }

  console.log(`\nSummary (${dryRun ? "DRY RUN" : "APPLIED"}):`);
  console.log(`  Matched: ${matchedCount}, Updated in DB: ${updatedCount}`);
  console.log(`  Unmatched parent categories (${unmatched.length}): ${unmatched.slice(0, 25).join(", ")}`);
}

main()
  .catch((err) => {
    console.error("Sync failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pgPool.end();
  });
