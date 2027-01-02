import { z } from "zod";

const emptyToNull = (v: unknown) =>
  v === "" || v === "null" || v === "undefined" ? null : v;

const safeNullableInt = z.preprocess(
  emptyToNull,
  z.coerce.number().int().positive().nullable().optional()
);

const safeNullableNum = z.preprocess(
  emptyToNull,
  z.coerce.number().finite().nullable().optional()
);

const safeOptionalBool = z.preprocess(
  (v) => (v === "true" ? true : v === "false" ? false : v === "" || v === "null" ? undefined : v),
  z.boolean().optional().nullable()
);

const safeNullableUrl = z.preprocess(
  (v) => {
    if (v === "" || v === "null" || v === "undefined" || v === null || v === undefined) return null;
    const s = String(v).trim();
    if (!s) return null;
    if (/^www\./i.test(s)) return `https://${s}`;
    return s;
  },
  z.string().max(500).nullable().optional()
);

export const createJobListingSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  slug: z.string().optional(),
  categoryId: z.preprocess(emptyToNull, z.coerce.number().int().positive()),
  subCategoryId: safeNullableInt,
  description: z.string().optional().nullable(),
  requirements: z.array(z.string()).optional().nullable(),
  responsibilities: z.array(z.string()).optional().nullable(),
  benefits: z.array(z.string()).optional().nullable(),
  skills: z.array(z.string()).optional().nullable(),
  language: z.array(z.string()).optional().nullable(),
  languages: z.array(z.string()).optional().nullable(),
  images: z.array(z.string()).optional().nullable(),
  sector: z.string().min(1, "Sector is required"),
  jobType: z.string().min(1, "Job type is required"),
  workMode: z.string().optional().nullable(),
  experienceLevel: z.string().min(1, "Experience level is required"),
  education: z.string().optional().nullable(),
  noOfExperience: z.string().optional().nullable(),
  salaryFrom: safeNullableNum,
  salaryTo: safeNullableNum,
  salaryCurrency: z.string().optional().nullable(),
  salaryPeriod: z.string().optional().nullable(),
  isSalaryNegotiable: safeOptionalBool,
  isSalaryHidden: safeOptionalBool,
  cityId: safeNullableInt,
  area: z.string().max(100).optional().nullable(),
  address: z.string().max(80, "Address cannot exceed 80 characters").optional().nullable(),
  pincode: z
    .preprocess(
      (v) => (v === null || v === undefined ? v : String(v).trim()),
      z.union([z.literal(""), z.string().regex(/^\d{6}$/, "PIN code must be a valid 6-digit number")])
    )
    .nullable()
    .optional(),
  isRemote: safeOptionalBool,
  localities: z.array(z.string()).optional().nullable(),
  companyName: z.string().optional().nullable(),
  companyLogo: z.string().optional().nullable(),
  companyWebsite: safeNullableUrl,
  hasWebsite: safeOptionalBool,
  companyDescription: z.string().optional().nullable(),
  gender: z.string().optional().nullable(),
  ageRangeFrom: safeNullableInt,
  ageRangeTo: safeNullableInt,
  contactPersonName: z.string().optional().nullable(),
  countryCode: z.string().optional().nullable(),
  mobileNumber: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  altCountryCode: z.string().optional().nullable(),
  alternateMobileNumber: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  locality: z.string().optional().nullable(),
  planId: safeNullableInt,
  stepCompleted: z.preprocess(emptyToNull, z.coerce.number().int().min(1).max(6).optional()),
  totalPositions: safeNullableInt,
  applicationDeadline: z.string().or(z.date()).optional().nullable(),
  seo: z.any().optional(),
}).passthrough();

export const updateJobListingSchema = createJobListingSchema.partial().extend({
  isPublished: safeOptionalBool,
  isVerified: safeOptionalBool,
});

export const updateJobStepParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
  step: z.string().regex(/^[1-5]$/, "Step must be between 1 and 5"),
});

export const updateJobStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "unapproved", "pending", "APPROVED", "REJECTED", "PENDING", "UNAPPROVED"]),
  rejectionReason: z.string().optional(),
});

export const applyJobSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  coverLetter: z.string().optional(),
  expectedSalary: safeNullableNum,
  availableFrom: z.string().or(z.date()).optional(),
  currentJobTitle: z.string().optional(),
  currentCompany: z.string().optional(),
  totalExperience: safeNullableNum,
  portfolioUrl: z.string().url().optional().or(z.literal("")),
  linkedinUrl: z.string().url().optional().or(z.literal("")),
  githubUrl: z.string().url().optional().or(z.literal("")),
  resumeUrl: z.string().optional(),
  resumeOriginalName: z.string().optional(),
});

export const jobSlugParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
});
