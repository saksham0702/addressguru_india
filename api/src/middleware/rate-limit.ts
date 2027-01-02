import type { Request, Response, NextFunction } from "express";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { RATE_LIMIT_POLICIES, type RateLimitPolicy } from "../config/rate-limit.js";
import { env } from "../config/env.js";
import { sendError } from "../common/utils/response.js";
import { HTTP_STATUS } from "../common/constants/index.js";

/**
 * Creates an Express 5 compatible rate limiting middleware based on a named policy.
 *
 * NOTE: In-memory store is used by default. This is single-process and suitable for development
 * and single-instance deployments. For multi-replica production clusters, configure a shared
 * store adapter (e.g. rate-limit-redis with Redis/Valkey).
 */
export function createRateLimiter(policyKey: keyof typeof RATE_LIMIT_POLICIES) {
  const policy: RateLimitPolicy | undefined = RATE_LIMIT_POLICIES[policyKey];

  if (!policy || !policy.enabled || !env.RATE_LIMIT_ENABLED) {
    // Return no-op pass-through middleware if policy is disabled or globally deactivated
    return (_req: Request, _res: Response, next: NextFunction): void => {
      next();
    };
  }

  return rateLimit({
    windowMs: policy.windowMs,
    limit: policy.max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    validate: { trustProxy: env.TRUST_PROXY },
    skip: (req: Request) => {
      if (policyKey !== "general") return false;
      const url = (req.originalUrl || req.path || "").split("?")[0] || "";
      if (
        url.startsWith("/health") ||
        url.startsWith("/api/v1/media/public/") ||
        url.startsWith("/api/v1/categories") ||
        url.startsWith("/api/v1/locations") ||
        url.startsWith("/api/v1/plans")
      ) {
        return true;
      }
      const rawIp = req.ip || req.socket.remoteAddress || "";
      if (rawIp === "127.0.0.1" || rawIp === "::1" || rawIp === "::ffff:127.0.0.1") {
        return true;
      }
      return false;
    },
    keyGenerator: (req: Request) => {
      const ipKey = ipKeyGenerator(req.ip || req.socket.remoteAddress || "127.0.0.1");
      if (policyKey === "otp" || policyKey === "otpVerify") {
        const body = req.body && typeof req.body === "object" ? (req.body as Record<string, unknown>) : {};
        const target = String(body["email"] ?? body["mobileNumber"] ?? body["challengeId"] ?? "")
          .toLowerCase()
          .trim();
        if (target) {
          return `${ipKey}:${target}`;
        }
      }
      return ipKey;
    },
    handler: (_req: Request, res: Response) => {
      sendError(
        res,
        policy.message,
        HTTP_STATUS.TOO_MANY_REQUESTS,
        "RATE_LIMIT_EXCEEDED"
      );
    },
  });
}
