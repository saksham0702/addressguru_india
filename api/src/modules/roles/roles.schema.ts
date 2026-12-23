import { z } from "zod";

export const createRoleSchema = z.object({
  name: z.string().min(2, "Role name must have at least 2 characters").max(100),
  slug: z
    .string()
    .min(2, "Slug must have at least 2 characters")
    .max(50)
    .regex(/^[a-z0-9_-]+$/, "Slug must contain only lowercase letters, numbers, hyphens, and underscores"),
  description: z.string().max(500).optional(),
  permissions: z.array(z.string().min(1)).default([]),
});

export const updateRoleSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  permissions: z.array(z.string().min(1)).optional(),
});

export const assignUserRolesSchema = z.object({
  roles: z.array(z.string().min(1)).min(1, "At least one role must be provided"),
  permissions: z.array(z.string().min(1)).optional(),
});

export const createPermissionSchema = z.object({
  name: z.string().min(2, "Permission name must have at least 2 characters").max(100),
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9_:-]+$/, "Slug must contain only lowercase letters, numbers, colons, hyphens, and underscores"),
  module: z.string().min(2, "Module name is required").max(50),
  description: z.string().max(500).optional(),
});

export const roleIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "Role ID must be an integer"),
});

export const userIdParamSchema = z.object({
  userId: z.string().regex(/^\d+$/, "User ID must be an integer"),
});

export const permissionQuerySchema = z.object({
  module: z.string().optional(),
});
