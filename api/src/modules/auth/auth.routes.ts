import { Router } from "express";
import {
  login,
  register,
  verifyEmailOtp,
  resendEmailOtp,
  forgotPassword,
  resetPassword,
  changePassword,
  googleLogin,
  logout,
  requestOtp,
  verifyOtp,
  refreshToken,
  getMe,
  impersonateUser,
  exitImpersonation,
} from "./auth.controller.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  loginSchema,
  registerSchema,
  verifyEmailOtpSchema,
  resendEmailOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  googleAuthSchema,
  requestOtpSchema,
  verifyOtpSchema,
  refreshTokenSchema,
  impersonateParamsSchema,
  exitImpersonationSchema,
} from "./auth.schema.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, requireRoles } from "../../middleware/auth.js";

export const authRouter = Router();

const authLimiter = createRateLimiter("auth");
const otpLimiter = createRateLimiter("otp");
const otpVerifyLimiter = createRateLimiter("otpVerify");

authRouter.post(
  "/login",
  authLimiter,
  validateRequest({ body: loginSchema }),
  asyncHandler(login)
);

authRouter.post(
  "/register",
  authLimiter,
  validateRequest({ body: registerSchema }),
  asyncHandler(register)
);

authRouter.post(
  "/verify-email-otp",
  otpVerifyLimiter,
  validateRequest({ body: verifyEmailOtpSchema }),
  asyncHandler(verifyEmailOtp)
);

authRouter.post(
  "/resend-otp",
  otpLimiter,
  validateRequest({ body: resendEmailOtpSchema }),
  asyncHandler(resendEmailOtp)
);

authRouter.post(
  "/forgot-password",
  otpLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  asyncHandler(forgotPassword)
);

authRouter.post(
  "/reset-password",
  authLimiter,
  validateRequest({ body: resetPasswordSchema }),
  asyncHandler(resetPassword)
);

authRouter.post(
  "/change-password",
  requireAuth,
  validateRequest({ body: changePasswordSchema }),
  asyncHandler(changePassword)
);

authRouter.post(
  "/google",
  authLimiter,
  validateRequest({ body: googleAuthSchema }),
  asyncHandler(googleLogin)
);

authRouter.post("/logout", asyncHandler(logout));

authRouter.post(
  "/otp/request",
  otpLimiter,
  validateRequest({ body: requestOtpSchema }),
  asyncHandler(requestOtp)
);

authRouter.post(
  "/otp/verify",
  otpVerifyLimiter,
  validateRequest({ body: verifyOtpSchema }),
  asyncHandler(verifyOtp)
);

authRouter.post(
  "/refresh",
  authLimiter,
  validateRequest({ body: refreshTokenSchema }),
  asyncHandler(refreshToken)
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(getMe)
);

authRouter.post(
  "/impersonate/:userId",
  requireAuth,
  requireRoles("ADMIN"),
  validateRequest({ params: impersonateParamsSchema }),
  asyncHandler(impersonateUser)
);

authRouter.post(
  "/impersonate/exit",
  validateRequest({ body: exitImpersonationSchema }),
  asyncHandler(exitImpersonation)
);
