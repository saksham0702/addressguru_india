import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { corsOptions } from "./config/cors.js";
import { helmetConfig, BODY_LIMITS } from "./config/security.js";
import { httpLogger } from "./lib/logger.js";
import { requestIdMiddleware } from "./middleware/request-id.js";
import { activityLoggerMiddleware } from "./middleware/activity-logger.js";
import { createRateLimiter } from "./middleware/rate-limit.js";
import { notFoundHandler } from "./middleware/not-found.js";
import { errorHandler } from "./middleware/error-handler.js";
import { apiRouter } from "./routes/index.js";
import { healthRouter } from "./modules/health/health.routes.js";

export function createApp(): Express {
  const app = express();

  // Configure reverse proxy trust
  if (env.TRUST_PROXY) {
    app.set("trust proxy", 1);
  }

  // 1. Request ID correlation tracking
  app.use(requestIdMiddleware);

  // 2. Security headers
  app.use(helmet(helmetConfig));

  // 3. CORS origin policy
  app.use(cors(corsOptions));

  // 4. Global API rate limiting
  app.use(createRateLimiter("general"));

  // 5. Body parsers with safe limits
  app.use(express.json({ limit: BODY_LIMITS.json }));
  app.use(express.urlencoded({ extended: true, limit: BODY_LIMITS.urlencoded }));

  // 6. Structured request logger & activity audit logger
  app.use(httpLogger);
  app.use(activityLoggerMiddleware);

  // 7. Root & API status endpoints (quick live check)
  app.get(["/", "/api", "/api/v1"], (_req, res) => {
    res.json({
      success: true,
      message: "AddressGuru India Backend is running",
      service: "addressguru-india-api",
      environment: env.NODE_ENV,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      healthCheck: "/health",
    });
  });

  // 8. Top-level health check (for load balancers and orchestrators)
  app.use("/health", healthRouter);

  // 9. Main API routes
  app.use(apiRouter);

  // 10. 404 handler for unmatched routes
  app.use(notFoundHandler);

  // 11. Centralized error handling
  app.use(errorHandler);

  return app;
}

export const app = createApp();
