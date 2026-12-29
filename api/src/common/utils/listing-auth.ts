import type { Request } from "express";
import { ForbiddenError, UnauthorizedError } from "../errors/app-error.js";

export function hasAdminRole(req: Request): boolean {
  return (req.user?.roles || []).some((r) => {
    const norm = String(r).toUpperCase();
    return norm === "ADMIN" || norm === "MODERATOR" || norm === "SUPERADMIN";
  });
}

export function getRequiredUserId(req: Request): number {
  const uid = req.user?.id;
  if (!uid || !Number.isInteger(Number(uid)) || Number(uid) <= 0) {
    throw new UnauthorizedError("Authentication required.");
  }
  return Number(uid);
}

export function assertOwnerOrAdmin(
  listing: { createdById?: number | null; createdBy?: { id?: number | null } | null } | null | undefined,
  req: Request,
  action = "modify this listing"
): void {
  if (hasAdminRole(req)) return;
  const userId = getRequiredUserId(req);
  const ownerId = listing?.createdById ?? listing?.createdBy?.id ?? null;
  if (ownerId === null || Number(ownerId) !== userId) {
    throw new ForbiddenError(`You are not authorized to ${action}.`);
  }
}

const ADMIN_ONLY_LISTING_FIELDS = [
  "status",
  "leadStatus",
  "isVerified",
  "isPublished",
  "paymentStatus",
  "planStatus",
  "paid",
  "approvedById",
  "rejectedById",
  "rejectionReason",
  "adminNote",
] as const;

export function stripAdminOnlyListingFields(
  payload: Record<string, any>,
  req: Request
): Record<string, any> {
  if (hasAdminRole(req)) return payload;
  for (const key of ADMIN_ONLY_LISTING_FIELDS) {
    delete payload[key];
  }
  return payload;
}

export function safePositiveInt(val: unknown): number | undefined {
  if (val === null || val === undefined || val === "" || val === "null" || val === "undefined") {
    return undefined;
  }
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

/** Picks the first key present in `body` with value !== undefined, preserving explicit `null`. */
export function pickField(body: Record<string, any>, ...keys: string[]): unknown {
  for (const k of keys) {
    if (k in body && body[k] !== undefined) return body[k];
  }
  return undefined;
}
