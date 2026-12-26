export const isValidEmail = (email?: string): boolean => {
  if (!email || typeof email !== "string") return false;
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim());
};

export const isValidHttpUrl = (raw?: string): boolean => {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.includes(".")
    );
  } catch {
    return false;
  }
};

import {
  getPhoneLengthRules,
  cleanAndFormatPhone,
  type PhoneLengthRule,
} from "@/utils/phone";

export type PhoneRules = PhoneLengthRule;

export const getPhoneRules = getPhoneLengthRules;
export { cleanAndFormatPhone };

export const resolveHasWebsite = (
  explicitValue?: boolean | string | null,
  websiteLink?: string | null
): boolean => {
  if (typeof explicitValue === "boolean") return explicitValue;
  if (explicitValue === "true") return true;
  if (explicitValue === "false") return false;
  return Boolean(websiteLink && websiteLink.trim().length > 0);
};

export const validateDescriptionContent = (text?: string): string | null => {
  if (!text || typeof text !== "string") return null;

  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;
  const linkRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.(com|net|org|in|co\.in|ae|info|biz|co|io|edu|online|store|app|dev)(\/[^\s]*)?)/i;
  const phoneRegex = /(?:(?:\+?\d{1,4}[\s.\-\(\)]*)?\d[\s.\-\(\)]*){8,}/;

  if (emailRegex.test(text)) {
    return "Email addresses are not allowed in description";
  }
  if (linkRegex.test(text)) {
    return "Links, URLs, or websites are not allowed in description";
  }
  if (phoneRegex.test(text)) {
    return "Phone or mobile numbers are not allowed in description";
  }

  return null;
};
