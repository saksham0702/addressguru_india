import type { HelmetOptions } from "helmet";

export const helmetConfig: HelmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false, // Allows cross-origin media embedding if necessary
  crossOriginResourcePolicy: { policy: "cross-origin" }, // For serving media assets
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
};

export const SENSITIVE_FIELDS = [
  "password",
  "password_confirmation",
  "old_password",
  "new_password",
  "token",
  "access_token",
  "refresh_token",
  "remember_token",
  "otp",
  "secret",
  "authorization",
  "cookie",
  "set-cookie",
] as const;

export const BODY_LIMITS = {
  json: "5mb",
  urlencoded: "5mb",
};
