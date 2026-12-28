import type { Request, Response } from "express";
import { authService } from "./auth.service.js";
import { sendSuccess } from "../../common/utils/response.js";

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email: string; password: string };
  const result = await authService.login(email, password);
  sendSuccess(res, result, "Authentication successful");
}

export async function register(req: Request, res: Response): Promise<void> {
  const result = await authService.register(req.body);
  sendSuccess(res, result, "OTP has been sent to your email address", 201);
}

export async function verifyEmailOtp(req: Request, res: Response): Promise<void> {
  const { email, otp } = req.body as { email: string; otp: string };
  const result = await authService.verifyEmailOtp(email, otp);
  sendSuccess(res, result, "Email verified and logged in successfully");
}

export async function resendEmailOtp(req: Request, res: Response): Promise<void> {
  const { email } = req.body as { email: string };
  const result = await authService.resendEmailOtp(email);
  sendSuccess(res, result, "OTP resent successfully");
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const { email } = req.body as { email: string };
  const result = await authService.forgotPassword(email);
  sendSuccess(res, result, result.message);
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const { email, otp, newPassword } = req.body as {
    email: string;
    otp: string;
    newPassword: string;
  };
  const result = await authService.resetPassword(email, otp, newPassword);
  sendSuccess(res, result, "Password updated successfully. You can now log in.");
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } });
    return;
  }
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword: string;
  };
  const result = await authService.changePassword(userId, currentPassword, newPassword);
  sendSuccess(res, result, "Password updated successfully");
}

export async function googleLogin(req: Request, res: Response): Promise<void> {
  const { credential } = req.body as { credential: string };
  const result = await authService.loginWithGoogle(credential);
  sendSuccess(res, result, "Signed in with Google successfully");
}

export async function logout(req: Request, res: Response): Promise<void> {
  const result = await authService.logout(req.user?.id);
  res.clearCookie("authToken");
  res.clearCookie("adminBackupToken");
  sendSuccess(res, result, "Logged out successfully");
}

export async function requestOtp(req: Request, res: Response): Promise<void> {
  const { mobileNumber } = req.body as { mobileNumber: string };
  const challenge = await authService.requestOtp(mobileNumber);
  sendSuccess(res, challenge, "OTP challenge initiated");
}

export async function verifyOtp(req: Request, res: Response): Promise<void> {
  const { challengeId, otp } = req.body as { challengeId: string; otp: string };
  const result = await authService.verifyOtp(challengeId, otp);
  sendSuccess(res, result, "OTP verified successfully");
}

export async function refreshToken(req: Request, res: Response): Promise<void> {
  const { refreshToken: token } = req.body as { refreshToken: string };
  const result = await authService.refreshAuthTokens(token);
  sendSuccess(res, result, "Token refreshed successfully");
}

export async function getMe(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id || 1;
  const result = await authService.getMe(userId);
  sendSuccess(res, result, "Current authenticated user profile");
}

export async function impersonateUser(req: Request, res: Response): Promise<void> {
  const adminId = req.user?.id || 1;
  const targetUserId = Number(req.params["userId"]);
  const adminBackupToken =
    req.cookies?.["authToken"] ||
    req.headers.authorization?.replace(/^Bearer\s+/, "") ||
    req.body?.adminBackupToken;

  const result = await authService.impersonateUser(adminId, targetUserId, adminBackupToken);
  sendSuccess(res, result, "Impersonation session created successfully");
}

export async function exitImpersonation(req: Request, res: Response): Promise<void> {
  const backupToken =
    req.cookies?.["adminBackupToken"] ||
    (req.headers["x-admin-backup-token"] as string | undefined) ||
    req.body?.adminBackupToken;

  const result = await authService.exitImpersonation(backupToken);
  sendSuccess(res, result, "Impersonation session ended");
}
