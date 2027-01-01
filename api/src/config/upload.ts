import path from "node:path";
import { env } from "./env.js";

export interface UploadProfile {
  name: string;
  maxFileSizeBytes: number;
  maxFiles: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  isPublic: boolean;
  destinationModule: string;
}

export const UPLOAD_PROFILES: Record<string, UploadProfile> = {
  listingImage: {
    name: "listingImage",
    maxFileSizeBytes: 5 * 1024 * 1024, // 5MB
    maxFiles: 10,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    isPublic: true,
    destinationModule: "listings",
  },
  propertyImage: {
    name: "propertyImage",
    maxFileSizeBytes: 10 * 1024 * 1024, // 10MB
    maxFiles: 20,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    isPublic: true,
    destinationModule: "properties",
  },
  businessImage: {
    name: "businessImage",
    maxFileSizeBytes: 5 * 1024 * 1024, // 5MB
    maxFiles: 8,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    isPublic: true,
    destinationModule: "businesses",
  },
  jobDocument: {
    name: "jobDocument",
    maxFileSizeBytes: 5 * 1024 * 1024, // 5MB
    maxFiles: 2,
    allowedMimeTypes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    allowedExtensions: [".pdf", ".doc", ".docx"],
    isPublic: false, // Private documents (resumes, credentials) MUST NOT be public
    destinationModule: "jobs",
  },
  blogImage: {
    name: "blogImage",
    maxFileSizeBytes: 5 * 1024 * 1024, // 5MB
    maxFiles: 2,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    isPublic: true,
    destinationModule: "blogs",
  },
  userAvatar: {
    name: "userAvatar",
    maxFileSizeBytes: 2 * 1024 * 1024, // 2MB
    maxFiles: 1,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    isPublic: true,
    destinationModule: "users",
  },
  claimProof: {
    name: "claimProof",
    maxFileSizeBytes: 5 * 1024 * 1024, // 5MB
    maxFiles: 1,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".pdf"],
    isPublic: false, // Private identity/ownership proof documents
    destinationModule: "claims",
  },
};

export const uploadConfig = {
  baseUploadDir: path.resolve(process.cwd(), env.UPLOAD_DIR),
  profiles: UPLOAD_PROFILES,
  defaultMaxFileSize: env.MAX_FILE_SIZE_BYTES,
};
