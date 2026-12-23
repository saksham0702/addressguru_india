import { Router } from "express";
import {
  listUsers,
  createUser,
  getCurrentUser,
  getUserById,
  updateCurrentUser,
  updateUser,
  deleteUser,
} from "./user.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  getUserParamsSchema,
  updateProfileSchema,
  adminCreateUserSchema,
  adminUpdateUserSchema,
} from "./user.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, requireRoles } from "../../middleware/auth.js";

export const userRouter = Router();

userRouter.get("/", requireAuth, requireRoles("ADMIN", "MODERATOR"), asyncHandler(listUsers));
userRouter.post("/", requireAuth, requireRoles("ADMIN"), validateRequest({ body: adminCreateUserSchema }), asyncHandler(createUser));

userRouter.get("/me", requireAuth, asyncHandler(getCurrentUser));
userRouter.put("/me", requireAuth, validateRequest({ body: updateProfileSchema }), asyncHandler(updateCurrentUser));
userRouter.patch("/me", requireAuth, validateRequest({ body: updateProfileSchema }), asyncHandler(updateCurrentUser));

userRouter.get("/:id", requireAuth, validateRequest({ params: getUserParamsSchema }), asyncHandler(getUserById));
userRouter.put("/:id", requireAuth, validateRequest({ params: getUserParamsSchema, body: adminUpdateUserSchema }), asyncHandler(updateUser));
userRouter.patch("/:id", requireAuth, validateRequest({ params: getUserParamsSchema, body: adminUpdateUserSchema }), asyncHandler(updateUser));
userRouter.delete("/:id", requireAuth, requireRoles("ADMIN"), validateRequest({ params: getUserParamsSchema }), asyncHandler(deleteUser));
