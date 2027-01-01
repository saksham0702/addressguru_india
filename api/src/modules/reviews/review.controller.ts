import type { Request, Response } from "express";
import { reviewService } from "./review.service.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import { getRequiredUserId } from "../../common/utils/listing-auth.js";
import type { SubmitReviewInput } from "./review.types.js";

export async function submitReview(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const { fullName, email, rating, reviewText } = req.body;
  const reviewerId = req.user?.id ? Number(req.user.id) : null;

  if (!fullName || !email || !rating) {
    throw new BadRequestError("fullName, email, and rating (1-5) are required");
  }

  const review = await reviewService.submitReview(type, slug, {
    listingType: type,
    listingSlug: slug,
    fullName,
    email,
    rating: Number(rating),
    reviewText: reviewText ?? undefined,
    reviewerId,
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
  } as SubmitReviewInput);

  sendSuccess(
    res,
    { id: review.id, status: review.status },
    "Review submitted for admin approval",
    201
  );
}

export async function getListingReviews(req: Request, res: Response): Promise<void> {
  const type = req.params["type"] as string;
  const slug = req.params["slug"] as string;
  const page = req.query["page"] ? Number(req.query["page"]) : 1;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : 20;
  const sort = String(req.query["sort"] || "newest");

  const data = await reviewService.getListingReviews(type, slug, page, limit, sort);
  sendSuccess(res, data, "Listing reviews retrieved successfully");
}

export async function getMyReviews(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const data = await reviewService.getMyReviews(userId, {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 20,
    status: req.query["status"] as string | undefined,
    listingModel: req.query["listingModel"] as string | undefined,
  });
  sendSuccess(res, data, "My listing reviews retrieved successfully");
}

export async function getMyReviewsStats(req: Request, res: Response): Promise<void> {
  const userId = getRequiredUserId(req);
  const data = await reviewService.getMyReviews(userId, { page: 1, limit: 1 });
  sendSuccess(
    res,
    {
      counts: data.counts,
      averageRating: data.averageRating,
    },
    "My review stats retrieved successfully"
  );
}

export async function adminListReviews(req: Request, res: Response): Promise<void> {
  const query = {
    page: req.query["page"] ? Number(req.query["page"]) : 1,
    limit: req.query["limit"] ? Number(req.query["limit"]) : 20,
    status: req.query["status"] as string | undefined,
    listingModel: req.query["listingModel"] as string | undefined,
    search: req.query["search"] as string | undefined,
  };

  const data = await reviewService.adminListReviews(query);
  sendSuccess(res, data, "Admin reviews retrieved successfully");
}

export async function updateReviewStatus(req: Request, res: Response): Promise<void> {
  const reviewId = Number(req.params["reviewId"]);
  const adminId = getRequiredUserId(req);
  const status = String(req.body.status).toLowerCase();

  const updated = await reviewService.updateReviewStatus(reviewId, status, adminId);
  sendSuccess(res, updated, `Review status updated to ${status}`);
}

export async function deleteReview(req: Request, res: Response): Promise<void> {
  const reviewId = Number(req.params["reviewId"]);
  await reviewService.deleteReview(reviewId);
  sendSuccess(res, { deleted: true }, "Review deleted successfully");
}
