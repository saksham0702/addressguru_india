import { JobListing, MarketplaceListing, PropertyListing } from "@/types";
import { cleanAndFormatPhone, isValidEmail } from "@/utils/validation";

export const classifiedsController = {
  validatePropertyForm(input: {
    title: string;
    price: string | number;
    city: string;
    locality: string;
    phone: string;
    countryCode: string;
    email?: string;
  }): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!input.title.trim()) errors.title = "Property title is required";
    if (!input.price || Number(input.price) <= 0) errors.price = "Enter a valid price in ₹ INR";
    if (!input.city.trim()) errors.city = "Select a city";
    if (!input.locality.trim()) errors.locality = "Enter locality / sector";
    const cleanPhone = cleanAndFormatPhone(input.phone, input.countryCode);
    if (!cleanPhone || cleanPhone.length < 7) errors.phone = "Enter a valid contact phone number";
    if (input.email && !isValidEmail(input.email)) errors.email = "Invalid email format";
    return errors;
  },

  normalizePropertyPayload(raw: {
    title: string;
    listingType: PropertyListing["listingType"];
    category: PropertyListing["category"];
    propertySubType?: string;
    price: number;
    bedrooms?: number;
    bathrooms?: number;
    areaSqFt: number;
    furnishing?: PropertyListing["furnishing"];
    city: string;
    locality: string;
    address: string;
    description: string;
    countryCode: string;
    phone: string;
    contactName: string;
    email?: string;
    images: string[];
  }): Partial<PropertyListing> {
    return {
      ...raw,
      phone: cleanAndFormatPhone(raw.phone, raw.countryCode),
      currency: "INR",
      pricePeriod: raw.listingType === "For Sale" ? "total" : "monthly",
    };
  },

  validateMarketplaceForm(input: {
    title: string;
    price: string | number;
    phone: string;
    countryCode: string;
  }): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!input.title.trim()) errors.title = "Product title is required";
    if (!input.price || Number(input.price) <= 0) errors.price = "Enter asking price in ₹ INR";
    const cleanPhone = cleanAndFormatPhone(input.phone, input.countryCode);
    if (!cleanPhone || cleanPhone.length < 7) errors.phone = "Enter valid contact phone number";
    return errors;
  },

  normalizeMarketplacePayload(raw: {
    title: string;
    category: string;
    price: number;
    isNegotiable?: boolean;
    condition: MarketplaceListing["condition"];
    city: string;
    locality: string;
    description: string;
    countryCode: string;
    phone: string;
    contactName: string;
    email?: string;
    images: string[];
  }): Partial<MarketplaceListing> {
    return {
      ...raw,
      phone: cleanAndFormatPhone(raw.phone, raw.countryCode),
      currency: "INR",
    };
  },

  validateJobForm(input: {
    title: string;
    companyName: string;
    phone: string;
    countryCode: string;
    email?: string;
  }): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!input.title.trim()) errors.title = "Job title is required";
    if (!input.companyName.trim()) errors.companyName = "Company name is required";
    const cleanPhone = cleanAndFormatPhone(input.phone, input.countryCode);
    if (!cleanPhone || cleanPhone.length < 7) errors.phone = "Enter valid HR/Recruiter contact phone";
    if (input.email && !isValidEmail(input.email)) errors.email = "Invalid recruiter email";
    return errors;
  },

  normalizeJobPayload(raw: {
    title: string;
    companyName: string;
    city: string;
    locality?: string;
    jobType: JobListing["jobType"];
    workMode?: JobListing["workMode"];
    salaryMin?: number;
    salaryMax?: number;
    experience?: string;
    openings?: number;
    description: string;
    countryCode: string;
    phone: string;
    email?: string;
    skills?: string[];
  }): Partial<JobListing> {
    return {
      ...raw,
      phone: cleanAndFormatPhone(raw.phone, raw.countryCode),
      currency: "INR",
    };
  },
};
