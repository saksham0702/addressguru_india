import type { Request, Response } from "express";
import { jobService } from "./job.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError, ForbiddenError } from "../../common/errors/app-error.js";
import { assertPublicOrAuthorizedListing } from "../../common/utils/plan-access.js";
import {
  assertOwnerOrAdmin,
  getRequiredUserId,
  hasAdminRole,
  pickField,
  safePositiveInt,
  stripAdminOnlyListingFields,
} from "../../common/utils/listing-auth.js";
import type { CreateJobListingInput, UpdateJobListingInput, JobFilterQuery } from "./job.types.js";

function parseOptionalInt(val: unknown): number | null {
  if (val === null || val === undefined || val === "" || val === "null") return null;
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parseOptionalNum(val: unknown): number | null {
  if (val === null || val === undefined || val === "" || val === "null") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function parseOptionalBool(val: unknown): boolean | null {
  if (val === true || val === "true" || val === 1 || val === "1") return true;
  if (val === false || val === "false" || val === 0 || val === "0") return false;
  return null;
}

function normalizeJobPayload(body: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};

  const categoryId = body["categoryId"] ?? body["category_id"];
  if (categoryId !== undefined) {
    const parsed = parseOptionalInt(categoryId);
    if (parsed !== null) result["categoryId"] = parsed;
  }

  const subCategoryId = pickField(body, "subCategoryId", "sub_category_id", "subcategory_id");
  if (subCategoryId !== undefined) {
    result["subCategoryId"] = parseOptionalInt(subCategoryId);
  }

  const title = body["title"];
  if (title !== undefined && title !== null) result["title"] = String(title).trim();

  const description = body["description"];
  if (description !== undefined) result["description"] = description !== null ? String(description).trim() : null;

  const sector = body["sector"];
  if (sector !== undefined && sector !== null) result["sector"] = String(sector).trim();

  const jobType = body["jobType"] ?? body["job_type"];
  if (jobType !== undefined && jobType !== null) {
    result["jobType"] = String(jobType).trim().toLowerCase().replace(/\s+/g, "-");
  }

  const workMode = body["workMode"] ?? body["work_mode"];
  if (workMode !== undefined && workMode !== null) result["workMode"] = String(workMode).trim();

  const experienceLevel = body["experienceLevel"] ?? body["experience_level"];
  if (experienceLevel !== undefined && experienceLevel !== null) result["experienceLevel"] = String(experienceLevel).trim();

  const education = body["education"];
  if (education !== undefined) result["education"] = education && String(education).trim() ? String(education).trim() : "any";

  const noOfExperience = body["noOfExperience"] ?? body["no_of_experience"];
  if (noOfExperience !== undefined) result["noOfExperience"] = noOfExperience !== null ? String(noOfExperience).trim() : "";

  const salaryFrom =
    body["salaryFrom"] ?? body["salary_from"] ?? body["salaryMin"] ?? body["salary"]?.from;
  if (salaryFrom !== undefined) {
    result["salaryFrom"] = parseOptionalNum(salaryFrom);
  }

  const salaryTo =
    body["salaryTo"] ?? body["salary_to"] ?? body["salaryMax"] ?? body["salary"]?.to;
  if (salaryTo !== undefined) {
    result["salaryTo"] = parseOptionalNum(salaryTo);
  }

  const salaryCurrency = body["salaryCurrency"] ?? body["salary_currency"] ?? body["salary"]?.currency;
  if (salaryCurrency !== undefined && salaryCurrency !== null) result["salaryCurrency"] = String(salaryCurrency).trim();

  const salaryPeriod = body["salaryPeriod"] ?? body["salary_period"] ?? body["salary"]?.period;
  if (salaryPeriod !== undefined) {
    const cleanPeriod = salaryPeriod && String(salaryPeriod).trim() ? String(salaryPeriod).trim().toLowerCase() : "monthly";
    result["salaryPeriod"] = cleanPeriod;
  }

  const isSalaryNegotiable = body["isSalaryNegotiable"] ?? body["salary"]?.isNegotiable;
  if (isSalaryNegotiable !== undefined) {
    const b = parseOptionalBool(isSalaryNegotiable);
    if (b !== null) result["isSalaryNegotiable"] = b;
  }

  const isSalaryHidden = body["isSalaryHidden"] ?? body["salary"]?.isHidden;
  if (isSalaryHidden !== undefined) {
    const b = parseOptionalBool(isSalaryHidden);
    if (b !== null) result["isSalaryHidden"] = b;
  }

  const cityId = body["cityId"] ?? body["city_id"] ?? body["location"]?.city?._id;
  if (cityId !== undefined) result["cityId"] = parseOptionalInt(cityId);

  const area = body["area"] ?? body["locality"] ?? body["location"]?.area;
  if (area !== undefined) result["area"] = area && String(area).trim() ? String(area).trim() : null;

  const address = body["address"] ?? body["location"]?.address;
  if (address !== undefined) result["address"] = address;

  const pincode = body["pincode"] ?? body["pinCode"] ?? body["pin_code"] ?? body["postalCode"];
  if (pincode !== undefined) {
    result["pincode"] = pincode !== null && String(pincode).trim() ? String(pincode).trim() : null;
  }

  const isRemote = body["isRemote"] ?? body["location"]?.isRemote;
  if (isRemote !== undefined) {
    const b = parseOptionalBool(isRemote);
    if (b !== null) result["isRemote"] = b;
  }

  const localities = body["localities"];
  if (localities !== undefined) {
    result["localities"] = Array.isArray(localities) ? localities : [];
  } else if (body["locality"] !== undefined) {
    const loc = String(body["locality"] || "").trim();
    result["localities"] = loc ? [loc] : [];
  }

  const gender = body["gender"];
  if (gender !== undefined) result["gender"] = gender && String(gender).trim() ? String(gender).trim() : "any";

  const ageRangeFrom = body["ageRangeFrom"] ?? body["age_range_from"];
  if (ageRangeFrom !== undefined) {
    result["ageRangeFrom"] = parseOptionalInt(ageRangeFrom);
  }

  const ageRangeTo = body["ageRangeTo"] ?? body["age_range_to"];
  if (ageRangeTo !== undefined) {
    result["ageRangeTo"] = parseOptionalInt(ageRangeTo);
  }

  const contactPersonName = body["contactPersonName"] ?? body["contactName"] ?? body["name"];
  if (contactPersonName !== undefined) result["contactPersonName"] = contactPersonName;

  const countryCode = body["countryCode"] ?? body["country_code"];
  if (countryCode !== undefined) result["countryCode"] = countryCode;

  const phoneVal = body["phone"] ?? body["mobileNumber"] ?? body["mobile_number"];
  if (phoneVal !== undefined) {
    result["phone"] = phoneVal;
    result["mobileNumber"] = phoneVal;
  }

  const altCountryCode = pickField(body, "altCountryCode", "alt_country_code");
  if (altCountryCode !== undefined) result["altCountryCode"] = altCountryCode;

  const alternateMobileNumber = pickField(body, "alternateMobileNumber", "second_mobile_number");
  if (alternateMobileNumber !== undefined) result["alternateMobileNumber"] = alternateMobileNumber;

  const email = body["email"];
  if (email !== undefined) result["email"] = email;

  const whatsapp = body["whatsapp"];
  if (whatsapp !== undefined) result["whatsapp"] = whatsapp;

  const companyName = body["companyName"] ?? body["company_name"] ?? body["company"]?.name;
  if (companyName !== undefined) result["companyName"] = companyName;

  const companyLogo = body["companyLogo"] ?? body["company_logo"] ?? body["company"]?.logo;
  if (companyLogo !== undefined) result["companyLogo"] = companyLogo && String(companyLogo).trim() ? String(companyLogo).trim() : null;

  const hasWebsite = body["hasWebsite"] ?? body["has_website"];
  const hasWebsiteBool = parseOptionalBool(hasWebsite);
  const companyWebsite = body["companyWebsite"] ?? body["company_website"] ?? body["company"]?.website;
  if (hasWebsiteBool === false) {
    result["companyWebsite"] = null;
    result["website"] = null;
  } else if (companyWebsite !== undefined) {
    const cleanSite = companyWebsite && String(companyWebsite).trim() ? String(companyWebsite).trim() : null;
    result["companyWebsite"] = cleanSite;
    result["website"] = cleanSite;
  }

  const companyDescription = body["companyDescription"] ?? body["company"]?.description;
  if (companyDescription !== undefined) result["companyDescription"] = companyDescription;

  const requirements = body["requirements"];
  if (requirements !== undefined) result["requirements"] = Array.isArray(requirements) ? requirements : [];

  const responsibilities = body["responsibilities"];
  if (responsibilities !== undefined) result["responsibilities"] = Array.isArray(responsibilities) ? responsibilities : [];

  const benefits = body["benefits"];
  if (benefits !== undefined) result["benefits"] = Array.isArray(benefits) ? benefits : [];

  const skills = body["skills"];
  if (skills !== undefined) result["skills"] = Array.isArray(skills) ? skills : [];

  const language = body["language"] ?? body["languages"];
  if (language !== undefined) result["language"] = Array.isArray(language) ? language : [];

  const images = body["images"];
  if (images !== undefined) result["images"] = Array.isArray(images) ? images : [];

  const planId = pickField(body, "planId", "plan_id");
  if (planId !== undefined) result["planId"] = parseOptionalInt(planId);

  const totalPositions = pickField(body, "totalPositions", "total_positions");
  if (totalPositions !== undefined) {
    result["totalPositions"] = parseOptionalInt(totalPositions) ?? 1;
  }

  const applicationDeadline = pickField(body, "applicationDeadline", "application_deadline");
  if (applicationDeadline !== undefined) {
    if (!applicationDeadline) {
      result["applicationDeadline"] = null;
    } else {
      const parsedDate = new Date(String(applicationDeadline));
      result["applicationDeadline"] = Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
    }
  }

  const seo = body["seo"];
  if (seo !== undefined) result["seo"] = seo;

  const stepCompleted = body["stepCompleted"] ?? body["step_completed"];
  if (stepCompleted !== undefined) {
    const sc = parseOptionalInt(stepCompleted);
    if (sc !== null) result["stepCompleted"] = sc;
  }

  if (body["isPublished"] !== undefined) {
    const b = parseOptionalBool(body["isPublished"]);
    if (b !== null) result["isPublished"] = b;
  }
  if (body["isVerified"] !== undefined) {
    const b = parseOptionalBool(body["isVerified"]);
    if (b !== null) result["isVerified"] = b;
  }

  return result;
}

export async function listJobs(req: Request, res: Response): Promise<void> {
  const isAdminOrMod = hasAdminRole(req);
  const rawStatus = req.query["status"]
    ? String(req.query["status"]).toUpperCase()
    : undefined;
  const requestedStatus = rawStatus && rawStatus !== "ALL" ? rawStatus : undefined;
  const query: JobFilterQuery = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 20,
    categoryId: req.query["category_id"] ? Number(req.query["category_id"]) : undefined,
    subCategoryId: req.query["sub_category_id"] ? Number(req.query["sub_category_id"]) : undefined,
    cityId: req.query["city_id"] ? Number(req.query["city_id"]) : undefined,
    categorySlug: (req.query["category"] ?? req.query["categorySlug"]) as string | undefined,
    citySlug: (req.query["city"] ?? req.query["citySlug"]) as string | undefined,
    sector: req.query["sector"] as string | undefined,
    jobType: (req.query["jobType"] ?? req.query["job_type"]) as string | undefined,
    workMode: (req.query["workMode"] ?? req.query["work_mode"]) as string | undefined,
    salaryPeriod: (req.query["salaryPeriod"] ?? req.query["salary_period"]) as string | undefined,
    experienceLevel: req.query["experience_level"] as string | undefined,
    isRemote: req.query["is_remote"] !== undefined ? req.query["is_remote"] === "true" : undefined,
    isFeatured: req.query["is_featured"] !== undefined ? req.query["is_featured"] === "true" : undefined,
    isUrgent: req.query["is_urgent"] !== undefined ? req.query["is_urgent"] === "true" : undefined,
    status: requestedStatus || (isAdminOrMod ? undefined : "APPROVED"),
    isPublished:
      (req.query["isPublished"] ?? req.query["is_published"]) !== undefined
        ? String(req.query["isPublished"] ?? req.query["is_published"]) === "true"
        : isAdminOrMod
          ? undefined
          : true,
    search: req.query["search"] as string | undefined,
    includeStatusCounts:
      String(req.query["includeStatusCounts"] ?? "") === "true" || isAdminOrMod,
    requireMedia: !isAdminOrMod,
    isAdminQuery: isAdminOrMod,
  } as any;

  const data = await jobService.listJobs(query);
  sendSuccess(res, data, "Jobs fetched successfully");
}

export async function listAdminJobs(req: Request, res: Response): Promise<void> {
  const rawStatus = req.query["status"] ? String(req.query["status"]).toUpperCase() : undefined;
  const requestedStatus = rawStatus && rawStatus !== "ALL" ? rawStatus : undefined;
  const rawViewType = String(req.query["viewType"] ?? "all").toLowerCase();
  const rawDate = String(req.query["dateFilter"] ?? req.query["date"] ?? "").toLowerCase();
  const query: JobFilterQuery = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 20,
    status: requestedStatus,
    search: req.query["search"] as string | undefined,
    jobType: (req.query["jobType"] ?? req.query["job_type"]) as string | undefined,
    salaryPeriod: (req.query["salaryPeriod"] ?? req.query["salary_period"]) as string | undefined,
    viewType: ["all", "completed", "incomplete", "deleted"].includes(rawViewType) ? rawViewType : "all",
    dateFilter: rawDate === "today" ? "today" : undefined,
    includeStatusCounts: true,
    isAdminQuery: true,
  } as any;

  const data = await jobService.listJobs(query);
  sendSuccess(res, data, "Admin job listings fetched successfully");
}

export async function getJobMeta(_req: Request, res: Response): Promise<void> {
  const { prisma } = await import("../../lib/prisma.js");
  const [jobTypes, jobPeriods] = await Promise.all([
    prisma.jobTypeOption.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.jobPeriodOption.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  sendSuccess(res, { jobTypes, jobPeriods }, "Job meta options fetched successfully");
}

export async function getMyJobs(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const page = safePositiveInt(req.query["page"]) ?? 1;
  const limit = safePositiveInt(req.query["limit"]) ?? 20;

  const data = await jobService.getUserJobs(userId, page, limit);
  sendSuccess(res, data, "User job listings fetched successfully");
}

export async function getJobBySlug(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const data = await jobService.getJob(slug);
  assertPublicOrAuthorizedListing(data, req, `Job listing '${slug}' not found`, {
    requireMedia: true,
  });
  sendSuccess(res, data, "Job listing fetched successfully");
}

function assertValidSalaryRange(payload: Record<string, any>) {
  const from = payload["salaryFrom"];
  const to = payload["salaryTo"];
  if (from !== undefined && from !== null && (!Number.isFinite(from) || from < 0 || from > 100_000_000)) {
    throw new BadRequestError("Minimum salary must be between 0 and 100,000,000");
  }
  if (to !== undefined && to !== null && (!Number.isFinite(to) || to < 0 || to > 100_000_000)) {
    throw new BadRequestError("Maximum salary must be between 0 and 100,000,000");
  }
  if (from !== undefined && from !== null && to !== undefined && to !== null && to < from) {
    throw new BadRequestError("Maximum salary must be greater than or equal to minimum salary");
  }
}

export async function createJobListing(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const payload = stripAdminOnlyListingFields(normalizeJobPayload(req.body), req);
  assertValidSalaryRange(payload);

  if (!payload["categoryId"] || !payload["title"] || !payload["sector"] || !payload["jobType"] || !payload["experienceLevel"]) {
    throw new BadRequestError("categoryId, title, sector, jobType, and experienceLevel are required");
  }

  const listing = await jobService.createJob({
    ...payload,
    createdById: userId,
  } as CreateJobListingInput);

  sendSuccess(res, listing, "Job listing created successfully", 201);
}

export async function updateJobListing(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await jobService.getJob(slug);
  assertOwnerOrAdmin(existing, req, "edit this job listing");
  const payload = stripAdminOnlyListingFields(normalizeJobPayload(req.body), req);
  assertValidSalaryRange(payload);

  const listing = await jobService.updateJob(existing.id, payload as UpdateJobListingInput);
  sendSuccess(res, listing, "Job listing updated successfully");
}

export async function updateJobStep(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await jobService.getJob(slug);
  assertOwnerOrAdmin(existing, req, "edit this job listing");
  const step = Number(req.params["step"]);
  const payload = stripAdminOnlyListingFields(normalizeJobPayload(req.body), req);
  assertValidSalaryRange(payload);

  const listing = await jobService.updateJobStep(existing.id, step, payload as UpdateJobListingInput);
  sendSuccess(res, listing, `Step ${step} saved successfully`);
}

export async function updateJobStatus(req: Request, res: Response): Promise<void> {
  const id = req.params["id"] as string;
  const adminId = req.user?.id;
  const rawStatus = String(req.body.status).toUpperCase();
  const status = (rawStatus === "UNAPPROVED" ? "PENDING" : rawStatus) as "APPROVED" | "REJECTED" | "PENDING";
  const { rejectionReason } = req.body;

  const listing = await jobService.updateJobStatus(id, status, adminId, rejectionReason);
  sendSuccess(res, listing, `Job status updated to ${status}`);
}

export async function publishJob(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await jobService.getJob(slug);
  assertOwnerOrAdmin(existing, req, "publish this job listing");
  if (!hasAdminRole(req) && existing.status !== "APPROVED") {
    throw new ForbiddenError("Only approved job listings can be published.");
  }
  const listing = await jobService.publishJob(existing.id);
  sendSuccess(res, listing, "Job listing published successfully");
}

export async function unpublishJob(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await jobService.getJob(slug);
  assertOwnerOrAdmin(existing, req, "unpublish this job listing");
  const listing = await jobService.unpublishJob(existing.id);
  sendSuccess(res, listing, "Job listing unpublished successfully");
}

export async function deleteJob(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await jobService.getJob(slug);
  assertOwnerOrAdmin(existing, req, "delete this job listing");
  await jobService.deleteJob(existing.id);
  sendSuccess(res, { deleted: true }, "Job listing deleted successfully");
}

export async function applyJob(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const applicantId = req.user?.id ? Number(req.user.id) : null;

  const { fullName, email, phone, whatsapp, coverLetter, expectedSalary, availableFrom, currentJobTitle, currentCompany, totalExperience, portfolioUrl, linkedinUrl, githubUrl, resumeUrl, resumeOriginalName } = req.body;

  if (!fullName || !email) {
    throw new BadRequestError("fullName and email are required to apply");
  }

  const application = await jobService.applyToJob(slug, {
    applicantId,
    fullName,
    email,
    phone,
    whatsapp,
    coverLetter,
    expectedSalary: expectedSalary ? Number(expectedSalary) : null,
    availableFrom: availableFrom ? new Date(availableFrom) : null,
    currentJobTitle,
    currentCompany,
    totalExperience: totalExperience !== undefined && totalExperience !== "" && totalExperience !== null ? Number(totalExperience) : null,
    portfolioUrl,
    linkedinUrl,
    githubUrl,
    resumeUrl,
    resumeOriginalName,
    ipAddress: req.ip ?? null,
    userAgent: (req.headers["user-agent"] as string) ?? null,
  });

  sendSuccess(res, application, "Application submitted successfully", 201);
}

export async function getJobApplications(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const existing = await jobService.getJob(slug);
  assertOwnerOrAdmin(existing, req, "view applications for this job");
  const page = safePositiveInt(req.query["page"]) ?? 1;
  const limit = safePositiveInt(req.query["limit"]) ?? 20;
  const status = req.query["status"] as string | undefined;
  const search = req.query["search"] as string | undefined;

  const data = await jobService.getJobApplications(existing.id, page, limit, status, search);
  sendSuccess(res, data, "Job applications fetched successfully");
}

export async function getMyApplications(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const page = safePositiveInt(req.query["page"]) ?? 1;
  const limit = safePositiveInt(req.query["limit"]) ?? 20;

  const data = await jobService.getMyApplications(userId, req.user?.email ?? null, page, limit);
  sendSuccess(res, data, "My applications fetched successfully");
}

export async function listAdminApplications(req: Request, res: Response): Promise<void> {
  const data = await jobService.listAdminApplications({
    page: safePositiveInt(req.query["page"]) ?? 1,
    limit: safePositiveInt(req.query["limit"]) ?? 20,
    status: req.query["status"] as string | undefined,
    search: req.query["search"] as string | undefined,
  });
  sendSuccess(res, data, "Admin job applications fetched successfully");
}

export async function updateJobApplicationStatus(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const appId = Number(req.params["appId"]);
  const existing = await jobService.getJob(slug);
  assertOwnerOrAdmin(existing, req, "update applications for this job");

  const allowed = ["pending", "reviewing", "shortlisted", "interview", "offered", "hired", "rejected", "withdrawn"];
  const status = req.body?.status ? String(req.body.status).toLowerCase() : undefined;
  if (status && !allowed.includes(status)) {
    throw new BadRequestError(`Invalid application status '${status}'`);
  }

  const data = await jobService.updateApplicationStatus(existing.id, appId, {
    status,
    adminNote: req.body?.adminNote,
    isRead: req.body?.isRead,
  });
  sendSuccess(res, data, "Application status updated successfully");
}
