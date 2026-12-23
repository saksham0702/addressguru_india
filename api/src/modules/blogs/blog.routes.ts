import { Router } from "express";
import {
  listBlogCategories,
  createBlogCategory,
  deleteBlogCategory,
  listPublicBlogs,
  getMostViewedBlogs,
  getMyBlogs,
  getAllAdminBlogs,
  getBlogBySlugOrId,
  createBlog,
  updateBlog,
  updateBlogStatus,
  deleteBlog,
} from "./blog.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  createBlogCategorySchema,
  createBlogSchema,
  updateBlogSchema,
  updateBlogStatusSchema,
} from "./blog.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, requireRoles } from "../../middleware/auth.js";

export const blogRouter = Router();

// Categories
blogRouter.get("/categories", asyncHandler(listBlogCategories));
blogRouter.post(
  "/categories",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: createBlogCategorySchema }),
  asyncHandler(createBlogCategory)
);
blogRouter.delete(
  "/categories/:id",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(deleteBlogCategory)
);

// Public & Dashboard / Admin feeds
blogRouter.get("/", asyncHandler(listPublicBlogs));
blogRouter.get("/most-viewed", asyncHandler(getMostViewedBlogs));
blogRouter.get("/user/me", requireAuth, asyncHandler(getMyBlogs));
blogRouter.get(
  "/admin/all",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(getAllAdminBlogs)
);

// CRUD
blogRouter.post(
  "/",
  requireAuth,
  validateRequest({ body: createBlogSchema }),
  asyncHandler(createBlog)
);
blogRouter.put(
  "/:id",
  requireAuth,
  validateRequest({ body: updateBlogSchema }),
  asyncHandler(updateBlog)
);
blogRouter.patch(
  "/:id/status",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  validateRequest({ body: updateBlogStatusSchema }),
  asyncHandler(updateBlogStatus)
);
blogRouter.delete("/:id", requireAuth, asyncHandler(deleteBlog));
blogRouter.get("/:slugOrId", asyncHandler(getBlogBySlugOrId));
