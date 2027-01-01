import { Router, type Request, type Response } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError, NotFoundError } from "../../common/errors/app-error.js";
import { requireAuth, requireRoles } from "../../middleware/auth.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";
import { prisma } from "../../lib/prisma.js";

export const contactRouter = Router();
const submitLimiter = createRateLimiter("submission");

function formatContact(c: any) {
  return {
    id: String(c.id),
    name: c.name,
    email: c.email,
    countryCode: c.countryCode || "+91",
    mobileNumber: c.mobileNumber,
    subject: c.subject || "General Inquiry",
    message: c.message,
    status: c.status,
    adminNote: c.adminNote || "",
    createdAt: c.createdAt,
  };
}

contactRouter.get(
  "/",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(async (req: Request, res: Response) => {
    const where: any = { isDeleted: false };
    if (req.query["status"] && req.query["status"] !== "all") {
      where.status = String(req.query["status"]);
    }
    if (req.query["search"]) {
      const q = String(req.query["search"]).trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { subject: { contains: q, mode: "insensitive" } },
        { message: { contains: q, mode: "insensitive" } },
      ];
    }
    const page = Math.max(1, Number(req.query["page"]) || 1);
    const limit = Math.min(300, Math.max(1, Number(req.query["limit"]) || 100));
    const rows = await prisma.contactInquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    });
    sendSuccess(res, rows.map(formatContact), "Contact inquiries fetched successfully");
  })
);

contactRouter.post(
  "/",
  submitLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const { name, email, countryCode = "+91", mobileNumber, phone, subject, message } = req.body || {};
    const mobile = String(mobileNumber || phone || "").trim();
    if (!name || !email || !mobile || !message) {
      throw new BadRequestError("name, email, mobileNumber, and message are required");
    }
    const created = await prisma.contactInquiry.create({
      data: {
        name: String(name).trim().slice(0, 120),
        email: String(email).trim().toLowerCase().slice(0, 150),
        countryCode: String(countryCode).trim() || "+91",
        mobileNumber: mobile.slice(0, 20),
        subject: String(subject || "General Inquiry").trim().slice(0, 200),
        message: String(message).trim().slice(0, 2000),
        status: "open",
        ipAddress: req.ip ?? null,
        userAgent: (req.headers["user-agent"] as string) ?? null,
      },
    });
    sendSuccess(res, formatContact(created), "Your message has been submitted", 201);
  })
);

contactRouter.patch(
  "/:id",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) throw new BadRequestError("Invalid inquiry ID");
    const existing = await prisma.contactInquiry.findFirst({ where: { id, isDeleted: false } });
    if (!existing) throw new NotFoundError("Contact inquiry not found");

    const updated = await prisma.contactInquiry.update({
      where: { id },
      data: {
        ...(req.body?.status ? { status: String(req.body.status) } : {}),
        ...(req.body?.adminNote !== undefined ? { adminNote: String(req.body.adminNote) } : {}),
      },
    });
    sendSuccess(res, formatContact(updated), "Contact inquiry updated");
  })
);

contactRouter.delete(
  "/:id",
  requireAuth,
  requireRoles("ADMIN", "MODERATOR"),
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) throw new BadRequestError("Invalid inquiry ID");
    const existing = await prisma.contactInquiry.findFirst({ where: { id, isDeleted: false } });
    if (!existing) throw new NotFoundError("Contact inquiry not found");
    await prisma.contactInquiry.update({
      where: { id },
      data: { isDeleted: true },
    });
    sendSuccess(res, { deleted: true }, "Contact inquiry deleted");
  })
);
