import type { Request, Response } from "express";
import { userService } from "./user.service.js";
import { sendSuccess } from "../../common/utils/response.js";

export async function listUsers(req: Request, res: Response): Promise<void> {
  const result = await userService.listUsers({
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 20,
    search: req.query["search"] as string | undefined,
    role: req.query["role"] as string | undefined,
    status: req.query["status"] as string | undefined,
    sort: req.query["sort"] as string | undefined,
    hasListings: req.query["hasListings"] === "true",
  });
  sendSuccess(res, result, "Users retrieved successfully");
}

export async function createUser(req: Request, res: Response): Promise<void> {
  const profile = await userService.createUser(req.body);
  sendSuccess(res, profile, "User created successfully", 201);
}

export async function getCurrentUser(req: Request, res: Response): Promise<void> {
  const userId = (req as any).user?.id || "me";
  const profile = await userService.getProfileById(userId);
  sendSuccess(res, profile, "Current user profile retrieved");
}

export async function getUserById(req: Request, res: Response): Promise<void> {
  const userId = req.params["id"] as string;
  const profile = await userService.getProfileById(userId);
  sendSuccess(res, profile, "User profile retrieved successfully");
}

export async function updateCurrentUser(req: Request, res: Response): Promise<void> {
  const userId = (req as any).user?.id || "me";
  const profile = await userService.updateProfile(userId, req.body);
  sendSuccess(res, profile, "Profile updated successfully");
}

export async function updateUser(req: Request, res: Response): Promise<void> {
  const userId = req.params["id"] as string;
  const profile = await userService.updateProfile(userId, req.body);
  sendSuccess(res, profile, "User updated successfully");
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  const userId = req.params["id"] as string;
  await userService.deleteAccount(userId);
  sendSuccess(res, { deleted: true }, "User deleted successfully");
}
