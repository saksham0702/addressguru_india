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
