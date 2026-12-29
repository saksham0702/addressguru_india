import type { Request, Response, NextFunction } from "express";
import multer from "multer";
import { AppError } from "../common/errors/app-error.js";
import { sendError } from "../common/utils/response.js";
import { HTTP_STATUS } from "../common/constants/index.js";
import { env } from "../config/env.js";
import { logger } from "../lib/logger.js";

/**
 * Centralized error handling middleware.
 * Maps operational AppErrors, Multer upload errors, JSON syntax errors,
 * and uncaught exceptions to a uniform JSON payload.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const reqId = req.id || (req.header("x-request-id") as string | undefined);

  // 1. Handled Operational Errors (AppError hierarchy)
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error({ err, reqId, url: req.originalUrl }, "Operational server error encountered");
    }
    sendError(res, err.message, err.statusCode, err.code, err.details);
    return;
  }

  // 2. Multer Upload Errors
  if (err instanceof multer.MulterError) {
    let message = err.message;
    let code = "FILE_UPLOAD_ERROR";

    switch (err.code) {
      case "LIMIT_FILE_SIZE":
        message = "File exceeds the allowed size limit.";
        code = "FILE_TOO_LARGE";
        break;
      case "LIMIT_FILE_COUNT":
        message = "Too many files uploaded for this field.";
        code = "TOO_MANY_FILES";
        break;
      case "LIMIT_UNEXPECTED_FILE":
        message = `Unexpected upload field: '${err.field}'.`;
        code = "UNEXPECTED_FIELD";
        break;
    }

    sendError(res, message, HTTP_STATUS.BAD_REQUEST, code, [
      { field: err.field, message, code: err.code },
    ]);
    return;
  }

  // 3. Malformed JSON Body
  if (err instanceof SyntaxError && "status" in err && err.status === 400 && "body" in err) {
    sendError(
      res,
      "Malformed JSON in request payload.",
      HTTP_STATUS.BAD_REQUEST,
      "INVALID_JSON"
    );
    return;
  }

  // 3b. Payload Too Large (body-parser)
  if (err && typeof err === "object" && (err as any).type === "entity.too.large") {
    sendError(
      res,
      "Request payload is too large. Please upload images via the media uploader instead of embedding large data.",
      413,
      "PAYLOAD_TOO_LARGE"
    );
    return;
  }

  // 3c. Prisma Known Request Errors (P2002, P2003, P2025)
  if (err && typeof err === "object" && typeof (err as any).code === "string") {
    const prismaCode = (err as any).code as string;
    if (prismaCode === "P2002") {
      const target = (err as any).meta?.target;
      const targetLabel = Array.isArray(target) ? target.join(", ") : target || "field";
      sendError(
        res,
        `A record with this ${targetLabel} already exists.`,
        HTTP_STATUS.CONFLICT,
        "DUPLICATE_RECORD"
      );
      return;
    }
    if (prismaCode === "P2003") {
      const field = (err as any).meta?.field_name || "reference";
      sendError(
        res,
        `Invalid ${field} provided. Please re-select the option and try again.`,
        HTTP_STATUS.BAD_REQUEST,
        "INVALID_REFERENCE"
      );
      return;
    }
    if (prismaCode === "P2025") {
      sendError(res, "Record not found.", HTTP_STATUS.NOT_FOUND, "NOT_FOUND");
      return;
    }
  }

  // 4. Unexpected / Unhandled Errors
  const errorObj = err instanceof Error ? err : new Error(String(err));
  logger.error(
    {
      err: errorObj,
      reqId,
      url: req.originalUrl,
      method: req.method,
    },
    "Unhandled exception caught by central error handler"
  );

  const safeMessage =
    env.NODE_ENV === "production"
      ? "An unexpected internal server error occurred."
      : errorObj.message;

  sendError(
    res,
    safeMessage,
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
    "INTERNAL_SERVER_ERROR"
  );
}
