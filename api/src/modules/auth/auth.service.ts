import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { userRepository, type IUserRepository } from "../users/user.repository.js";
import { rolesRepository } from "../roles/roles.repository.js";
import type { AuthResponse, OtpChallengeResponse, ImpersonationResponse } from "./auth.types.js";
import {
  AppError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
} from "../../common/errors/app-error.js";
import { prisma } from "../../lib/prisma.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../../common/utils/token.js";
import { env } from "../../config/env.js";
import { Role as PrismaRoleEnum } from "../../generated/prisma/enums.js";
import { sendEmailOtp, sendPasswordResetOtp } from "../../lib/mailer.js";

/**
 * Standard password hasher for all new/reset passwords: bcrypt ($2b$, cost 10).
 */
export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

/**
 * Verifies legacy Laravel bcrypt ($2y$), standard bcrypt ($2a$/$2b$),
 * and legacy Node scrypt (salt:hex) hashes.
 */
function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !password) return false;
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

function needsPasswordUpgrade(storedHash: string): boolean {
  return !storedHash.startsWith("$2b$10$");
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

    // 1. Strict case-insensitive lookup — NEVER auto-create accounts on login
    const user = await prisma.user.findFirst({
      where: {
        email: { equals: cleanEmail, mode: "insensitive" },
        deletedAt: null,
      },
    });

    if (!user) {
      throw new UnauthorizedError("Invalid email or password");
    }

    if (user.status === "SUSPENDED" || user.status === "DEACTIVATED" || !user.isActive) {
      throw new ForbiddenError("Your account is inactive or suspended. Please contact support.");
    }

    // Block newly registered accounts whose email OTP has not been verified yet.
    // Legacy migrated users (isLegacy: true) are never locked out.
    if (!user.isLegacy && !user.verifiedEmail && Boolean(user.otp)) {
      throw new AppError(
        "Please verify your email address with the 6-digit OTP sent to your inbox before logging in.",
        403,
        "EMAIL_NOT_VERIFIED"
      );
    }

    // 2. Reject passwordless / Google-only accounts clearly instead of bypassing auth
    if (!user.passwordHash) {
      throw new UnauthorizedError(
        "No password is set for this account (it may have been created with Google). Please use Forgot Password to set a password."
      );
    }

    if (!passwordPlain || !verifyPassword(passwordPlain, user.passwordHash)) {
      throw new UnauthorizedError("Invalid email or password");
    }

    // 3. Auto-upgrade legacy $2y$ / scrypt hash to standard bcrypt $2b$10$ on successful login
    const upgradedHash = needsPasswordUpgrade(user.passwordHash)
      ? hashPassword(passwordPlain)
      : undefined;

    // 4. Fetch roles and effective permissions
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
      data: {
        refreshTokenEncrypted: refreshToken,
        lastSeenAt: new Date(),
        lastLoginAt: new Date(),
        isOnline: true,
        ...(upgradedHash ? { passwordHash: upgradedHash } : {}),
        ...(user.email !== cleanEmail ? { email: cleanEmail } : {}),
      },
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

  async forgotPassword(email: string): Promise<{ message: string; sent: boolean; devOtp?: string }> {
    const cleanEmail = email.toLowerCase().trim();
    const user = await prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: "insensitive" }, deletedAt: null },
    });

    // Always return non-enumerating success message
    if (!user) {
      return {
        message: "If an account exists for this email, a 6-digit reset OTP has been sent.",
        sent: true,
      };
    }

    const otp = generateNumericOtp();
    await prisma.user.update({
      where: { id: user.id },
      data: { otp, otpCreatedAt: new Date() },
    });

    const mailSent = await sendPasswordResetOtp(cleanEmail, user.name, otp).catch(() => false);
    return {
      message: "If an account exists for this email, a 6-digit reset OTP has been sent.",
      sent: true,
      ...(!mailSent && env.NODE_ENV !== "production" ? { devOtp: otp } : {}),
    };
  }

  async resetPassword(email: string, otp: string, newPassword: string): Promise<{ reset: boolean }> {
    const cleanEmail = email.toLowerCase().trim();
    const user = await prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: "insensitive" }, deletedAt: null },
    });
    if (!user || !user.otp || user.otp !== otp.trim()) {
      throw new BadRequestError("Invalid or expired password reset OTP.");
    }
    if (
      user.otpCreatedAt &&
      Date.now() - new Date(user.otpCreatedAt).getTime() > 10 * 60 * 1000
    ) {
      throw new BadRequestError("OTP has expired. Please request a new reset code.");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashPassword(newPassword),
        otp: null,
        otpCreatedAt: null,
        verifiedEmail: true,
        refreshTokenEncrypted: null, // Invalidate old sessions
        isActive: user.status === "SUSPENDED" ? false : true,
      },
    });
    return { reset: true };
  }

  async changePassword(
    userId: number,
    currentPassword: string | undefined,
    newPassword: string
  ): Promise<{ changed: boolean }> {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!user) throw new NotFoundError("Account not found.");

    // Users with an existing password must verify it; Google-only (null passwordHash) users can set their first password
    if (user.passwordHash) {
      if (!currentPassword || !verifyPassword(currentPassword, user.passwordHash)) {
        throw new UnauthorizedError("Current password is incorrect.");
      }
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashPassword(newPassword),
        refreshTokenEncrypted: null,
      },
    });
    return { changed: true };
  }

  async loginWithGoogle(credential: string): Promise<AuthResponse> {
    if (!env.GOOGLE_CLIENT_ID) {
      throw new BadRequestError(
        "Google Sign-In is not configured yet. Please sign in with email & password, or use Forgot Password to set a password."
      );
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      { signal: AbortSignal.timeout(10000) }
    );
    if (!verifyRes.ok) {
      throw new UnauthorizedError("Invalid Google sign-in token.");
    }
    const tokenInfo = (await verifyRes.json()) as Record<string, string>;
    if (
      tokenInfo.aud !== env.GOOGLE_CLIENT_ID ||
      tokenInfo.email_verified !== "true" ||
      !tokenInfo.email ||
      !tokenInfo.sub
    ) {
      throw new UnauthorizedError("Google account verification failed.");
    }

    const cleanEmail = tokenInfo.email.toLowerCase().trim();
    const googleId = String(tokenInfo.sub);
    const displayName = tokenInfo.name || cleanEmail.split("@")[0] || "User";
    const picture = tokenInfo.picture || null;

    let user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: cleanEmail, mode: "insensitive" } },
          { provider: { equals: "google", mode: "insensitive" }, providerId: googleId },
        ],
        deletedAt: null,
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: cleanEmail,
          name: displayName,
          avatar: picture,
          provider: "google",
          providerId: googleId,
          verifiedEmail: true,
          roles: [PrismaRoleEnum.USER],
          isActive: true,
          status: "ACTIVE",
        },
      });
    } else {
      if (user.status === "SUSPENDED" || user.status === "DEACTIVATED" || !user.isActive) {
        throw new ForbiddenError("Your account is inactive or suspended. Please contact support.");
      }
      await prisma.user.update({
        where: { id: user.id },
        data: {
          verifiedEmail: true,
          ...(user.providerId ? {} : { provider: user.provider || "google", providerId: googleId }),
          ...(!user.avatar && picture ? { avatar: picture } : {}),
        },
      });
    }

    await prisma.userSocialLogin
      .upsert({
        where: { provider_providerId: { provider: "google", providerId: googleId } },
        update: { email: cleanEmail },
        create: { userId: user.id, provider: "google", providerId: googleId, email: cleanEmail },
      })
      .catch(() => {});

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
      data: { refreshTokenEncrypted: refreshToken, lastSeenAt: new Date(), lastLoginAt: new Date(), isOnline: true },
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
  }): Promise<{ email: string; otpSent: boolean; devOtp?: string }> {
    const cleanEmail = input.email.toLowerCase().trim();
    const cleanPhone = input.phone?.trim() || null;

    const existing = await prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: "insensitive" }, deletedAt: null },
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
          email: cleanEmail,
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

    const mailSent = await sendEmailOtp(cleanEmail, input.name.trim(), otp).catch(() => false);
    return {
      email: cleanEmail,
      otpSent: true,
      ...(!mailSent && env.NODE_ENV !== "production" ? { devOtp: otp } : {}),
    };
  }

  async verifyEmailOtp(email: string, otp: string): Promise<AuthResponse> {
    const cleanEmail = email.toLowerCase().trim();
    const user = await prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: "insensitive" }, deletedAt: null },
    });
    if (!user) {
      throw new NotFoundError("Account not found for this email.");
    }
    if (user.verifiedEmail && !user.otp) {
      throw new BadRequestError("Your email is already verified. Please log in.");
    }
    if (!user.otp || user.otp !== otp.trim()) {
      throw new BadRequestError("Invalid verification OTP. Please double-check the 6-digit code.");
    }
    if (
      user.otpCreatedAt &&
      Date.now() - new Date(user.otpCreatedAt).getTime() > 10 * 60 * 1000
    ) {
      throw new BadRequestError("OTP has expired. Please click Resend Code for a new OTP.");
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

  async resendEmailOtp(email: string): Promise<{ email: string; otpSent: boolean; devOtp?: string }> {
    const cleanEmail = email.toLowerCase().trim();
    const user = await prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: "insensitive" }, deletedAt: null },
    });
    if (!user) {
      throw new NotFoundError("Account not found for this email.");
    }
    if (user.verifiedEmail && !user.otp) {
      throw new BadRequestError("This email is already verified. Please log in.");
    }
    if (user.otpCreatedAt) {
      const elapsedMs = Date.now() - new Date(user.otpCreatedAt).getTime();
      if (elapsedMs < 60 * 1000) {
        const waitSec = Math.max(1, Math.ceil((60 * 1000 - elapsedMs) / 1000));
        throw new TooManyRequestsError(
          `Please wait ${waitSec} seconds before requesting another OTP.`
        );
      }
    }

    const otp = generateNumericOtp();
    await prisma.user.update({
      where: { id: user.id },
      data: { otp, otpCreatedAt: new Date() },
    });

    const mailSent = await sendEmailOtp(cleanEmail, user.name, otp).catch(() => false);
    return {
      email: cleanEmail,
      otpSent: true,
      ...(!mailSent && env.NODE_ENV !== "production" ? { devOtp: otp } : {}),
    };
  }
}

export const authService = new AuthService();
