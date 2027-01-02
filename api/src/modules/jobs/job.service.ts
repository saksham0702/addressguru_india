import { jobRepository, JobRepository } from "./job.repository.js";
import { prisma } from "../../lib/prisma.js";
import { NotFoundError, BadRequestError, ConflictError } from "../../common/errors/app-error.js";
import { sendJobApplicationReceivedMail } from "../../lib/mailer.js";
import { ensureSeoPageForListing } from "../surls/surl.service.js";
import { locationRepository } from "../locations/location.repository.js";
import type {
  CreateJobListingInput,
  UpdateJobListingInput,
  JobFilterQuery,
  CreateJobApplicationInput,
} from "./job.types.js";

export class JobService {
  constructor(private readonly repo: JobRepository = jobRepository) {}

  async listJobs(query: JobFilterQuery) {
    return this.repo.findAll(query);
  }

  async getJob(idOrSlug: string | number, trackView = false) {
    const listing = await this.repo.findBySlugOrId(idOrSlug);
    if (!listing) {
      throw new NotFoundError(`Job listing '${idOrSlug}' not found`);
    }

    if (trackView) this.repo.incrementViews(listing.id).catch(() => {});
    return listing;
  }

  async getUserJobs(userId: number, page = 1, limit = 20) {
    return this.repo.findByUser(userId, page, limit);
  }

  async createJob(input: CreateJobListingInput) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) {
      throw new BadRequestError(`Category with ID '${input.categoryId}' does not exist`);
    }

    const created = await this.repo.create(input);
    const createdLoc = input.area || input.localities?.[0];
    if (created.cityId && createdLoc) {
      locationRepository.ensureLocality(created.cityId, createdLoc, input.pincode).catch(() => {});
    }
    return created;
  }

  async updateJob(idOrSlug: string | number, input: UpdateJobListingInput) {
    const listing = await this.getJob(idOrSlug);
    const updated = await this.repo.update(listing.id, input);
    const loc = input.area || input.localities?.[0];
    if (updated.cityId && loc) {
      locationRepository.ensureLocality(updated.cityId, loc, input.pincode ?? updated.pincode).catch(() => {});
    }
    return updated;
  }

  async updateJobStep(idOrSlug: string | number, step: number, input: UpdateJobListingInput) {
    const listing = await this.getJob(idOrSlug);
    const updated = await this.repo.updateStep(listing.id, step, input);
    const loc = input.area || input.localities?.[0];
    if (updated.cityId && loc) {
      locationRepository.ensureLocality(updated.cityId, loc, input.pincode ?? updated.pincode).catch(() => {});
    }
    return updated;
  }

  async updateJobStatus(
    idOrSlug: string | number,
    status: "APPROVED" | "REJECTED" | "PENDING",
    adminId?: number,
    rejectionReason?: string,
  ) {
    const listing = await this.getJob(idOrSlug);
    const updated = await this.repo.updateStatus(listing.id, status, adminId, rejectionReason);
    if (status === "APPROVED" && updated.categoryId && updated.cityId) {
      ensureSeoPageForListing("job", updated.categoryId, updated.cityId).catch(() => {});
    }
    return updated;
  }

  async publishJob(identifier: string | number) {
    const listing = await this.getJob(identifier);
    return this.repo.setPublished(listing.id, true);
  }

  async unpublishJob(identifier: string | number) {
    const listing = await this.getJob(identifier);
    return this.repo.setPublished(listing.id, false);
  }

  async deleteJob(idOrSlug: string | number) {
    const listing = await this.getJob(idOrSlug);
    return this.repo.softDelete(listing.id);
  }

  async applyToJob(
    idOrSlug: string | number,
    applicationData: Omit<CreateJobApplicationInput, "jobId"> & {
      ipAddress?: string | null;
      userAgent?: string | null;
    }
  ) {
    const listing = await this.getJob(idOrSlug);
    if (listing.status !== "APPROVED" || !listing.isPublished) {
      throw new BadRequestError("This job is not currently accepting applications.");
    }
    if (listing.applicationDeadline && new Date(listing.applicationDeadline).getTime() < Date.now()) {
      throw new BadRequestError("The application deadline for this job has passed.");
    }

    const cleanEmail = String(applicationData.email || "").trim().toLowerCase();
    const existing = await this.repo.findApplicationByJobAndEmail(listing.id, cleanEmail);
    if (existing && !existing.isDeleted) {
      throw new ConflictError("You have already applied for this job with this email address.");
    }

    const app = await this.repo.createApplicationWithParity(listing, {
      ...applicationData,
      email: cleanEmail,
      jobId: listing.id,
    }, existing?.isDeleted ? existing.id : undefined);

    const ownerEmail = listing.email || listing.createdBy?.email || "";
    if (ownerEmail) {
      sendJobApplicationReceivedMail({
        ownerEmail,
        ownerName: listing.contactPersonName || listing.createdBy?.name || null,
        jobTitle: listing.title,
        applicantName: applicationData.fullName,
      }).catch(() => {});
    }

    return app;
  }

  async getJobApplications(idOrSlug: string | number, page = 1, limit = 20, status?: string, search?: string) {
    const listing = await this.getJob(idOrSlug);
    return this.repo.findApplicationsByJob(listing.id, page, limit, status, search);
  }

  async getMyApplications(userId: number, email?: string | null, page = 1, limit = 20) {
    return this.repo.findApplicationsByApplicant(userId, email ?? null, page, limit);
  }

  async listAdminApplications(params: { page?: number | undefined; limit?: number | undefined; status?: string | undefined; search?: string | undefined }) {
    return this.repo.findAllApplicationsAdmin(params);
  }

  async updateApplicationStatus(
    idOrSlug: string | number,
    appId: number,
    body: { status?: string | undefined; adminNote?: string | null | undefined; isRead?: boolean | undefined }
  ) {
    if (!Number.isInteger(appId) || appId <= 0) throw new BadRequestError("Invalid application ID");
    const listing = await this.getJob(idOrSlug);
    const updated = await this.repo.updateApplicationStatus(listing.id, appId, body);
    if (!updated) throw new NotFoundError("Application not found for this job");
    return updated;
  }
}

export const jobService = new JobService();
