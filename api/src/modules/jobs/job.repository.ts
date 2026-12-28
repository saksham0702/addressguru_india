import { prisma } from "../../lib/prisma.js";
import type {
  CreateJobListingInput,
  UpdateJobListingInput,
  JobFilterQuery,
  CreateJobApplicationInput,
} from "./job.types.js";

export class JobRepository {
  async findAll(query: JobFilterQuery) {
    const page = Number.isFinite(Number(query.page)) ? Math.max(1, Number(query.page)) : 1;
    const limit = Number.isFinite(Number(query.limit)) ? Math.min(50, Math.max(1, Number(query.limit))) : 12;
    const skip = (page - 1) * limit;

    const where: any = { isDeleted: false };

    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.subCategoryId) where.subCategoryId = query.subCategoryId;
    if (query.cityId) where.cityId = query.cityId;
    if (query.categorySlug && query.categorySlug.toLowerCase() !== "all") {
      where.category = {
        is: { slug: { equals: query.categorySlug.toLowerCase(), mode: "insensitive" } },
      };
    }
    if (query.citySlug && !["all", "india"].includes(query.citySlug.toLowerCase())) {
      const cs = query.citySlug.toLowerCase().replace(/\s+/g, "-");
      where.city = {
        is: {
          OR: [
            { slug: { equals: cs, mode: "insensitive" } },
            { name: { equals: query.citySlug, mode: "insensitive" } },
          ],
        },
      };
    }
    if (query.sector) where.sector = { equals: query.sector, mode: "insensitive" };
    if (query.jobType) {
      const jt = query.jobType.trim().toLowerCase().replace(/\s+/g, "-");
      where.jobType = { equals: jt, mode: "insensitive" };
    }
    if (query.workMode) where.workMode = { equals: query.workMode, mode: "insensitive" };
    if (query.salaryPeriod) where.salaryPeriod = { equals: query.salaryPeriod, mode: "insensitive" };
    if (query.experienceLevel) where.experienceLevel = query.experienceLevel;
    if (query.isRemote !== undefined) where.isRemote = query.isRemote;
    if (query.isFeatured !== undefined) where.isFeatured = query.isFeatured;
    if (query.isUrgent !== undefined) where.isUrgent = query.isUrgent;
    if (query.isPublished !== undefined) where.isPublished = query.isPublished;

    if (query.status) {
      where.status = String(query.status).toUpperCase();
    }

    if (query.salaryMin !== undefined || query.salaryMax !== undefined) {
      where.salaryFrom = {};
      if (query.salaryMin !== undefined) where.salaryFrom.gte = query.salaryMin;
      if (query.salaryMax !== undefined) where.salaryFrom.lte = query.salaryMax;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
        { companyName: { contains: query.search, mode: "insensitive" } },
        { area: { contains: query.search, mode: "insensitive" } },
      ];
    }

    const needCounts = Boolean((query as any).includeStatusCounts);
    const [listings, total, totalAll, totalPending, totalApproved, totalRejected] =
      await Promise.all([
        prisma.jobListing.findMany({
          where,
          include: {
            category: { select: { id: true, name: true, slug: true } },
            city: { select: { id: true, name: true, slug: true } },
            plan: { select: { id: true, name: true, slug: true } },
          },
          orderBy: [{ paid: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }],
          skip,
          take: limit,
        }),
        prisma.jobListing.count({ where }),
        needCounts ? prisma.jobListing.count({ where: { isDeleted: false } }) : Promise.resolve(0),
        needCounts ? prisma.jobListing.count({ where: { isDeleted: false, status: "PENDING" } }) : Promise.resolve(0),
        needCounts ? prisma.jobListing.count({ where: { isDeleted: false, status: "APPROVED" } }) : Promise.resolve(0),
        needCounts ? prisma.jobListing.count({ where: { isDeleted: false, status: "REJECTED" } }) : Promise.resolve(0),
      ]);

    return {
      listings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      ...(needCounts
        ? {
            totalAll,
            statusCounts: {
              pending: totalPending,
              approved: totalApproved,
              rejected: totalRejected,
            },
          }
        : {}),
    };
  }

  async findById(id: number) {
    return prisma.jobListing.findFirst({
      where: { id, isDeleted: false },
      include: {
        category: true,
        city: true,
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
      },
    });
  }

  async findBySlug(slug: string) {
    return prisma.jobListing.findFirst({
      where: { slug, isDeleted: false },
      include: {
        category: true,
        city: true,
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
      },
    });
  }

  async findBySlugOrId(identifier: string | number) {
    const str = String(identifier).trim();
    const isNum = !Number.isNaN(Number(str)) && !str.includes("-");
    if (isNum) {
      const byId = await this.findById(Number(str));
      if (byId) return byId;
    }
    return this.findBySlug(str);
  }

  async findByUser(userId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = { createdById: userId, isDeleted: false };

    const [listings, total, pendingCount, approvedCount, rejectedCount] =
      await Promise.all([
        prisma.jobListing.findMany({
          where,
          include: {
            category: { select: { id: true, name: true, iconSvg: true } },
            city: { select: { id: true, name: true } },
            plan: { select: { id: true, name: true } },
          },
          orderBy: [{ paid: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }],
          skip,
          take: limit,
        }),
        prisma.jobListing.count({ where }),
        prisma.jobListing.count({ where: { ...where, status: "PENDING" } }),
        prisma.jobListing.count({ where: { ...where, status: "APPROVED" } }),
        prisma.jobListing.count({ where: { ...where, status: "REJECTED" } }),
      ]);

    return {
      listings,
      total,
      statistics: {
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async create(data: CreateJobListingInput) {
    const baseSlug =
      data.slug ||
      data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") ||
      "job";
    let slug = baseSlug;
    let suffix = 2;
    while (await prisma.jobListing.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    return prisma.jobListing.create({
      data: {
        title: data.title,
        slug,
        categoryId: data.categoryId,
        subCategoryId: data.subCategoryId ?? null,
        description: data.description ?? null,
        requirements: data.requirements || [],
        responsibilities: data.responsibilities || [],
        benefits: data.benefits || [],
        skills: data.skills || [],
        sector: data.sector,
        jobType: data.jobType,
        workMode: data.workMode || "on-site",
        experienceLevel: data.experienceLevel,
        education: data.education || "any",
        noOfExperience: data.noOfExperience ?? "",
        salaryFrom: data.salaryFrom ?? null,
        salaryTo: data.salaryTo ?? null,
        salaryCurrency: data.salaryCurrency || "INR",
        salaryPeriod: data.salaryPeriod || "monthly",
        isSalaryNegotiable: data.isSalaryNegotiable ?? false,
        isSalaryHidden: data.isSalaryHidden ?? false,
        cityId: data.cityId ?? null,
        area: data.area ?? null,
        address: data.address ?? null,
        isRemote: data.isRemote ?? false,
        localities: data.localities || [],
        gender: data.gender || "any",
        ageRangeFrom: data.ageRangeFrom ?? null,
        ageRangeTo: data.ageRangeTo ?? null,
        contactPersonName: data.contactPersonName ?? null,
        countryCode: data.countryCode ?? "+91",
        mobileNumber: data.mobileNumber ?? data.phone ?? null,
        phone: data.phone ?? data.mobileNumber ?? null,
        altCountryCode: data.altCountryCode ?? null,
        alternateMobileNumber: data.alternateMobileNumber ?? null,
        email: data.email ?? null,
        whatsapp: data.whatsapp ?? null,
        companyName: data.companyName ?? null,
        companyLogo: data.companyLogo ?? null,
        companyWebsite: data.companyWebsite ?? null,
        companyDescription: data.companyDescription ?? null,
        totalPositions: data.totalPositions || 1,
        applicationDeadline: data.applicationDeadline ? new Date(data.applicationDeadline) : null,
        createdById: data.createdById ?? null,
        seo: data.seo ?? { title: data.title, description: (data.description || "").slice(0, 160) },
        stepCompleted: data.stepCompleted ?? 4,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, stateName: true } },
      },
    });
  }

  async update(id: number, data: UpdateJobListingInput) {
    const cleanData: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) cleanData[key] = value;
    }

    return prisma.jobListing.update({
      where: { id },
      data: cleanData,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, stateName: true } },
      },
    });
  }

  async updateStatus(
    id: number,
    status: "APPROVED" | "REJECTED" | "PENDING",
    adminId?: number,
    rejectionReason?: string,
  ) {
    const data: any = { status };
    if (status === "APPROVED") {
      data.approvedById = adminId ?? null;
      data.rejectedById = null;
      data.rejectionReason = null;
      data.isPublished = true;
    } else if (status === "REJECTED") {
      data.rejectedById = adminId ?? null;
      data.rejectionReason = rejectionReason ?? null;
      data.approvedById = null;
    } else {
      data.approvedById = null;
      data.rejectedById = null;
      data.rejectionReason = null;
    }

    return prisma.jobListing.update({
      where: { id },
      data,
    });
  }

  async setPublished(id: number, isPublished: boolean) {
    return prisma.jobListing.update({
      where: { id },
      data: { isPublished },
    });
  }

  async incrementViews(id: number) {
    return prisma.jobListing.update({
      where: { id },
      data: { views: { increment: 1 } },
    });
  }

  async softDelete(id: number) {
    return prisma.jobListing.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        isPublished: false,
      },
    });
  }

  // ─── Applications ────────────────────────────────────────────────────────
  async createApplication(data: CreateJobApplicationInput) {
    const app = await prisma.jobApplication.create({
      data: {
        jobId: data.jobId,
        applicantId: data.applicantId ?? null,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone ?? null,
        whatsapp: data.whatsapp ?? null,
        coverLetter: data.coverLetter ?? null,
        expectedSalary: data.expectedSalary ?? null,
        availableFrom: data.availableFrom ? new Date(data.availableFrom) : null,
        currentJobTitle: data.currentJobTitle ?? null,
        currentCompany: data.currentCompany ?? null,
        totalExperience: data.totalExperience ?? null,
        portfolioUrl: data.portfolioUrl ?? null,
        linkedinUrl: data.linkedinUrl ?? null,
        githubUrl: data.githubUrl ?? null,
        resumeUrl: data.resumeUrl ?? null,
        resumeOriginalName: data.resumeOriginalName ?? null,
        source: data.source || "website",
      },
    });

    // Increment application count on Job
    await prisma.jobListing.update({
      where: { id: data.jobId },
      data: { applications: { increment: 1 } },
    });

    return app;
  }

  async findApplicationsByJob(jobId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = { jobId, isDeleted: false };

    const [applications, total] = await Promise.all([
      prisma.jobApplication.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.jobApplication.count({ where }),
    ]);

    return {
      applications,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}

export const jobRepository = new JobRepository();
