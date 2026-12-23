import crypto from "node:crypto";
import { Router, type Request, type Response } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError, NotFoundError } from "../../common/errors/app-error.js";
import { requireAuth } from "../../middleware/auth.js";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";

export const paymentRouter = Router();

function formatPaymentRow(p: any) {
  const gatewayLabel =
    p.gateway === "razorpay"
      ? "Razorpay"
      : p.gateway === "instamojo"
        ? "Instamojo"
        : "Manual / Admin";
  return {
    id: String(p.id),
    orderId: p.orderId || p.paymentId || `ORD-${p.id}`,
    paymentId: p.paymentId || null,
    planId: p.planId ? String(p.planId) : null,
    planName: p.plan?.name || (p.amount >= 4000 ? "Premium Plan" : p.amount >= 1000 ? "Growth Plan" : p.amount >= 300 ? "Starter Plan" : "Listing Boost"),
    listingModel: p.listingModel,
    listingId: p.listingId ? String(p.listingId) : null,
    listingTitle: p.listingTitle || p.listingModel || "Subscription",
    amount: Number(p.amount || 0),
    currency: p.currency || "INR",
    method: gatewayLabel,
    gateway: p.gateway || "manual",
    status: String(p.status || "PAID").toLowerCase(),
    date: p.createdAt,
    isLegacy: Boolean(p.isLegacy),
    user: p.user
      ? {
          id: String(p.user.id),
          name: p.user.name,
          email: p.user.email,
        }
      : null,
  };
}

paymentRouter.get(
  "/",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const roles = req.user?.roles || [];
    const isAdminOrMod = roles.includes("ADMIN") || roles.includes("MODERATOR");
    const where: any = {};

    if (!isAdminOrMod) {
      where.userId = Number(req.user!.id);
    } else if (req.query["userId"]) {
      where.userId = Number(req.query["userId"]);
    }

    if (req.query["status"]) {
      where.status = String(req.query["status"]).toUpperCase();
    }

    const limit = Math.min(500, Math.max(1, Number(req.query["limit"]) || 200));
    const rows = await prisma.payment.findMany({
      where,
      include: {
        plan: { select: { id: true, name: true, slug: true, planType: true } },
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    sendSuccess(res, rows.map(formatPaymentRow), "Payments fetched successfully");
  })
);

paymentRouter.get(
  "/user/me",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const rows = await prisma.payment.findMany({
      where: { userId: Number(req.user!.id) },
      include: {
        plan: { select: { id: true, name: true, slug: true, planType: true } },
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    sendSuccess(res, rows.map(formatPaymentRow), "User payments fetched successfully");
  })
);

paymentRouter.post(
  "/create-order",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const { planId, listingId, listingModel } = req.body || {};
    if (!planId) throw new BadRequestError("planId is required");

    const plan = await prisma.plan.findUnique({ where: { id: Number(planId) } });
    if (!plan) throw new NotFoundError("Plan not found");

    const amountPaise = Math.round(Number(plan.price || 0) * 100);
    if (amountPaise <= 0) {
      sendSuccess(
        res,
        { freePlan: true, planId: plan.id, amount: 0, currency: "INR" },
        "Free plan selected"
      );
      return;
    }

    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new BadRequestError("Razorpay credentials are not configured in .env");
    }

    const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64");
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: `ag_in_${plan.id}_${listingId || "new"}_${Date.now()}`,
        notes: {
          planId: String(plan.id),
          listingId: listingId ? String(listingId) : "",
          listingModel: listingModel ? String(listingModel) : "BusinessListing",
          userId: String(req.user?.id || ""),
        },
      }),
    });

    const order = await rzpRes.json();
    if (!rzpRes.ok) {
      throw new BadRequestError(order?.error?.description || "Failed to create Razorpay order");
    }

    sendSuccess(
      res,
      {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: env.RAZORPAY_KEY_ID,
        planId: plan.id,
      },
      "Razorpay order created"
    );
  })
);

paymentRouter.post(
  "/verify",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      planId,
      listingId,
      listingModel = "BusinessListing",
    } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new BadRequestError("Razorpay payment verification fields are required");
    }
    if (!env.RAZORPAY_KEY_SECRET) {
      throw new BadRequestError("Razorpay secret is not configured in .env");
    }

    const expected = crypto
      .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) {
      throw new BadRequestError("Invalid payment signature");
    }

    const plan = planId ? await prisma.plan.findUnique({ where: { id: Number(planId) } }) : null;
    let listingTitle: string | null = null;

    if (listingId && plan) {
      const expiry = new Date(
        Date.now() + Number(plan.durationInDays || 365) * 24 * 60 * 60 * 1000
      );
      const idNum = Number(listingId);
      if (listingModel === "PropertyListing") {
        const updated = await prisma.propertyListing.update({
          where: { id: idNum },
          data: { planId: plan.id, paid: true, isFeatured: true, planStatus: "ACTIVE", paymentStatus: "PAID", planExpiryDate: expiry },
          select: { title: true },
        });
        listingTitle = updated.title;
      } else if (listingModel === "MarketplaceListing") {
        const updated = await prisma.marketplaceListing.update({
          where: { id: idNum },
          data: { planId: plan.id, paid: true, isFeatured: true, planStatus: "ACTIVE", planExpiryDate: expiry },
          select: { title: true },
        });
        listingTitle = updated.title;
      } else if (listingModel === "JobListing") {
        const updated = await prisma.jobListing.update({
          where: { id: idNum },
          data: { planId: plan.id, paid: true, isFeatured: true, planStatus: "ACTIVE", planStartedAt: new Date(), planExpiryDate: expiry },
          select: { title: true },
        });
        listingTitle = updated.title;
      } else {
        const updated = await prisma.businessListing.update({
          where: { id: idNum },
          data: {
            planId: plan.id,
            paid: true,
            planStatus: "ACTIVE",
            paymentStatus: "PAID",
            planStartedAt: new Date(),
            planExpiryDate: expiry,
          },
          select: { businessName: true },
        });
        listingTitle = updated.businessName;
      }
    }

    await prisma.payment.create({
      data: {
        userId: req.user?.id ? Number(req.user.id) : null,
        planId: plan?.id ?? null,
        listingModel: String(listingModel),
        listingId: listingId ? Number(listingId) : null,
        listingTitle,
        amount: Number(plan?.price || 0),
        currency: "INR",
        gateway: "razorpay",
        orderId: String(razorpay_order_id),
        paymentId: String(razorpay_payment_id),
        status: "PAID",
        isLegacy: false,
      },
    });

    sendSuccess(
      res,
      { verified: true, orderId: razorpay_order_id, paymentId: razorpay_payment_id },
      "Payment verified successfully"
    );
  })
);
