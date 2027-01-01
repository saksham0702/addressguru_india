import path from "node:path";
import fsSync from "node:fs";
import type { Request, Response } from "express";
import { UPLOAD_PROFILES, uploadConfig } from "../../config/upload.js";
import {
  formatUploadedFile,
  cleanupFailedUploads,
  storageAdapter,
} from "./media.service.js";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../common/errors/app-error.js";
import { sendSuccess } from "../../common/utils/response.js";
import { isSafeSubPath } from "../../common/utils/path.js";
import { hasAdminRole } from "../../common/utils/listing-auth.js";
import { prisma } from "../../lib/prisma.js";

/**
 * Handles single file upload according to the chosen upload profile.
 */
export async function uploadSingle(req: Request, res: Response): Promise<void> {
  const profileKey = req.query["profile"] as string;
  const profile = UPLOAD_PROFILES[profileKey];

  if (!profile) {
    if (req.file) await cleanupFailedUploads(req.file);
    throw new BadRequestError(`Invalid or missing profile: '${profileKey}'`);
  }

  if (!req.file) {
    throw new BadRequestError("No file provided in the upload request");
  }

  const stored = formatUploadedFile(req.file, profile);
  sendSuccess(res, stored, "File uploaded successfully", 201);
}

/**
 * Handles multiple file uploads according to the chosen upload profile.
 */
export async function uploadMultiple(req: Request, res: Response): Promise<void> {
  const profileKey = req.query["profile"] as string;
  const profile = UPLOAD_PROFILES[profileKey];

  if (!profile) {
    if (req.files) await cleanupFailedUploads(req.files as Express.Multer.File[]);
    throw new BadRequestError(`Invalid or missing profile: '${profileKey}'`);
  }

  const files = req.files as Express.Multer.File[] | undefined;
  if (!files || files.length === 0) {
    throw new BadRequestError("No files provided in the upload request");
  }

  const stored = files.map((file) => formatUploadedFile(file, profile));
  sendSuccess(res, stored, `${stored.length} files uploaded successfully`, 201);
}

/**
 * Controlled public media serving endpoint.
 * Serves only files from public upload profiles (e.g. listings, blogs, properties).
 * Explicitly rejects private documents (e.g. resumes/jobs) and path traversal attempts.
 */
export function servePublicMedia(req: Request, res: Response): void {
  // Extract key after /api/v1/media/public/
  const rawParam = req.params["key"] ?? req.params[0];
  const requestedKey = Array.isArray(rawParam) ? rawParam.join("/") : String(rawParam || "");

  if (!requestedKey || requestedKey.trim().length === 0) {
    throw new BadRequestError("Media file key is required");
  }

  // Prevent path traversal
  const resolvedPath = path.resolve(uploadConfig.baseUploadDir, requestedKey);
  if (!isSafeSubPath(uploadConfig.baseUploadDir, resolvedPath)) {
    throw new ForbiddenError("Access to the requested path is forbidden");
  }

  // Determine top-level module folder from the key
  const normalizedKey = requestedKey.replace(/\\/g, "/").replace(/^\/+/, "");
  const moduleSegment = normalizedKey.split("/")[0] ?? "";

  // Check if this module is private (e.g., job documents, claim proofs)
  if (moduleSegment === "jobs" || moduleSegment === "claims") {
    throw new ForbiddenError("Access to private media documents is restricted");
  }

  if (!fsSync.existsSync(resolvedPath)) {
    throw new NotFoundError("Requested media file does not exist");
  }

  // Set long-lived cache headers for static public media
  res.setHeader("Cache-Control", "public, max-age=86400, immutable");
  res.sendFile(resolvedPath);
}

/**
 * Authenticated private document serving endpoint for claim proofs and job resumes.
 * Only ADMIN/MODERATOR, the owning listing owner, or the submitting user may download.
 */
export async function servePrivateMedia(req: Request, res: Response): Promise<void> {
  const rawParam = req.params["key"] ?? req.params[0];
  const requestedKey = Array.isArray(rawParam) ? rawParam.join("/") : String(rawParam || "");
  const normalizedKey = requestedKey.replace(/\\/g, "/").replace(/^\/+/, "");

  if (!normalizedKey) {
    throw new BadRequestError("Private media file key is required");
  }

  const resolvedPath = path.resolve(uploadConfig.baseUploadDir, normalizedKey);
  if (!isSafeSubPath(uploadConfig.baseUploadDir, resolvedPath)) {
    throw new ForbiddenError("Access to the requested path is forbidden");
  }

  const moduleSegment = normalizedKey.split("/")[0] ?? "";
  if (moduleSegment !== "claims" && moduleSegment !== "jobs") {
    throw new ForbiddenError("Invalid private media scope");
  }

  const isAdmin = hasAdminRole(req);
  const uid = Number(req.user?.id || 0);

  if (!isAdmin) {
    if (moduleSegment === "claims") {
      const claim = await prisma.listingClaim.findFirst({
        where: {
          isDeleted: false,
          claimedById: uid,
          idProofImage: { contains: normalizedKey },
        },
        select: { id: true },
      });
      if (!claim) {
        throw new ForbiddenError("You are not authorized to access this claim proof document");
      }
    } else if (moduleSegment === "jobs") {
      const app = await prisma.jobApplication.findFirst({
        where: {
          isDeleted: false,
          resumeUrl: { contains: normalizedKey },
        },
        include: { job: { select: { createdById: true } } },
      });
      const isApplicant = app && app.applicantId && Number(app.applicantId) === uid;
      const isJobOwner = app && app.job?.createdById && Number(app.job.createdById) === uid;
      if (!isApplicant && !isJobOwner) {
        throw new ForbiddenError("You are not authorized to access this resume document");
      }
    }
  }

  if (!fsSync.existsSync(resolvedPath)) {
    throw new NotFoundError("Requested private document does not exist");
  }

  res.setHeader("Cache-Control", "private, max-age=300");
  res.sendFile(resolvedPath);
}
