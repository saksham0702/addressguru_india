import { enquiryRepository, EnquiryRepository } from "./enquiry.repository.js";
import { NotFoundError } from "../../common/errors/app-error.js";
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

    const { listing, modelName } = resolved;
    const ownerId = (listing as any).createdById ?? null;

    return this.repo.createEnquiry(listing.id, modelName, listing.slug, ownerId, data);
  }

  async getMyLeads(userId: number, userRoles: string[] = [], query: MyLeadsQuery) {
    const isAdminOrEditor =
      userRoles.includes("ADMIN") ||
      userRoles.includes("MODERATOR") ||
      userRoles.includes("admin") ||
      userRoles.includes("editor");

    const { enquiries, total, page, limit, totalPages } = await this.repo.findByOwner(userId, query);

    const freeLeadCountsByListing: Record<string, number> = {};
    const offset = (page - 1) * limit;

    const result = enquiries.map((enq, idx) => {
      const lidKey = `${enq.listingModel}_${enq.listingId}`;
      freeLeadCountsByListing[lidKey] = (freeLeadCountsByListing[lidKey] || 0) + 1;
      const leadIndex = offset + idx + 1;

      // Free plan allows first 7 leads unlocked per owner query page offset; lead 8+ masked unless admin/editor
      const isUnlocked = isAdminOrEditor || leadIndex <= 7;
      const cc = enq.countryCode || "+91";
      const rawPhone = enq.mobileNumber || "";

      return {
        id: enq.id,
        listingId: enq.listingId,
        listingModel: enq.listingModel,
        listingSlug: enq.listingSlug,
        fullName: enq.fullName,
        message: enq.message,
        status: enq.status,
        createdAt: enq.createdAt,
        isUnlocked,
        isContactLocked: !isUnlocked,
        freeQuotaExceeded: !isUnlocked,
        freeLeadNumber: leadIndex,
        countryCode: cc,
        email: isUnlocked ? enq.email : maskLeadEmail(enq.email),
        phone: isUnlocked ? `${cc} ${rawPhone}` : `${cc} ${maskLeadPhone(rawPhone)}`,
      };
    });

    const paidCount = result.filter((r) => r.isUnlocked).length;
    const lockedCount = result.filter((r) => !r.isUnlocked).length;

    return {
      result,
      total,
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

  async getListingEnquiries(type: string, slug: string, page = 1, limit = 20, status?: string) {
    const resolved = await this.repo.resolveListing(type, slug);
    if (!resolved) {
      throw new NotFoundError(`Listing '${slug}' of type '${type}' not found`);
    }

    return this.repo.findByListing(resolved.listing.id, resolved.modelName, page, limit, status);
  }

  async getAdminEnquiries(query: AdminEnquiryQuery) {
    return this.repo.findAllAdmin(query);
  }

  async updateEnquiryStatus(enquiryId: number, status: string) {
    return this.repo.updateStatus(enquiryId, status);
  }
}

export const enquiryService = new EnquiryService();
