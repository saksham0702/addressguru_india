import { BusinessListing } from "@/types";
import {
  cleanAndFormatPhone,
  isValidEmail,
  validateDescriptionContent,
} from "@/utils/validation";
import { catalogService } from "@/services/catalog.service";

export interface BusinessFormState {
  businessName: string;
  categoryId: string;
  subCategoryId?: string;
  establishedYear?: string;
  description: string;
  facilities: string[];
  services: string[];
  paymentModes: string[];
  contactPersonName?: string;
  countryCode: string;
  mobileNumber: string;
  altCountryCode?: string;
  alternateMobileNumber?: string;
  email: string;
  websiteLink?: string;
  city: string;
  locality: string;
  businessAddress: string;
  logo: string;
  images: string[];
  planId: string;
}

export type ValidationErrors = Record<string, string>;

/**
 * Business Listing Form & Profile Controller
 * Handles multi-step validation, space-stripped phone cleaning, DTO normalization,
 * and enquiry/review submissions cleanly decoupled from React UI views.
 */
export const businessController = {
  validateStep(step: number, form: BusinessFormState): ValidationErrors {
    const errors: ValidationErrors = {};

    if (step === 1) {
      if (!form.businessName.trim() || form.businessName.trim().length < 2) {
        errors.businessName = "Business name must be at least 2 characters";
      }
      if (!form.categoryId) {
        errors.categoryId = "Please select a primary category";
      }
      if (!form.description.trim() || form.description.trim().length < 500) {
        errors.description = "Description should be at least 500 characters";
      } else {
        const contentWarn = validateDescriptionContent(form.description);
        if (contentWarn) errors.description = contentWarn;
      }
    }

    if (step === 2) {
      const cleanedMobile = cleanAndFormatPhone(form.mobileNumber, form.countryCode);
      if (!cleanedMobile || cleanedMobile.length < 7) {
        errors.mobileNumber = `Please enter a valid mobile number (${form.countryCode})`;
      }
      if (!form.email.trim() || !isValidEmail(form.email)) {
        errors.email = "Please enter a valid business email";
      }
      if (!form.city.trim()) {
        errors.city = "Please choose a metro city";
      }
      if (!form.businessAddress.trim()) {
        errors.businessAddress = "Complete street address is required";
      }
    }

    return errors;
  },

  buildCreatePayload(form: BusinessFormState): Partial<BusinessListing> {
    const cleanPhone = cleanAndFormatPhone(form.mobileNumber, form.countryCode);
    const cleanAlt = form.alternateMobileNumber
      ? cleanAndFormatPhone(form.alternateMobileNumber, form.altCountryCode || form.countryCode)
      : undefined;

    return {
      businessName: form.businessName.trim(),
      category: form.categoryId,
      subCategory: form.subCategoryId,
      establishedYear: form.establishedYear ? Number(form.establishedYear) : undefined,
      description: form.description.trim(),
      facilities: form.facilities,
      services: form.services,
      paymentModes: form.paymentModes,
      contactPersonName: form.contactPersonName?.trim(),
      countryCode: form.countryCode,
      mobileNumber: cleanPhone,
      altCountryCode: form.altCountryCode,
      alternateMobileNumber: cleanAlt,
      email: form.email.trim(),
      websiteLink: form.websiteLink?.trim() || undefined,
      city: form.city,
      locality: form.locality.trim(),
      businessAddress: form.businessAddress.trim(),
      logo: form.logo || "/assets/addressguru_logo.png",
      images: form.images.length > 0 ? form.images : ["/assets/bannerImg.png"],
    };
  },

  async submitBusinessEnquiry(input: {
    listingId: string;
    listingTitle: string;
    listingSlug: string;
    senderName: string;
    senderEmail: string;
    senderPhone: string;
    message: string;
  }) {
    return catalogService.submitEnquiry({
      ...input,
      listingType: "business",
    });
  },

  async submitBusinessReview(input: {
    listingId: string;
    listingTitle: string;
    reviewerName: string;
    rating: number;
    comment: string;
  }) {
    return catalogService.submitReview(input);
  },

  async submitListingClaim(input: {
    listingId: string;
    listingTitle: string;
    listingSlug: string;
    listingModel: "Business" | "Property" | "Marketplace" | "Job";
    claimantName: string;
    claimantEmail: string;
    claimantPhone: string;
    verificationReason: string;
  }) {
    return catalogService.submitClaim(input);
  },
};
