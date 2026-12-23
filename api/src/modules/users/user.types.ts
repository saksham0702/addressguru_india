/**
 * Core User entity aligned with legacy MySQL schema fields
 * and prepared for modern PostgreSQL Prisma mapping.
 */
export interface UserEntity {
  id: string | number;
  name: string;
  roleId: number | string;
  roles: string[];
  permissions: string[];
  isActive: boolean;
  email: string | null;
  dob: string | null;
  provider: string | null;
  providerId: string | null;
  mobileNumber: string | null;
  passwordHash: string | null;
  isVerified: boolean;
  photoUrl: string | null;
  otpTimestamp: Date | null;
  rememberToken: string | null;
  categoryId: number | string | null;
  stateId: number | string | null;
  cityId: number | string | null;
  cityName?: string | null;
  listingsCount?: number;
  businessCount?: number;
  propertyCount?: number;
  marketplaceCount?: number;
  jobsCount?: number;
  leadsCount?: number;
  registrationSource?: string | null;
  isOnline?: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface UserProfileDto {
  id: string | number;
  name: string;
  email: string | null;
  mobileNumber: string | null;
  phone: string | null;
  roleId: number | string;
  role: "admin" | "editor" | "agent" | "user";
  roles: string[];
  permissions: string[];
  status: "active" | "suspended";
  isActive: boolean;
  isVerified: boolean;
  photoUrl: string | null;
  dob: string | null;
  stateId: number | string | null;
  cityId: number | string | null;
  city?: string | null;
  listingsCount?: number;
  businessCount?: number;
  propertyCount?: number;
  marketplaceCount?: number;
  jobsCount?: number;
  leadsCount?: number;
  registrationSource?: string | null;
  isOnline?: boolean;
  categoryId: number | string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserInput {
  name: string;
  email?: string | null;
  mobileNumber?: string | null;
  passwordHash?: string | null;
  roleId?: number | string;
  roles?: string[];
  permissions?: string[];
  isActive?: boolean;
  stateId?: number | string | null;
  cityId?: number | string | null;
  categoryId?: number | string | null;
}

export interface UpdateUserInput {
  name?: string;
  email?: string | null;
  mobileNumber?: string | null;
  passwordHash?: string | null;
  roles?: string[];
  permissions?: string[];
  isActive?: boolean;
  photoUrl?: string | null;
  dob?: string | null;
  stateId?: number | string | null;
  cityId?: number | string | null;
  categoryId?: number | string | null;
}
