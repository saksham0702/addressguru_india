import { z } from "zod";

export const recordStatSchema = z.object({
  eventType: z.enum([
    "view",
    "call",
    "website_visit",
    "lead",
    "review",
    "whatsapp",
    "impression",
    "click",
    "application_click",
  ]),
});

export const statParamsSchema = z.object({
  type: z.string().min(1, "Listing type is required"),
  slug: z.string().min(1, "Listing slug is required"),
});
