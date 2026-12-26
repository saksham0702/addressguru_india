import { env } from "./env.js";

export interface RateLimitPolicy {
  name: string;
  windowMs: number;
  max: number;
  message: string;
  enabled: boolean;
}

export const RATE_LIMIT_POLICIES: Record<string, RateLimitPolicy> = {
  general: {
    name: "general",
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 3000, // 3000 requests per 15 mins
    message: "Too many requests from this IP, please try again after 15 minutes.",
    enabled: env.RATE_LIMIT_ENABLED,
  },
  auth: {
    name: "auth",
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30, // 30 login attempts per 15 mins
    message: "Too many authentication attempts. Please try again after 15 minutes.",
    enabled: env.RATE_LIMIT_ENABLED,
  },
  otp: {
    name: "otp",
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 3, // 3 OTP requests per 10 mins
    message: "Too many OTP requests. Please wait 10 minutes before requesting another OTP.",
    enabled: env.RATE_LIMIT_ENABLED,
  },
  upload: {
    name: "upload",
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30, // 30 uploads per 15 mins
    message: "Upload rate limit exceeded. Please try again later.",
    enabled: env.RATE_LIMIT_ENABLED,
  },
  submission: {
    name: "submission",
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // 50 listing/feedback submissions per 15 mins
    message: "Submission rate limit exceeded. Please try again later.",
    enabled: env.RATE_LIMIT_ENABLED,
  },
  search: {
    name: "search",
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 60, // 60 searches per minute
    message: "Search query limit exceeded. Please slow down your requests.",
    enabled: env.RATE_LIMIT_ENABLED,
  },
  admin: {
    name: "admin",
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500, // 500 admin calls per 15 mins
    message: "Administrative rate limit exceeded.",
    enabled: env.RATE_LIMIT_ENABLED,
  },
};
