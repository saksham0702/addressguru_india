import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

const { Pool } = pg;

// Connection pool configured from environment
export const pgPool = new Pool({
  connectionString: env.DATABASE_URL,
  max: env.DB_POOL_MAX,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pgPool.on("error", (err: Error) => {
  logger.error({ err }, "Unexpected error on idle PostgreSQL client pool");
});

const adapter = new PrismaPg(pgPool);

// Singleton Prisma Client with PostgreSQL adapter
export const prisma = new PrismaClient({
  adapter,
  log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

/**
 * Validates database connectivity without throwing unhandled exceptions.
 */
export async function checkDatabaseConnection(): Promise<{
  connected: boolean;
  latencyMs?: number;
  error?: string;
}> {
  const start = Date.now();
  try {
    const client = await pgPool.connect();
    try {
      await client.query("SELECT 1");
      const latencyMs = Date.now() - start;
      return { connected: true, latencyMs };
    } finally {
      client.release();
    }
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Unknown database connection error";
    return { connected: false, error: errorMessage };
  }
}

/**
 * Disconnects Prisma client and terminates the PostgreSQL connection pool gracefully.
 */
export async function disconnectPrisma(): Promise<void> {
  try {
    await prisma.$disconnect();
    await pgPool.end();
    logger.info("Prisma and PostgreSQL connection pool disconnected successfully");
  } catch (err) {
    logger.error({ err }, "Error disconnecting Prisma/PostgreSQL pool");
  }
}
