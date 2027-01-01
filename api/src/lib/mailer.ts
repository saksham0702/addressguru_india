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

async function sendSafeHtmlMail(to: string, subject: string, html: string, context: string): Promise<boolean> {
  try {
    const cleanTo = String(to || "").trim();
    if (!cleanTo) return false;
    const transporter = createTransporter();
    if (!transporter) {
      logger.warn({ to: cleanTo, subject, context }, "[Mailer] SMTP not configured; notification skipped");
      return false;
    }
    await transporter.sendMail({
      from: `"AddressGuru India" <${env.SMTP_FROM || env.SMTP_USER}>`,
      to: cleanTo,
      subject,
      html,
    });
    return true;
  } catch (err) {
    logger.warn({ err, to, context }, "[Mailer] Failed to send notification email");
    return false;
  }
}

export async function sendEnquiryReceivedMail(params: {
  ownerEmail: string;
  ownerName?: string | null | undefined;
  listingTitle: string;
  enquirerName: string;
  message?: string | null | undefined;
}): Promise<boolean> {
  const dashboardUrl = `${env.APP_BASE_URL.replace(/\/$/, "")}/dashboard/my-leads`;
  return sendSafeHtmlMail(
    params.ownerEmail,
    `New enquiry received for ${params.listingTitle}`,
    `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #FF6E04; margin-top: 0;">New Lead Received</h2>
        <p style="color: #374151;">Hi ${params.ownerName || "Partner"},</p>
        <p style="color: #374151;"><strong>${params.enquirerName}</strong> sent an enquiry for <strong>${params.listingTitle}</strong>.</p>
        ${params.message ? `<blockquote style="background: #f9fafb; border-left: 3px solid #FF6E04; padding: 12px; color: #374151; margin: 16px 0;">${params.message.slice(0, 500)}</blockquote>` : ""}
        <p style="color: #374151;">Log in to your AddressGuru India dashboard to view contact details and respond quickly.</p>
        <a href="${dashboardUrl}" style="display: inline-block; background: #FF6E04; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold;">View Lead in Dashboard</a>
      </div>
    `,
    "enquiry_received"
  );
}

export async function sendJobApplicationReceivedMail(params: {
  ownerEmail: string;
  ownerName?: string | null;
  jobTitle: string;
  applicantName: string;
}): Promise<boolean> {
  const dashboardUrl = `${env.APP_BASE_URL.replace(/\/$/, "")}/dashboard/jobs`;
  return sendSafeHtmlMail(
    params.ownerEmail,
    `New job application for ${params.jobTitle}`,
    `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #FF6E04; margin-top: 0;">New Job Application</h2>
        <p style="color: #374151;">Hi ${params.ownerName || "Recruiter"},</p>
        <p style="color: #374151;"><strong>${params.applicantName}</strong> applied for <strong>${params.jobTitle}</strong>.</p>
        <a href="${dashboardUrl}" style="display: inline-block; background: #FF6E04; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold;">Review Applicant</a>
      </div>
    `,
    "job_application_received"
  );
}

export async function sendClaimSubmittedMail(params: {
  claimantEmail: string;
  claimantName: string;
  listingTitle: string;
  listingUrl: string;
}): Promise<boolean> {
  const claimsUrl = `${env.APP_BASE_URL.replace(/\/$/, "")}/dashboard/my-claims`;
  return sendSafeHtmlMail(
    params.claimantEmail,
    `Claim request received for ${params.listingTitle} — Complete 2-step verification`,
    `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #FF6E04; margin-top: 0;">Claim Request Submitted</h2>
        <p style="color: #374151;">Hi ${params.claimantName},</p>
        <p style="color: #374151;">We received your ownership claim for <strong>${params.listingTitle}</strong>. Your claim is currently <strong>pending review</strong>.</p>
        <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="margin: 0 0 8px; font-weight: bold; color: #9a3412;">2-Step Verification Instructions:</p>
          <p style="margin: 0 0 6px; color: #374151;">Please verify ownership using either option:</p>
          <ul style="margin: 0; padding-left: 20px; color: #374151;">
            <li><strong>Option 1 (Email):</strong> Reply from the email address registered on the listing.</li>
            <li><strong>Option 2 (WhatsApp):</strong> Send a verification message from the phone number registered on the listing.</li>
          </ul>
        </div>
        <p style="color: #6b7280; font-size: 13px;">Listing: <a href="${params.listingUrl}">${params.listingUrl}</a></p>
        <a href="${claimsUrl}" style="display: inline-block; background: #FF6E04; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold;">Track Claim Status</a>
      </div>
    `,
    "claim_submitted"
  );
}

export async function sendClaimApprovedMail(params: {
  claimantEmail: string;
  claimantName: string;
  listingTitle: string;
  listingUrl: string;
}): Promise<boolean> {
  const dashboardUrl = `${env.APP_BASE_URL.replace(/\/$/, "")}/dashboard`;
  return sendSafeHtmlMail(
    params.claimantEmail,
    `Claim approved! You now own ${params.listingTitle}`,
    `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #16a34a; margin-top: 0;">Claim Approved & Ownership Transferred</h2>
        <p style="color: #374151;">Hi ${params.claimantName},</p>
        <p style="color: #374151;">Your claim for <strong>${params.listingTitle}</strong> has been approved and ownership has been transferred to your account.</p>
        <p style="color: #374151;">You can now manage details, media, enquiries, and analytics directly from your dashboard.</p>
        <p style="color: #6b7280; font-size: 13px;">Listing: <a href="${params.listingUrl}">${params.listingUrl}</a></p>
        <a href="${dashboardUrl}" style="display: inline-block; background: #16a34a; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold;">Open My Dashboard</a>
      </div>
    `,
    "claim_approved"
  );
}

export async function sendClaimRejectedMail(params: {
  claimantEmail: string;
  claimantName: string;
  listingTitle: string;
  adminNote?: string | null;
}): Promise<boolean> {
  const claimsUrl = `${env.APP_BASE_URL.replace(/\/$/, "")}/dashboard/my-claims`;
  return sendSafeHtmlMail(
    params.claimantEmail,
    `Update on your claim for ${params.listingTitle}`,
    `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #dc2626; margin-top: 0;">Claim Request Not Approved</h2>
        <p style="color: #374151;">Hi ${params.claimantName},</p>
        <p style="color: #374151;">Your claim request for <strong>${params.listingTitle}</strong> could not be approved at this time.</p>
        ${params.adminNote ? `<p style="background: #fef2f2; border-left: 3px solid #dc2626; padding: 12px; color: #7f1d1d;"><strong>Reason:</strong> ${params.adminNote}</p>` : ""}
        <a href="${claimsUrl}" style="display: inline-block; background: #374151; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold;">View My Claims</a>
      </div>
    `,
    "claim_rejected"
  );
}
