import type { Request, Response } from "express";
import { checkDatabaseConnection } from "../../lib/prisma.js";
import { sendSuccess } from "../../common/utils/response.js";
import { env } from "../../config/env.js";

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const dbStatus = await checkDatabaseConnection();

  const healthData = {
    status: dbStatus.connected ? "ok" : "degraded",
    service: "addressguru-api",
    version: "1.0.0",
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    components: {
      database: {
        status: dbStatus.connected ? "connected" : "disconnected",
        ...(dbStatus.latencyMs !== undefined ? { latencyMs: dbStatus.latencyMs } : {}),
        ...(dbStatus.error ? { warning: dbStatus.error } : {}),
      },
    },
  };

  sendSuccess(res, healthData, "AddressGuru API health check");
}
