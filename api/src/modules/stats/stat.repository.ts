import { prisma } from "../../lib/prisma.js";
import type { RecordStatInput } from "./stat.types.js";

export class StatRepository {
  async resolveListing(type: string, slug: string) {
    const norm = type.toLowerCase().replace(/s$/, "");

    if (norm === "business") {
      const listing = await prisma.businessListing.findFirst({
        where: { slug, isDeleted: false },
      });
      return listing ? { listing, modelName: "BusinessListing" } : null;
    }

    if (norm === "job") {
      const listing = await prisma.jobListing.findFirst({
        where: { slug, isDeleted: false },
      });
      return listing ? { listing, modelName: "Job" } : null;
    }

    if (norm === "property") {
      const listing = await prisma.propertyListing.findFirst({
        where: { slug, isDeleted: false },
      });
      return listing ? { listing, modelName: "PropertyListing" } : null;
    }

    if (norm === "marketplace" || norm === "market") {
      const listing = await prisma.marketplaceListing.findFirst({
        where: { slug, isDeleted: false },
      });
      return listing ? { listing, modelName: "MarketplaceListing" } : null;
    }

    return null;
  }

  async recordEvent(listingId: number, listingModel: string, data: RecordStatInput) {
    const eightHoursAgo = new Date(Date.now() - 8 * 60 * 60 * 1000);
    const ipAddress = data.ipAddress || "Unknown";

    const existing = await prisma.listingStat.findFirst({
      where: {
        listingId,
        listingModel,
        type: data.eventType,
        ipAddress,
        createdAt: { gte: eightHoursAgo },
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

    if (data.eventType === "view") {
      const delegate =
        listingModel === "Job"
          ? prisma.jobListing
          : listingModel === "PropertyListing"
            ? prisma.propertyListing
            : listingModel === "MarketplaceListing"
              ? prisma.marketplaceListing
              : prisma.businessListing;
      (delegate as any)
        .update({
          where: { id: listingId },
          data: { views: { increment: 1 } },
        })
        .catch(() => {});
    }

    return created;
  }

  async getListingStats(listingId: number, listingModel: string) {
    const counts = await prisma.listingStat.groupBy({
      by: ["type"],
      where: {
        listingId,
        listingModel,
      },
      _count: { _all: true },
    });

    const summary: Record<string, number> = {
      view: 0,
      call: 0,
      website_visit: 0,
      lead: 0,
      review: 0,
      whatsapp: 0,
      impression: 0,
      click: 0,
      application_click: 0,
      total: 0,
    };

    for (const item of counts) {
      summary[item.type] = item._count._all;
      summary.total = (summary.total || 0) + item._count._all;
    }

    return summary;
  }

  private getModuleTarget(moduleType: string) {
    const norm = (moduleType || "business").toLowerCase().replace(/s$/, "");
    if (norm === "job") {
      return { moduleKey: "job", modelName: "Job", delegate: prisma.jobListing as any };
    }
    if (norm === "property" || norm === "propertie") {
      return { moduleKey: "property", modelName: "PropertyListing", delegate: prisma.propertyListing as any };
    }
    if (norm === "marketplace" || norm === "market") {
      return { moduleKey: "marketplace", modelName: "MarketplaceListing", delegate: prisma.marketplaceListing as any };
    }
    return { moduleKey: "business", modelName: "BusinessListing", delegate: prisma.businessListing as any };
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

    if (params.categoryId && !Number.isNaN(params.categoryId)) {
      where.categoryId = params.categoryId;
    }
    if (params.cityId && !Number.isNaN(params.cityId)) {
      where.cityId = params.cityId;
    }
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { [titleField]: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
      ];
    }

    const select: Record<string, any> = {
      id: true,
      [titleField]: true,
      slug: true,
      views: true,
      createdAt: true,
      createdBy: {
        select: { id: true, name: true, email: true, phone: true },
      },
    };

    if (moduleKey === "job") {
      select.impressions = true;
      select.clicks = true;
      select.applicationClicks = true;
    }

    const hasPostFilter = Boolean(activity) || minViews > 0 || hasDateFilter;
    const isDirectDbSort = !hasPostFilter && (sortBy === "views" || sortBy === "recent");
    const dbOrderBy =
      sortBy === "recent" ? { createdAt: "desc" } : { views: "desc" };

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
        ...(isDirectDbSort ? { skip, take: limit } : { take: 500 }),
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
      const calls = s.call || 0;
      const websiteVisits = s.website_visit || 0;
      const whatsapp = s.whatsapp || 0;
      const leads = Math.max(enquiryMap[row.id] || 0, s.lead || 0);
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
          ? clicks + applicationClicks
          : calls + whatsapp + websiteVisits + leads;

      const stats: Record<string, number> = {
        views,
        calls,
        websiteVisits,
        whatsapp,
        leads,
        totalActions,
      };
      if (moduleKey === "job") {
        stats.impressions = impressions;
        stats.clicks = clicks;
        stats.applicationClicks = applicationClicks;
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

    if (minViews > 0) {
      items = items.filter((item: any) => Number(item.stats?.views || 0) >= minViews);
    }

    if (activity) {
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
      job: { listings: jobCount, view: 0, impression: 0, click: 0, application_click: 0 },
      property: { listings: propertyCount, view: 0, call: 0, whatsapp: 0, lead: 0 },
      marketplace: { listings: marketplaceCount, view: 0, call: 0, whatsapp: 0, lead: 0 },
    };

    const modelToKey: Record<string, string> = {
      BusinessListing: "business",
      Job: "job",
      PropertyListing: "property",
      MarketplaceListing: "marketplace",
    };

    for (const g of globalStatGroups) {
      const k = modelToKey[g.listingModel];
      if (k && summary[k]) {
        summary[k][g.type] = g._count._all;
      }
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
