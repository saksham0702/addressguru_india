import { prisma } from "../../lib/prisma.js";
import type {
  RoleDto,
  PermissionDto,
  CreateRoleInput,
  UpdateRoleInput,
  CreatePermissionInput,
  AssignUserRolesInput,
  UserRolesAndPermissionsDto,
} from "./roles.types.js";
import { DEFAULT_SYSTEM_ROLES, DEFAULT_SYSTEM_PERMISSIONS } from "./roles.types.js";
import { NotFoundError, ConflictError, BadRequestError } from "../../common/errors/app-error.js";
import { Role as PrismaRoleEnum } from "../../generated/prisma/enums.js";

export interface IRolesRepository {
  findRoles(search?: string): Promise<RoleDto[]>;
  findRoleById(id: number): Promise<RoleDto | null>;
  findRoleBySlug(slug: string): Promise<RoleDto | null>;
  createRole(data: CreateRoleInput): Promise<RoleDto>;
  updateRole(id: number, data: UpdateRoleInput): Promise<RoleDto>;
  deleteRole(id: number): Promise<boolean>;
  listPermissions(module?: string): Promise<PermissionDto[]>;
  createPermission(data: CreatePermissionInput): Promise<PermissionDto>;
  seedDefaultRolesAndPermissions(): Promise<{ rolesSeeded: number; permissionsSeeded: number }>;
  assignRolesToUser(userId: number, input: AssignUserRolesInput): Promise<UserRolesAndPermissionsDto>;
  getUserRolesAndPermissions(userId: number): Promise<UserRolesAndPermissionsDto>;
}

export class RolesRepository implements IRolesRepository {
  private mapRole(r: any): RoleDto {
    return {
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description,
      isSystem: r.isSystem,
      permissions: r.permissions || [],
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  private mapPermission(p: any): PermissionDto {
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      module: p.module,
      description: p.description,
      createdAt: p.createdAt.toISOString(),
    };
  }

  async findRoles(search?: string): Promise<RoleDto[]> {
    const whereClause: any = {};
    if (search && search.trim()) {
      const q = search.trim();
      whereClause.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    const roles = await prisma.roleEntity.findMany({
      where: whereClause,
      orderBy: { id: "asc" },
    });
    return roles.map(this.mapRole);
  }

  async findRoleById(id: number): Promise<RoleDto | null> {
    const role = await prisma.roleEntity.findUnique({
      where: { id },
    });
    return role ? this.mapRole(role) : null;
  }

  async findRoleBySlug(slug: string): Promise<RoleDto | null> {
    const role = await prisma.roleEntity.findUnique({
      where: { slug: slug.toLowerCase() },
    });
    return role ? this.mapRole(role) : null;
  }

  async createRole(data: CreateRoleInput): Promise<RoleDto> {
    const existing = await prisma.roleEntity.findFirst({
      where: {
        OR: [{ slug: data.slug.toLowerCase() }, { name: data.name.trim() }],
      },
    });

    if (existing) {
      throw new ConflictError(`Role with slug '${data.slug}' or name '${data.name}' already exists`);
    }

    const created = await prisma.roleEntity.create({
      data: {
        name: data.name.trim(),
        slug: data.slug.toLowerCase().trim(),
        description: data.description?.trim() ?? null,
        isSystem: false,
        permissions: data.permissions || [],
      },
    });

    return this.mapRole(created);
  }

  async updateRole(id: number, data: UpdateRoleInput): Promise<RoleDto> {
    const existing = await prisma.roleEntity.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError(`Role with ID ${id} not found`);
    }

    const updated = await prisma.roleEntity.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.description !== undefined ? { description: data.description.trim() } : {}),
        ...(data.permissions !== undefined ? { permissions: data.permissions } : {}),
      },
    });

    return this.mapRole(updated);
  }

  async deleteRole(id: number): Promise<boolean> {
    const existing = await prisma.roleEntity.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError(`Role with ID ${id} not found`);
    }

    if (existing.isSystem) {
      throw new BadRequestError(`System role '${existing.slug}' is locked and cannot be deleted`);
    }

    await prisma.roleEntity.delete({ where: { id } });
    return true;
  }

  async listPermissions(module?: string): Promise<PermissionDto[]> {
    const whereClause: any = {};
    if (module && module.trim()) {
      whereClause.module = module.trim().toLowerCase();
    }

    const permissions = await prisma.permissionEntity.findMany({
      where: whereClause,
      orderBy: [{ module: "asc" }, { slug: "asc" }],
    });

    return permissions.map(this.mapPermission);
  }

  async createPermission(data: CreatePermissionInput): Promise<PermissionDto> {
    const existing = await prisma.permissionEntity.findUnique({
      where: { slug: data.slug.toLowerCase().trim() },
    });

    if (existing) {
      throw new ConflictError(`Permission with slug '${data.slug}' already exists`);
    }

    const created = await prisma.permissionEntity.create({
      data: {
        name: data.name.trim(),
        slug: data.slug.toLowerCase().trim(),
        module: data.module.toLowerCase().trim(),
        description: data.description?.trim() ?? null,
      },
    });

    return this.mapPermission(created);
  }

  async seedDefaultRolesAndPermissions(): Promise<{ rolesSeeded: number; permissionsSeeded: number }> {
    let permissionsSeeded = 0;
    for (const p of DEFAULT_SYSTEM_PERMISSIONS) {
      await prisma.permissionEntity.upsert({
        where: { slug: p.slug },
        update: {
          name: p.name,
          module: p.module,
          description: p.description,
        },
        create: {
          name: p.name,
          slug: p.slug,
          module: p.module,
          description: p.description,
        },
      });
      permissionsSeeded++;
    }

    let rolesSeeded = 0;
    for (const r of DEFAULT_SYSTEM_ROLES) {
      await prisma.roleEntity.upsert({
        where: { slug: r.slug },
        update: {
          name: r.name,
          description: r.description,
          isSystem: r.isSystem,
          permissions: r.permissions,
        },
        create: {
          name: r.name,
          slug: r.slug,
          description: r.description,
          isSystem: r.isSystem,
          permissions: r.permissions,
        },
      });
      rolesSeeded++;
    }

    return { rolesSeeded, permissionsSeeded };
  }

  async assignRolesToUser(userId: number, input: AssignUserRolesInput): Promise<UserRolesAndPermissionsDto> {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundError(`User with ID ${userId} not found`);
    }

    // Convert input roles to uppercase Prisma enum equivalents where applicable
    const validPrismaRoles: PrismaRoleEnum[] = [];
    const normalizedInput = input.roles.map((r) => r.trim().toUpperCase());

    for (const r of normalizedInput) {
      if (r === "ADMIN" || r === "SUPERADMIN") validPrismaRoles.push(PrismaRoleEnum.ADMIN);
      else if (r === "MODERATOR") validPrismaRoles.push(PrismaRoleEnum.MODERATOR);
      else if (r === "BUSINESS_OWNER") validPrismaRoles.push(PrismaRoleEnum.BUSINESS_OWNER);
      else if (r === "USER") validPrismaRoles.push(PrismaRoleEnum.USER);
    }

    // Ensure at least one standard role
    if (validPrismaRoles.length === 0) {
      validPrismaRoles.push(PrismaRoleEnum.USER);
    }

    const uniquePrismaRoles = Array.from(new Set(validPrismaRoles));
    const directPermissions = input.permissions ? Array.from(new Set(input.permissions)) : user.permissions;

    await prisma.user.update({
      where: { id: userId },
      data: {
        roles: uniquePrismaRoles,
        permissions: directPermissions,
      },
    });

    return this.getUserRolesAndPermissions(userId);
  }

  async getUserRolesAndPermissions(userId: number): Promise<UserRolesAndPermissionsDto> {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true,
        roles: true,
        permissions: true,
      },
    });

    if (!user) {
      throw new NotFoundError(`User with ID ${userId} not found`);
    }

    const userRoles = user.roles.map((r) => r.toLowerCase());

    // Fetch corresponding RoleEntity records to compute aggregate effective permissions
    const matchingRoles = await prisma.roleEntity.findMany({
      where: {
        slug: { in: userRoles },
      },
      select: { permissions: true },
    });

    const permissionsSet = new Set<string>(user.permissions || []);
    for (const r of matchingRoles) {
      for (const p of r.permissions) {
        permissionsSet.add(p);
      }
    }

    // If user has admin role, include wildcard
    if (user.roles.includes(PrismaRoleEnum.ADMIN)) {
      permissionsSet.add("*");
    }

    return {
      userId: user.id,
      roles: user.roles,
      directPermissions: user.permissions || [],
      effectivePermissions: Array.from(permissionsSet),
    };
  }
}

export const rolesRepository = new RolesRepository();
