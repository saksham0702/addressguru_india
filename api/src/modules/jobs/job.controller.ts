import type { Request, Response } from "express";
import { jobService } from "./job.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import { assertPublicOrAuthorizedListing } from "../../common/utils/plan-access.js";
import type { CreateJobListingInput, UpdateJobListingInput, JobFilterQuery } from "./job.types.js";

function normalizeJobPayload(body: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};

  const categoryId = body["categoryId"] ?? body["category_id"];
  if (categoryId !== undefined) result["categoryId"] = Number(categoryId);

  const subCategoryId = body["subCategoryId"] ?? body["sub_category_id"] ?? body["subcategory_id"];
  if (subCategoryId !== undefined) {
    result["subCategoryId"] =
      subCategoryId !== null && subCategoryId !== "null" && subCategoryId !== ""
        ? Number(subCategoryId)
        : null;
  }

  const title = body["title"];
  if (title !== undefined) result["title"] = String(title).trim();

  const description = body["description"];
  if (description !== undefined) result["description"] = String(description).trim();

  const sector = body["sector"];
  if (sector !== undefined) result["sector"] = String(sector).trim();

  const jobType = body["jobType"] ?? body["job_type"];
  if (jobType !== undefined) result["jobType"] = String(jobType).trim();

  const workMode = body["workMode"] ?? body["work_mode"];
  if (workMode !== undefined) result["workMode"] = String(workMode).trim();

  const experienceLevel = body["experienceLevel"] ?? body["experience_level"];
  if (experienceLevel !== undefined) result["experienceLevel"] = String(experienceLevel).trim();

  const education = body["education"];
  if (education !== undefined) result["education"] = String(education).trim();

  const noOfExperience = body["noOfExperience"] ?? body["no_of_experience"];
  if (noOfExperience !== undefined) result["noOfExperience"] = String(noOfExperience).trim();

  const salaryFrom =
    body["salaryFrom"] ?? body["salary_from"] ?? body["salaryMin"] ?? body["salary"]?.from;
  if (salaryFrom !== undefined) {
    result["salaryFrom"] = salaryFrom !== null && salaryFrom !== "" ? Number(salaryFrom) : null;
  }

  const salaryTo =
    body["salaryTo"] ?? body["salary_to"] ?? body["salaryMax"] ?? body["salary"]?.to;
  if (salaryTo !== undefined) {
    result["salaryTo"] = salaryTo !== null && salaryTo !== "" ? Number(salaryTo) : null;
  }

  const salaryCurrency = body["salaryCurrency"] ?? body["salary_currency"] ?? body["salary"]?.currency;
  if (salaryCurrency !== undefined) result["salaryCurrency"] = String(salaryCurrency).trim();

  const salaryPeriod = body["salaryPeriod"] ?? body["salary_period"] ?? body["salary"]?.period;
  if (salaryPeriod !== undefined) result["salaryPeriod"] = String(salaryPeriod).trim();

  const isSalaryNegotiable = body["isSalaryNegotiable"] ?? body["salary"]?.isNegotiable;
  if (isSalaryNegotiable !== undefined) result["isSalaryNegotiable"] = Boolean(isSalaryNegotiable);

  const isSalaryHidden = body["isSalaryHidden"] ?? body["salary"]?.isHidden;
  if (isSalaryHidden !== undefined) result["isSalaryHidden"] = Boolean(isSalaryHidden);

  const cityId = body["cityId"] ?? body["city_id"] ?? body["location"]?.city?._id;
  if (cityId !== undefined) result["cityId"] = cityId ? Number(cityId) : null;

  const area = body["area"] ?? body["locality"] ?? body["location"]?.area;
  if (area !== undefined) result["area"] = area ? String(area).trim() : null;

  const address = body["address"] ?? body["location"]?.address;
  if (address !== undefined) result["address"] = address;

  const isRemote = body["isRemote"] ?? body["location"]?.isRemote;
  if (isRemote !== undefined) result["isRemote"] = Boolean(isRemote);

  const localities = body["localities"];
  if (localities !== undefined) {
    result["localities"] = Array.isArray(localities) ? localities : [];
  } else if (body["locality"] !== undefined) {
    const loc = String(body["locality"] || "").trim();
    result["localities"] = loc ? [loc] : [];
  }

  const gender = body["gender"];
  if (gender !== undefined) result["gender"] = gender ? String(gender).trim() : "any";

  const ageRangeFrom = body["ageRangeFrom"] ?? body["age_range_from"];
  if (ageRangeFrom !== undefined) {
    result["ageRangeFrom"] = ageRangeFrom !== null && ageRangeFrom !== "" ? Number(ageRangeFrom) : null;
  }

  const ageRangeTo = body["ageRangeTo"] ?? body["age_range_to"];
  if (ageRangeTo !== undefined) {
    result["ageRangeTo"] = ageRangeTo !== null && ageRangeTo !== "" ? Number(ageRangeTo) : null;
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

  const altCountryCode = body["altCountryCode"] ?? body["alt_country_code"];
  if (altCountryCode !== undefined) result["altCountryCode"] = altCountryCode;

  const alternateMobileNumber = body["alternateMobileNumber"] ?? body["second_mobile_number"];
  if (alternateMobileNumber !== undefined) result["alternateMobileNumber"] = alternateMobileNumber;

  const email = body["email"];
  if (email !== undefined) result["email"] = email;

  const whatsapp = body["whatsapp"];
  if (whatsapp !== undefined) result["whatsapp"] = whatsapp;

  const companyName = body["companyName"] ?? body["company_name"] ?? body["company"]?.name;
  if (companyName !== undefined) result["companyName"] = companyName;

  const companyLogo = body["companyLogo"] ?? body["company_logo"] ?? body["company"]?.logo;
  if (companyLogo !== undefined) result["companyLogo"] = companyLogo;

  const hasWebsite = body["hasWebsite"] ?? body["has_website"];
  const companyWebsite = body["companyWebsite"] ?? body["company_website"] ?? body["company"]?.website;
  if (hasWebsite === false) {
    result["companyWebsite"] = null;
  } else if (companyWebsite !== undefined) {
    result["companyWebsite"] = companyWebsite ? String(companyWebsite).trim() : null;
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

  const totalPositions = body["totalPositions"] ?? body["total_positions"];
  if (totalPositions !== undefined) result["totalPositions"] = Number(totalPositions);

  const applicationDeadline = body["applicationDeadline"] ?? body["application_deadline"];
  if (applicationDeadline !== undefined) result["applicationDeadline"] = applicationDeadline ? new Date(applicationDeadline) : null;

  const seo = body["seo"];
  if (seo !== undefined) result["seo"] = seo;

  const stepCompleted = body["stepCompleted"] ?? body["step_completed"];
  if (stepCompleted !== undefined) result["stepCompleted"] = Number(stepCompleted);

  return result;
}

export async function listJobs(req: Request, res: Response): Promise<void> {
  const isAdminOrMod = (req.user?.roles || []).some((r) => r === "ADMIN" || r === "MODERATOR");
  const requestedStatus = req.query["status"]
    ? String(req.query["status"]).toUpperCase()
    : undefined;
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
  };

  const data = await jobService.listJobs(query);
  sendSuccess(res, data, "Jobs fetched successfully");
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
  const userId = (req as any).user?.id || 1;
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;

  const data = await jobService.getUserJobs(userId, page, limit);
  sendSuccess(res, data, "User job listings fetched successfully");
}

export async function getJobBySlug(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const data = await jobService.getJob(slug);
  assertPublicOrAuthorizedListing(data, req, `Job listing '${slug}' not found`);
  sendSuccess(res, data, "Job listing fetched successfully");
}

export async function createJobListing(req: Request, res: Response): Promise<void> {
  const userId = (req as any).user?.id || 1;
  const payload = normalizeJobPayload(req.body);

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
  const payload = normalizeJobPayload(req.body);

  const listing = await jobService.updateJob(slug, payload as UpdateJobListingInput);
  sendSuccess(res, listing, "Job listing updated successfully");
}

export async function updateJobStatus(req: Request, res: Response): Promise<void> {
  const id = req.params["id"] as string;
  const adminId = (req as any).user?.id || 1;
  const status = String(req.body.status).toUpperCase() as "APPROVED" | "REJECTED" | "PENDING";
  const { rejectionReason } = req.body;

  const listing = await jobService.updateJobStatus(id, status, adminId, rejectionReason);
  sendSuccess(res, listing, `Job status updated to ${status}`);
}

export async function publishJob(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const listing = await jobService.publishJob(slug);
  sendSuccess(res, listing, "Job listing published successfully");
}

export async function unpublishJob(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const listing = await jobService.unpublishJob(slug);
  sendSuccess(res, listing, "Job listing unpublished successfully");
}

export async function deleteJob(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  await jobService.deleteJob(slug);
  sendSuccess(res, { deleted: true }, "Job listing deleted successfully");
}

export async function applyJob(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const applicantId = (req as any).user?.id ?? null;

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
    totalExperience: totalExperience ? Number(totalExperience) : null,
    portfolioUrl,
    linkedinUrl,
    githubUrl,
    resumeUrl,
    resumeOriginalName,
  });

  sendSuccess(res, application, "Application submitted successfully", 201);
}

export async function getJobApplications(req: Request, res: Response): Promise<void> {
  const slug = req.params["slug"] as string;
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;

  const data = await jobService.getJobApplications(slug, page, limit);
  sendSuccess(res, data, "Job applications fetched successfully");
}
