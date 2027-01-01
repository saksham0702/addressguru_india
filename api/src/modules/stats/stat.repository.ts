import { prisma } from "../../lib/prisma.js";
import {
  resolveListingByType,
  normalizeModuleKey,
  MODEL_BY_KEY,
  getListingDelegate,
  resolveOwnerListingRefs,
  type CanonicalListingModel,
  type CanonicalModuleKey,
} from "../../common/utils/listing-resolver.js";
import type { RecordStatInput } from "./stat.types.js";

export class StatRepository {
  async resolveListing(type: string, slug: string) {
    return resolveListingByType(type, slug);
  }

  async recordEvent(
    listingId: number,
    listingModel: CanonicalListingModel,
    listingOwnerId: number | null,
    data: RecordStatInput
  ) {
    const ipAddress = data.ipAddress || "Unknown";
    const isLongDedup = data.eventType === "view" || data.eventType === "impression";
    // Views & impressions deduplicate per IP over 8h; actionable clicks only guard 10s double-taps
    const dedupMs = isLongDedup ? 8 * 60 * 60 * 1000 : 10 * 1000;
    const cutoff = new Date(Date.now() - dedupMs);

    const existing = await prisma.listingStat.findFirst({
      where: {
        listingId,
        listingModel,
        type: data.eventType,
        ipAddress,
        createdAt: { gte: cutoff },
      },
      select: { id: true, type: true },
    });

    if (existing) {
      return existing;
    }

    const created = await prisma.listingStat.create({
      data: {
        listingId,
        listingModel,
        type: data.eventType,
        userId: data.userId ?? null,
        ipAddress,
        userAgent: data.userAgent ?? null,
      },
    });

    const delegate = getListingDelegate(listingModel);
    const incData: Record<string, any> = {};
    const userIncData: Record<string, any> = {};

    if (data.eventType === "view") {
      incData.views = { increment: 1 };
      userIncData.statsTotalViews = { increment: 1 };
    } else if (data.eventType === "call") {
      incData.callCount = { increment: 1 };
      userIncData.statsTotalCalls = { increment: 1 };
    } else if (data.eventType === "whatsapp") {
      incData.whatsappCount = { increment: 1 };
      userIncData.statsTotalCalls = { increment: 1 };
    } else if (data.eventType === "website_visit") {
      incData.websiteVisitCount = { increment: 1 };
      userIncData.statsTotalWebsiteVisits = { increment: 1 };
    } else if (data.eventType === "impression" && listingModel === "Job") {
      incData.impressions = { increment: 1 };
    } else if (data.eventType === "click" && listingModel === "Job") {
      incData.clicks = { increment: 1 };
    } else if (data.eventType === "application_click" && listingModel === "Job") {
      incData.applicationClicks = { increment: 1 };
    }

    if (Object.keys(incData).length > 0) {
      await delegate.update({ where: { id: listingId }, data: incData }).catch(() => {});
    }
    if (listingOwnerId && Object.keys(userIncData).length > 0) {
      await prisma.user.update({ where: { id: listingOwnerId }, data: userIncData }).catch(() => {});
    }

    return created;
  }

  async getListingStats(listing: any, listingModel: CanonicalListingModel, dateFrom?: string, dateTo?: string) {
    const where: any = { listingId: listing.id, listingModel };
    const createdAt: { gte?: Date; lte?: Date } = {};
    if (dateFrom) {
      const d = new Date(dateFrom);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(0, 0, 0, 0);
        createdAt.gte = d;
      }
    }
    if (dateTo) {
      const d = new Date(dateTo);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        createdAt.lte = d;
      }
    }
    const hasDateFilter = Boolean(createdAt.gte || createdAt.lte);
    if (hasDateFilter) where.createdAt = createdAt;

    const counts = await prisma.listingStat.groupBy({
      by: ["type"],
      where,
      _sum: { count: true },
      _count: { _all: true },
    });

    const raw: Record<string, number> = {};
    for (const item of counts) {
      raw[item.type] = Number(item._sum?.count ?? item._count._all ?? 0);
    }

    const summary = {
      view: hasDateFilter ? raw.view || 0 : Math.max(Number(listing.views || 0), raw.view || 0),
      call: hasDateFilter ? raw.call || 0 : Math.max(Number(listing.callCount || 0), raw.call || 0),
      whatsapp: hasDateFilter ? raw.whatsapp || 0 : Math.max(Number(listing.whatsappCount || 0), raw.whatsapp || 0),
      website_visit: hasDateFilter
        ? raw.website_visit || 0
        : Math.max(Number(listing.websiteVisitCount || 0), raw.website_visit || 0),
      lead: hasDateFilter ? raw.lead || 0 : Math.max(Number(listing.enquiryCount || 0), raw.lead || 0),
      review: hasDateFilter ? raw.review || 0 : Math.max(Number(listing.reviewCount || 0), raw.review || 0),
      impression: hasDateFilter ? raw.impression || 0 : Math.max(Number(listing.impressions || 0), raw.impression || 0),
      click: hasDateFilter ? raw.click || 0 : Math.max(Number(listing.clicks || 0), raw.click || 0),
      application_click: hasDateFilter
        ? raw.application_click || 0
        : Math.max(Number(listing.applicationClicks || 0), raw.application_click || 0),
      applications: Number(listing.applications || 0),
      total: 0,
    };
    summary.total =
      summary.view +
      summary.call +
      summary.whatsapp +
      summary.website_visit +
      summary.lead +
      summary.review;

    return summary;
  }

  async getUserOverview(userId: number) {
    const [bizAgg, propAgg, mktAgg, jobAgg, pendingClaims, ownerRefs] = await Promise.all([
      prisma.businessListing.aggregate({
        where: { createdById: userId, isDeleted: false },
        _count: { id: true },
        _sum: {
          views: true,
          callCount: true,
          whatsappCount: true,
          enquiryCount: true,
          websiteVisitCount: true,
          reviewCount: true,
        },
      }),
      prisma.propertyListing.aggregate({
        where: { createdById: userId, isDeleted: false },
        _count: { id: true },
        _sum: {
          views: true,
          callCount: true,
          whatsappCount: true,
          enquiryCount: true,
          websiteVisitCount: true,
          reviewCount: true,
        },
      }),
      prisma.marketplaceListing.aggregate({
        where: { createdById: userId, isDeleted: false },
        _count: { id: true },
        _sum: {
          views: true,
          callCount: true,
          whatsappCount: true,
          enquiryCount: true,
          websiteVisitCount: true,
          reviewCount: true,
        },
      }),
      prisma.jobListing.aggregate({
        where: { createdById: userId, isDeleted: false },
        _count: { id: true },
        _sum: {
          views: true,
          callCount: true,
          whatsappCount: true,
          enquiryCount: true,
          websiteVisitCount: true,
          reviewCount: true,
          impressions: true,
          clicks: true,
          applications: true,
          applicationClicks: true,
        },
      }),
      prisma.listingClaim.count({
        where: { claimedById: userId, status: "pending", isDeleted: false },
      }),
      resolveOwnerListingRefs(userId),
    ]);

    const num = (v: unknown) => Number(v || 0);
    const totalViews =
      num(bizAgg._sum.views) + num(propAgg._sum.views) + num(mktAgg._sum.views) + num(jobAgg._sum.views);
    const totalCalls =
      num(bizAgg._sum.callCount) +
      num(propAgg._sum.callCount) +
      num(mktAgg._sum.callCount) +
      num(jobAgg._sum.callCount);
    const totalWhatsapp =
      num(bizAgg._sum.whatsappCount) +
      num(propAgg._sum.whatsappCount) +
      num(mktAgg._sum.whatsappCount) +
      num(jobAgg._sum.whatsappCount);
    const totalEnquiries =
      num(bizAgg._sum.enquiryCount) +
      num(propAgg._sum.enquiryCount) +
      num(mktAgg._sum.enquiryCount) +
      num(jobAgg._sum.enquiryCount);
    const totalWebsiteVisits =
      num(bizAgg._sum.websiteVisitCount) +
      num(propAgg._sum.websiteVisitCount) +
      num(mktAgg._sum.websiteVisitCount) +
      num(jobAgg._sum.websiteVisitCount);
    const totalReviews =
      num(bizAgg._sum.reviewCount) +
      num(propAgg._sum.reviewCount) +
      num(mktAgg._sum.reviewCount) +
      num(jobAgg._sum.reviewCount);

    // Real 7-day daily trend scoped strictly to the user's own listings
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const dayBuckets: Array<{ date: string; label: string; views: number; calls: number; whatsapp: number; leads: number }> = [];
    const bucketMap = new Map<string, (typeof dayBuckets)[number]>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(sevenDaysAgo.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", { weekday: "short" });
      const entry = { date: iso, label, views: 0, calls: 0, whatsapp: 0, leads: 0 };
      dayBuckets.push(entry);
      bucketMap.set(iso, entry);
    }

    if (ownerRefs.length > 0) {
      const orClauses = ownerRefs.map((ref) => ({
        listingModel: ref.listingModel,
        listingId: { in: ref.ids },
      }));

      const recentStats = await prisma.listingStat.findMany({
        where: {
          createdAt: { gte: sevenDaysAgo },
          type: { in: ["view", "call", "whatsapp", "lead"] },
          OR: orClauses,
        },
        select: { type: true, count: true, createdAt: true },
      });

      for (const s of recentStats) {
        const key = s.createdAt.toISOString().slice(0, 10);
        const bucket = bucketMap.get(key);
        if (!bucket) continue;
        const c = Number(s.count || 1);
        if (s.type === "view") bucket.views += c;
        else if (s.type === "call") bucket.calls += c;
        else if (s.type === "whatsapp") bucket.whatsapp += c;
        else if (s.type === "lead") bucket.leads += c;
      }
    }

    const userRow = await prisma.user.findUnique({
      where: { id: userId },
      select: { statsRating: true },
    });

    return {
      totalViews,
      totalCalls,
      totalWhatsapp,
      totalEnquiries,
      totalLeads: totalEnquiries,
      totalWebsiteVisits,
      totalReviews,
      avgRating: Number(userRow?.statsRating || 0),
      totalApplications: num(jobAgg._sum.applications),
      pendingClaims,
      modules: {
        business: { count: bizAgg._count.id, views: num(bizAgg._sum.views), calls: num(bizAgg._sum.callCount), whatsapp: num(bizAgg._sum.whatsappCount), enquiries: num(bizAgg._sum.enquiryCount) },
        property: { count: propAgg._count.id, views: num(propAgg._sum.views), calls: num(propAgg._sum.callCount), whatsapp: num(propAgg._sum.whatsappCount), enquiries: num(propAgg._sum.enquiryCount) },
        marketplace: { count: mktAgg._count.id, views: num(mktAgg._sum.views), calls: num(mktAgg._sum.callCount), whatsapp: num(mktAgg._sum.whatsappCount), enquiries: num(mktAgg._sum.enquiryCount) },
        job: { count: jobAgg._count.id, views: num(jobAgg._sum.views), calls: num(jobAgg._sum.callCount), whatsapp: num(jobAgg._sum.whatsappCount), enquiries: num(jobAgg._sum.enquiryCount), applications: num(jobAgg._sum.applications), impressions: num(jobAgg._sum.impressions), clicks: num(jobAgg._sum.clicks) },
      },
      dailyTrend: dayBuckets,
    };
  }

  private getModuleTarget(moduleType: string) {
    const moduleKey: CanonicalModuleKey = normalizeModuleKey(moduleType) || "business";
    const modelName: CanonicalListingModel = MODEL_BY_KEY[moduleKey];
    const delegate = getListingDelegate(modelName);
    return { moduleKey, modelName, delegate };
  }

  async getCategoryListingCounts(type: string) {
    const { delegate } = this.getModuleTarget(type);

    const [catGroups, catCityGroups] = await Promise.all([
      delegate.groupBy({
        by: ["categoryId"],
        where: { isDeleted: false, status: "APPROVED" },
        _count: { _all: true },
        _sum: { views: true },
      }),
      delegate.groupBy({
        by: ["categoryId", "cityId"],
        where: { isDeleted: false, status: "APPROVED", cityId: { not: null } },
        _count: { _all: true },
      }),
    ]);

    const totalByCategory: Record<string, number> = {};
    const viewsByCategory: Record<string, number> = {};
    for (const row of catGroups) {
      totalByCategory[String(row.categoryId)] = row._count._all;
      viewsByCategory[String(row.categoryId)] = Number(row._sum?.views || 0);
    }

    const byCategoryAndCity: Record<string, Record<string, number>> = {};
    for (const row of catCityGroups) {
      const catKey = String(row.categoryId);
      const cityKey = String(row.cityId);
      if (!byCategoryAndCity[catKey]) {
        byCategoryAndCity[catKey] = {};
      }
      byCategoryAndCity[catKey][cityKey] = row._count._all;
    }

    return { totalByCategory, viewsByCategory, byCategoryAndCity };
  }

  async getAdminModuleTracking(params: {
    module: string;
    categoryId?: number | undefined;
    cityId?: number | undefined;
    search?: string | undefined;
    sortBy?: string | undefined;
    activity?: string | undefined;
    minViews?: number | undefined;
    dateFrom?: string | undefined;
    dateTo?: string | undefined;
    page: number;
    limit: number;
  }) {
    const { moduleKey, modelName, delegate } = this.getModuleTarget(params.module);
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;
    const sortBy = String(params.sortBy || "views").trim();
    const activity = String(params.activity || "").trim().toLowerCase();
    const minViews =
      typeof params.minViews === "number" && !Number.isNaN(params.minViews) && params.minViews > 0
        ? params.minViews
        : 0;
    const titleField = moduleKey === "business" ? "businessName" : "title";

    const createdAtFilter: { gte?: Date; lte?: Date } = {};
    if (params.dateFrom) {
      const d = new Date(params.dateFrom);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(0, 0, 0, 0);
        createdAtFilter.gte = d;
      }
    }
    if (params.dateTo) {
      const d = new Date(params.dateTo);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        createdAtFilter.lte = d;
      }
    }
    const hasDateFilter = Boolean(createdAtFilter.gte || createdAtFilter.lte);

    const where: Record<string, any> = {
      isDeleted: false,
      status: "APPROVED",
    };

    if (params.categoryId && !Number.isNaN(params.categoryId)) where.categoryId = params.categoryId;
    if (params.cityId && !Number.isNaN(params.cityId)) where.cityId = params.cityId;
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { [titleField]: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
      ];
    }

    // Apply activity & minViews filters directly in SQL using cached columns whenever no date range filter is set
    if (!hasDateFilter) {
      if (minViews > 0) where.views = { gte: minViews };
      if (activity === "has_calls") where.callCount = { gt: 0 };
      else if (activity === "no_calls") where.callCount = 0;
      else if (activity === "has_whatsapp") where.whatsappCount = { gt: 0 };
      else if (activity === "has_leads") where.enquiryCount = { gt: 0 };
      else if (activity === "has_views") where.views = { gt: Math.max(0, minViews - 1) };
      else if (activity === "no_views") where.views = 0;
      else if (activity === "has_website_clicks") where.websiteVisitCount = { gt: 0 };
    }

    const select: Record<string, any> = {
      id: true,
      [titleField]: true,
      slug: true,
      views: true,
      callCount: true,
      whatsappCount: true,
      enquiryCount: true,
      websiteVisitCount: true,
      rating: true,
      reviewCount: true,
      createdAt: true,
      createdBy: {
        select: { id: true, name: true, email: true, phone: true },
      },
    };

    if (moduleKey === "job") {
      select.impressions = true;
      select.clicks = true;
      select.applications = true;
      select.applicationClicks = true;
    }

    const cachedDbSortMap: Record<string, any> = {
      views: { views: "desc" },
      recent: { createdAt: "desc" },
      calls: { callCount: "desc" },
      whatsapp: { whatsappCount: "desc" },
      leads: { enquiryCount: "desc" },
      websiteVisits: { websiteVisitCount: "desc" },
      rating: { rating: "desc" },
      impressions: { impressions: "desc" },
      clicks: { clicks: "desc" },
      applicationClicks: { applicationClicks: "desc" },
    };

    const isDirectDbSort =
      !hasDateFilter &&
      activity !== "active_7d" &&
      Boolean(cachedDbSortMap[sortBy]);
    const dbOrderBy = cachedDbSortMap[sortBy] || { views: "desc" };

    const [
      totalDb,
      rows,
      businessCount,
      jobCount,
      propertyCount,
      marketplaceCount,
      globalStatGroups,
    ] = await Promise.all([
      delegate.count({ where }),
      delegate.findMany({
        where,
        orderBy: dbOrderBy,
        ...(isDirectDbSort ? { skip, take: limit } : { take: 5000 }),
        select,
      }),
      prisma.businessListing.count({ where: { isDeleted: false, status: "APPROVED" } }),
      prisma.jobListing.count({ where: { isDeleted: false, status: "APPROVED" } }),
      prisma.propertyListing.count({ where: { isDeleted: false, status: "APPROVED" } }),
      prisma.marketplaceListing.count({ where: { isDeleted: false, status: "APPROVED" } }),
      prisma.listingStat.groupBy({
        by: ["listingModel", "type"],
        ...(hasDateFilter ? { where: { createdAt: createdAtFilter } } : {}),
        _sum: { count: true },
        _count: { _all: true },
      }),
    ]);

    const listingIds = rows.map((r: any) => r.id);
    const statMap: Record<number, Record<string, number>> = {};
    const lastMap: Record<number, Record<string, string | null>> = {};
    const enquiryMap: Record<number, number> = {};
    const lastLeadMap: Record<number, string | null> = {};

    if (listingIds.length > 0) {
      const [statGroups, enquiryGroups] = await Promise.all([
        prisma.listingStat.groupBy({
          by: ["listingId", "type"],
          where: {
            listingModel: modelName,
            listingId: { in: listingIds },
            ...(hasDateFilter ? { createdAt: createdAtFilter } : {}),
          },
          _sum: { count: true },
          _count: { _all: true },
          _max: { createdAt: true },
        }),
        prisma.listingEnquiry.groupBy({
          by: ["listingId"],
          where: {
            listingModel: modelName,
            listingId: { in: listingIds },
            isDeleted: false,
            ...(hasDateFilter ? { createdAt: createdAtFilter } : {}),
          },
          _count: { _all: true },
          _max: { createdAt: true },
        }),
      ]);

      for (const s of statGroups) {
        const entry = (statMap[s.listingId] ??= {});
        entry[s.type] = Number(s._sum?.count ?? s._count._all ?? 0);
        const lEntry = (lastMap[s.listingId] ??= {});
        lEntry[s.type] = s._max?.createdAt ? s._max.createdAt.toISOString() : null;
      }

      for (const e of enquiryGroups) {
        enquiryMap[e.listingId] = e._count._all;
        lastLeadMap[e.listingId] = e._max?.createdAt ? e._max.createdAt.toISOString() : null;
      }
    }

    const pickMaxDate = (dates: Array<string | null | undefined>): string | null => {
      let best: string | null = null;
      let bestMs = 0;
      for (const d of dates) {
        if (!d) continue;
        const ms = new Date(d).getTime();
        if (!Number.isNaN(ms) && ms > bestMs) {
          bestMs = ms;
          best = d;
        }
      }
      return best;
    };

    let items = rows.map((row: any) => {
      const s = statMap[row.id] || {};
      const last = lastMap[row.id] || {};
      const views = hasDateFilter ? s.view || 0 : Math.max(row.views || 0, s.view || 0);
      const calls = hasDateFilter ? s.call || 0 : Math.max(row.callCount || 0, s.call || 0);
      const websiteVisits = hasDateFilter
        ? s.website_visit || 0
        : Math.max(row.websiteVisitCount || 0, s.website_visit || 0);
      const whatsapp = hasDateFilter
        ? s.whatsapp || 0
        : Math.max(row.whatsappCount || 0, s.whatsapp || 0);
      const leads = hasDateFilter
        ? Math.max(enquiryMap[row.id] || 0, s.lead || 0)
        : Math.max(row.enquiryCount || 0, enquiryMap[row.id] || 0, s.lead || 0);
      const impressions = hasDateFilter
        ? s.impression || 0
        : Math.max(row.impressions || 0, s.impression || 0);
      const clicks = hasDateFilter
        ? s.click || 0
        : Math.max(row.clicks || 0, s.click || 0);
      const applicationClicks = hasDateFilter
        ? s.application_click || 0
        : Math.max(row.applicationClicks || 0, s.application_click || 0);
      const totalActions =
        moduleKey === "job"
          ? clicks + applicationClicks + leads
          : calls + whatsapp + websiteVisits + leads;

      const stats: Record<string, number> = {
        views,
        calls,
        websiteVisits,
        whatsapp,
        leads,
        totalActions,
        rating: Number(row.rating || 0),
        reviewCount: Number(row.reviewCount || 0),
      };
      if (moduleKey === "job") {
        stats.impressions = impressions;
        stats.clicks = clicks;
        stats.applicationClicks = applicationClicks;
        stats.applications = Number(row.applications || 0);
      }

      const lastLeadAt = pickMaxDate([last.lead, lastLeadMap[row.id]]);
      const lastEvents = {
        lastViewAt: last.view || null,
        lastCallAt: last.call || null,
        lastWhatsappAt: last.whatsapp || null,
        lastWebsiteVisitAt: last.website_visit || null,
        lastLeadAt,
        lastClickAt: last.click || null,
        lastApplicationClickAt: last.application_click || null,
        lastActivityAt: pickMaxDate([
          last.view,
          last.call,
          last.whatsapp,
          last.website_visit,
          lastLeadAt,
          last.click,
          last.application_click,
          last.review,
        ]),
      };

      return {
        id: row.id,
        title: row.businessName || row.title || "Untitled",
        slug: row.slug,
        createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
        user: row.createdBy || null,
        stats,
        lastEvents,
      };
    });

    if (hasDateFilter && minViews > 0) {
      items = items.filter((item: any) => Number(item.stats?.views || 0) >= minViews);
    }

    if (activity === "active_7d" || hasDateFilter) {
      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      items = items.filter((item: any) => {
        const st = item.stats || {};
        const le = item.lastEvents || {};
        if (activity === "has_calls") return st.calls > 0;
        if (activity === "no_calls") return st.calls === 0;
        if (activity === "has_whatsapp") return st.whatsapp > 0;
        if (activity === "has_leads") return st.leads > 0;
        if (activity === "has_views") return st.views > 0;
        if (activity === "no_views") return st.views === 0;
        if (activity === "has_website_clicks") return st.websiteVisits > 0;
        if (activity === "active_7d") {
          return Boolean(
            le.lastActivityAt && new Date(le.lastActivityAt).getTime() >= sevenDaysAgo
          );
        }
        return true;
      });
    }

    let total = totalDb;
    if (!isDirectDbSort) {
      total = items.length;
      const toMs = (dt?: string | null) => (dt ? new Date(dt).getTime() || 0 : 0);
      items.sort((a: any, b: any) => {
        if (sortBy === "recent") return toMs(b.createdAt) - toMs(a.createdAt);
        if (sortBy === "lastCall") {
          const d = toMs(b.lastEvents?.lastCallAt) - toMs(a.lastEvents?.lastCallAt);
          return d !== 0 ? d : (b.stats?.calls || 0) - (a.stats?.calls || 0);
        }
        if (sortBy === "lastWhatsapp") {
          const d = toMs(b.lastEvents?.lastWhatsappAt) - toMs(a.lastEvents?.lastWhatsappAt);
          return d !== 0 ? d : (b.stats?.whatsapp || 0) - (a.stats?.whatsapp || 0);
        }
        if (sortBy === "lastView") {
          const d = toMs(b.lastEvents?.lastViewAt) - toMs(a.lastEvents?.lastViewAt);
          return d !== 0 ? d : (b.stats?.views || 0) - (a.stats?.views || 0);
        }
        if (sortBy === "lastActivity") {
          const d = toMs(b.lastEvents?.lastActivityAt) - toMs(a.lastEvents?.lastActivityAt);
          return d !== 0 ? d : (b.stats?.totalActions || 0) - (a.stats?.totalActions || 0);
        }
        const d = Number(b.stats?.[sortBy] || 0) - Number(a.stats?.[sortBy] || 0);
        if (d !== 0) return d;
        return Number(b.stats?.views || 0) - Number(a.stats?.views || 0);
      });
      items = items.slice(skip, skip + limit);
    }

    const summary: Record<string, Record<string, number>> = {
      business: { listings: businessCount, view: 0, call: 0, whatsapp: 0, website_visit: 0, lead: 0 },
      job: { listings: jobCount, view: 0, impression: 0, click: 0, application_click: 0, lead: 0 },
      property: { listings: propertyCount, view: 0, call: 0, whatsapp: 0, lead: 0 },
      marketplace: { listings: marketplaceCount, view: 0, call: 0, whatsapp: 0, lead: 0 },
    };

    const modelToKey: Record<string, string> = {
      BusinessListing: "business",
      Job: "job",
      PropertyListing: "property",
      MarketplaceListing: "marketplace",
    };

    // Use _sum.count instead of _count._all so legacy summed rows are never undercounted
    for (const g of globalStatGroups) {
      const k = modelToKey[g.listingModel];
      if (k && summary[k]) {
        summary[k][g.type] = Number(g._sum?.count ?? g._count._all ?? 0);
      }
    }

    // Ensure summary `view` reflects cached listing totals when no date filter is set
    if (!hasDateFilter) {
      const [bV, jV, pV, mV] = await Promise.all([
        prisma.businessListing.aggregate({ where: { isDeleted: false, status: "APPROVED" }, _sum: { views: true } }),
        prisma.jobListing.aggregate({ where: { isDeleted: false, status: "APPROVED" }, _sum: { views: true } }),
        prisma.propertyListing.aggregate({ where: { isDeleted: false, status: "APPROVED" }, _sum: { views: true } }),
        prisma.marketplaceListing.aggregate({ where: { isDeleted: false, status: "APPROVED" }, _sum: { views: true } }),
      ]);
      summary.business!.view = Math.max(summary.business!.view || 0, Number(bV._sum.views || 0));
      summary.job!.view = Math.max(summary.job!.view || 0, Number(jV._sum.views || 0));
      summary.property!.view = Math.max(summary.property!.view || 0, Number(pV._sum.views || 0));
      summary.marketplace!.view = Math.max(summary.marketplace!.view || 0, Number(mV._sum.views || 0));
    }

    return {
      module: moduleKey,
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary,
    };
  }
}

export const statRepository = new StatRepository();
