import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { prisma, pgPool } from "../src/lib/prisma.js";

interface RawRatingRow {
  userId: number | null;
  postId: number;
  name: string;
  email: string;
  rating: number;
  message: string;
  status: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Parses MySQL INSERT INTO extracted_db.ratings (...) VALUES (...), (...); tuples
 * handling escaped single quotes (''), newlines, and NULLs cleanly.
 */
function parseRatingsSql(sqlContent: string): RawRatingRow[] {
  const rows: RawRatingRow[] = [];
  const len = sqlContent.length;
  let i = 0;

  while (i < len) {
    const insertIdx = sqlContent.indexOf("INSERT INTO", i);
    if (insertIdx === -1) break;
    const valuesIdx = sqlContent.indexOf("VALUES", insertIdx);
    if (valuesIdx === -1) break;
    i = valuesIdx + 6;

    while (i < len) {
      // Skip whitespace and commas
      while (i < len && /[\s,]/.test(sqlContent[i]!)) i++;
      if (i >= len || sqlContent[i] === ";") {
        i++;
        break;
      }
      if (sqlContent[i] !== "(") {
        i++;
        continue;
      }
      i++; // consume '('

      const fields: Array<string | null> = [];
      while (i < len) {
        while (i < len && /\s/.test(sqlContent[i]!)) i++;
        if (sqlContent[i] === "'") {
          i++; // consume opening quote
          let val = "";
          while (i < len) {
            const ch = sqlContent[i]!;
            if (ch === "\\" && i + 1 < len) {
              const next = sqlContent[i + 1]!;
              if (next === "n") val += "\n";
              else if (next === "r") val += "\r";
              else if (next === "t") val += "\t";
              else val += next;
              i += 2;
              continue;
            }
            if (ch === "'") {
              if (sqlContent[i + 1] === "'") {
                val += "'";
                i += 2;
                continue;
              }
              i++; // consume closing quote
              break;
            }
            val += ch;
            i++;
          }
          fields.push(val);
        } else {
          let token = "";
          while (i < len && sqlContent[i] !== "," && sqlContent[i] !== ")") {
            token += sqlContent[i]!;
            i++;
          }
          const trimmed = token.trim();
          fields.push(trimmed.toUpperCase() === "NULL" ? null : trimmed);
        }

        while (i < len && /\s/.test(sqlContent[i]!)) i++;
        if (sqlContent[i] === ",") {
          i++;
          continue;
        }
        if (sqlContent[i] === ")") {
          i++;
          break;
        }
      }

      if (fields.length >= 9) {
        const userId = fields[0] ? Number(fields[0]) : null;
        const postId = Number(fields[1]);
        const name = (fields[2] || "Customer").trim();
        const email = (fields[3] || "").trim().toLowerCase();
        const rating = Math.min(5, Math.max(1, Number(fields[4]) || 5));
        const message = (fields[5] || "").trim();
        const status = Number(fields[6] ?? 0);
        const createdAt = fields[7] ? new Date(fields[7].replace(" ", "T") + "Z") : new Date();
        const updatedAt = fields[8] ? new Date(fields[8].replace(" ", "T") + "Z") : createdAt;

        if (Number.isInteger(postId) && postId > 0 && email) {
          rows.push({
            userId: userId && Number.isInteger(userId) ? userId : null,
            postId,
            name: name || "Customer",
            email,
            rating,
            message,
            status,
            createdAt: Number.isNaN(createdAt.getTime()) ? new Date() : createdAt,
            updatedAt: Number.isNaN(updatedAt.getTime()) ? new Date() : updatedAt,
          });
        }
      }
    }
  }

  return rows;
}

async function main() {
  const defaultSqlPath = path.resolve(process.cwd(), "../../ratings_202612221549.sql");
  const sqlPath = process.argv[2] ? path.resolve(process.argv[2]) : defaultSqlPath;

  if (!fs.existsSync(sqlPath)) {
    throw new Error(`Ratings SQL file not found at: ${sqlPath}`);
  }

  console.log(`Reading ratings SQL from: ${sqlPath}`);
  const sql = fs.readFileSync(sqlPath, "utf8");
  const parsed = parseRatingsSql(sql);
  console.log(`Parsed ${parsed.length} rating rows.`);

  // Preload BusinessListing legacyPostId -> { id, slug } and id -> { id, slug }
  const listings = await prisma.businessListing.findMany({
    where: { isDeleted: false },
    select: { id: true, legacyPostId: true, slug: true },
  });
  const byLegacyId = new Map<number, { id: number; slug: string }>();
  const byId = new Map<number, { id: number; slug: string }>();
  for (const l of listings) {
    byId.set(l.id, { id: l.id, slug: l.slug });
    if (l.legacyPostId != null) byLegacyId.set(l.legacyPostId, { id: l.id, slug: l.slug });
  }

  console.log(`Loaded ${listings.length} business listings (${byLegacyId.size} with legacyPostId).`);

  let skippedNoListing = 0;
  const recordsToInsert: Array<{
    listingId: number;
    listingModel: string;
    listingSlug: string;
    reviewerId: number | null;
    fullName: string;
    email: string;
    rating: number;
    reviewText: string | null;
    status: string;
    isLegacy: boolean;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  for (const row of parsed) {
    const target = byLegacyId.get(row.postId) || byId.get(row.postId);
    if (!target) {
      skippedNoListing++;
      continue;
    }

    recordsToInsert.push({
      listingId: target.id,
      listingModel: "BusinessListing",
      listingSlug: target.slug,
      reviewerId: null,
      fullName: row.name,
      email: row.email,
      rating: row.rating,
      reviewText: row.message || null,
      status: row.status === 1 ? "approved" : "pending",
      isLegacy: true,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  console.log(
    `Matched ${recordsToInsert.length} ratings to listings (${skippedNoListing} skipped — no matching listing). Inserting in batches...`
  );

  let totalInserted = 0;
  const BATCH_SIZE = 250;
  for (let i = 0; i < recordsToInsert.length; i += BATCH_SIZE) {
    const batch = recordsToInsert.slice(i, i + BATCH_SIZE);
    const res = await prisma.listingReview.createMany({
      data: batch,
      skipDuplicates: true,
    });
    totalInserted += res.count;
    console.log(
      `Batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(recordsToInsert.length / BATCH_SIZE)}: inserted ${res.count} new rows (running total inserted: ${totalInserted})`
    );
  }

  const totalInDb = await prisma.listingReview.count();
  console.log(
    `Done! Newly inserted: ${totalInserted}, Skipped (no listing): ${skippedNoListing}, Total rows now in listing_reviews: ${totalInDb}`
  );
}

main()
  .catch((err) => {
    console.error("Import failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pgPool.end();
  });
