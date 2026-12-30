import { jobRepository, JobRepository } from "./job.repository.js";
import { prisma } from "../../lib/prisma.js";
import { NotFoundError, BadRequestError } from "../../common/errors/app-error.js";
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

    return this.repo.create(input);
  }

  async updateJob(idOrSlug: string | number, input: UpdateJobListingInput) {
    const listing = await this.getJob(idOrSlug);
    return this.repo.update(listing.id, input);
  }

  async updateJobStep(idOrSlug: string | number, step: number, input: UpdateJobListingInput) {
    const listing = await this.getJob(idOrSlug);
    return this.repo.updateStep(listing.id, step, input);
  }

  async updateJobStatus(
    idOrSlug: string | number,
    status: "APPROVED" | "REJECTED" | "PENDING",
    adminId?: number,
    rejectionReason?: string,
  ) {
    const listing = await this.getJob(idOrSlug);
    return this.repo.updateStatus(listing.id, status, adminId, rejectionReason);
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

  async applyToJob(idOrSlug: string | number, applicationData: Omit<CreateJobApplicationInput, "jobId">) {
    const listing = await this.getJob(idOrSlug);
    return this.repo.createApplication({
      ...applicationData,
      jobId: listing.id,
    });
  }

  async getJobApplications(idOrSlug: string | number, page = 1, limit = 20) {
    const listing = await this.getJob(idOrSlug);
    return this.repo.findApplicationsByJob(listing.id, page, limit);
  }
}

export const jobService = new JobService();
