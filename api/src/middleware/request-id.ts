import type { Request, Response, NextFunction } from "express";
import crypto from "node:crypto";

/**
 * Middleware that assigns a unique Request ID to each incoming HTTP request,
 * propagating any client-supplied X-Request-Id or generating a new UUID v4.
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const existingId = req.header("x-request-id");
  const id = existingId && existingId.trim().length > 0 ? existingId.trim() : crypto.randomUUID();

  req.id = id;
  res.setHeader("X-Request-Id", id);
  next();
}
