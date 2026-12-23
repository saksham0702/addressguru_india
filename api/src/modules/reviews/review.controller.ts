import type { Request, Response } from "express";
import { reviewService } from "./review.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import type { SubmitReviewInput } from "./review.types.js";

export async function submitReview(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const { fullName, email, rating, reviewText } = req.body;
  const reviewerId = (req as any).user?.id || null;

  if (!fullName || !email || !rating) {
    throw new BadRequestError("fullName, email, and rating (1-5) are required");
  }

  const review = await reviewService.submitReview(type, slug, {
    listingType: type,
    listingSlug: slug,
    fullName,
    email,
    rating: Number(rating),
    reviewText,
    reviewerId,
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
  } as SubmitReviewInput);

  sendSuccess(res, { id: review.id }, "Review submitted for moderation", 201);
}

export async function getListingReviews(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;

  const data = await reviewService.getListingReviews(type, slug, page, limit);
  sendSuccess(res, data, "Listing reviews retrieved successfully");
}

export async function adminListReviews(req: Request, res: Response): Promise<void> {
  const query = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 20,
    status: req.query["status"] as string | undefined,
    listingModel: req.query["listingModel"] as string | undefined,
  };

  const data = await reviewService.adminListReviews(query);
  sendSuccess(res, data, "Admin reviews retrieved successfully");
}

export async function updateReviewStatus(req: Request, res: Response): Promise<void> {
  const reviewId = Number(req.params["reviewId"]);
  const adminId = (req as any).user?.id || 1;
  const status = String(req.body.status);

  const updated = await reviewService.updateReviewStatus(reviewId, status, adminId);
  sendSuccess(res, updated, `Review status updated to ${status}`);
}

export async function deleteReview(req: Request, res: Response): Promise<void> {
  const reviewId = Number(req.params["reviewId"]);
  const { prisma } = await import("../../lib/prisma.js");
  await prisma.listingReview.update({
    where: { id: reviewId },
    data: { isDeleted: true, deletedAt: new Date() },
  });
  sendSuccess(res, { deleted: true }, "Review deleted successfully");
}
