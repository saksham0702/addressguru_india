import type { Request, Response } from "express";
import { blogService } from "./blog.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { UnauthorizedError } from "../../common/errors/app-error.js";

export async function listBlogCategories(_req: Request, res: Response): Promise<void> {
  const categories = await blogService.listCategories();
  sendSuccess(res, categories, "Blog categories retrieved successfully");
}

export async function createBlogCategory(req: Request, res: Response): Promise<void> {
  const cat = await blogService.createCategory(req.body);
  sendSuccess(res, cat, "Blog category created successfully", 201);
}

export async function deleteBlogCategory(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  await blogService.deleteCategory(id);
  sendSuccess(res, null, "Blog category deleted successfully");
}

export async function listPublicBlogs(req: Request, res: Response): Promise<void> {
  const result = await blogService.listPublic({
    page: Number(req.query["page"] || 1),
    limit: Number(req.query["limit"] || 15),
    search: req.query["search"] as string | undefined,
    category: req.query["category"] as string | undefined,
  });
  sendSuccess(res, result, "Blogs retrieved successfully");
}

export async function getMostViewedBlogs(req: Request, res: Response): Promise<void> {
  const limit = Number(req.query["limit"] || 5);
  const blogs = await blogService.listMostViewed(limit);
  sendSuccess(res, blogs, "Most viewed blogs retrieved successfully");
}

export async function getMyBlogs(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError("Authentication required");
  const result = await blogService.listByAuthor(
    userId,
    Number(req.query["page"] || 1),
    Number(req.query["limit"] || 20)
  );
  sendSuccess(res, result, "My blogs retrieved successfully");
}

export async function getAllAdminBlogs(req: Request, res: Response): Promise<void> {
  const result = await blogService.listAllAdmin({
    page: Number(req.query["page"] || 1),
    limit: Number(req.query["limit"] || 20),
    status: req.query["status"] as string | undefined,
    search: req.query["search"] as string | undefined,
  });
  sendSuccess(res, result, "Admin blogs retrieved successfully");
}

export async function getBlogBySlugOrId(req: Request, res: Response): Promise<void> {
  const blog = await blogService.getBySlugOrId(String(req.params["slugOrId"]));
  sendSuccess(res, blog, "Blog retrieved successfully");
}

export async function createBlog(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError("Authentication required");
  const blog = await blogService.create(userId, req.body);
  sendSuccess(res, blog, "Blog created successfully", 201);
}

export async function updateBlog(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  if (!userId) throw new UnauthorizedError("Authentication required");
  const id = Number(req.params["id"]);
  const blog = await blogService.update(id, userId, req.body);
  sendSuccess(res, blog, "Blog updated successfully");
}

export async function updateBlogStatus(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const blog = await blogService.updateStatus(
    id,
    req.body.status,
    req.body.rejectionReason
  );
  sendSuccess(res, blog, "Blog status updated successfully");
}

export async function deleteBlog(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  await blogService.delete(id);
  sendSuccess(res, null, "Blog deleted successfully");
}
