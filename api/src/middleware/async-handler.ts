import type { Request, Response, NextFunction, RequestHandler } from "express";

/**
 * Async handler utility.
 *
 * NOTE: Express 5 natively catches rejected promises returned from route handlers
 * and forwards them to the centralized error middleware. This utility provides an
 * explicit type-safe wrapper that guarantees promise rejection forwarding in any context.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
