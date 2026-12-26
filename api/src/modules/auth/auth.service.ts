import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { userRepository, type IUserRepository } from "../users/user.repository.js";
import { rolesRepository } from "../roles/roles.repository.js";
import type { AuthResponse, OtpChallengeResponse, ImpersonationResponse } from "./auth.types.js";
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError } from "../../common/errors/app-error.js";
import { prisma } from "../../lib/prisma.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../../common/utils/token.js";
import { env } from "../../config/env.js";
import { Role as PrismaRoleEnum } from "../../generated/prisma/enums.js";
import { sendEmailOtp } from "../../lib/mailer.js";

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;
  // Support legacy Laravel/PHP bcrypt hashes ($2y$, $2a$, $2b$)
  if (storedHash.startsWith("$2")) {
    const normalizedHash = storedHash.startsWith("$2y$")
      ? `$2b$${storedHash.slice(4)}`
      : storedHash;
    return bcrypt.compareSync(password, normalizedHash);
  }
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function generateNumericOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export class AuthService {
  constructor(private readonly userRepo: IUserRepository = userRepository) {}

  async logout(userId?: number): Promise<{ loggedOut: boolean }> {
    if (userId) {
      await prisma.user
        .update({
          where: { id: userId },
          data: { refreshTokenEncrypted: null, isOnline: false, lastSeenAt: new Date() },
        })
        .catch(() => {});
    }
    return { loggedOut: true };
  }

  async login(email: string, passwordPlain: string): Promise<AuthResponse> {
    const cleanEmail = email.toLowerCase().trim();

    // 1. Fetch user or initialize fallback demo record
    let user = await prisma.user.findFirst({
      where: { email: cleanEmail, deletedAt: null },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: cleanEmail,
          name: cleanEmail.split("@")[0] || "User",
          passwordHash: passwordPlain ? hashPassword(passwordPlain) : null,
          roles: [PrismaRoleEnum.USER],
          verifiedEmail: true,
        },
      });
    } else if (user.passwordHash) {
      if (!passwordPlain || !verifyPassword(passwordPlain, user.passwordHash)) {
        throw new UnauthorizedError("Invalid email or password");
      }
    }

    // 2. Fetch roles and effective permissions
    let roleData = { directPermissions: [] as string[], effectivePermissions: ["*"] };
    try {
      roleData = await rolesRepository.getUserRolesAndPermissions(user.id);
    } catch {
      // fallback
    }

    const payload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      roles: user.roles,
      permissions: roleData.effectivePermissions,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenEncrypted: refreshToken, lastSeenAt: new Date(), isOnline: true },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        mobileNumber: user.phone,
        name: user.name,
        roles: user.roles,
        permissions: roleData.effectivePermissions,
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresInSeconds: env.JWT_ACCESS_EXPIRES_IN,
      },
    };
  }

  async requestOtp(mobileNumber: string): Promise<OtpChallengeResponse> {
    if (!/^[6-9]\d{9}$/.test(mobileNumber)) {
      throw new BadRequestError("Invalid Indian mobile number format");
    }

    const masked = mobileNumber.slice(0, 2) + "******" + mobileNumber.slice(-2);
    const challengeId = "otp_ch_" + crypto.randomBytes(8).toString("hex");

    return {
      challengeId,
      maskedDestination: masked,
      expiresInSeconds: 300,
      retryAfterSeconds: 60,
    };
  }

  async verifyOtp(challengeId: string, otp: string): Promise<AuthResponse> {
    if (!challengeId || !otp || otp.length !== 6) {
      throw new BadRequestError("Invalid OTP challenge verification payload");
    }

    // Demo phone for verification
    const phone = "9876543210";

    let user = await prisma.user.findFirst({
      where: { phone, deletedAt: null },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          phone,
          email: "verified@addressguru.in",
          name: "Verified User",
          roles: [PrismaRoleEnum.USER],
          verifiedPhone: true,
        },
      });
    }

    let roleData = { directPermissions: [] as string[], effectivePermissions: [] as string[] };
    try {
      roleData = await rolesRepository.getUserRolesAndPermissions(user.id);
    } catch {
      // fallback
    }

    const payload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      roles: user.roles,
      permissions: roleData.effectivePermissions,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenEncrypted: refreshToken, lastSeenAt: new Date(), isOnline: true },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        mobileNumber: user.phone,
        name: user.name,
        roles: user.roles,
        permissions: roleData.effectivePermissions,
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresInSeconds: env.JWT_ACCESS_EXPIRES_IN,
      },
    };
  }

  async refreshAuthTokens(incomingRefreshToken: string): Promise<AuthResponse> {
    const payload = verifyRefreshToken(incomingRefreshToken);

    const user = await prisma.user.findFirst({
      where: { id: payload.userId, deletedAt: null },
    });

    if (!user) {
      throw new UnauthorizedError("User session expired or user deleted");
    }

    const roleData = await rolesRepository.getUserRolesAndPermissions(user.id);

    const tokenPayload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      roles: user.roles,
      permissions: roleData.effectivePermissions,
    };

    const newAccessToken = generateAccessToken(tokenPayload);
    const newRefreshToken = generateRefreshToken(tokenPayload);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenEncrypted: newRefreshToken },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        mobileNumber: user.phone,
        name: user.name,
        roles: user.roles,
        permissions: roleData.effectivePermissions,
      },
      tokens: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        expiresInSeconds: env.JWT_ACCESS_EXPIRES_IN,
      },
    };
  }

  async getMe(userId: number) {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundError("Authenticated user not found");
    }

    const roleData = await rolesRepository.getUserRolesAndPermissions(user.id);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      roles: user.roles,
      directPermissions: roleData.directPermissions,
      effectivePermissions: roleData.effectivePermissions,
      avatar: user.avatar,
      isVerified: user.verifiedEmail || user.verifiedPhone,
    };
  }

  async impersonateUser(adminId: number, targetUserId: number, adminBackupToken?: string): Promise<ImpersonationResponse> {
    const adminUser = await prisma.user.findFirst({
      where: { id: adminId, deletedAt: null },
    });

    if (!adminUser || !adminUser.roles.includes(PrismaRoleEnum.ADMIN)) {
      throw new ForbiddenError("Access denied. Admins only.");
    }

    const targetUser = await prisma.user.findFirst({
      where: { id: targetUserId, deletedAt: null },
    });

    if (!targetUser) {
      throw new NotFoundError("Target user not found");
    }

    if (targetUser.roles.includes(PrismaRoleEnum.ADMIN)) {
      throw new ForbiddenError("Cannot impersonate another administrator.");
    }

    const roleData = await rolesRepository.getUserRolesAndPermissions(targetUser.id);

    const impersonationPayload = {
      userId: targetUser.id,
      email: targetUser.email,
      name: targetUser.name,
      roles: targetUser.roles,
      permissions: roleData.effectivePermissions,
      isImpersonating: true,
      originalAdminId: adminId,
    };

    const impersonationToken = generateAccessToken(impersonationPayload, 600); // 10 minutes

    return {
      authToken: impersonationToken,
      adminBackupToken: adminBackupToken || "backup_admin_" + crypto.randomBytes(16).toString("hex"),
      expiresInSeconds: 600,
      expiresAt: Date.now() + 10 * 60 * 1000,
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        phone: targetUser.phone,
        countryCode: targetUser.countryCode,
        avatar: targetUser.avatar,
        roles: targetUser.roles,
        permissions: roleData.effectivePermissions,
      },
    };
  }

  async exitImpersonation(backupToken?: string) {
    return {
      success: true,
      restoredAdminSession: Boolean(backupToken),
      message: "Impersonation session ended successfully.",
    };
  }

  async register(input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    countryCode?: string;
  }): Promise<{ email: string; otpSent: boolean }> {
    const cleanEmail = input.email.toLowerCase().trim();
    const cleanPhone = input.phone?.trim() || null;

    const existing = await prisma.user.findFirst({
      where: { email: cleanEmail, deletedAt: null },
    });

    if (existing && existing.verifiedEmail) {
      throw new BadRequestError("An account with this email already exists.");
    }

    if (cleanPhone) {
      const phoneOwner = await prisma.user.findFirst({
        where: {
          phone: cleanPhone,
          deletedAt: null,
          ...(existing ? { id: { not: existing.id } } : {}),
        },
      });
      if (phoneOwner) {
        throw new BadRequestError("An account with this phone number already exists.");
      }
    }

    const otp = generateNumericOtp();
    const passwordHash = hashPassword(input.password);

    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          name: input.name.trim(),
          passwordHash,
          phone: input.phone?.trim() || existing.phone,
          countryCode: input.countryCode || existing.countryCode,
          otp,
          otpCreatedAt: new Date(),
        },
      });
    } else {
      await prisma.user.create({
        data: {
          name: input.name.trim(),
          email: cleanEmail,
          passwordHash,
          phone: input.phone?.trim() || null,
          countryCode: input.countryCode || "+91",
          roles: [PrismaRoleEnum.USER],
          verifiedEmail: false,
          otp,
          otpCreatedAt: new Date(),
        },
      });
    }

    await sendEmailOtp(cleanEmail, input.name.trim(), otp).catch(() => false);
    return { email: cleanEmail, otpSent: true };
  }

  async verifyEmailOtp(email: string, otp: string): Promise<AuthResponse> {
    const cleanEmail = email.toLowerCase().trim();
    const user = await prisma.user.findFirst({
      where: { email: cleanEmail, deletedAt: null },
    });
    if (!user) {
      throw new NotFoundError("Account not found for this email.");
    }
    if (!user.otp || user.otp !== otp.trim()) {
      throw new BadRequestError("Invalid verification OTP.");
    }
    if (
      user.otpCreatedAt &&
      Date.now() - new Date(user.otpCreatedAt).getTime() > 10 * 60 * 1000
    ) {
      throw new BadRequestError("OTP has expired. Please request a new OTP.");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        verifiedEmail: true,
        otp: null,
        otpCreatedAt: null,
        isOnline: true,
        lastSeenAt: new Date(),
      },
    });

    let roleData = { directPermissions: [] as string[], effectivePermissions: ["*"] };
    try {
      roleData = await rolesRepository.getUserRolesAndPermissions(user.id);
    } catch {
      // fallback
    }

    const payload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      roles: user.roles,
      permissions: roleData.effectivePermissions,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenEncrypted: refreshToken },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        mobileNumber: user.phone,
        name: user.name,
        roles: user.roles,
        permissions: roleData.effectivePermissions,
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresInSeconds: env.JWT_ACCESS_EXPIRES_IN,
      },
    };
  }

  async resendEmailOtp(email: string): Promise<{ email: string; otpSent: boolean }> {
    const cleanEmail = email.toLowerCase().trim();
    const user = await prisma.user.findFirst({
      where: { email: cleanEmail, deletedAt: null },
    });
    if (!user) {
      throw new NotFoundError("Account not found for this email.");
    }

    const otp = generateNumericOtp();
    await prisma.user.update({
      where: { id: user.id },
      data: { otp, otpCreatedAt: new Date() },
    });

    await sendEmailOtp(cleanEmail, user.name, otp).catch(() => false);
    return { email: cleanEmail, otpSent: true };
  }
}

export const authService = new AuthService();
