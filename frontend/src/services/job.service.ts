import { ENV } from "@/config/env";
import { apiClient } from "@/lib/http/apiClient";
import { JobListing, ListingStatus } from "@/types";
import { normalizeCreatedBy } from "@/lib/listingRoles";
import { MOCK_JOBS } from "@/data/mock";

let jobStore: JobListing[] = [...MOCK_JOBS];

export interface GetJobsParams {
  search?: string;
  city?: string;
  category?: string;
  jobType?: string;
  workMode?: string;
  salaryPeriod?: string;
  status?: string;
  viewType?: "all" | "completed" | "incomplete" | "deleted";
  dateFilter?: "all" | "today";
  isPublished?: boolean;
  page?: number;
  limit?: number;
}

export interface JobMetaOption {
  id: number;
  name: string;
  slug: string;
  sortOrder?: number;
}

function normalizeJobRow(item: any): JobListing {
  return {
    ...item,
    id: String(item.id),
    title: String(item.title || ""),
    description: String(item.description || ""),
    email: item.email || "",
    countryCode: item.countryCode || "+91",
    jobType: String(item.jobType || "full-time"),
    workMode: item.workMode || "On-site",
    city:
      typeof item.city === "object" && item.city !== null
        ? item.city.name || ""
        : item.city || "",
    category:
      typeof item.category === "object" && item.category !== null
        ? item.category.name || ""
        : item.category || "",
    subCategory:
      typeof item.subCategory === "object" && item.subCategory !== null
        ? item.subCategory.name || ""
        : item.subCategory || "",
    applicantsCount: Number(item.applicantsCount ?? item.applications ?? item._count?.applications ?? 0) || 0,
    views: Number(item.views ?? 0) || 0,
    callsCount: Number(item.callsCount ?? item.callCount ?? 0) || 0,
    whatsappCount: Number(item.whatsappCount ?? 0) || 0,
    enquiriesCount: Number(item.enquiriesCount ?? item.enquiryCount ?? 0) || 0,
    websiteVisitsCount: Number(item.websiteVisitsCount ?? item.websiteVisitCount ?? 0) || 0,
    rating: Number(item.rating ?? 0) || 0,
    reviewCount: Number(item.reviewCount ?? 0) || 0,
    isClaimed: Boolean(item.isClaimed),
    impressions: Number(item.impressions ?? 0) || 0,
    clicks: Number(item.clicks ?? 0) || 0,
    applicationClicks: Number(item.applicationClicks ?? 0) || 0,
    salaryMin: item.salaryMin ?? item.salaryFrom ?? undefined,
    salaryMax: item.salaryMax ?? item.salaryTo ?? undefined,
    salaryPeriod: String(item.salaryPeriod || item.salary_period || "monthly").trim().toLowerCase(),
    openings: item.openings ?? item.totalPositions ?? 1,
    skills: Array.isArray(item.skills) ? item.skills : [],
    requirements: Array.isArray(item.requirements) ? item.requirements : [],
    responsibilities: Array.isArray(item.responsibilities) ? item.responsibilities : [],
    benefits: Array.isArray(item.benefits) ? item.benefits : [],
    language: Array.isArray(item.language)
      ? item.language
      : Array.isArray(item.languages)
        ? item.languages
        : [],
    locality:
      item.locality ||
      item.area ||
      (Array.isArray(item.localities) && item.localities[0]) ||
      "",
    address: item.address || "",
    pincode: item.pincode || "",
    phone: item.phone || item.mobileNumber || "",
    whatsapp: item.whatsapp || "",
    experience: item.experience || item.noOfExperience || item.experienceLevel || "",
    companyName: item.companyName || item.contactPersonName || "Employer",
    companyLogo: item.companyLogo || item.company_logo || item.company?.logo || "",
    createdBy: normalizeCreatedBy(item.createdBy),
    status: String(item.status || "pending").toLowerCase() as ListingStatus,
  };
}

export const jobService = {
  async getJobMeta(): Promise<{ jobTypes: JobMetaOption[]; jobPeriods: JobMetaOption[] }> {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/jobs/meta");
      return {
        jobTypes: Array.isArray(raw?.jobTypes) ? raw.jobTypes : [],
        jobPeriods: Array.isArray(raw?.jobPeriods) ? raw.jobPeriods : [],
      };
    }
    return { jobTypes: [], jobPeriods: [] };
  },
  async getJobs(params: GetJobsParams = {}) {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/jobs", params as Record<string, string | number>);
      const rawList = Array.isArray(raw?.jobs)
        ? raw.jobs
        : Array.isArray(raw?.listings)
          ? raw.listings
          : [];
      const list: JobListing[] = rawList.map(normalizeJobRow);
      return {
        jobs: list,
        total: Number(raw?.total ?? raw?.pagination?.total ?? list.length),
        page: Number(raw?.page ?? raw?.pagination?.page ?? 1),
        limit: Number(raw?.limit ?? raw?.pagination?.limit ?? (params.limit || 20)),
        totalPages: Number(raw?.totalPages ?? raw?.pagination?.totalPages ?? 1),
      };
    }

    const {
      search = "",
      city = "",
      jobType = "all",
      workMode = "all",
      status = "all",
      page = 1,
      limit = 20,
    } = params;

    let filtered = [...jobStore];

    if (status && status !== "all") {
      filtered = filtered.filter((j) => j.status === status);
    }
    if (jobType && jobType !== "all") {
      filtered = filtered.filter((j) => j.jobType.toLowerCase() === jobType.toLowerCase());
    }
    if (workMode && workMode !== "all") {
      filtered = filtered.filter((j) => j.workMode?.toLowerCase() === workMode.toLowerCase());
    }
    if (city && city !== "all" && city !== "india") {
      filtered = filtered.filter((j) => j.city.toLowerCase().includes(city.toLowerCase()));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          j.companyName.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          j.skills?.some((s) => s.toLowerCase().includes(q))
      );
    }

    const total = filtered.length;
    const startIndex = (page - 1) * limit;
    const paginated = filtered.slice(startIndex, startIndex + limit);

    return {
      jobs: paginated,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  },

  async getJobBySlug(slug: string, forEdit = false): Promise<JobListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>(
        `/jobs/${slug}`,
        forEdit ? { forEdit: true } : undefined
      );
      return raw ? normalizeJobRow(raw) : null;
    }
    const found = jobStore.find(
      (j) => j.slug.toLowerCase() === slug.toLowerCase() || j.id === slug
    );
    return found ? { ...found } : null;
  },

  async createJob(data: Partial<JobListing>): Promise<JobListing> {
    if (!ENV.USE_MOCK_DATA) {
      const created = await apiClient.post<any>("/jobs", data);
      return normalizeJobRow(created);
    }
    const baseSlug = (data.title || "new-job")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const now = new Date().toISOString();

    const newJob: JobListing = {
      id: `job-${Date.now()}`,
      title: data.title || "New Job Opening",
      slug: `${baseSlug}-${Date.now().toString().slice(-4)}`,
      companyName: data.companyName || "Leading Enterprise",
      companyLogo: data.companyLogo || "/assets/Job/adxventure.png",
      city: data.city || "Bengaluru",
      jobType: data.jobType || "Full Time",
      workMode: data.workMode || "On-site",
      currency: "INR",
      salaryMin: data.salaryMin || 400000,
      salaryMax: data.salaryMax || 800000,
      experience: data.experience || "1 - 3 Years",
      description: data.description || "",
      status: "approved",
      countryCode: data.countryCode || "+91",
      phone: data.phone || "",
      email: data.email || "",
      applicantsCount: 0,
      views: 1,
      createdAt: now,
      updatedAt: now,
      ...data,
    };
    jobStore = [newJob, ...jobStore];
    return newJob;
  },

  async applyToJob(jobIdOrSlug: string, payload?: Record<string, unknown>): Promise<any> {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.post(`/jobs/${encodeURIComponent(jobIdOrSlug)}/apply`, payload);
    }
    const job = jobStore.find((j) => j.id === jobIdOrSlug || j.slug === jobIdOrSlug);
    if (!job) return false;
    job.applicantsCount += 1;
    return true;
  },

  async uploadResume(file: File): Promise<{ key: string; originalName: string; url: string }> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiClient.post<any>("/media/single?profile=jobDocument", fd);
    return {
      key: res?.key || "",
      originalName: res?.originalName || file.name,
      url: res?.key ? `/api/v1/media/private/${res.key}` : res?.url || "",
    };
  },

  async getJobApplications(
    slug: string,
    params?: { page?: number; limit?: number; status?: string; search?: string }
  ): Promise<{ applications: any[]; total: number; counts: any; page: number; totalPages: number }> {
    const raw = await apiClient.get<any>(`/jobs/${encodeURIComponent(slug)}/applications`, params as any);
    return {
      applications: Array.isArray(raw?.applications) ? raw.applications : [],
      total: Number(raw?.total || 0),
      counts: raw?.counts || {},
      page: Number(raw?.page || 1),
      totalPages: Number(raw?.totalPages || 1),
    };
  },

  async getMyApplications(params?: { page?: number; limit?: number }) {
    const raw = await apiClient.get<any>("/jobs/my-applications", params as any);
    return {
      applications: Array.isArray(raw?.applications) ? raw.applications : [],
      total: Number(raw?.total || 0),
      page: Number(raw?.page || 1),
      totalPages: Number(raw?.totalPages || 1),
    };
  },

  async getAdminApplications(params?: { page?: number; limit?: number; status?: string; search?: string }) {
    const raw = await apiClient.get<any>("/jobs/admin/applications", params as any);
    return {
      applications: Array.isArray(raw?.applications) ? raw.applications : [],
      total: Number(raw?.total || 0),
      counts: raw?.counts || {},
      page: Number(raw?.page || 1),
      totalPages: Number(raw?.totalPages || 1),
    };
  },

  async updateApplicationStatus(
    slug: string,
    appId: string | number,
    body: { status?: string; adminNote?: string; isRead?: boolean }
  ) {
    return apiClient.patch<any>(`/jobs/${encodeURIComponent(slug)}/applications/${appId}/status`, body);
  },

  async getMyJobs(page = 1, limit = 50, userId?: string) {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/jobs/user/me", { page, limit });
      const rawList = Array.isArray(raw?.jobs)
        ? raw.jobs
        : Array.isArray(raw?.listings)
          ? raw.listings
          : [];
      const list: JobListing[] = rawList.map(normalizeJobRow);
      return {
        jobs: list,
        total: Number(raw?.total ?? raw?.pagination?.total ?? list.length),
      };
    }
    const mine = userId
      ? jobStore.filter((j) => !j.createdById || j.createdById === userId)
      : [...jobStore];
    return { jobs: mine, total: mine.length };
  },

  async getAdminJobs(params: GetJobsParams = {}) {
    if (!ENV.USE_MOCK_DATA) {
      const raw = await apiClient.get<any>("/jobs/admin", {
        ...params,
        limit: params.limit ?? 20,
      } as unknown as Record<string, string | number | boolean>);
      const rawList = Array.isArray(raw?.jobs)
        ? raw.jobs
        : Array.isArray(raw?.listings)
          ? raw.listings
          : [];
      const list: JobListing[] = rawList.map(normalizeJobRow);
      return {
        jobs: list,
        total: Number(raw?.total ?? raw?.pagination?.total ?? list.length),
        page: Number(raw?.pagination?.page ?? params.page ?? 1),
        limit: Number(raw?.pagination?.limit ?? params.limit ?? 20),
        totalPages: Number(raw?.pagination?.totalPages ?? 1),
        totalAll: Number(raw?.totalAll ?? raw?.pagination?.total ?? list.length),
        incompleteCount: Number(raw?.incompleteCount ?? 0),
        deletedCount: Number(raw?.deletedCount ?? 0),
        todayCount: Number(raw?.todayCount ?? 0),
        statusCounts: raw?.statusCounts ?? {
          pending: 0,
          approved: 0,
          rejected: 0,
        },
      };
    }
    const res = await this.getJobs(params);
    return {
      ...res,
      totalAll: res.total,
      incompleteCount: 0,
      deletedCount: 0,
      todayCount: 0,
      statusCounts: { pending: 0, approved: 0, rejected: 0 },
    };
  },

  async updateJob(id: string, updates: Partial<JobListing>): Promise<JobListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const updated = await apiClient.put<any>(`/jobs/${id}`, updates);
      return updated ? normalizeJobRow(updated) : null;
    }
    const idx = jobStore.findIndex((j) => j.id === id);
    if (idx === -1) return null;
    jobStore[idx] = { ...jobStore[idx], ...updates, updatedAt: new Date().toISOString() };
    return jobStore[idx];
  },

  async saveJobStep(
    idOrSlug: string,
    step: number,
    payload: Record<string, unknown>
  ): Promise<JobListing | null> {
    if (!ENV.USE_MOCK_DATA) {
      const updated = await apiClient.put<any>(`/jobs/${idOrSlug}/step/${step}`, payload);
      return updated ? normalizeJobRow(updated) : null;
    }
    return this.updateJob(idOrSlug, payload as Partial<JobListing>);
  },

  async updateJobStatus(
    id: string,
    status: ListingStatus,
    rejectionReason?: string
  ): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.patch(`/jobs/${id}/status`, {
        status,
        ...(rejectionReason ? { rejectionReason } : {}),
      });
      return true;
    }
    const job = jobStore.find((j) => j.id === id);
    if (!job) return false;
    job.status = status;
    job.updatedAt = new Date().toISOString();
    return true;
  },

  async deleteJob(id: string): Promise<boolean> {
    if (!ENV.USE_MOCK_DATA) {
      await apiClient.delete(`/jobs/${id}`);
      return true;
    }
    jobStore = jobStore.filter((j) => j.id !== id);
    return true;
  },
};
