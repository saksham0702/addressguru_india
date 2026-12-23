import crypto from "node:crypto";
import { prisma } from "../src/lib/prisma.js";
import { Role } from "../src/generated/prisma/enums.js";

function hashPwd(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "saksham@gmail.com" },
    update: {
      name: "Saksham Mamgain",
      passwordHash: hashPwd("12345678"),
      roles: [Role.USER],
      verifiedEmail: true,
      isActive: true,
      deletedAt: null,
    },
    create: {
      name: "Saksham Mamgain",
      email: "saksham@gmail.com",
      passwordHash: hashPwd("12345678"),
      roles: [Role.USER],
      verifiedEmail: true,
      isActive: true,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@admin.com" },
    update: {
      name: "Admin",
      passwordHash: hashPwd("admin123456"),
      roles: [Role.ADMIN],
      permissions: ["*"],
      verifiedEmail: true,
      isActive: true,
      deletedAt: null,
    },
    create: {
      name: "Admin",
      email: "admin@admin.com",
      passwordHash: hashPwd("admin123456"),
      roles: [Role.ADMIN],
      permissions: ["*"],
      verifiedEmail: true,
      isActive: true,
    },
  });

  console.log("SEEDED_USERS:", {
    user: { id: user.id, name: user.name, email: user.email, roles: user.roles },
    admin: { id: admin.id, name: admin.name, email: admin.email, roles: admin.roles },
  });

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
