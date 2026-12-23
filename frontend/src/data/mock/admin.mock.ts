import {
  ActivityLogRecord,
  AdditionalFieldConfig,
  BlogCategoryItem,
  BrokenLinkRecord,
  CategorySeoEntry,
  FlashDealItem,
  FollowUpConfigOption,
  GbpPlaceResult,
  GbpSearchHistory,
  MessageTemplate,
  PlatformFeature,
  WebsiteAuditRecord,
  WhatsappCampaign,
} from "@/types";

export const MOCK_PLATFORM_FEATURES: PlatformFeature[] = [
  { id: "feat-1", name: "Free Wi-Fi", type: "facilities", description: "High-speed guest wireless internet", createdAt: "2026-09-01T10:00:00.000Z" },
  { id: "feat-2", name: "Wheelchair Accessible", type: "facilities", description: "Ramp and elevator accessibility", createdAt: "2026-09-02T10:00:00.000Z" },
  { id: "feat-3", name: "Valet & Dedicated Parking", type: "facilities", description: "Customer parking bay available", createdAt: "2026-09-03T10:00:00.000Z" },
  { id: "feat-4", name: "24/7 CCTV Security", type: "facilities", createdAt: "2026-09-04T10:00:00.000Z" },
  { id: "feat-5", name: "Air Conditioned Premises", type: "facilities", createdAt: "2026-09-05T10:00:00.000Z" },
  { id: "feat-6", name: "Same-Day Home Visit", type: "services", description: "Doorstep consultation or repair", createdAt: "2026-09-06T10:00:00.000Z" },
  { id: "feat-7", name: "GST Invoicing Provided", type: "services", createdAt: "2026-09-07T10:00:00.000Z" },
  { id: "feat-8", name: "Free Site Quotation", type: "services", createdAt: "2026-09-08T10:00:00.000Z" },
  { id: "feat-9", name: "AMC Maintenance Plans", type: "services", createdAt: "2026-09-09T10:00:00.000Z" },
  { id: "feat-10", name: "AI & Digital Marketing Mastery", type: "courses", createdAt: "2026-09-10T10:00:00.000Z" },
  { id: "feat-11", name: "Full-Stack TypeScript & Next.js", type: "courses", createdAt: "2026-09-11T10:00:00.000Z" },
  { id: "feat-12", name: "UI/UX Figma Bootcamp", type: "courses", createdAt: "2026-09-12T10:00:00.000Z" },
  { id: "feat-13", name: "UPI (GPay / PhonePe / Paytm)", type: "paymentModes", createdAt: "2026-09-13T10:00:00.000Z" },
  { id: "feat-14", name: "Credit & Debit Cards", type: "paymentModes", createdAt: "2026-09-14T10:00:00.000Z" },
  { id: "feat-15", name: "NEFT / RTGS / NetBanking", type: "paymentModes", createdAt: "2026-09-15T10:00:00.000Z" },
  { id: "feat-16", name: "Cash & Cheque", type: "paymentModes", createdAt: "2026-09-16T10:00:00.000Z" },
];

export const MOCK_FOLLOWUP_CONFIGS: FollowUpConfigOption[] = [
  {
    id: "fc-1",
    label: "Interested - Call Back Requested",
    hasRemark: true,
    remarkRequired: false,
    remarkPlaceholder: "Note preferred callback slot or decision maker...",
    isActive: true,
    createdAt: "2026-08-12T09:00:00.000Z",
  },
  {
    id: "fc-2",
    label: "Pitch Plans Sent on WhatsApp",
    hasRemark: true,
    remarkRequired: false,
    remarkPlaceholder: "Mention Gold / Platinum plan pitched and discount quoted...",
    isActive: true,
    createdAt: "2026-08-14T11:30:00.000Z",
  },
  {
    id: "fc-3",
    label: "No Answer / Switched Off",
    hasRemark: false,
    remarkRequired: false,
    isActive: true,
    createdAt: "2026-08-15T10:15:00.000Z",
  },
  {
    id: "fc-4",
    label: "Verified & Active Profile",
    hasRemark: true,
    remarkRequired: false,
    remarkPlaceholder: "GST / phone verified by executive...",
    isActive: true,
    createdAt: "2026-09-01T14:20:00.000Z",
  },
  {
    id: "fc-5",
    label: "Not Interested Right Now",
    hasRemark: true,
    remarkRequired: true,
    remarkPlaceholder: "Enter exact objection (e.g. budget, agency contract)...",
    isActive: true,
    createdAt: "2026-09-10T16:45:00.000Z",
  },
];

export const MOCK_TEMPLATES: MessageTemplate[] = [
  {
    id: "tpl-1",
    slug: "LISTING_APPROVED",
    title: "Business Listing Approved & Live",
    type: "whatsapp",
    module: "business",
    category: "listing_approved",
    content:
      "🎉 *Congratulations {{name}}!*\n\nYour business listing *{{businessName}}* is now *APPROVED & LIVE* on AddressGuru India!\n\n👉 View your public profile:\n{{listingUrl}}\n\n✅ Next tip: Add 5+ gallery photos & reply to reviews from your dashboard to boost city ranking.\n{{dashboardUrl}}",
    isDefault: true,
    updatedAt: "2026-11-10T10:00:00.000Z",
  },
  {
    id: "tpl-2",
    slug: "LISTING_REJECTED",
    title: "Business Listing Needs Updates / Rejected",
    type: "whatsapp",
    module: "business",
    category: "listing_rejected",
    content:
      "⚠️ *Action Required for {{businessName}}*\n\nHi {{name}}, we reviewed your submission on AddressGuru India and noticed the following item(s) need correction:\n\n📝 *Reason:* {{rejectionReason}}\n\nUpdate your listing inside your Partner Dashboard so our moderation team can re-verify within 2 hours:\n{{dashboardUrl}}",
    isDefault: true,
    updatedAt: "2026-11-11T12:00:00.000Z",
  },
  {
    id: "tpl-3",
    slug: "PITCH_PLANS",
    title: "Pitch Business Growth Plans (INR)",
    type: "whatsapp",
    module: "business",
    category: "business_pitch",
    content:
      "🚀 *Grow {{businessName}} across India with AddressGuru!*\n\nHi {{name}}, verified businesses on our Gold & Platinum tiers get *4x more direct phone & WhatsApp enquiries*.\n\n*Popular India Plans:*\n{{plansList}}\n\n👉 Activate or upgrade directly here:\n{{upgradeLink}}",
    isDefault: true,
    updatedAt: "2026-11-15T09:30:00.000Z",
  },
  {
    id: "tpl-4",
    slug: "CLAIM_VERIFICATION_REQUEST",
    title: "Claim 2-Step Verification Code",
    type: "whatsapp",
    module: "business",
    category: "claim_verification",
    content:
      "🔒 *Ownership Verification — {{businessName}}*\n\nHi {{name}}, we received your ownership claim request on AddressGuru India. Please reply with your GST certificate or official letterhead to complete verification.",
    isDefault: true,
    updatedAt: "2026-11-16T11:00:00.000Z",
  },
  {
    id: "tpl-5",
    slug: "LEAD_NOTIFICATION",
    title: "New Lead Alert — Customer Enquiry",
    type: "whatsapp",
    module: "business",
    category: "lead_notification",
    content:
      "🔔 *New Customer Enquiry for {{businessName}}!*\n\n👤 *Customer:* {{leadName}}\n📞 *Phone:* {{leadPhone}}\n💬 *Message:* {{leadMessage}}\n\nLog in to respond fast:\n{{dashboardUrl}}",
    isDefault: true,
    updatedAt: "2026-11-19T14:20:00.000Z",
  },
  {
    id: "tpl-6",
    slug: "BULK_INCOMPLETE_REMINDER",
    title: "Complete Your Listing Reminder (Bulk)",
    type: "whatsapp",
    module: "general",
    category: "bulk_marketing",
    content:
      "✨ Hi *{{name}}*, your profile *{{businessName}}* is {{step_completed}}/4 steps complete!\n\nFinish adding your photos & contact details in 60 seconds so customers in *{{city}}* can discover you:\n{{listingUrl}}",
    updatedAt: "2026-11-21T08:00:00.000Z",
  },
  {
    id: "tpl-7",
    slug: "EMAIL_LISTING_APPROVED",
    title: "Business Approval Confirmation Email",
    type: "email",
    module: "business",
    category: "listing_approved",
    subject: "Congratulations! {{businessName}} is now live on AddressGuru India",
    content:
      "<p>Dear {{name}},</p><p>Your business profile <strong>{{businessName}}</strong> has passed moderation and is now published live on AddressGuru India.</p><p><a href='{{listingUrl}}'>View Live Profile</a></p>",
    isDefault: true,
    updatedAt: "2026-11-18T15:00:00.000Z",
  },
];

export const MOCK_ACTIVITY_LOGS: ActivityLogRecord[] = [
  { id: "log-1", createdAt: "2026-11-25T16:40:12.000Z", module: "business-listing", method: "PATCH", endpoint: "/api/admin/business-listings/biz-5/status", statusCode: 200, userName: "Saksham Jain", userRole: "Admin", client: "Desktop", ip: "103.82.44.19", durationMs: 48, summary: "Opened listing moderation drawer" },
  { id: "log-2", createdAt: "2026-11-25T16:15:04.000Z", module: "payment", method: "POST", endpoint: "/api/payments/razorpay/verify", statusCode: 200, userName: "Vikas Joshi", userRole: "User", client: "Mobile", ip: "49.36.112.88", durationMs: 142, summary: "Verified INR 9,999 Platinum City Leader webhook" },
  { id: "log-3", createdAt: "2026-11-25T15:52:31.000Z", module: "user", method: "POST", endpoint: "/api/admin/users/create", statusCode: 201, userName: "Saksham Jain", userRole: "Admin", client: "Desktop", ip: "103.82.44.19", durationMs: 63, summary: "Provisioned new Editor account" },
  { id: "log-4", createdAt: "2026-11-25T14:28:09.000Z", module: "categories", method: "PUT", endpoint: "/api/admin/categories/seo-content", statusCode: 200, userName: "Pooja Verma", userRole: "Editor", client: "Desktop", ip: "122.176.19.4", durationMs: 39, summary: "Updated SEO FAQ block for Digital Marketing in Bengaluru" },
  { id: "log-5", createdAt: "2026-11-25T13:10:55.000Z", module: "jobs-listing", method: "DELETE", endpoint: "/api/admin/jobs/job-991", statusCode: 404, userName: "Vikram Malhotra", userRole: "Agent", client: "Desktop", ip: "157.48.200.12", durationMs: 19, summary: "Attempted removal of expired opening" },
  { id: "log-6", createdAt: "2026-11-25T11:05:18.000Z", module: "google-listing", method: "POST", endpoint: "/api/admin/gbp-tracker/extract", statusCode: 200, userName: "Saksham Jain", userRole: "Admin", client: "Desktop", ip: "103.82.44.19", durationMs: 820, summary: "Extracted 12 GMB leads for Hotels in Dehradun" },
];

export const MOCK_BROKEN_LINKS: BrokenLinkRecord[] = [
  { id: "bl-1", sourcePage: "https://addressguru.in/adxventure-india-digital-media", brokenUrl: "https://old-portfolio.adxventure.in/2023", anchorText: "Legacy PDF Deck", statusCode: 404, errorReason: "Not Found on origin server", linkType: "external", checkedAt: "2026-11-25T05:30:00.000Z" },
  { id: "bl-2", sourcePage: "https://addressguru.in/digital-marketing/dehradun", brokenUrl: "https://addressguru.in/categories/archived-events", anchorText: "Archived Events", statusCode: 404, linkType: "internal", checkedAt: "2026-11-25T05:31:00.000Z" },
  { id: "bl-3", sourcePage: "https://addressguru.in/vanguard-legal-corporate-advisors", brokenUrl: "https://linkedin.com/company/vanguard-legacy-in", anchorText: "LinkedIn Profile", statusCode: 999, errorReason: "Bot rate-limit wall returned HTTP 999", linkType: "external", checkedAt: "2026-11-25T05:32:00.000Z" },
  { id: "bl-4", sourcePage: "https://addressguru.in/blogs/commercial-office-leasing-trends-cyber-hub-whitefield", brokenUrl: "https://rera.karnataka.gov.in/old-circular-402", anchorText: "RERA Karnataka Notice", statusCode: 0, errorReason: "Connection timed out after 15000ms", linkType: "external", checkedAt: "2026-11-25T05:35:00.000Z" },
  { id: "bl-5", sourcePage: "https://addressguru.in/quickfix-home-appliance-ac", brokenUrl: "https://quickfixpune.in/warranty-claim", anchorText: "Warranty Form", statusCode: 503, linkType: "external", checkedAt: "2026-11-25T05:36:00.000Z" },
];

export const MOCK_WEBSITE_AUDITS: WebsiteAuditRecord[] = [
  {
    id: "aud-1",
    domain: "dsom.in",
    url: "https://dsom.in",
    userName: "Vikas Joshi",
    userEmail: "admissions@dsom.in",
    overallScore: 86,
    pagesCrawled: 24,
    issuesCount: 5,
    criticalCount: 1,
    warningsCount: 4,
    loadTimeMs: 1120,
    createdAt: "2026-11-24T10:15:00.000Z",
    issues: [
      { severity: "critical", title: "Missing Meta Description on 2 Course Pages", description: "Course detail pages lack unique meta descriptions.", recommendation: "Add 140–160 character SEO summaries per course." },
      { severity: "warning", title: "Uncompressed PNG Hero Assets", description: "3 hero banners exceed 450 KB.", recommendation: "Serve modern WebP/AVIF formats." },
    ],
  },
  {
    id: "aud-2",
    domain: "apexcarcare.in",
    url: "https://apexcarcare.in",
    userName: "Harpreet Singh Gill",
    userEmail: "owner@apexcarcare.in",
    overallScore: 62,
    pagesCrawled: 11,
    issuesCount: 9,
    criticalCount: 3,
    warningsCount: 6,
    loadTimeMs: 2840,
    createdAt: "2026-11-23T15:40:00.000Z",
    issues: [
      { severity: "critical", title: "Missing LocalBusiness JSON-LD Schema", description: "No structured schema detected on homepage.", recommendation: "Embed LocalBusiness + GeoCoordinates schema." },
      { severity: "critical", title: "Images Missing Alt Attributes (14)", description: "Gallery images have empty alt tags.", recommendation: "Add descriptive city + service alt attributes." },
    ],
  },
  {
    id: "aud-3",
    domain: "adxventure.in",
    url: "https://adxventure.in",
    userName: "Rohan Mehta",
    userEmail: "rohan@adxventure.in",
    overallScore: 94,
    pagesCrawled: 42,
    issuesCount: 2,
    criticalCount: 0,
    warningsCount: 2,
    loadTimeMs: 740,
    createdAt: "2026-11-22T09:10:00.000Z",
    issues: [
      { severity: "warning", title: "Third-Party Analytics Render Blocking", description: "One tracking tag blocks first paint by 90ms.", recommendation: "Defer script loading with next/script lazyOnload." },
    ],
  },
];

export const MOCK_GBP_PLACES: GbpPlaceResult[] = [
  {
    placeId: "ChIJ-dehradun-1",
    name: "Himalayan Wellness Clinic & Diagnostics",
    formattedAddress: "45 Rajpur Road, Jakhan, Dehradun, Uttarakhand 248001",
    rating: 4.8,
    reviewsCount: 342,
    phone: "+91 98370 11223",
    website: "https://himalayanwellness.in",
    category: "Healthcare & Clinics",
    city: "Dehradun",
    photoUrl: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=600&q=80",
    isExtracted: true,
    linkStatus: "completed",
  },
  {
    placeId: "ChIJ-dehradun-2",
    name: "Doon Valley Dental Studio",
    formattedAddress: "12 EC Road, Karanpur, Dehradun, Uttarakhand 248001",
    rating: 4.7,
    reviewsCount: 189,
    phone: "+91 94120 44556",
    category: "Healthcare & Clinics",
    city: "Dehradun",
    photoUrl: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80",
    isExtracted: true,
    linkStatus: "pending",
  },
  {
    placeId: "ChIJ-mumbai-3",
    name: "Bandra Spice & Coastal Kitchen",
    formattedAddress: "18 Pali Hill, Bandra West, Mumbai, Maharashtra 400050",
    rating: 4.6,
    reviewsCount: 1210,
    phone: "+91 98201 77889",
    category: "Restaurants & Cafes",
    city: "Mumbai",
    isExtracted: false,
  },
];

export const MOCK_GBP_SEARCHES: GbpSearchHistory[] = [
  {
    id: "gsearch-1",
    query: "diagnostic clinics in Dehradun",
    categoryName: "Healthcare & Clinics",
    results: MOCK_GBP_PLACES,
    createdAt: "2026-11-24T12:00:00.000Z",
  },
  {
    id: "gsearch-2",
    query: "restaurants in Bandra Mumbai",
    categoryName: "Restaurants & Cafes",
    results: [MOCK_GBP_PLACES[2]],
    createdAt: "2026-11-23T17:30:00.000Z",
  },
];

export const MOCK_WA_CAMPAIGNS: WhatsappCampaign[] = [
  {
    id: "camp-1",
    name: "November Diwali Upgrade Blitz — Mumbai & Delhi",
    status: "completed",
    provider: "cloud_api",
    sourceType: "database",
    messageText:
      "🚀 *Upgrade {{businessName}}* on AddressGuru India and unlock featured search placement in *{{city}}*!",
    modules: ["business", "property"],
    stats: { total: 420, sent: 420, delivered: 406, failed: 14, pending: 0 },
    recipients: [
      { id: "r1", name: "Rohan Mehta", businessName: "AdxVenture India Digital Media", phone: "9820123456", countryCode: "+91", city: "Mumbai", sourceModule: "business", status: "delivered", sentAt: "2026-11-20T10:15:00.000Z" },
      { id: "r2", name: "Nikhil Deshpande", businessName: "QuickFix Home Appliance", phone: "9922123456", countryCode: "+91", city: "Pune", sourceModule: "business", status: "delivered", sentAt: "2026-11-20T10:15:20.000Z" },
      { id: "r3", name: "Amitabh Verma", businessName: "Verma Realty Gurugram", phone: "9811554433", countryCode: "+91", city: "Delhi", sourceModule: "property", status: "failed", error: "Number unreachable" },
    ],
    createdAt: "2026-11-20T10:00:00.000Z",
  },
  {
    id: "camp-2",
    name: "Incomplete Business Profile Recovery",
    status: "paused",
    provider: "baileys",
    sourceType: "database",
    messageText:
      "✨ Hi *{{name}}*, finish step {{step_completed}}/4 on AddressGuru India so customers can reach *{{businessName}}*.",
    modules: ["business"],
    stats: { total: 150, sent: 64, delivered: 62, failed: 2, pending: 86 },
    recipients: [
      { id: "r4", name: "CA Siddharth Reddy", businessName: "Vanguard Legal & CA", phone: "9703123456", countryCode: "+91", city: "Hyderabad", sourceModule: "business", status: "delivered" },
    ],
    createdAt: "2026-11-24T09:00:00.000Z",
  },
];

export const MOCK_SEO_ENTRIES: CategorySeoEntry[] = [
  {
    id: "seo-1",
    categoryId: "cat-1",
    categoryName: "Restaurants & Cafes",
    cityId: "city-1",
    cityName: "Mumbai",
    heading: "Top Rated Restaurants & Fine Dining Spots in Mumbai",
    contentHtml:
      "<p>Explore curated verified dining destinations across <strong>Bandra West, Colaba, Lower Parel, and Juhu</strong> with menus, average cost for two, and direct table reservations.</p>",
    faqs: [
      { question: "Are restaurant phone numbers on AddressGuru India verified?", answer: "Yes, every featured restaurant undergoes phone and location verification." },
      { question: "Can restaurant owners claim their profile for free?", answer: "Yes, use the Claim Ownership workflow or register directly." },
    ],
    updatedAt: "2026-11-18T11:30:00.000Z",
  },
  {
    id: "seo-2",
    categoryId: "cat-5",
    categoryName: "Education & Training",
    cityId: "city-6",
    cityName: "Dehradun",
    heading: "Best Digital Marketing & Coding Institutes in Dehradun",
    contentHtml:
      "<p>Compare fee structures, practical labs, student placement reviews, and batch timings across Dehradun's top training academies.</p>",
    faqs: [
      { question: "Which courses are offered by listed Dehradun institutes?", answer: "Courses include Digital Marketing, Full-Stack Next.js, Data Science, and UPSC foundation coaching." },
    ],
    updatedAt: "2026-11-21T16:10:00.000Z",
  },
];

export const MOCK_ADDITIONAL_FIELDS: AdditionalFieldConfig[] = [
  {
    id: "af-1",
    categoryId: "cat-1",
    fieldLabel: "Average Cost for Two (INR)",
    fieldType: "price",
    placeholder: "e.g. 1200",
    options: [],
    location: "quickinfo",
    showInsideForm: true,
    filterOut: true,
  },
  {
    id: "af-2",
    categoryId: "cat-1",
    fieldLabel: "Cuisine Preferences",
    fieldType: "checkbox",
    options: ["North Indian", "South Indian", "Continental", "Seafood", "Pure Veg"],
    location: "additional",
    showInsideForm: true,
    filterOut: true,
  },
  {
    id: "af-3",
    categoryId: "cat-5",
    fieldLabel: "Batch Mode",
    fieldType: "dropdown",
    options: ["Classroom Offline", "Live Online", "Hybrid Weekend"],
    location: "quickinfo",
    showInsideForm: true,
    filterOut: false,
  },
];

export const MOCK_BLOG_CATEGORIES: BlogCategoryItem[] = [
  { id: "bc-1", name: "Digital Marketing", slug: "digital-marketing", description: "Local SEO, GMB growth, and lead generation playbooks for Indian SMBs.", blogCount: 8 },
  { id: "bc-2", name: "Real Estate", slug: "real-estate", description: "Commercial & residential property trends across Tier-1 and Tier-2 Indian cities.", blogCount: 5 },
  { id: "bc-3", name: "Careers & Hiring", slug: "careers-hiring", description: "Hiring frameworks, interview insights, and regional salary benchmarks.", blogCount: 4 },
];

export const MOCK_FLASH_DEALS: FlashDealItem[] = [
  {
    id: "fd-1",
    name: "First-Time Founder Offer",
    description: "50% off Gold Trusted Partner plan within 15 minutes of creating your first listing.",
    basePlanId: "plan-3",
    basePlanName: "Gold Trusted Partner",
    dealPrice: 2499,
    durationMinutes: 15,
    eligibility: "first_listing_only",
    planType: "business",
    isActive: true,
  },
];
