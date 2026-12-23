import type { UserEntity, CreateUserInput, UpdateUserInput } from "./user.types.js";
import { prisma } from "../../lib/prisma.js";

export interface IUserRepository {
  findAll(params?: {
    page?: number | undefined;
    limit?: number | undefined;
    search?: string | undefined;
    role?: string | undefined;
    status?: string | undefined;
    sort?: string | undefined;
    hasListings?: boolean | undefined;
  }): Promise<{
    users: UserEntity[];
    total: number;
    page: number;
    limit: number;
  }>;
  findById(id: string | number): Promise<UserEntity | null>;
  findByEmail(email: string): Promise<UserEntity | null>;
  findByMobile(mobileNumber: string): Promise<UserEntity | null>;
  create(input: CreateUserInput): Promise<UserEntity>;
  update(id: string | number, input: UpdateUserInput): Promise<UserEntity | null>;
  softDelete(id: string | number): Promise<boolean>;
}

export class UserRepository implements IUserRepository {
  async findAll(
    params: {
      page?: number | undefined;
      limit?: number | undefined;
      search?: string | undefined;
      role?: string | undefined;
      status?: string | undefined;
      sort?: string | undefined;
      hasListings?: boolean | undefined;
    } = {}
  ) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;
    const where: any = { deletedAt: null };
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
      ];
    }
    if (params.role?.trim() && params.role.trim().toLowerCase() !== "all") {
      const r = params.role.trim().toLowerCase();
      const mapped =
        r === "editor" || r === "moderator"
          ? "MODERATOR"
          : r === "agent" || r === "business_owner"
            ? "BUSINESS_OWNER"
            : r === "admin"
              ? "ADMIN"
              : "USER";
      where.roles = { has: mapped };
    }
    if (params.status?.trim() && params.status.trim().toLowerCase() !== "all") {
      where.isActive = params.status.trim().toLowerCase() === "active";
    }
    if (params.hasListings) {
      where.statsTotalListings = { gt: 0 };
    }
    const orderBy: any =
      params.sort === "oldest"
        ? { createdAt: "asc" }
        : params.sort === "listings"
          ? [{ statsTotalListings: "desc" }, { createdAt: "desc" }]
          : { createdAt: "desc" };
    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: { city: { select: { name: true } } },
      }),
      prisma.user.count({ where }),
    ]);
    return {
      users: rows.map((u) => this.mapToEntity(u)),
      total,
      page,
      limit,
    };
  }
  private mapToEntity(user: any): UserEntity {
    return {
      id: user.id,
      name: user.name,
      roleId: user.legacyRoleId ?? 1,
      roles: Array.isArray(user.roles) ? user.roles : ["USER"],
      permissions: Array.isArray(user.permissions) ? user.permissions : [],
      isActive: user.isActive,
      email: user.email,
      dob: user.dob ? user.dob.toISOString() : null,
      provider: user.provider,
      providerId: user.providerId,
      mobileNumber: user.phone,
      passwordHash: user.passwordHash,
      isVerified: user.verifiedEmail || user.verifiedPhone || false,
      photoUrl: user.avatar,
      otpTimestamp: user.otpCreatedAt,
      rememberToken: user.rememberToken,
      categoryId: user.categoryId,
      stateId: user.stateId,
      cityId: user.cityId,
      cityName: user.city?.name || null,
      listingsCount: Number(user.statsTotalListings || 0),
      businessCount: Number(user.statsProductListings || 0),
      propertyCount: Number(user.statsPropertiesListings || 0),
      marketplaceCount: Number(user.statsMarketplaceListings || 0),
      jobsCount: Number(user.statsJobsListings || 0),
      leadsCount: Number(user.statsTotalLeads || 0),
      registrationSource: user.registrationSource || (user.isLegacy ? "Legacy Import" : "Web Direct"),
      isOnline: Boolean(user.isOnline),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      deletedAt: user.deletedAt,
    };
  }

  async findById(id: string | number): Promise<UserEntity | null> {
    const numId = Number(id);
    if (Number.isNaN(numId)) return null;

    const user = await prisma.user.findFirst({
      where: { id: numId, deletedAt: null },
    });
    return user ? this.mapToEntity(user) : null;
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const user = await prisma.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
    });
    return user ? this.mapToEntity(user) : null;
  }

  async findByMobile(mobileNumber: string): Promise<UserEntity | null> {
    const user = await prisma.user.findFirst({
      where: { phone: mobileNumber, deletedAt: null },
    });
    return user ? this.mapToEntity(user) : null;
  }

  async create(input: CreateUserInput): Promise<UserEntity> {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email ? input.email.toLowerCase() : null,
        phone: input.mobileNumber ?? null,
        passwordHash: input.passwordHash ?? null,
        legacyRoleId: input.roleId ? Number(input.roleId) : 1,
        roles: (input.roles && input.roles.length > 0 ? input.roles : ["USER"]) as any,
        permissions: input.permissions ?? [],
        isActive: input.isActive ?? true,
        verifiedEmail: true,
        stateId: input.stateId ? Number(input.stateId) : null,
        cityId: input.cityId ? Number(input.cityId) : null,
        categoryId: input.categoryId ? Number(input.categoryId) : null,
      },
    });
    return this.mapToEntity(user);
  }

  async update(id: string | number, input: UpdateUserInput): Promise<UserEntity | null> {
    const numId = Number(id);
    if (Number.isNaN(numId)) return null;

    const data: any = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.email !== undefined) data.email = input.email ? input.email.toLowerCase() : null;
    if (input.mobileNumber !== undefined) data.phone = input.mobileNumber;
    if (input.passwordHash !== undefined) data.passwordHash = input.passwordHash;
    if (input.roles !== undefined) data.roles = input.roles;
    if (input.permissions !== undefined) data.permissions = input.permissions;
    if (input.isActive !== undefined) data.isActive = input.isActive;
    if (input.photoUrl !== undefined) data.avatar = input.photoUrl;
    if (input.dob !== undefined) data.dob = input.dob ? new Date(input.dob) : null;
    if (input.stateId !== undefined) data.stateId = input.stateId ? Number(input.stateId) : null;
    if (input.cityId !== undefined) data.cityId = input.cityId ? Number(input.cityId) : null;
    if (input.categoryId !== undefined) data.categoryId = input.categoryId ? Number(input.categoryId) : null;

    const user = await prisma.user.update({
      where: { id: numId },
      data,
    });
    return this.mapToEntity(user);
  }

  async softDelete(id: string | number): Promise<boolean> {
    const numId = Number(id);
    if (Number.isNaN(numId)) return false;

    await prisma.user.update({
      where: { id: numId },
      data: { deletedAt: new Date(), isActive: false },
    });
    return true;
  }
}

export const userRepository = new UserRepository();
