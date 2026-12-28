export interface ModuleDefinition {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  basePath: string;
}

export const MODULE_REGISTRY: Record<string, ModuleDefinition> = {
  health: {
    key: "health",
    name: "System Health",
    description: "API and infrastructure health monitoring",
    enabled: true,
    basePath: "/health",
  },
  users: {
    key: "users",
    name: "Users & Profiles",
    description: "User profiles, roles, and account preferences",
    enabled: true,
    basePath: "/api/v1/users",
  },
  auth: {
    key: "auth",
    name: "Authentication & Sessions",
    description: "Credentials, OTP verification, tokens, and sessions",
    enabled: true,
    basePath: "/api/v1/auth",
  },
  media: {
    key: "media",
    name: "Media Management",
    description: "Centralized file uploads, validation, and controlled media serving",
    enabled: true,
    basePath: "/api/v1/media",
  },
  // Future domain modules — enable when database schema & routes are ready
  categories: {
    key: "categories",
    name: "Categories & Subcategories",
    description: "Taxonomy management across listing modules",
    enabled: true,
    basePath: "/api/v1/categories",
  },
  locations: {
    key: "locations",
    name: "Locations & Default City",
    description: "States, cities, localities, and default-city configuration",
    enabled: true,
    basePath: "/api/v1/locations",
  },
  listings: {
    key: "listings",
    name: "General Classified Listings",
    description: "Core classified listings submissions and browsing",
    enabled: false,
    basePath: "/api/v1/listings",
  },
  marketplace: {
    key: "marketplace",
    name: "Marketplace & Products",
    description: "Peer-to-peer buy and sell marketplace items",
    enabled: true,
    basePath: "/api/v1/marketplace",
  },
  properties: {
    key: "properties",
    name: "Property Listings",
    description: "Real estate rent, sale, and commercial property listings",
    enabled: true,
    basePath: "/api/v1/properties",
  },
  features: {
    key: "features",
    name: "Features & Category Features",
    description: "Facilities, services, courses, and payment mode features",
    enabled: true,
    basePath: "/api/v1/features",
  },
  plans: {
    key: "plans",
    name: "Plans & Packages",
    description: "Pricing tiers, packages, and comparison tables",
    enabled: true,
    basePath: "/api/v1/plans",
  },
  businesses: {
    key: "businesses",
    name: "Business Directory",
    description: "Local business profiles, services, contacts, and opening hours",
    enabled: true,
    basePath: "/api/v1/businesses",
  },
  additionalFields: {
    key: "additionalFields",
    name: "Additional Custom Fields",
    description: "Dynamic category and subcategory specific attributes",
    enabled: true,
    basePath: "/api/v1/additional-fields",
  },
  jobs: {
    key: "jobs",
    name: "Jobs & Recruitment",
    description: "Job vacancies, applications, and recruiter postings",
    enabled: true,
    basePath: "/api/v1/jobs",
  },
  enquiries: {
    key: "enquiries",
    name: "Listings Enquiries & Leads",
    description: "Polymorphic customer enquiries and lead quota dashboard",
    enabled: true,
    basePath: "/api/v1/enquiries",
  },
  claims: {
    key: "claims",
    name: "Listing Ownership Claims",
    description: "Polymorphic listing ownership verification and transfers",
    enabled: true,
    basePath: "/api/v1/claims",
  },
  reviews: {
    key: "reviews",
    name: "Listing Reviews & Ratings",
    description: "Polymorphic ratings, reviews, and moderation workflow",
    enabled: true,
    basePath: "/api/v1/reviews",
  },
  stats: {
    key: "stats",
    name: "Listing Analytics & Stats",
    description: "Polymorphic events tracking (views, clicks, leads, whatsapp)",
    enabled: true,
    basePath: "/api/v1/stats",
  },
  roles: {
    key: "roles",
    name: "Roles & Permissions",
    description: "Role-based access control, system permission catalog, and user assignments",
    enabled: true,
    basePath: "/api/v1/roles",
  },
  blogs: {
    key: "blogs",
    name: "Blogs & Articles",
    description: "Editorial articles, news, guides, and updates",
    enabled: true,
    basePath: "/api/v1/blogs",
  },
  search: {
    key: "search",
    name: "Unified Search",
    description: "Cross-module search across businesses, properties, marketplace, and jobs",
    enabled: true,
    basePath: "/api/v1/search",
  },
  ai: {
    key: "ai",
    name: "AI Assistant & Search",
    description: "Server-side Gemini AI copywriting and AI-assisted discovery",
    enabled: true,
    basePath: "/api/v1/ai",
  },
  sitemap: {
    key: "sitemap",
    name: "Sitemap Feeds",
    description: "Dynamic XML/JSON sitemap data feeds",
    enabled: true,
    basePath: "/api/v1/sitemap",
  },
  adminNotifications: {
    key: "adminNotifications",
    name: "Admin Notifications",
    description: "Pending moderation badge counts and admin alerts",
    enabled: true,
    basePath: "/api/v1/admin-notifications",
  },
  payments: {
    key: "payments",
    name: "Payments & Razorpay",
    description: "INR order creation, payment verification, and plan activation",
    enabled: true,
    basePath: "/api/v1/payments",
  },
  websiteAudit: {
    key: "websiteAudit",
    name: "Website SEO Audit",
    description: "Live website SEO and metadata health analyzer",
    enabled: true,
    basePath: "/api/v1/website-audit",
  },
  brokenLinks: {
    key: "brokenLinks",
    name: "Broken Link Scanner",
    description: "Website link status and broken-link checker",
    enabled: true,
    basePath: "/api/v1/broken-links",
  },
  logs: {
    key: "logs",
    name: "Activity & Audit Logs",
    description: "Real-time API mutation and authentication audit logs",
    enabled: true,
    basePath: "/api/v1/logs",
  },
  seoContent: {
    key: "seoContent",
    name: "Category & City SEO Content",
    description: "City-wise category SEO descriptions, pricing tables, and FAQs",
    enabled: true,
    basePath: "/api/v1/seo-content",
  },
  reports: {
    key: "reports",
    name: "Reported Listings",
    description: "User-submitted listing abuse/fraud reports and admin moderation",
    enabled: true,
    basePath: "/api/v1/reports",
  },
  contacts: {
    key: "contacts",
    name: "Contact Inquiries",
    description: "Public Contact Us helpdesk tickets and admin responses",
    enabled: true,
    basePath: "/api/v1/contacts",
  },
  banks: {
    key: "banks",
    name: "Banks Directory Meta",
    description: "Bank categories, bank types, facilities, and services metadata",
    enabled: true,
    basePath: "/api/v1/banks",
  },
  surls: {
    key: "surls",
    name: "Legacy SEO URLs (surls)",
    description: "Resolver for legacy indexed AddressGuru India filter/subcategory URLs",
    enabled: true,
    basePath: "/api/v1/surls",
  },
};

export function isModuleEnabled(moduleKey: string): boolean {
  return MODULE_REGISTRY[moduleKey]?.enabled ?? false;
}

export function getEnabledModules(): ModuleDefinition[] {
  return Object.values(MODULE_REGISTRY).filter((m) => m.enabled);
}
