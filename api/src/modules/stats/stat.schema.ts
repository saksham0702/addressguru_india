import { z } from "zod";

export const PUBLIC_STAT_EVENTS = [
  "view",
  "call",
  "website_visit",
  "whatsapp",
  "impression",
  "click",
  "application_click",
] as const;

export const recordStatSchema = z.object({
  eventType: z.enum(PUBLIC_STAT_EVENTS),
});

export const statParamsSchema = z.object({
  type: z.string().min(1, "Listing type is required"),
  slug: z.string().min(1, "Listing slug is required"),
});
