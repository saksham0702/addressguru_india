import path from "node:path";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import type { Request } from "express";
import multer, { type StorageEngine } from "multer";
import { uploadConfig, type UploadProfile, UPLOAD_PROFILES } from "../../config/upload.js";
import {
  getDateFolderSegments,
  generateSecureFileName,
  isSafeSubPath,
  sanitizeFileName,
} from "../../common/utils/path.js";
import { BadRequestError, NotFoundError } from "../../common/errors/app-error.js";
import type { StorageAdapter, StoredMediaFile } from "./media.types.js";
import { logger } from "../../lib/logger.js";

/**
 * Local disk storage adapter adhering to the StorageAdapter contract.
 * Organizes files into: uploads/<module>/<year>/<month>/<day>/<secure-filename>
 */
export class LocalDiskStorageAdapter implements StorageAdapter {
  private readonly baseDir: string;

  constructor(baseDir = uploadConfig.baseUploadDir) {
    this.baseDir = baseDir;
    // Ensure base upload directory exists
    if (!fsSync.existsSync(this.baseDir)) {
      fsSync.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  async save(
    buffer: Buffer,
    module: string,
    extension: string,
    prefix?: string
  ): Promise<{ key: string; absolutePath: string }> {
    const { year, month, day } = getDateFolderSegments();
    const relativeDir = path.join(sanitizeFileName(module), year, month, day);
    const targetDir = path.join(this.baseDir, relativeDir);

    if (!isSafeSubPath(this.baseDir, targetDir)) {
      throw new BadRequestError("Invalid destination path detected");
    }

    await fs.mkdir(targetDir, { recursive: true });

    const filename = generateSecureFileName(extension, prefix);
    const absolutePath = path.join(targetDir, filename);
    const key = path.join(relativeDir, filename).replace(/\\/g, "/");

    await fs.writeFile(absolutePath, buffer);
    return { key, absolutePath };
  }

  async delete(key: string): Promise<boolean> {
    try {
      const absolutePath = this.resolveAbsolutePath(key);
      await fs.unlink(absolutePath);
      return true;
    } catch (err: unknown) {
      logger.warn({ key, err }, "Failed to delete local media file or file does not exist");
      return false;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const absolutePath = this.resolveAbsolutePath(key);
      await fs.access(absolutePath);
      return true;
    } catch {
      return false;
    }
  }

  resolveAbsolutePath(key: string): string {
    const sanitizedKey = key.replace(/\.\./g, "").replace(/^\/+/, "");
    const absolute = path.resolve(this.baseDir, sanitizedKey);

    if (!isSafeSubPath(this.baseDir, absolute)) {
      throw new BadRequestError("Path traversal detected in media key");
    }

    return absolute;
  }
}

export const storageAdapter: StorageAdapter = new LocalDiskStorageAdapter();

/**
 * Creates dynamic Multer disk storage for a specific profile.
 */
function createMulterStorage(profile: UploadProfile): StorageEngine {
  return multer.diskStorage({
    destination: (_req: Request, _file: Express.Multer.File, cb) => {
      const { year, month, day } = getDateFolderSegments();
      const targetDir = path.join(
        uploadConfig.baseUploadDir,
        sanitizeFileName(profile.destinationModule),
        year,
        month,
        day
      );

      fs.mkdir(targetDir, { recursive: true })
        .then(() => cb(null, targetDir))
        .catch((err) => cb(err, targetDir));
    },
    filename: (_req: Request, file: Express.Multer.File, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const originalBase = path.basename(file.originalname, ext);
      const safePrefix = sanitizeFileName(originalBase, 20);
      const generatedName = generateSecureFileName(ext, safePrefix);
      cb(null, generatedName);
    },
  });
}

/**
 * Creates a Multer upload middleware bound to an explicit UploadProfile.
 */
export function createUploadMiddleware(profileKey: keyof typeof UPLOAD_PROFILES) {
  const profile = UPLOAD_PROFILES[profileKey];
  if (!profile) {
    throw new Error(`Upload profile '${String(profileKey)}' is not configured`);
  }

  return multer({
    storage: createMulterStorage(profile),
    limits: {
      fileSize: profile.maxFileSizeBytes,
      files: profile.maxFiles,
    },
    fileFilter: (_req: Request, file: Express.Multer.File, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();

      // Check extension whitelist
      if (!profile.allowedExtensions.includes(ext)) {
        return cb(
          new BadRequestError(
            `Invalid file extension '${ext}'. Allowed: ${profile.allowedExtensions.join(", ")}`
          )
        );
      }

      // Check MIME type whitelist
      if (!profile.allowedMimeTypes.includes(file.mimetype)) {
        return cb(
          new BadRequestError(
            `Invalid MIME type '${file.mimetype}'. Allowed: ${profile.allowedMimeTypes.join(", ")}`
          )
        );
      }

      cb(null, true);
    },
  });
}

/**
 * Converts an uploaded Multer file into our StoredMediaFile model with relative keys.
 */
export function formatUploadedFile(
  file: Express.Multer.File,
  profile: UploadProfile
): StoredMediaFile {
  const relativePath = path
    .relative(uploadConfig.baseUploadDir, file.path)
    .replace(/\\/g, "/");

  return {
    key: relativePath,
    originalName: file.originalname,
    sanitizedName: file.filename,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    isPublic: profile.isPublic,
    module: profile.destinationModule,
    url: profile.isPublic ? `/api/v1/media/public/${relativePath}` : "",
  };
}

/**
 * Deletes uploaded files from disk if an error occurs during downstream processing.
 */
export async function cleanupFailedUploads(files?: Express.Multer.File[] | Express.Multer.File): Promise<void> {
  if (!files) return;
  const list = Array.isArray(files) ? files : [files];
  for (const f of list) {
    try {
      if (f.path && fsSync.existsSync(f.path)) {
        await fs.unlink(f.path);
      }
    } catch (err) {
      logger.warn({ path: f.path, err }, "Failed to clean up uploaded file after failure");
    }
  }
}
