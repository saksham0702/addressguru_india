import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

function createTransporter() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: Number(env.SMTP_PORT) === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
}

export async function sendEmailOtp(to: string, name: string, otp: string): Promise<boolean> {
  const transporter = createTransporter();
  if (!transporter) {
    logger.warn({ to, otp }, "[Mailer] SMTP not configured; OTP logged for dev");
    return false;
  }

  await transporter.sendMail({
    from: `"AddressGuru India" <${env.SMTP_FROM || env.SMTP_USER}>`,
    to,
    subject: `${otp} is your AddressGuru India verification OTP`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #FF6E04; margin-top: 0;">AddressGuru India Verification</h2>
        <p style="color: #374151;">Hi ${name || "there"},</p>
        <p style="color: #374151;">Use the following 6-digit OTP to verify your email address. It is valid for 10 minutes.</p>
        <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
          <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #c2410c;">${otp}</span>
        </div>
        <p style="color: #6b7280; font-size: 12px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
  return true;
}

export async function sendPasswordResetOtp(to: string, name: string, otp: string): Promise<boolean> {
  const transporter = createTransporter();
  if (!transporter) {
    logger.warn({ to, otp }, "[Mailer] SMTP not configured; password reset OTP logged for dev");
    return false;
  }

  await transporter.sendMail({
    from: `"AddressGuru India" <${env.SMTP_FROM || env.SMTP_USER}>`,
    to,
    subject: `${otp} is your AddressGuru India password reset code`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #FF6E04; margin-top: 0;">Reset Your Password</h2>
        <p style="color: #374151;">Hi ${name || "there"},</p>
        <p style="color: #374151;">Use this 6-digit code to reset (or set) your AddressGuru India password. It expires in 10 minutes.</p>
        <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
          <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #c2410c;">${otp}</span>
        </div>
        <p style="color: #6b7280; font-size: 12px;">If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `,
  });
  return true;
}
