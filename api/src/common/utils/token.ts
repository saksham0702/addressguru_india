import crypto from "node:crypto";
import type { Request } from "express";
import { env } from "../../config/env.js";
import { UnauthorizedError } from "../errors/app-error.js";

export interface TokenPayload {
  userId: number;
  email?: string | null;
  name?: string;
  roles: string[];
  permissions?: string[];
  isImpersonating?: boolean;
  originalAdminId?: number;
  tokenType?: "access" | "refresh";
  iat?: number;
  exp?: number;
  [key: string]: unknown;
}

function base64UrlEncode(input: string | Buffer): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

/**
 * Standard RFC 7519 HMAC-SHA256 JWT creation
 */
export function signJwt(
  payload: Record<string, unknown>,
  secret: string = env.JWT_SECRET,
  expiresInSeconds: number = env.JWT_ACCESS_EXPIRES_IN
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  };

  const header = { alg: "HS256", typ: "JWT" };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));

  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest("base64url");

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

/**
 * Standard RFC 7519 HMAC-SHA256 JWT verification with timingSafeEqual
 */
export function verifyJwt<T = TokenPayload>(
  token: string,
  secret: string = env.JWT_SECRET
): T {
  if (!token || typeof token !== "string") {
    throw new UnauthorizedError("No authentication token provided");
  }

  const parts = token.trim().split(".");
  if (parts.length !== 3) {
    throw new UnauthorizedError("Malformed authentication token format");
  }

  const [encodedHeader, encodedPayload, signature] = parts;
  if (!encodedHeader || !encodedPayload || !signature) {
    throw new UnauthorizedError("Invalid token segments");
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expectedSigBuf = Buffer.from(expectedSignature);

  if (
    sigBuf.length !== expectedSigBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedSigBuf)
  ) {
    throw new UnauthorizedError("Invalid token signature");
  }

  let payload: TokenPayload;
  try {
    payload = JSON.parse(base64UrlDecode(encodedPayload));
  } catch {
    throw new UnauthorizedError("Corrupted token payload");
  }

  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === "number" && payload.exp < now) {
    throw new UnauthorizedError("Authentication token has expired");
  }

  return payload as T;
}

/**
 * Generate standard short-lived Access Token
 */
export function generateAccessToken(
  payload: Omit<TokenPayload, "iat" | "exp" | "tokenType">,
  expiresInSeconds: number = env.JWT_ACCESS_EXPIRES_IN
): string {
  return signJwt(
    {
      ...payload,
      tokenType: "access",
    },
    env.JWT_SECRET,
    expiresInSeconds
  );
}

/**
 * Generate long-lived Refresh / Authorize Token
 */
export function generateRefreshToken(
  payload: Omit<TokenPayload, "iat" | "exp" | "tokenType">,
  expiresInSeconds: number = env.JWT_REFRESH_EXPIRES_IN
): string {
  return signJwt(
    {
      userId: payload.userId,
      email: payload.email,
      tokenType: "refresh",
      salt: crypto.randomBytes(8).toString("hex"),
    },
    env.JWT_SECRET,
    expiresInSeconds
  );
}

/**
 * Verifies that the provided token is specifically an access token
 */
export function verifyAccessToken(token: string): TokenPayload {
  const payload = verifyJwt<TokenPayload>(token);
  if (payload.tokenType && payload.tokenType !== "access") {
    throw new UnauthorizedError("Token is not a valid access token");
  }
  return payload;
}

/**
 * Verifies that the provided token is specifically a refresh / authorize token
 */
export function verifyRefreshToken(token: string): TokenPayload {
  const payload = verifyJwt<TokenPayload>(token);
  if (payload.tokenType !== "refresh") {
    throw new UnauthorizedError("Token is not a valid refresh token");
  }
  return payload;
}

/**
 * Extract bearer or cookie token from incoming Express Request
 */
export function extractToken(req: Request): string | null {
  // 1. Authorization: Bearer <token>
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.substring(7).trim();
  }

  // 2. Cookies (accessToken, authToken)
  if (req.cookies) {
    if (req.cookies.accessToken) return req.cookies.accessToken;
    if (req.cookies.authToken) return req.cookies.authToken;
  }

  // 3. Fallback header: x-access-token or x-auth-token
  const customHeader =
    (req.headers["x-access-token"] as string | undefined) ||
    (req.headers["x-auth-token"] as string | undefined);
  if (customHeader) {
    return customHeader.trim();
  }

  return null;
}
