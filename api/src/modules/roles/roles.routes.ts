import { Router } from "express";
import {
  listRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  listPermissions,
  createPermission,
  seedDefaults,
  assignUserRoles,
  getUserRoles,
} from "./roles.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  createRoleSchema,
  updateRoleSchema,
  assignUserRolesSchema,
  createPermissionSchema,
  roleIdParamSchema,
  userIdParamSchema,
  permissionQuerySchema,
} from "./roles.schema.js";
import { requireAuth, requireRoles } from "../../middleware/auth.js";
import { asyncHandler } from "../../middleware/async-handler.js";

export const roleRouter = Router();

// ─── Permissions Endpoints ─────────────────────────────────────
roleRouter.get(
  "/permissions",
  requireAuth,
  validateRequest({ query: permissionQuerySchema }),
  asyncHandler(listPermissions)
);

roleRouter.post(
  "/permissions",
  requireAuth,
  requireRoles("ADMIN"),
  validateRequest({ body: createPermissionSchema }),
  asyncHandler(createPermission)
);

// ─── Seed System Roles & Permissions ───────────────────────────
roleRouter.post(
  "/seed",
  requireAuth,
  requireRoles("ADMIN"),
  asyncHandler(seedDefaults)
);

// ─── User Role Assignment ──────────────────────────────────────
roleRouter.get(
  "/users/:userId",
  requireAuth,
  validateRequest({ params: userIdParamSchema }),
  asyncHandler(getUserRoles)
);

roleRouter.post(
  "/users/:userId/assign",
  requireAuth,
  requireRoles("ADMIN"),
  validateRequest({ params: userIdParamSchema, body: assignUserRolesSchema }),
  asyncHandler(assignUserRoles)
);

// ─── Role CRUD Endpoints ───────────────────────────────────────
roleRouter.get(
  "/",
  requireAuth,
  asyncHandler(listRoles)
);

roleRouter.get(
  "/:id",
  requireAuth,
  validateRequest({ params: roleIdParamSchema }),
  asyncHandler(getRoleById)
);

roleRouter.post(
  "/",
  requireAuth,
  requireRoles("ADMIN"),
  validateRequest({ body: createRoleSchema }),
  asyncHandler(createRole)
);

roleRouter.put(
  "/:id",
  requireAuth,
  requireRoles("ADMIN"),
  validateRequest({ params: roleIdParamSchema, body: updateRoleSchema }),
  asyncHandler(updateRole)
);

roleRouter.delete(
  "/:id",
  requireAuth,
  requireRoles("ADMIN"),
  validateRequest({ params: roleIdParamSchema }),
  asyncHandler(deleteRole)
);
