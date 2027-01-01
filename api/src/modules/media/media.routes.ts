import { Router, type Request, type Response, type NextFunction } from "express";
import { uploadSingle, uploadMultiple, servePublicMedia, servePrivateMedia } from "./media.controller.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";
import { createUploadMiddleware } from "./media.service.js";
import { UPLOAD_PROFILES } from "../../config/upload.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";

export const mediaRouter = Router();

const uploadLimiter = createRateLimiter("upload");

/**
 * Middleware resolving the profile from query parameters and executing the corresponding Multer upload.
 */
function resolveDynamicUpload(fieldName: string, isArray = false) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const profileKey = (req.query["profile"] as string) || "listingImage";
    if (!(profileKey in UPLOAD_PROFILES)) {
      return next(
        new BadRequestError(
          `Invalid upload profile '${profileKey}'. Supported: ${Object.keys(UPLOAD_PROFILES).join(", ")}`
        )
      );
    }

    const uploader = createUploadMiddleware(profileKey as keyof typeof UPLOAD_PROFILES);
    const middleware = isArray
      ? uploader.array(fieldName, UPLOAD_PROFILES[profileKey]!.maxFiles)
      : uploader.single(fieldName);

    middleware(req, res, next);
  };
}

// Single file upload endpoint
mediaRouter.post(
  "/single",
  optionalAuth,
  uploadLimiter,
  resolveDynamicUpload("file", false),
  asyncHandler(uploadSingle)
);

// Multiple files upload endpoint
mediaRouter.post(
  "/multiple",
  optionalAuth,
  uploadLimiter,
  resolveDynamicUpload("files", true),
  asyncHandler(uploadMultiple)
);

// Controlled public media serving endpoint (Express 5 named wildcard)
mediaRouter.get("/public/*key", servePublicMedia);

// Authenticated private document serving endpoint (claim proofs, job resumes)
mediaRouter.get("/private/*key", requireAuth, asyncHandler(servePrivateMedia));
