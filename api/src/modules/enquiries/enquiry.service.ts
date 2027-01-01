import { enquiryRepository, EnquiryRepository } from "./enquiry.repository.js";
import { NotFoundError, ForbiddenError, BadRequestError } from "../../common/errors/app-error.js";
import { normalizeListingModel } from "../../common/utils/listing-resolver.js";
import { sendEnquiryReceivedMail } from "../../lib/mailer.js";
import type { SendEnquiryInput, MyLeadsQuery, AdminEnquiryQuery } from "./enquiry.types.js";

function maskLeadEmail(email: string): string {
  if (!email) return "•••••@•••••.com";
  const parts = email.split("@");
  if (parts.length < 2 || !parts[0]) return "•••••@•••••.com";
  const user = parts[0];
  const domain = parts[1];
  const maskedUser = user.length > 2 ? `${user.slice(0, 2)}••••` : "••••";
  return `${maskedUser}@${domain}`;
}

function maskLeadPhone(phoneNum: string): string {
  if (!phoneNum) return "••••••••••";
  const str = String(phoneNum).trim();
  if (str.length <= 4) return "••••";
  return `${str.slice(0, 2)}••••••${str.slice(-2)}`;
}

export class EnquiryService {
  constructor(private readonly repo: EnquiryRepository = enquiryRepository) {}

  async sendEnquiry(type: string, slug: string, data: SendEnquiryInput) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    const { listing, modelName, title } = resolved;
    const ownerId = listing.createdById ? Number(listing.createdById) : null;

    const enquiry = await this.repo.createEnquiry(listing.id, modelName, listing.slug, ownerId, data);

    const ownerEmail = listing.email || listing.createdBy?.email || "";
    if (ownerEmail) {
      sendEnquiryReceivedMail({
        ownerEmail,
        ownerName: listing.createdBy?.name || listing.contactPersonName || null,
        listingTitle: title,
        enquirerName: data.fullName,
        message: data.message,
      }).catch(() => {});
    }

    return enquiry;
  }

  async getMyLeads(
    userId: number,
    userRoles: string[] = [],
    query: MyLeadsQuery & { status?: string | undefined; search?: string | undefined }
  ) {
    const upperRoles = userRoles.map((r) => String(r).toUpperCase());
    const isAdminOrEditor =
      upperRoles.includes("ADMIN") ||
      upperRoles.includes("SUPERADMIN") ||
      upperRoles.includes("MODERATOR") ||
      upperRoles.includes("EDITOR");

    const { enquiries, rankMap, summaries, total, categoryCounts, page, limit, totalPages } =
      await this.repo.findByOwner(userId, query);

    const result = enquiries.map((enq) => {
      const modelKey = normalizeListingModel(enq.listingModel) || "BusinessListing";
      const summary = summaries.get(`${modelKey}:${enq.listingId}`);
      const isPaidPlan = Boolean(summary?.isPaidPlan);
      const leadNumber = rankMap.get(enq.id) || 1;
      // Paid plan listings or Admin/Editor unlock all leads; free listings unlock first 7 chronological leads
      const isUnlocked = isAdminOrEditor || isPaidPlan || leadNumber <= 7;
      const cc = (enq.countryCode || "+91").trim().startsWith("+")
        ? (enq.countryCode || "+91").trim()
        : `+${(enq.countryCode || "91").replace(/\D/g, "") || "91"}`;
      const ccDigits = cc.replace(/\D/g, "");
      let rawPhone = String(enq.mobileNumber || "").trim();
      // Defensively strip accidental duplicate country code (e.g. "+91 7017690266")
      if (rawPhone.startsWith(cc)) {
        rawPhone = rawPhone.slice(cc.length).trim();
      } else if (rawPhone.startsWith(`+${ccDigits}`)) {
        rawPhone = rawPhone.slice(ccDigits.length + 1).trim();
      } else if (rawPhone.startsWith("+")) {
        rawPhone = rawPhone.replace(/^\+\d+\s*/, "").trim();
      }
      const cleanDigits = rawPhone.replace(/[^\d]/g, "");
      if (cleanDigits.length > 10 && ccDigits && cleanDigits.startsWith(ccDigits)) {
        rawPhone = cleanDigits.slice(ccDigits.length);
      }

      return {
        id: enq.id,
        listingId: enq.listingId,
        listingModel: enq.listingModel,
        listingSlug: enq.listingSlug,
        listingTitle: summary?.title || enq.listingSlug || "Listing",
        listingPublicPath: summary?.publicPath || `/${enq.listingSlug || ""}`,
        fullName: enq.fullName,
        message: enq.message,
        skills: enq.skills,
        exp: enq.exp,
        status: enq.status || "new",
        createdAt: enq.createdAt,
        isPaidPlan,
        isUnlocked,
        isContactLocked: !isUnlocked,
        freeQuotaExceeded: !isUnlocked,
        freeLeadNumber: leadNumber,
        countryCode: cc,
        email: isUnlocked ? enq.email : maskLeadEmail(enq.email),
        phone: isUnlocked ? `${cc} ${rawPhone}` : `${cc} ${maskLeadPhone(rawPhone)}`,
        mobileNumber: isUnlocked ? rawPhone : null,
      };
    });

    const paidCount = result.filter((r) => r.isUnlocked).length;
    const lockedCount = result.filter((r) => !r.isUnlocked).length;

    return {
      result,
      total,
      categoryCounts,
      summary: {
        total,
        paidCount,
        lockedCount,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  async getMyLeadsStats(userId: number) {
    const data = await this.repo.findByOwner(userId, { page: 1, limit: 1 });
    return { categoryCounts: data.categoryCounts, total: data.categoryCounts.all };
  }

  async getListingEnquiries(
    type: string,
    slug: string,
    requesterId: number,
    isAdmin: boolean,
    page = 1,
    limit = 20,
    status?: string
  ) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    if (!isAdmin && Number(resolved.listing.createdById || 0) !== Number(requesterId)) {
      throw new ForbiddenError("You are not authorized to view enquiries for this listing.");
    }

    return this.repo.findByListing(resolved.listing.id, resolved.modelName, page, limit, status);
  }

  async getAdminEnquiries(query: AdminEnquiryQuery) {
    return this.repo.findAllAdmin(query);
  }

  async updateEnquiryStatus(
    enquiryId: number,
    status: string,
    requesterId: number,
    isAdmin: boolean
  ) {
    if (!Number.isInteger(enquiryId) || enquiryId <= 0) {
      throw new BadRequestError("Invalid enquiry ID");
    }
    const existing = await this.repo.findById(enquiryId);
    if (!existing) {
      throw new NotFoundError("Enquiry not found");
    }
    if (!isAdmin && Number(existing.listingOwnerId || 0) !== Number(requesterId)) {
      throw new ForbiddenError("You are not authorized to update this enquiry.");
    }
    return this.repo.updateStatus(enquiryId, status);
  }
}

export const enquiryService = new EnquiryService();
