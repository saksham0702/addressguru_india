import {
  rolesRepository,
  type IRolesRepository,
} from "./roles.repository.js";
import type {
  RoleDto,
  PermissionDto,
  CreateRoleInput,
  UpdateRoleInput,
  CreatePermissionInput,
  AssignUserRolesInput,
  UserRolesAndPermissionsDto,
} from "./roles.types.js";
import { BadRequestError, NotFoundError } from "../../common/errors/app-error.js";

export class RolesService {
  constructor(private readonly repo: IRolesRepository = rolesRepository) {}

  async listRoles(search?: string): Promise<RoleDto[]> {
    return this.repo.findRoles(search);
  }

  async getRoleById(id: number): Promise<RoleDto> {
    const role = await this.repo.findRoleById(id);
    if (!role) {
      throw new NotFoundError(`Role with ID ${id} not found`);
    }
    return role;
  }

  async createRole(input: CreateRoleInput): Promise<RoleDto> {
    const slug = input.slug.toLowerCase().trim();
    if (["admin", "user", "moderator", "business_owner"].includes(slug)) {
      throw new BadRequestError(`Cannot recreate reserved system role slug: '${slug}'`);
    }

    return this.repo.createRole(input);
  }

  async updateRole(id: number, input: UpdateRoleInput): Promise<RoleDto> {
    const existing = await this.repo.findRoleById(id);
    if (!existing) {
      throw new NotFoundError(`Role with ID ${id} not found`);
    }

    return this.repo.updateRole(id, input);
  }

  async deleteRole(id: number): Promise<{ success: boolean; message: string }> {
    const existing = await this.repo.findRoleById(id);
    if (!existing) {
      throw new NotFoundError(`Role with ID ${id} not found`);
    }

    if (existing.isSystem) {
      throw new BadRequestError(`Cannot delete system role '${existing.name}'`);
    }

    await this.repo.deleteRole(id);
    return { success: true, message: `Role '${existing.name}' removed successfully` };
  }

  async listPermissions(module?: string): Promise<PermissionDto[]> {
    return this.repo.listPermissions(module);
  }

  async createPermission(input: CreatePermissionInput): Promise<PermissionDto> {
    return this.repo.createPermission(input);
  }

  async seedDefaults(): Promise<{ rolesSeeded: number; permissionsSeeded: number }> {
    return this.repo.seedDefaultRolesAndPermissions();
  }

  async assignUserRoles(userId: number, input: AssignUserRolesInput): Promise<UserRolesAndPermissionsDto> {
    return this.repo.assignRolesToUser(userId, input);
  }

  async getUserRoles(userId: number): Promise<UserRolesAndPermissionsDto> {
    return this.repo.getUserRolesAndPermissions(userId);
  }
}

export const rolesService = new RolesService();
