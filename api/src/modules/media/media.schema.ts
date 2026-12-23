import { z } from "zod";
import { UPLOAD_PROFILES } from "../../config/upload.js";

const supportedProfiles = Object.keys(UPLOAD_PROFILES);

export const uploadMediaQuerySchema = z.object({
  profile: z.string().refine((val) => supportedProfiles.includes(val), {
    message: `Invalid upload profile. Supported: ${supportedProfiles.join(", ")}`,
  }),
});
