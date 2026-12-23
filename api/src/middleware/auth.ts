import type { Request, Response, NextFunction } from "express";
import { extractToken, verifyAccessToken } from "../common/utils/token.js";
import { UnauthorizedError, ForbiddenError } from "../common/errors/app-error.js";
import type { AuthUser } from "../types/express.d.js";

/**
 * Lenient authentication middleware:
 * If Bearer token is provided, decodes and populates req.user.
 * If no token is provided, request continues as unauthenticated guest.
 */
export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const token = extractToken(req);
  if (!token) {
    return next();
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.userId,
      email: payload.email ?? null,
      name: payload.name ?? undefined,
      roles: payload.roles || ["USER"],
      permissions: payload.permissions || [],
      isImpersonating: payload.isImpersonating || false,
      originalAdminId: payload.originalAdminId,
    };
    next();
  } catch (error) {
    // If token was explicitly supplied but is invalid/expired, fail explicitly
    next(error);
  }
}

/**
 * Optional authentication middleware for public endpoints that also support
 * owner preview / admin bypass: populates req.user when a valid token is present,
 * and silently treats invalid/expired tokens as guest instead of throwing 401.
 */
export function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const token = extractToken(req);
  if (!token) {
    return next();
  }
  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.userId,
      email: payload.email ?? null,
      name: payload.name ?? undefined,
      roles: payload.roles || ["USER"],
      permissions: payload.permissions || [],
      isImpersonating: payload.isImpersonating || false,
      originalAdminId: payload.originalAdminId,
    };
  } catch {
    // Ignore invalid/expired token on public endpoints
  }
  next();
}

/**
 * Strict authentication guard middleware:
 * Requires a valid active session / Bearer token, otherwise responds 401 Unauthorized.
 */
export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (req.user) {
    return next();
  }

  const token = extractToken(req);
  if (!token) {
    throw new UnauthorizedError("Authentication required. Please provide a valid Bearer token.");
  }

  const payload = verifyAccessToken(token);
  req.user = {
    id: payload.userId,
    email: payload.email ?? null,
    name: payload.name ?? undefined,
    roles: payload.roles || ["USER"],
    permissions: payload.permissions || [],
    isImpersonating: payload.isImpersonating || false,
    originalAdminId: payload.originalAdminId,
  };

  next();
}

/**
 * Role-Based Access Control (RBAC) guard:
 * Verifies that the authenticated user possesses at least one of the specified roles.
 * Users with "ADMIN" / "admin" role always bypass role restrictions.
 */
export function requireRoles(...allowedRoles: string[]) {
  const normalizedAllowed = allowedRoles.map((r) => r.toUpperCase());

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required to access this resource");
    }

    const userRoles = (req.user.roles || []).map((r) => r.toUpperCase());

    // Admin superuser override
    if (userRoles.includes("ADMIN") || userRoles.includes("SUPERADMIN")) {
      return next();
    }

    const hasRole = normalizedAllowed.some((role) => userRoles.includes(role));
    if (!hasRole) {
      throw new ForbiddenError(
        `Insufficient role privileges. Required one of: ${allowedRoles.join(", ")}`
      );
    }

    next();
  };
}

/**
 * Permission-Based Access Control guard:
 * Verifies that the authenticated user possesses ALL required fine-grained permissions.
 * Users with "ADMIN" role or wildcard "*" permission automatically pass.
 */
export function requirePermissions(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required to access this resource");
    }

    const userRoles = (req.user.roles || []).map((r) => r.toUpperCase());
    if (userRoles.includes("ADMIN") || userRoles.includes("SUPERADMIN")) {
      return next();
    }

    const userPerms = new Set(req.user.permissions || []);
    if (userPerms.has("*")) {
      return next();
    }

    const missing = requiredPermissions.filter((p) => !userPerms.has(p));
    if (missing.length > 0) {
      throw new ForbiddenError(
        `Access denied. Missing required permissions: ${missing.join(", ")}`
      );
    }

    next();
  };
}
