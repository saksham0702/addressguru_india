"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { ENV } from "@/config/env";
import { apiClient } from "@/lib/http/apiClient";
import { catalogService } from "@/services/catalog.service";
import {
  ActivityLogRecord,
  AdditionalFieldConfig,
  BlogCategoryItem,
  BlogPost,
  BrokenLinkRecord,
  CategorySeoEntry,
  FlashDealItem,
  FollowUpConfigOption,
  GbpPlaceResult,
  GbpSearchHistory,
  MessageTemplate,
  PlatformFeature,
  User,
  WebsiteAuditRecord,
  WhatsappCampaign,
} from "@/types";
import {
  MOCK_ACTIVITY_LOGS,
  MOCK_ADDITIONAL_FIELDS,
  MOCK_BLOG_CATEGORIES,
  MOCK_BLOGS,
  MOCK_BROKEN_LINKS,
  MOCK_FLASH_DEALS,
  MOCK_FOLLOWUP_CONFIGS,
  MOCK_GBP_PLACES,
  MOCK_GBP_SEARCHES,
  MOCK_PLATFORM_FEATURES,
  MOCK_SEO_ENTRIES,
  MOCK_TEMPLATES,
  MOCK_USERS,
  MOCK_WEBSITE_AUDITS,
  MOCK_WA_CAMPAIGNS,
} from "@/data/mock";

export interface WhatsappConnectionState {
  status: "connected" | "disconnected";
  phoneNumber: string;
  label: string;
  connectedAt?: string;
}

interface AdminContextValue {
  // WhatsApp connection state
  waStatus: WhatsappConnectionState;
  scannerOpen: boolean;
  openScanner: () => void;
  closeScanner: () => void;
  connectWhatsapp: (label?: string) => void;
  disconnectWhatsapp: () => void;

  // CRM Followup Options
  followupConfigs: FollowUpConfigOption[];
  setFollowupConfigs: React.Dispatch<React.SetStateAction<FollowUpConfigOption[]>>;

  // Message Templates
  templates: MessageTemplate[];
  setTemplates: React.Dispatch<React.SetStateAction<MessageTemplate[]>>;

  // Platform Features
  features: PlatformFeature[];
  setFeatures: React.Dispatch<React.SetStateAction<PlatformFeature[]>>;

  // Admin Users
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;

  // Blogs & Blog Categories
  blogs: BlogPost[];
  setBlogs: React.Dispatch<React.SetStateAction<BlogPost[]>>;
  blogCategories: BlogCategoryItem[];
  setBlogCategories: React.Dispatch<React.SetStateAction<BlogCategoryItem[]>>;

  // SEO Content & Additional Fields
  seoEntries: CategorySeoEntry[];
  setSeoEntries: React.Dispatch<React.SetStateAction<CategorySeoEntry[]>>;
  additionalFields: AdditionalFieldConfig[];
  setAdditionalFields: React.Dispatch<React.SetStateAction<AdditionalFieldConfig[]>>;

  // Tools: Logs, Broken Links, Audits, GBP, Campaigns, Flash Deals
  logs: ActivityLogRecord[];
  refreshLogs: () => Promise<void>;
  brokenLinks: BrokenLinkRecord[];
  setBrokenLinks: React.Dispatch<React.SetStateAction<BrokenLinkRecord[]>>;
  audits: WebsiteAuditRecord[];
  setAudits: React.Dispatch<React.SetStateAction<WebsiteAuditRecord[]>>;
  gbpPlaces: GbpPlaceResult[];
  setGbpPlaces: React.Dispatch<React.SetStateAction<GbpPlaceResult[]>>;
  gbpSearches: GbpSearchHistory[];
  setGbpSearches: React.Dispatch<React.SetStateAction<GbpSearchHistory[]>>;
  campaigns: WhatsappCampaign[];
  setCampaigns: React.Dispatch<React.SetStateAction<WhatsappCampaign[]>>;
  flashDeals: FlashDealItem[];
  setFlashDeals: React.Dispatch<React.SetStateAction<FlashDealItem[]>>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminContextProvider({ children }: { children: React.ReactNode }) {
  const [waStatus, setWaStatus] = useState<WhatsappConnectionState>({
    status: "connected",
    phoneNumber: "+91 93897 75269",
    label: "AddressGuru India Desk",
    connectedAt: new Date().toISOString(),
  });
  const [scannerOpen, setScannerOpen] = useState(false);

  const [followupConfigs, setFollowupConfigs] = useState<FollowUpConfigOption[]>(
    MOCK_FOLLOWUP_CONFIGS
  );
  const [templates, setTemplates] = useState<MessageTemplate[]>(MOCK_TEMPLATES);
  const [features, setFeatures] = useState<PlatformFeature[]>(
    ENV.USE_MOCK_DATA ? MOCK_PLATFORM_FEATURES : []
  );
  const [users, setUsers] = useState<User[]>(ENV.USE_MOCK_DATA ? MOCK_USERS : []);
  const [blogs, setBlogs] = useState<BlogPost[]>(
    ENV.USE_MOCK_DATA ? MOCK_BLOGS.map((b) => ({ ...b, status: b.status || "approved" })) : []
  );
  const [blogCategories, setBlogCategories] = useState<BlogCategoryItem[]>(
    ENV.USE_MOCK_DATA ? MOCK_BLOG_CATEGORIES : []
  );
  const [seoEntries, setSeoEntries] = useState<CategorySeoEntry[]>(
    ENV.USE_MOCK_DATA ? MOCK_SEO_ENTRIES : []
  );
  const [additionalFields, setAdditionalFields] = useState<AdditionalFieldConfig[]>(
    ENV.USE_MOCK_DATA ? MOCK_ADDITIONAL_FIELDS : []
  );
  const [logs, setLogs] = useState<ActivityLogRecord[]>([]);
  const [brokenLinks, setBrokenLinks] = useState<BrokenLinkRecord[]>(MOCK_BROKEN_LINKS);
  const [audits, setAudits] = useState<WebsiteAuditRecord[]>(MOCK_WEBSITE_AUDITS);
  const [gbpPlaces, setGbpPlaces] = useState<GbpPlaceResult[]>(MOCK_GBP_PLACES);
  const [gbpSearches, setGbpSearches] = useState<GbpSearchHistory[]>(MOCK_GBP_SEARCHES);
  const [campaigns, setCampaigns] = useState<WhatsappCampaign[]>(MOCK_WA_CAMPAIGNS);
  const [flashDeals, setFlashDeals] = useState<FlashDealItem[]>(MOCK_FLASH_DEALS);

  const refreshLogs = async () => {
    if (ENV.USE_MOCK_DATA || !apiClient.hasAuthToken()) return;
    const res = await apiClient.get<{ logs?: ActivityLogRecord[] }>("/logs?limit=200").catch(() => null);
    if (res && Array.isArray(res.logs)) {
      setLogs(res.logs);
    }
  };

  useEffect(() => {
    if (ENV.USE_MOCK_DATA || !apiClient.hasAuthToken()) return;
    let active = true;

    Promise.all([
      catalogService.getUsers().catch(() => null),
      catalogService.getBlogCategories().catch(() => null),
      apiClient.get<any>("/blogs/admin/all").catch(() => null),
      apiClient.get<any>("/features").catch(() => null),
      apiClient.get<any>("/additional-fields").catch(() => null),
      apiClient.get<{ logs?: ActivityLogRecord[] }>("/logs?limit=200").catch(() => null),
      apiClient.get<any>("/seo-content").catch(() => null),
    ]).then(([usersList, blogCats, adminBlogsRes, featuresRes, fieldsRes, logsRes, seoRes]) => {
      if (!active) return;
      if (Array.isArray(usersList)) {
        setUsers(
          usersList.map((u: any) => ({
            ...u,
            id: String(u.id),
            role: Array.isArray(u.roles)
              ? u.roles.includes("ADMIN")
                ? "admin"
                : u.roles.includes("MODERATOR")
                  ? "editor"
                  : "user"
              : u.role || "user",
          }))
        );
      }
      if (Array.isArray(blogCats)) {
        setBlogCategories(
          blogCats.map((c: any) => ({
            ...c,
            id: String(c.id),
            count: Number(c._count?.blogs ?? c.count ?? 0),
          }))
        );
      }
      const adminBlogs = Array.isArray(adminBlogsRes?.blogs)
        ? adminBlogsRes.blogs
        : Array.isArray(adminBlogsRes)
          ? adminBlogsRes
          : null;
      if (adminBlogs) {
        setBlogs(
          adminBlogs.map((b: any) => ({
            ...b,
            id: String(b.id),
            category: b.category?.name || b.category || "General",
            categorySlug: b.category?.slug || b.categorySlug || "general",
            author: b.author?.name || b.author || "Editorial",
            readTime: b.readTime || (b.readingTime ? `${b.readingTime} min read` : "3 min read"),
          }))
        );
      }
      const feats = Array.isArray(featuresRes) ? featuresRes : featuresRes?.features;
      if (Array.isArray(feats)) {
        const typeMap: Record<string, PlatformFeature["type"]> = {
          FACILITY: "facilities",
          SERVICE: "services",
          COURSE: "courses",
          PAYMENT_MODE: "paymentModes",
          facilities: "facilities",
          services: "services",
          courses: "courses",
          paymentModes: "paymentModes",
        };
        setFeatures(
          feats.map((f: any) => ({
            ...f,
            id: String(f.id),
            type: typeMap[String(f.type)] || "facilities",
          }))
        );
      }
      const fields = Array.isArray(fieldsRes) ? fieldsRes : fieldsRes?.fields;
      if (Array.isArray(fields)) {
        setAdditionalFields(
          fields.map((f: any) => ({
            ...f,
            id: String(f.id),
            categoryId: String(f.categoryId),
            options: Array.isArray(f.options)
              ? f.options
              : Array.isArray(f.dropdownItems) && f.dropdownItems.length > 0
                ? f.dropdownItems
                : Array.isArray(f.checkboxItems)
                  ? f.checkboxItems
                  : [],
            location:
              f.location ||
              (f.isLogo
                ? "logo"
                : f.isQuickinfo
                  ? "quickinfo"
                  : f.isDescription
                    ? "description"
                    : "additional"),
            showInsideForm: f.showInsideForm ?? f.isInsideForm ?? true,
            filterOut: f.filterOut ?? f.isFilterOut ?? false,
          }))
        );
      }
      if (logsRes && Array.isArray(logsRes.logs)) {
        setLogs(logsRes.logs);
      }
      if (Array.isArray(seoRes)) {
        setSeoEntries(
          seoRes.map((s: any) => ({
            id: String(s.id),
            categoryId: String(s.categoryId),
            categoryName: s.category?.name || "",
            cityId: String(s.cityId),
            cityName: s.city?.name || "",
            heading: s.heading || "",
            contentHtml: s.contentHtml || "",
            faqs: Array.isArray(s.faqs) ? s.faqs : [],
            updatedAt: s.updatedAt || new Date().toISOString(),
          }))
        );
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const connectWhatsapp = (label?: string) => {
    setWaStatus({
      status: "connected",
      phoneNumber: "+91 93897 75269",
      label: label?.trim() || "AddressGuru India Desk",
      connectedAt: new Date().toISOString(),
    });
  };

  const disconnectWhatsapp = () => {
    setWaStatus({
      status: "disconnected",
      phoneNumber: "",
      label: "",
    });
  };

  return (
    <AdminContext.Provider
      value={{
        waStatus,
        scannerOpen,
        openScanner: () => setScannerOpen(true),
        closeScanner: () => setScannerOpen(false),
        connectWhatsapp,
        disconnectWhatsapp,
        followupConfigs,
        setFollowupConfigs,
        templates,
        setTemplates,
        features,
        setFeatures,
        users,
        setUsers,
        blogs,
        setBlogs,
        blogCategories,
        setBlogCategories,
        seoEntries,
        setSeoEntries,
        additionalFields,
        setAdditionalFields,
        logs,
        refreshLogs,
        brokenLinks,
        setBrokenLinks,
        audits,
        setAudits,
        gbpPlaces,
        setGbpPlaces,
        gbpSearches,
        setGbpSearches,
        campaigns,
        setCampaigns,
        flashDeals,
        setFlashDeals,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdminContext() {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error("useAdminContext must be used inside AdminContextProvider");
  }
  return ctx;
}
