import { prisma } from "../../lib/prisma.js";
import { getStartOfTodayIst } from "../../common/utils/date.js";
import {
  JOB_HAS_MEDIA_WHERE,
  JOB_INCOMPLETE_WHERE,
  JOB_COMPLETED_WHERE,
} from "../../common/utils/plan-access.js";
import type {
  CreateJobListingInput,
  UpdateJobListingInput,
  JobFilterQuery,
  CreateJobApplicationInput,
} from "./job.types.js";

export class JobRepository {
  async findAll(query: JobFilterQuery) {
    const page = Number.isFinite(Number(query.page)) ? Math.max(1, Number(query.page)) : 1;
    const maxLimit = (query as any).isAdminQuery ? 100 : 50;
    const limit = Number.isFinite(Number(query.limit)) ? Math.min(maxLimit, Math.max(1, Number(query.limit))) : 12;
    const skip = (page - 1) * limit;

    const isAdminQuery = Boolean((query as any).isAdminQuery);
    const viewType = String((query as any).viewType ?? "all").toLowerCase();
    const dateFilter = String((query as any).dateFilter ?? "").toLowerCase();
    const where: any = isAdminQuery && viewType === "deleted"
      ? { isDeleted: true }
      : { isDeleted: false };

    if (isAdminQuery && viewType === "incomplete") {
      where.AND = [...(Array.isArray(where.AND) ? where.AND : []), JOB_INCOMPLETE_WHERE];
    } else if (isAdminQuery && viewType === "completed") {
      where.AND = [...(Array.isArray(where.AND) ? where.AND : []), JOB_COMPLETED_WHERE];
    }
    if (isAdminQuery && dateFilter === "today") {
      where.createdAt = { gte: getStartOfTodayIst() };
    }
    if ((query as any).requireMedia) {
      where.AND = [...(Array.isArray(where.AND) ? where.AND : []), JOB_HAS_MEDIA_WHERE];
    }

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
      const jtSpace = jt.replace(/-/g, " ");
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            { jobType: { equals: jt, mode: "insensitive" } },
            { jobType: { equals: jtSpace, mode: "insensitive" } },
          ],
        },
      ];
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
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            { title: { contains: query.search, mode: "insensitive" } },
            { description: { contains: query.search, mode: "insensitive" } },
            { companyName: { contains: query.search, mode: "insensitive" } },
            { area: { contains: query.search, mode: "insensitive" } },
          ],
        },
      ];
    }

    const needCounts = Boolean((query as any).includeStatusCounts);
    const todayStart = getStartOfTodayIst();
    const countBaseWhere = { ...where };
    delete countBaseWhere.status;
    const orderBy: any = isAdminQuery
      ? [{ createdAt: "desc" }, { id: "desc" }]
      : [{ paid: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }];

    const [
      listings,
      total,
      totalAll,
      totalPending,
      totalApproved,
      totalRejected,
      incompleteCount,
      deletedCount,
      todayCount,
    ] = await Promise.all([
      prisma.jobListing.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          city: { select: { id: true, name: true, slug: true } },
          plan: { select: { id: true, name: true, slug: true } },
          createdBy: { select: { id: true, name: true, email: true, roles: true } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.jobListing.count({ where }),
      needCounts ? prisma.jobListing.count({ where: { isDeleted: false } }) : Promise.resolve(0),
      needCounts ? prisma.jobListing.count({ where: { ...countBaseWhere, status: "PENDING" } }) : Promise.resolve(0),
      needCounts ? prisma.jobListing.count({ where: { ...countBaseWhere, status: "APPROVED" } }) : Promise.resolve(0),
      needCounts ? prisma.jobListing.count({ where: { ...countBaseWhere, status: "REJECTED" } }) : Promise.resolve(0),
      needCounts ? prisma.jobListing.count({ where: { isDeleted: false, ...JOB_INCOMPLETE_WHERE } }) : Promise.resolve(0),
      needCounts ? prisma.jobListing.count({ where: { isDeleted: true } }) : Promise.resolve(0),
      needCounts ? prisma.jobListing.count({ where: { isDeleted: false, createdAt: { gte: todayStart } } }) : Promise.resolve(0),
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
            incompleteCount,
            deletedCount,
            todayCount,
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
    if (/^\d+$/.test(str)) {
      const byId = await this.findById(Number.parseInt(str, 10));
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
        language: data.language || [],
        images: data.images || [],
        planId: data.planId ?? null,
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
        pincode: data.pincode ?? null,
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
        isActive: true,
        stepCompleted: data.stepCompleted ?? 1,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, stateName: true } },
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, roles: true } },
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
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, roles: true } },
      },
    });
  }

  async updateStep(id: number, step: number, data: UpdateJobListingInput) {
    const existing = await prisma.jobListing.findUnique({
      where: { id },
      select: { stepCompleted: true },
    });

    const newStep = Math.max(existing?.stepCompleted || 1, step);
    const cleanData: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) cleanData[key] = value;
    }

    return prisma.jobListing.update({
      where: { id },
      data: {
        ...cleanData,
        stepCompleted: newStep,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        city: { select: { id: true, name: true, stateName: true } },
        plan: true,
        createdBy: { select: { id: true, name: true, email: true, roles: true } },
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
      data.isActive = true;
    } else if (status === "REJECTED") {
      data.rejectedById = adminId ?? null;
      data.rejectionReason = rejectionReason ?? null;
      data.approvedById = null;
      data.isPublished = false;
      data.isActive = false;
    } else {
      data.approvedById = null;
      data.rejectedById = null;
      data.rejectionReason = null;
      data.isPublished = false;
      data.isActive = false;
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
  async findApplicationByJobAndEmail(jobId: number, email: string) {
    return prisma.jobApplication.findUnique({
      where: {
        jobId_email: { jobId, email: email.trim().toLowerCase() },
      },
    });
  }

  async createApplicationWithParity(
    job: any,
    data: CreateJobApplicationInput & { ipAddress?: string | null; userAgent?: string | null },
    restoreId?: number
  ) {
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanPhone = String(data.phone || "").trim();
    const messageParts = [
      data.currentJobTitle ? `Role: ${data.currentJobTitle}` : null,
      data.totalExperience !== null && data.totalExperience !== undefined
        ? `Experience: ${data.totalExperience} yrs`
        : null,
      data.expectedSalary ? `Expected Salary: ₹${data.expectedSalary}` : null,
      data.coverLetter ? data.coverLetter.trim() : null,
      data.resumeUrl ? `Resume attached` : null,
    ].filter(Boolean);

    return prisma.$transaction(async (tx) => {
      const appData = {
        jobId: data.jobId,
        applicantId: data.applicantId ?? null,
        fullName: data.fullName.trim(),
        email: cleanEmail,
        phone: cleanPhone || null,
        whatsapp: data.whatsapp ?? null,
        coverLetter: data.coverLetter?.trim() ?? null,
        expectedSalary: data.expectedSalary ?? null,
        availableFrom: data.availableFrom ? new Date(data.availableFrom) : null,
        currentJobTitle: data.currentJobTitle?.trim() ?? null,
        currentCompany: data.currentCompany?.trim() ?? null,
        totalExperience: data.totalExperience ?? null,
        portfolioUrl: data.portfolioUrl?.trim() ?? null,
        linkedinUrl: data.linkedinUrl?.trim() ?? null,
        githubUrl: data.githubUrl?.trim() ?? null,
        resumeUrl: data.resumeUrl ?? null,
        resumeOriginalName: data.resumeOriginalName ?? null,
        source: data.source || "website",
        status: "pending",
        isRead: false,
        isDeleted: false,
        deletedAt: null,
      };

      const app = restoreId
        ? await tx.jobApplication.update({ where: { id: restoreId }, data: appData })
        : await tx.jobApplication.create({ data: appData });

      await tx.jobListing.update({
        where: { id: data.jobId },
        data: {
          applications: { increment: 1 },
          enquiryCount: { increment: 1 },
        },
      });

      // Mirror into ListingEnquiry so it also appears in User My-Leads & Admin Leads (AE parity)
      await tx.listingEnquiry.create({
        data: {
          listingId: data.jobId,
          listingModel: "Job",
          listingSlug: job.slug,
          listingOwnerId: job.createdById ?? null,
          userId: data.applicantId ?? null,
          jobId: data.jobId,
          fullName: data.fullName.trim(),
          email: cleanEmail,
          countryCode: "+91",
          mobileNumber: cleanPhone.replace(/[^\d]/g, "") || cleanPhone || "0",
          message: messageParts.join(" | ") || "Job application submitted",
          skills: data.currentJobTitle?.trim() ?? null,
          exp:
            data.totalExperience !== null && data.totalExperience !== undefined
              ? `${data.totalExperience} yrs`
              : null,
          status: "pending",
          ipAddress: data.ipAddress ?? null,
          userAgent: data.userAgent ?? null,
        },
      });

      await tx.listingStat.create({
        data: {
          listingId: data.jobId,
          listingModel: "Job",
          type: "lead",
          userId: data.applicantId ?? null,
          ipAddress: data.ipAddress || "Unknown",
          userAgent: data.userAgent ?? null,
        },
      });

      if (job.createdById) {
        await tx.user
          .update({
            where: { id: Number(job.createdById) },
            data: { statsTotalLeads: { increment: 1 } },
          })
          .catch(() => {});
      }

      return app;
    });
  }

  private formatResumeUrl(resumeUrl?: string | null): string | null {
    const val = String(resumeUrl || "").trim();
    if (!val) return null;
    if (val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/api/v1/media/")) {
      return val;
    }
    if (val.startsWith("jobs/")) return `/api/v1/media/private/${val}`;
    if (val.startsWith("uploads/jobs/")) return `/api/v1/media/private/${val.slice("uploads/".length)}`;
    return val;
  }

  async findApplicationsByJob(jobId: number, page = 1, limit = 20, status?: string, search?: string) {
    const skip = (page - 1) * limit;
    const baseWhere: any = { jobId, isDeleted: false };
    const where: any = { ...baseWhere };
    if (status && status !== "all") where.status = status.toLowerCase();
    if (search?.trim()) {
      const q = search.trim();
      where.OR = [
        { fullName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { currentJobTitle: { contains: q, mode: "insensitive" } },
      ];
    }

    const [applications, total, allCount, pendingCount, shortlistedCount, hiredCount, rejectedCount] =
      await Promise.all([
        prisma.jobApplication.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.jobApplication.count({ where }),
        prisma.jobApplication.count({ where: baseWhere }),
        prisma.jobApplication.count({ where: { ...baseWhere, status: "pending" } }),
        prisma.jobApplication.count({ where: { ...baseWhere, status: "shortlisted" } }),
        prisma.jobApplication.count({ where: { ...baseWhere, status: "hired" } }),
        prisma.jobApplication.count({ where: { ...baseWhere, status: "rejected" } }),
      ]);

    return {
      applications: applications.map((a) => ({
        ...a,
        resumeDownloadUrl: this.formatResumeUrl(a.resumeUrl),
      })),
      total,
      counts: {
        all: allCount,
        pending: pendingCount,
        shortlisted: shortlistedCount,
        hired: hiredCount,
        rejected: rejectedCount,
      },
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findApplicationsByApplicant(userId: number, email: string | null, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const orClauses: any[] = [{ applicantId: userId }];
    if (email) orClauses.push({ email: { equals: email.trim().toLowerCase(), mode: "insensitive" } });
    const where = { isDeleted: false, OR: orClauses };

    const [applications, total] = await Promise.all([
      prisma.jobApplication.findMany({
        where,
        include: {
          job: {
            select: {
              id: true,
              title: true,
              slug: true,
              companyName: true,
              companyLogo: true,
              city: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.jobApplication.count({ where }),
    ]);

    return {
      applications: applications.map((a) => ({
        ...a,
        resumeDownloadUrl: this.formatResumeUrl(a.resumeUrl),
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findAllApplicationsAdmin(params: { page?: number | undefined; limit?: number | undefined; status?: string | undefined; search?: string | undefined }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const baseWhere: any = { isDeleted: false };
    const where: any = { ...baseWhere };
    if (params.status && params.status !== "all") where.status = params.status.toLowerCase();
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { fullName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { job: { title: { contains: q, mode: "insensitive" } } },
        { job: { companyName: { contains: q, mode: "insensitive" } } },
      ];
    }

    const [applications, total, allCount, pendingCount, shortlistedCount, hiredCount, rejectedCount] =
      await Promise.all([
        prisma.jobApplication.findMany({
          where,
          include: {
            job: {
              select: {
                id: true,
                title: true,
                slug: true,
                companyName: true,
                createdBy: { select: { id: true, name: true, email: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.jobApplication.count({ where }),
        prisma.jobApplication.count({ where: baseWhere }),
        prisma.jobApplication.count({ where: { ...baseWhere, status: "pending" } }),
        prisma.jobApplication.count({ where: { ...baseWhere, status: "shortlisted" } }),
        prisma.jobApplication.count({ where: { ...baseWhere, status: "hired" } }),
        prisma.jobApplication.count({ where: { ...baseWhere, status: "rejected" } }),
      ]);

    return {
      applications: applications.map((a) => ({
        ...a,
        resumeDownloadUrl: this.formatResumeUrl(a.resumeUrl),
      })),
      total,
      counts: {
        all: allCount,
        pending: pendingCount,
        shortlisted: shortlistedCount,
        hired: hiredCount,
        rejected: rejectedCount,
      },
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async updateApplicationStatus(
    jobId: number,
    appId: number,
    body: { status?: string | undefined; adminNote?: string | null | undefined; isRead?: boolean | undefined }
  ) {
    const existing = await prisma.jobApplication.findFirst({
      where: { id: appId, jobId, isDeleted: false },
    });
    if (!existing) return null;

    const updated = await prisma.jobApplication.update({
      where: { id: appId },
      data: {
        ...(body.status ? { status: body.status.toLowerCase() } : {}),
        ...(body.adminNote !== undefined ? { adminNote: body.adminNote } : {}),
        ...(body.isRead !== undefined ? { isRead: Boolean(body.isRead) } : { isRead: true }),
      },
    });

    // Mirror status onto ListingEnquiry
    if (body.status) {
      await prisma.listingEnquiry
        .updateMany({
          where: {
            listingModel: "Job",
            listingId: jobId,
            email: { equals: existing.email, mode: "insensitive" },
            isDeleted: false,
          },
          data: { status: body.status.toLowerCase() },
        })
        .catch(() => {});
    }

    return {
      ...updated,
      resumeDownloadUrl: this.formatResumeUrl(updated.resumeUrl),
    };
  }
}

export const jobRepository = new JobRepository();
