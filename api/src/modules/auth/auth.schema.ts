import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Invalid email format"),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email("Invalid email format"),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be a 6-digit number"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
});

export const googleAuthSchema = z.object({
  credential: z.string().min(10, "Google ID token is required"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email format"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phone: z.string().optional(),
  countryCode: z.string().optional(),
});

export const verifyEmailOtpSchema = z.object({
  email: z.string().email("Invalid email format"),
  otp: z.string().regex(/^\d{6}$/, "OTP must be a 6-digit number"),
});

export const resendEmailOtpSchema = z.object({
  email: z.string().email("Invalid email format"),
});

export const requestOtpSchema = z.object({
  mobileNumber: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian mobile number"),
});

export const verifyOtpSchema = z.object({
  challengeId: z.string().min(1, "Challenge ID is required"),
  otp: z.string().regex(/^\d{6}$/, "OTP must be a 6-digit number"),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

export const impersonateParamsSchema = z.object({
  userId: z.string().regex(/^\d+$/, "Target userId must be a numeric ID"),
});

export const exitImpersonationSchema = z.object({
  adminBackupToken: z.string().optional(),
});
