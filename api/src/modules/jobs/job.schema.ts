import { z } from "zod";

export const createJobListingSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  slug: z.string().optional(),
  categoryId: z.number().or(z.string().transform(Number)),
  subCategoryId: z.number().or(z.string().transform(Number)).optional().nullable(),
  description: z.string().optional().nullable(),
  requirements: z.array(z.string()).optional(),
  responsibilities: z.array(z.string()).optional(),
  benefits: z.array(z.string()).optional(),
  skills: z.array(z.string()).optional(),
  sector: z.string().min(1, "Sector is required"),
  jobType: z.string().min(1, "Job type is required"),
  workMode: z.string().optional(),
  experienceLevel: z.string().min(1, "Experience level is required"),
  education: z.string().optional(),
  noOfExperience: z.string().optional().nullable(),
  salaryFrom: z.number().or(z.string().transform(Number)).optional().nullable(),
  salaryTo: z.number().or(z.string().transform(Number)).optional().nullable(),
  salaryCurrency: z.string().optional(),
  salaryPeriod: z.string().optional(),
  isSalaryNegotiable: z.boolean().optional(),
  isSalaryHidden: z.boolean().optional(),
  cityId: z.number().or(z.string().transform(Number)).optional().nullable(),
  area: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  isRemote: z.boolean().optional(),
  localities: z.array(z.string()).optional(),
  companyName: z.string().optional().nullable(),
  companyLogo: z.string().optional().nullable(),
  companyWebsite: z
    .string()
    .url("Enter a valid website URL (e.g. https://example.com)")
    .optional()
    .nullable()
    .or(z.literal("")),
  hasWebsite: z.boolean().optional().nullable(),
  companyDescription: z.string().optional().nullable(),
  gender: z.string().optional().nullable(),
  ageRangeFrom: z.number().or(z.string().transform(Number)).optional().nullable(),
  ageRangeTo: z.number().or(z.string().transform(Number)).optional().nullable(),
  contactPersonName: z.string().optional().nullable(),
  countryCode: z.string().optional().nullable(),
  mobileNumber: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  altCountryCode: z.string().optional().nullable(),
  alternateMobileNumber: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  locality: z.string().optional().nullable(),
  planId: z.number().or(z.string().transform(Number)).optional().nullable(),
  stepCompleted: z.number().optional(),
  totalPositions: z.number().or(z.string().transform(Number)).optional(),
  applicationDeadline: z.string().or(z.date()).optional().nullable(),
  seo: z.any().optional(),
}).passthrough();

export const updateJobStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "unapproved", "pending", "APPROVED", "REJECTED", "PENDING"]),
  rejectionReason: z.string().optional(),
});

export const applyJobSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  coverLetter: z.string().optional(),
  expectedSalary: z.number().or(z.string().transform(Number)).optional(),
  availableFrom: z.string().or(z.date()).optional(),
  currentJobTitle: z.string().optional(),
  currentCompany: z.string().optional(),
  totalExperience: z.number().or(z.string().transform(Number)).optional(),
  portfolioUrl: z.string().url().optional().or(z.literal("")),
  linkedinUrl: z.string().url().optional().or(z.literal("")),
  githubUrl: z.string().url().optional().or(z.literal("")),
  resumeUrl: z.string().optional(),
  resumeOriginalName: z.string().optional(),
});

export const jobSlugParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
});
