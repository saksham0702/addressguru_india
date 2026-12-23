import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const INDIAN_STATES = [
  "Delhi",
  "Maharashtra",
  "Karnataka",
  "Telangana",
  "Tamil Nadu",
  "West Bengal",
  "Gujarat",
  "Rajasthan",
  "Uttar Pradesh",
  "Haryana",
  "Uttarakhand",
  "Punjab",
  "Chandigarh",
  "Madhya Pradesh",
  "Kerala",
];

const MAJOR_CITIES: { name: string; state: string; isPopular?: boolean; isDefault?: boolean }[] = [
  { name: "Delhi", state: "Delhi", isPopular: true, isDefault: true },
  { name: "Mumbai", state: "Maharashtra", isPopular: true },
  { name: "Bengaluru", state: "Karnataka", isPopular: true },
  { name: "Hyderabad", state: "Telangana", isPopular: true },
  { name: "Pune", state: "Maharashtra", isPopular: true },
  { name: "Chennai", state: "Tamil Nadu", isPopular: true },
  { name: "Kolkata", state: "West Bengal", isPopular: true },
  { name: "Ahmedabad", state: "Gujarat", isPopular: true },
  { name: "Jaipur", state: "Rajasthan", isPopular: true },
  { name: "Chandigarh", state: "Chandigarh", isPopular: true },
  { name: "Dehradun", state: "Uttarakhand", isPopular: true },
  { name: "Noida", state: "Uttar Pradesh", isPopular: true },
  { name: "Gurugram", state: "Haryana", isPopular: true },
  { name: "Lucknow", state: "Uttar Pradesh" },
  { name: "Surat", state: "Gujarat" },
  { name: "Indore", state: "Madhya Pradesh" },
  { name: "Kochi", state: "Kerala" },
  { name: "Nagpur", state: "Maharashtra" },
  { name: "Bhopal", state: "Madhya Pradesh" },
  { name: "Ludhiana", state: "Punjab" },
];

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function main() {
  const stateIdMap = new Map<string, number>();

  for (let i = 0; i < INDIAN_STATES.length; i++) {
    const stateName = INDIAN_STATES[i]!;
    const slug = slugify(stateName);
    const existing = await prisma.location.findFirst({
      where: { slug, type: "STATE", deletedAt: null },
    });
    if (existing) {
      stateIdMap.set(stateName, existing.id);
    } else {
      const created = await prisma.location.create({
        data: {
          name: stateName,
          slug,
          type: "STATE",
          displayOrder: i + 1,
          status: true,
        },
      });
      stateIdMap.set(stateName, created.id);
    }
  }

  let createdCount = 0;
  for (let i = 0; i < MAJOR_CITIES.length; i++) {
    const c = MAJOR_CITIES[i]!;
    const slug = slugify(c.name);
    const parentId = stateIdMap.get(c.state) ?? null;
    const existing = await prisma.location.findFirst({
      where: { slug, type: "CITY", deletedAt: null },
    });
    if (!existing) {
      await prisma.location.create({
        data: {
          name: c.name,
          slug,
          type: "CITY",
          parentId,
          stateName: c.state,
          isPopular: Boolean(c.isPopular),
          isDefault: Boolean(c.isDefault),
          displayOrder: i + 1,
          status: true,
        },
      });
      createdCount++;
    }
  }

  console.log(`Seeded Indian states (${stateIdMap.size}) and new cities (${createdCount}).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
