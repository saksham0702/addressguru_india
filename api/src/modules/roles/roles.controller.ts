import type { Request, Response } from "express";
import { rolesService } from "./roles.service.js";
import { sendSuccess } from "../../common/utils/response.js";

export async function listRoles(req: Request, res: Response): Promise<void> {
  const search = req.query["search"] as string | undefined;
  const result = await rolesService.listRoles(search);
  sendSuccess(res, result, "Roles retrieved successfully");
}

export async function getRoleById(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const result = await rolesService.getRoleById(id);
  sendSuccess(res, result, "Role details retrieved");
}

export async function createRole(req: Request, res: Response): Promise<void> {
  const result = await rolesService.createRole(req.body);
  sendSuccess(res, result, "Role created successfully", 201);
}

export async function updateRole(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const result = await rolesService.updateRole(id, req.body);
  sendSuccess(res, result, "Role updated successfully");
}

export async function deleteRole(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const result = await rolesService.deleteRole(id);
  sendSuccess(res, result, "Role deleted successfully");
}

export async function listPermissions(req: Request, res: Response): Promise<void> {
  const moduleName = req.query["module"] as string | undefined;
  const result = await rolesService.listPermissions(moduleName);
  sendSuccess(res, result, "System permissions retrieved");
}

export async function createPermission(req: Request, res: Response): Promise<void> {
  const result = await rolesService.createPermission(req.body);
  sendSuccess(res, result, "Permission registered successfully", 201);
}

export async function seedDefaults(_req: Request, res: Response): Promise<void> {
  const result = await rolesService.seedDefaults();
  sendSuccess(res, result, "System default roles and permissions initialized");
}

export async function assignUserRoles(req: Request, res: Response): Promise<void> {
  const userId = Number(req.params["userId"]);
  const result = await rolesService.assignUserRoles(userId, req.body);
  sendSuccess(res, result, "User roles and permissions updated");
}

export async function getUserRoles(req: Request, res: Response): Promise<void> {
  const userId = Number(req.params["userId"]);
  const result = await rolesService.getUserRoles(userId);
  sendSuccess(res, result, "User role assignments retrieved");
}
