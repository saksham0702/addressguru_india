import type { CorsOptions } from "cors";
import { env } from "./env.js";

function getOriginValidator(): CorsOptions["origin"] {
  const configured = env.CORS_ORIGIN.trim();

  if (configured === "*") {
    return true;
  }

  const allowedOrigins = configured
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

  return (origin, callback) => {
    // Allow non-browser requests (e.g. mobile apps, curl, server-to-server) where origin is undefined
    if (!origin) {
      return callback(null, true);
    }

    const normalized = origin.trim().replace(/\/$/, "");
    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }

    return callback(new Error(`Origin '${origin}' not allowed by CORS policy`));
  };
}

export const corsOptions: CorsOptions = {
  origin: getOriginValidator(),
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "X-Request-Id",
    "Accept",
  ],
  exposedHeaders: ["X-Request-Id"],
  credentials: true,
  maxAge: 86400, // 24 hours preflight cache
};
