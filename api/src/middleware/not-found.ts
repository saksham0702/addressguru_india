import type { Request, Response } from "express";
import { sendError } from "../common/utils/response.js";
import { HTTP_STATUS } from "../common/constants/index.js";

/**
 * Fallback handler for requests matching no registered route.
 * Emits a structured JSON 404 response.
 */
export function notFoundHandler(req: Request, res: Response): void {
  sendError(
    res,
    `Route not found: ${req.method} ${req.originalUrl}`,
    HTTP_STATUS.NOT_FOUND,
    "NOT_FOUND"
  );
}
