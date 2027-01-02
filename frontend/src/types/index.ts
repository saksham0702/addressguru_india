export type UserRole = "admin" | "editor" | "agent" | "bde" | "user";
export type ListingStatus = "pending" | "approved" | "rejected";
export type LeadStatus = "new" | "hot" | "warm" | "cold" | "converted" | "lost";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  status?: "active" | "suspended";
  avatar?: string;
  isOnline?: boolean;
  city?: string;
  bio?: string;
  listingsCount?: number;
  lastLoginAt?: string;
  createdAt: string;
  permissions?: string[];
  registrationSource?: string;
  lastPage?: string;
  prevPage?: string;
  lastActiveAt?: string;
}

export interface SubCategory {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  count?: number;
  icon?: string | null;
  iconSvg?: string | null;
  iconPng?: string | null;
  image?: string | null;
  color?: string | null;
  facilities?: string[];
  services?: string[];
  courses?: string[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  type?: "business" | "marketplace" | "property" | "job";
  icon?: string;
  iconSvg?: string;
  iconPng?: string;
  image?: string;
  colorBg?: string;
  description?: string;
  count?: number;
  subCategories?: SubCategory[];
  ctaButtonText?: string;
  imageLayout?: "slider" | "grid";
  enableBookingRooms?: boolean;
  facilities?: string[];
  services?: string[];
  courses?: string[];
  status?: "active" | "inactive";
}

export interface LocationCity {
  id: string;
  name: string;
  slug: string;
  state: string;
  count?: number;
  isPopular?: boolean;
  pincodes?: string[];
  localities?: string[];
}

export interface Plan {
  id: string;
  name: string;
  slug: string;
  price: number;
  actualPrice?: number;
  currency: string;
  billingPeriod: "monthly" | "yearly" | "one-time";
  planType?: "business" | "marketplace" | "property" | "job";
  theme: "free" | "standard" | "gold" | "platinum";
  tagline?: string;
  ctaLabel?: string;
  planCode?: string;
  durationInDays?: number;
  isActive?: boolean;
  isHighlighted?: boolean;
  displayOrder?: number;
  features: string[];
  tableFeatures?: { key: string; label: string; value: boolean | string }[];
  flags: {
    highlightBadge?: boolean;
    trustedBadge?: boolean;
    websiteLinkAllowed?: boolean;
    leadEnquiryForm?: boolean;
    topSearchPlacement?: boolean;
  };
}

export interface WorkingDayHours {
  is_open: "1" | "0" | boolean;
  open_time: string;
  close_time: string;
  is24Hours?: boolean;
}

export interface FollowUpEntry {
  id: string;
  listingId: string;
  note: string;
  nextFollowUpDate?: string;
  leadStatus?: LeadStatus;
  createdByName?: string;
  createdAt: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface BusinessListing {
  id: string;
  businessName: string;
  slug: string;
  category: Category | string;
  subCategory?: SubCategory | string;
  city: string;
  locality?: string;
  pincode?: string;
  businessAddress: string;
  description: string;
  establishedYear?: number;
  gstNumber?: string;
  contactPersonName?: string;
  email?: string;
  countryCode?: string;
  mobileNumber?: string;
  altCountryCode?: string;
  alternateMobileNumber?: string;
  websiteLink?: string;
  videoLink?: string;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    youtube?: string;
  };
  logo?: string;
  images: string[];
  rating: number;
  reviewCount: number;
  views: number;
  callsCount?: number;
  whatsappCount?: number;
  enquiriesCount?: number;
  websiteVisitsCount?: number;
  isVerified: boolean;
  isTrusted: boolean;
  isClaimed?: boolean;
  status: ListingStatus;
  rejectionReason?: string;
  leadStatus: LeadStatus;
  plan?: Plan;
  workingHours?: Record<string, WorkingDayHours>;
  facilities?: string[];
  services?: string[];
  courses?: string[];
  paymentModes?: string[];
  facilityIds?: number[];
  serviceIds?: number[];
  courseIds?: number[];
  paymentModeIds?: number[];
  additionalFields?: Record<string, unknown>;
  planAccess?: {
    planName?: string | null;
    planSlug?: string | null;
    isPaid?: boolean;
    isExpired?: boolean;
    websiteLinkDisplay?: boolean;
    socialMediaLinks?: boolean;
    verifiedBadge?: boolean | string;
    similarBusinessAllowed?: boolean;
    leadNotifications?: boolean | string;
    videoLinkAllowed?: boolean;
    leadEnquiryForm?: boolean;
  };
  faqs?: FAQItem[];
  followUps?: FollowUpEntry[];
  stepCompleted?: number;
  createdAt: string;
  updatedAt: string;
  createdById?: string;
  createdBy?: Partial<User>;
  hasWebsite?: boolean;
  seo?: { title?: string; description?: string };
  approvedByName?: string;
  rejectedByName?: string;
  assignedToName?: string;
  isDeleted?: boolean;
  isGoogleListing?: boolean;
  portfolioSentAt?: string;
  proposalSentAt?: string;
  quotationSentAt?: string;
}

export interface PropertyListing {
  id: string;
  title: string;
  slug: string;
  listingType: "For Rent" | "For Sale" | "For Lease";
  category: "Commercial" | "Residential" | "Land & Plots";
  propertySubType?: string;
  price: number;
  pricePeriod?: "monthly" | "yearly" | "total";
  currency: string;
  bedrooms?: number;
  bathrooms?: number;
  areaSqFt: number;
  furnishing?: "Furnished" | "Semi-Furnished" | "Unfurnished";
  facing?: string;
  floorNumber?: string;
  city: string;
  locality: string;
  address: string;
  pincode?: string;
  description: string;
  amenities?: string[];
  images: string[];
  status: ListingStatus;
  contactName: string;
  countryCode: string;
  phone: string;
  email: string;
  views: number;
  callsCount?: number;
  whatsappCount?: number;
  enquiriesCount?: number;
  websiteVisitsCount?: number;
  rating?: number;
  reviewCount?: number;
  isClaimed?: boolean;
  featured?: boolean;
  isVerified?: boolean;
  isSold?: boolean;
  rejectionReason?: string;
  approvedByName?: string;
  rejectedByName?: string;
  impressions?: number;
  clicks?: number;
  followUps?: FollowUpEntry[];
  createdById?: string;
  createdBy?: Partial<User>;
  hasWebsite?: boolean;
  seo?: { title?: string; description?: string };
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceListing {
  id: string;
  title: string;
  slug: string;
  category: string;
  subCategory?: string;
  price: number;
  isNegotiable?: boolean;
  currency: string;
  condition: "Brand New" | "Like New" | "Used - Good" | "Used - Fair";
  city: string;
  locality: string;
  address?: string;
  pincode?: string;
  description: string;
  specs?: Record<string, string>;
  images: string[];
  status: ListingStatus;
  contactName: string;
  countryCode: string;
  phone: string;
  email: string;
  views: number;
  callsCount?: number;
  whatsappCount?: number;
  enquiriesCount?: number;
  websiteVisitsCount?: number;
  rating?: number;
  reviewCount?: number;
  isClaimed?: boolean;
  isVerified?: boolean;
  isSold?: boolean;
  rejectionReason?: string;
  approvedByName?: string;
  rejectedByName?: string;
  impressions?: number;
  clicks?: number;
  followUps?: FollowUpEntry[];
  createdById?: string;
  createdBy?: Partial<User>;
  seo?: { title?: string; description?: string };
  createdAt: string;
  updatedAt: string;
}

export interface JobListing {
  id: string;
  title: string;
  slug: string;
  companyName: string;
  companyLogo?: string;
  images?: string[];
  companyDescription?: string;
  city: string;
  locality?: string;
  address?: string;
  pincode?: string;
  jobType: "Full Time" | "Part Time" | "Work from Home" | "Contract" | "Internship";
  workMode?: "On-site" | "Hybrid" | "Remote";
  sector?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryPeriod?: string;
  currency: string;
  experience?: string;
  education?: string;
  openings?: number;
  description: string;
  responsibilities?: string[];
  requirements?: string[];
  skills?: string[];
  status: ListingStatus;
  countryCode: string;
  phone: string;
  email: string;
  applicantsCount: number;
  views: number;
  callsCount?: number;
  whatsappCount?: number;
  enquiriesCount?: number;
  websiteVisitsCount?: number;
  rating?: number;
  reviewCount?: number;
  isClaimed?: boolean;
  impressions?: number;
  clicks?: number;
  applicationClicks?: number;
  plan?: Plan;
  rejectionReason?: string;
  approvedByName?: string;
  rejectedByName?: string;
  followUps?: FollowUpEntry[];
  createdById?: string;
  createdBy?: Partial<User>;
  seo?: { title?: string; description?: string };
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry {
  id: string;
  listingId: string;
  listingTitle: string;
  listingSlug?: string;
  listingModel?: string;
  listingPublicPath?: string;
  listingType: "business" | "property" | "marketplace" | "job";
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  countryCode?: string;
  mobileNumber?: string | null;
  message: string;
  skills?: string | null;
  exp?: string | null;
  status: string;
  isPaidPlan?: boolean;
  isUnlocked?: boolean;
  isContactLocked?: boolean;
  freeQuotaExceeded?: boolean;
  freeLeadNumber?: number;
  listingOwner?: { id?: number | string; name?: string; email?: string; phone?: string } | null;
  createdAt: string;
}

export interface Review {
  id: string;
  listingId: string;
  listingTitle?: string;
  listingSlug?: string;
  listingModel?: string;
  listingPublicPath?: string;
  listingType?: "business" | "property" | "marketplace" | "job";
  reviewerName: string;
  reviewerEmail?: string;
  reviewerAvatar?: string;
  rating: number;
  comment: string;
  reply?: string;
  status: ListingStatus;
  createdAt: string;
}

export interface ClaimRequest {
  id: string;
  listingId: string;
  listingTitle: string;
  listingSlug: string;
  listingModel: "Business" | "Property" | "Marketplace" | "Job" | "BusinessListing" | "PropertyListing" | "MarketplaceListing";
  listingPublicPath?: string;
  listingIsClaimed?: boolean;
  claimantName: string;
  claimantEmail: string;
  claimantPhone: string;
  countryCode?: string;
  verificationReason: string;
  proofDocumentUrl?: string;
  proofDocument?: string;
  adminNote?: string;
  currentOwner?: { id?: number | string; name?: string; email?: string } | null;
  status: ListingStatus;
  reviewedAt?: string;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  countryCode: string;
  mobileNumber: string;
  subject: string;
  message: string;
  status: "open" | "replied" | "closed" | "resolved";
  adminNote?: string;
  createdAt: string;
}

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: string;
  categorySlug: string;
  categoryId?: number | string;
  excerpt: string;
  content: string;
  coverImage: string;
  author: string;
  readTime: string;
  tags: string[];
  status?: ListingStatus | "draft" | "published" | "rejected";
  publishedAt: string;
  seo?: {
    title?: string;
    description?: string;
    keywords?: string[];
    ogImage?: string;
  };
  faqs?: BlogFaqItem[];
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  paymentId?: string;
  planName: string;
  planType?: string;
  billingPeriod?: string;
  listingTitle: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  amount: number;
  currency: string;
  status: "paid" | "pending" | "failed";
  method: string;
  date: string;
}

export interface SearchSuggestion {
  type: "category_city" | "category" | "business" | "service" | "property" | "marketplace" | "job";
  label: string;
  subLabel?: string;
  redirectUrl: string;
  logo?: string;
}

export interface PlatformFeature {
  id: string;
  name: string;
  type: "facilities" | "services" | "courses" | "paymentModes";
  description?: string;
  createdAt: string;
}

export interface FollowUpConfigOption {
  id: string;
  label: string;
  hasRemark: boolean;
  remarkRequired: boolean;
  remarkPlaceholder?: string;
  isActive: boolean;
  createdAt: string;
}

export interface MessageTemplate {
  id: string;
  slug: string;
  title: string;
  type: "whatsapp" | "email";
  module: "business" | "jobs" | "marketplace" | "property" | "general";
  category:
    | "bulk_marketing"
    | "business_pitch"
    | "listing_approved"
    | "listing_rejected"
    | "claim_verification"
    | "claim_transferred"
    | "claim_rejected"
    | "lead_notification"
    | "custom";
  subject?: string;
  content: string;
  mediaUrl?: string;
  mediaFileName?: string;
  mediaType?: "image" | "document";
  isDefault?: boolean;
  updatedAt: string;
}

export interface ActivityLogRecord {
  id: string;
  createdAt: string;
  module: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  endpoint: string;
  statusCode: number;
  userName: string;
  userRole: string;
  client: "Desktop" | "Mobile" | "API Bot";
  ip: string;
  durationMs: number;
  summary: string;
}

export interface BrokenLinkRecord {
  id: string;
  sourcePage: string;
  brokenUrl: string;
  anchorText: string;
  statusCode: number;
  errorReason?: string;
  linkType: "internal" | "external";
  checkedAt: string;
}

export interface WebsiteAuditIssue {
  severity: "critical" | "warning" | "info";
  title: string;
  description: string;
  recommendation: string;
}

export interface WebsiteAuditRecord {
  id: string;
  domain: string;
  url: string;
  userName: string;
  userEmail: string;
  overallScore: number;
  pagesCrawled: number;
  issuesCount: number;
  criticalCount: number;
  warningsCount: number;
  loadTimeMs: number;
  issues: WebsiteAuditIssue[];
  createdAt: string;
}

export interface GbpPlaceResult {
  placeId: string;
  name: string;
  formattedAddress: string;
  rating: number;
  reviewsCount: number;
  phone?: string;
  website?: string;
  category: string;
  city: string;
  photoUrl?: string;
  isExtracted: boolean;
  linkStatus?: "pending" | "completed" | "failed";
}

export interface GbpSearchHistory {
  id: string;
  query: string;
  categoryName: string;
  results: GbpPlaceResult[];
  createdAt: string;
}

export interface WhatsappCampaignRecipient {
  id: string;
  name: string;
  businessName: string;
  phone: string;
  countryCode: string;
  city: string;
  sourceModule: "business" | "property" | "marketplace" | "jobs" | "users" | "excel";
  status: "sent" | "delivered" | "failed" | "pending";
  sentAt?: string;
  error?: string;
}

export interface WhatsappCampaign {
  id: string;
  name: string;
  status: "running" | "paused" | "completed" | "draft" | "cancelled" | "failed";
  provider: "baileys" | "cloud_api";
  sourceType: "database" | "excel";
  messageText: string;
  modules: string[];
  stats: {
    total: number;
    sent: number;
    delivered: number;
    failed: number;
    pending: number;
  };
  recipients: WhatsappCampaignRecipient[];
  createdAt: string;
}

export interface CategorySeoEntry {
  id: string;
  categoryId: string;
  categoryName: string;
  cityId: string;
  cityName: string;
  heading: string;
  contentHtml: string;
  faqs: FAQItem[];
  updatedAt: string;
}

export interface AdditionalFieldConfig {
  id: string;
  categoryId: string;
  subCategoryId?: string;
  fieldLabel: string;
  fieldType: "text" | "textarea" | "number" | "price" | "checkbox" | "dropdown";
  placeholder?: string;
  options: string[];
  location: "logo" | "quickinfo" | "description" | "additional";
  showInsideForm: boolean;
  filterOut: boolean;
}

export interface BlogCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  blogCount: number;
}

export interface FlashDealItem {
  id: string;
  name: string;
  description: string;
  basePlanId: string;
  basePlanName: string;
  dealPrice: number;
  durationMinutes: number;
  eligibility: "first_listing_only" | "all_users" | "new_signups";
  planType: "business" | "marketplace" | "property" | "job";
  isActive: boolean;
}
