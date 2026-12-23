import path from "node:path";
import crypto from "node:crypto";

/**
 * Sanitizes a client-provided title or name for use as a filename component.
 * Removes directory traversal sequences, invalid path characters, null bytes,
 * and restricts maximum length.
 */
export function sanitizeFileName(name: string, maxLength = 60): string {
  // Strip path traversal and directory separators
  const base = path.basename(name);
  const cleaned = base
    .replace(/[\x00-\x1f\x80-\x9f]/g, "") // Remove control characters
    .replace(/[<>:"/\\|?*#%&{}\\$!'@`+=]/g, "-") // Replace special/reserved characters
    .replace(/\s+/g, "-") // Replace whitespace with hyphen
    .replace(/-+/g, "-") // Deduplicate hyphens
    .replace(/^-|-$/g, "") // Trim leading/trailing hyphens
    .toLowerCase();

  return cleaned.slice(0, maxLength);
}

/**
 * Generates a cryptographically random filename with an optional sanitized prefix
 * and an approved extension.
 */
export function generateSecureFileName(extension: string, prefix = ""): string {
  const ext = extension.startsWith(".") ? extension : `.${extension}`;
  const randomSuffix = crypto.randomBytes(16).toString("hex");
  const cleanPrefix = prefix ? `${sanitizeFileName(prefix)}-` : "";
  return `${cleanPrefix}${randomSuffix}${ext.toLowerCase()}`;
}

/**
 * Returns date segments [YYYY, MM, DD] based on server time.
 */
export function getDateFolderSegments(date = new Date()): {
  year: string;
  month: string;
  day: string;
} {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return { year, month, day };
}

/**
 * Verifies that candidatePath is strictly contained inside basePath,
 * preventing directory traversal attacks.
 */
export function isSafeSubPath(basePath: string, candidatePath: string): boolean {
  const resolvedBase = path.resolve(basePath);
  const resolvedCandidate = path.resolve(candidatePath);

  // Equal or starts with base + separator
  if (resolvedBase === resolvedCandidate) {
    return true;
  }
  return resolvedCandidate.startsWith(resolvedBase + path.sep);
}
