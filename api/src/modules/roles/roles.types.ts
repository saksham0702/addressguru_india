export interface RoleDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PermissionDto {
  id: number;
  name: string;
  slug: string;
  module: string;
  description: string | null;
  createdAt: string;
}

export interface CreateRoleInput {
  name: string;
  slug: string;
  description?: string;
  permissions?: string[];
}

export interface UpdateRoleInput {
  name?: string;
  description?: string;
  permissions?: string[];
}

export interface CreatePermissionInput {
  name: string;
  slug: string;
  module: string;
  description?: string;
}

export interface AssignUserRolesInput {
  roles: string[];
  permissions?: string[];
}

export interface UserRolesAndPermissionsDto {
  userId: number;
  roles: string[];
  directPermissions: string[];
  effectivePermissions: string[];
}

/**
 * Predefined System Roles and their standard initial permissions
 */
export const DEFAULT_SYSTEM_ROLES = [
  {
    name: "Super Administrator",
    slug: "admin",
    description: "Complete and unrestricted access across all system entities",
    isSystem: true,
    permissions: ["*"],
  },
  {
    name: "Content Moderator",
    slug: "moderator",
    description: "Inspects, reviews, moderates, and approves user submissions",
    isSystem: true,
    permissions: [
      "businesses:read",
      "businesses:moderate",
      "properties:read",
      "marketplace:read",
      "jobs:read",
      "reviews:read",
      "reviews:moderate",
      "claims:read",
      "claims:moderate",
      "enquiries:read",
      "users:read",
    ],
  },
  {
    name: "Business Owner",
    slug: "business_owner",
    description: "Owns and manages verified business profiles and lead pipelines",
    isSystem: true,
    permissions: [
      "businesses:read",
      "businesses:create",
      "businesses:update",
      "enquiries:read",
      "reviews:read",
      "stats:read",
      "claims:create",
    ],
  },
  {
    name: "Standard User",
    slug: "user",
    description: "Standard registered user with browsing, inquiry, and review privileges",
    isSystem: true,
    permissions: [
      "businesses:read",
      "jobs:read",
      "jobs:apply",
      "properties:read",
      "marketplace:read",
      "marketplace:create",
      "reviews:create",
      "enquiries:create",
      "claims:create",
      "stats:track",
    ],
  },
];

/**
 * Standard System Permissions partitioned by domain module
 */
export const DEFAULT_SYSTEM_PERMISSIONS = [
  // Users & Auth
  { name: "View Users", slug: "users:read", module: "users", description: "View user accounts and profiles" },
  { name: "Manage Users", slug: "users:write", module: "users", description: "Create or modify user profiles" },
  { name: "Delete Users", slug: "users:delete", module: "users", description: "Deactivate or remove user accounts" },
  { name: "Impersonate Users", slug: "users:impersonate", module: "users", description: "Login on behalf of a user" },

  // Businesses
  { name: "View Businesses", slug: "businesses:read", module: "businesses", description: "Browse and view business listings" },
  { name: "Create Businesses", slug: "businesses:create", module: "businesses", description: "Submit new business directory listings" },
  { name: "Update Businesses", slug: "businesses:update", module: "businesses", description: "Edit existing owned business listings" },
  { name: "Delete Businesses", slug: "businesses:delete", module: "businesses", description: "Soft delete or archive business listings" },
  { name: "Moderate Businesses", slug: "businesses:moderate", module: "businesses", description: "Approve or reject pending businesses" },

  // Jobs
  { name: "View Jobs", slug: "jobs:read", module: "jobs", description: "Browse open job vacancies" },
  { name: "Post Jobs", slug: "jobs:create", module: "jobs", description: "Post new job openings" },
  { name: "Update Jobs", slug: "jobs:update", module: "jobs", description: "Edit active job postings" },
  { name: "Delete Jobs", slug: "jobs:delete", module: "jobs", description: "Remove job postings" },
  { name: "Apply to Jobs", slug: "jobs:apply", module: "jobs", description: "Submit job applications" },

  // Properties
  { name: "View Properties", slug: "properties:read", module: "properties", description: "Browse real estate listings" },
  { name: "Post Properties", slug: "properties:create", module: "properties", description: "Post properties for rent or sale" },
  { name: "Update Properties", slug: "properties:update", module: "properties", description: "Edit property listings" },
  { name: "Delete Properties", slug: "properties:delete", module: "properties", description: "Remove property listings" },

  // Marketplace
  { name: "View Marketplace", slug: "marketplace:read", module: "marketplace", description: "Browse marketplace classifieds" },
  { name: "Post Marketplace Items", slug: "marketplace:create", module: "marketplace", description: "Post items for sale" },
  { name: "Update Marketplace Items", slug: "marketplace:update", module: "marketplace", description: "Update classified listings" },
  { name: "Delete Marketplace Items", slug: "marketplace:delete", module: "marketplace", description: "Remove classified listings" },

  // Enquiries & Leads
  { name: "View Enquiries", slug: "enquiries:read", module: "enquiries", description: "Access listing inquiries and lead dashboard" },
  { name: "Submit Enquiries", slug: "enquiries:create", module: "enquiries", description: "Send customer inquiries to listings" },

  // Claims
  { name: "Submit Claims", slug: "claims:create", module: "claims", description: "Submit business ownership verification claims" },
  { name: "Moderate Claims", slug: "claims:moderate", module: "claims", description: "Approve or reject ownership claims" },

  // Reviews
  { name: "Post Reviews", slug: "reviews:create", module: "reviews", description: "Leave ratings and reviews on listings" },
  { name: "Moderate Reviews", slug: "reviews:moderate", module: "reviews", description: "Publish or reject customer reviews" },

  // Stats & Analytics
  { name: "View Listing Stats", slug: "stats:read", module: "stats", description: "Inspect traffic, leads, and event telemetry" },
  { name: "Track Stats", slug: "stats:track", module: "stats", description: "Record listing interaction events" },

  // Roles & Security
  { name: "View Roles", slug: "roles:read", module: "roles", description: "Inspect defined roles and system permissions" },
  { name: "Manage Roles", slug: "roles:write", module: "roles", description: "Create and configure access roles" },
  { name: "Assign User Roles", slug: "roles:assign", module: "roles", description: "Assign roles and permissions to users" },
];
