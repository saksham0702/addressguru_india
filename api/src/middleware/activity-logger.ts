import type { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma.js";
import { verifyAccessToken } from "../common/utils/token.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function detectClient(userAgent: string | undefined): "Desktop" | "Mobile" | "API Bot" {
  const ua = (userAgent || "").toLowerCase();
  if (!ua || ua.includes("node") || ua.includes("curl") || ua.includes("postman") || ua.includes("bot")) {
    return "API Bot";
  }
  if (ua.includes("mobile") || ua.includes("android") || ua.includes("iphone") || ua.includes("ipad")) {
    return "Mobile";
  }
  return "Desktop";
}

function extractModule(url: string): string {
  const clean = url.split("?")[0] || "/";
  const parts = clean.replace(/^\/api\/v\d+\/?/, "").split("/").filter(Boolean);
  return parts[0] || "system";
}

function buildSummary(method: string, moduleName: string, endpoint: string, statusCode: number): string {
  const action =
    method === "POST"
      ? "Created / Triggered"
      : method === "PUT" || method === "PATCH"
        ? "Updated"
        : "Deleted";
  return `${action} in ${moduleName} (${endpoint}) -> ${statusCode}`;
}

export function activityLoggerMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!MUTATING_METHODS.has(req.method) || req.originalUrl.startsWith("/api/v1/logs")) {
    next();
    return;
  }

  const startedAt = Date.now();

  res.on("finish", () => {
    const endpoint = req.originalUrl.split("?")[0] || req.originalUrl;
    if (!endpoint.startsWith("/api/")) return;

    const durationMs = Math.max(0, Date.now() - startedAt);
    const moduleName = extractModule(endpoint);
    const client = detectClient(req.headers["user-agent"]);
    const ip =
      (typeof req.headers["x-forwarded-for"] === "string"
        ? req.headers["x-forwarded-for"].split(",")[0]?.trim()
        : undefined) ||
      req.ip ||
      "127.0.0.1";

    let user = (req as any).user as
      | {
          id?: string | number | undefined;
          name?: string | undefined;
          email?: string | undefined;
          roles?: string[] | undefined;
        }
      | undefined;

    if (!user) {
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith("Bearer ")) {
        try {
          const decoded = verifyAccessToken(authHeader.slice(7).trim());
          user = {
            id: decoded.sub ? String(decoded.sub) : undefined,
            email: decoded.email ?? undefined,
            roles: decoded.roles,
          };
        } catch {
          // Ignore expired/invalid tokens in logger
        }
      }
    }

    const userId = user?.id ? Number(user.id) : null;
    const userName =
      user?.name ||
      user?.email ||
      (typeof req.body?.email === "string" ? req.body.email : undefined) ||
      "Guest";
    const userRole =
      Array.isArray(user?.roles) && user.roles.length > 0 ? user.roles[0]! : "Guest";

    prisma.activityLog
      .create({
        data: {
          module: moduleName,
          method: req.method,
          endpoint,
          statusCode: res.statusCode,
          userId: userId && !Number.isNaN(userId) ? userId : null,
          userName,
          userRole,
          client,
          ip,
          durationMs,
          summary: buildSummary(req.method, moduleName, endpoint, res.statusCode),
        },
      })
      .catch(() => {
        // Never fail API requests if audit logging fails
      });
  });

  next();
}
