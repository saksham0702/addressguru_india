export type AdditionalFieldType =
  | "text"
  | "textarea"
  | "number"
  | "price"
  | "dropdown"
  | "checkbox";

export interface AdditionalFieldConfig {
  id: string;
  label: string;
  type: AdditionalFieldType;
  placeholder?: string;
  required?: boolean;
  dropdownItems?: string[];
  checkboxItems?: string[];
}

export interface CategoryFeaturePreset {
  facilities: string[];
  services: string[];
  courses?: string[];
  additionalFields: AdditionalFieldConfig[];
}

export const PAYMENT_MODES = [
  "UPI / BHIM / GPay / PhonePe",
  "Cash",
  "Credit / Debit Card",
  "Net Banking / IMPS / NEFT",
  "Cheque / DD",
  "EMI / Pay Later",
];

const DEFAULT_BUSINESS_PRESET: CategoryFeaturePreset = {
  facilities: [
    "Free Wi-Fi",
    "Air Conditioned",
    "Parking Available",
    "Wheelchair Accessible",
    "CCTV Security",
    "Waiting Lounge",
  ],
  services: [
    "Online Consultation",
    "Home / Onsite Visit",
    "Same-Day Service",
    "Custom Packages",
    "GST Invoice Provided",
    "Weekend Support",
  ],
  additionalFields: [
    {
      id: "bf_team_size",
      label: "Team Size",
      type: "dropdown",
      dropdownItems: ["1-5 Staff", "6-20 Staff", "21-50 Staff", "50+ Staff"],
    },
    {
      id: "bf_starting_price",
      label: "Starting Service Fee",
      type: "price",
      placeholder: "e.g. 999",
    },
  ],
};

export const BUSINESS_FEATURES_BY_CATEGORY: Record<string, CategoryFeaturePreset> = {
  "digital-marketing-agency": {
    facilities: [
      "Dedicated Account Manager",
      "Free Consultation",
      "Monthly Analytics Report",
      "White-Label Support",
      "Startup Friendly Plans",
    ],
    services: [
      "SEO Optimization",
      "Google Ads / PPC",
      "Social Media Marketing",
      "Website Design & Next.js",
      "Mobile App Development",
      "Branding & Creative",
    ],
    additionalFields: [
      {
        id: "dm_retainer",
        label: "Minimum Monthly Retainer",
        type: "price",
        placeholder: "e.g. 15000",
      },
      {
        id: "dm_clients",
        label: "Client Industries Served",
        type: "checkbox",
        checkboxItems: ["E-commerce", "Real Estate", "Healthcare", "Education", "SaaS / B2B"],
      },
    ],
  },
  "coaching-institutes": {
    facilities: [
      "Smart Classrooms",
      "Library & Study Room",
      "Doubt Clearing Counters",
      "Recorded Backup Lectures",
      "AC Classrooms",
      "Hostel Tie-up",
    ],
    services: [
      "Classroom Coaching",
      "Live Online Classes",
      "All-India Test Series",
      "1-on-1 Mentorship",
      "Study Material Included",
    ],
    courses: [
      "IIT JEE Main & Advanced",
      "NEET UG Medical",
      "UPSC CSE & State PCS",
      "Full Stack & DSA Bootcamp",
      "CAT / MBA Entrance",
      "IELTS / Spoken English",
    ],
    additionalFields: [
      {
        id: "edu_batch",
        label: "Average Batch Size",
        type: "dropdown",
        dropdownItems: ["Under 20 Students", "20-40 Students", "40-80 Students", "80+ Batch"],
      },
      {
        id: "edu_fee",
        label: "Course Starting Fee",
        type: "price",
        placeholder: "e.g. 25000",
      },
    ],
  },
  hospital: {
    facilities: [
      "24x7 Emergency Care",
      "ICU & NICU Unit",
      "Cashless Mediclaim",
      "In-House Pharmacy",
      "Pathology Lab",
      "Ambulance Service",
    ],
    services: [
      "OPD Consultation",
      "Diagnostics & Scans",
      "General Surgery",
      "Orthopedics & Joint Care",
      "Dental & Cosmetic Care",
      "Telemedicine Video Call",
    ],
    additionalFields: [
      {
        id: "hosp_beds",
        label: "Hospital Bed Capacity",
        type: "dropdown",
        dropdownItems: ["Clinic (Day Care)", "10-50 Beds", "50-200 Beds", "200+ Multi-Specialty"],
      },
      {
        id: "hosp_consult_fee",
        label: "OPD Consultation Fee",
        type: "price",
        placeholder: "e.g. 500",
      },
    ],
  },
  hotel: {
    facilities: [
      "Free Breakfast",
      "High-Speed Wi-Fi",
      "Swimming Pool",
      "Valet Parking",
      "24-Hour Room Service",
      "Banquet & Conference Hall",
    ],
    services: [
      "Airport Pickup & Drop",
      "In-Room Dining",
      "Laundry & Dry Cleaning",
      "Corporate Group Stays",
      "Event Hosting",
    ],
    additionalFields: [
      {
        id: "hotel_star",
        label: "Hotel Category",
        type: "dropdown",
        dropdownItems: ["Budget Stay", "3 Star", "4 Star", "5 Star Luxury", "Boutique Resort"],
      },
      {
        id: "hotel_tariff",
        label: "Room Starting Tariff / Night",
        type: "price",
        placeholder: "e.g. 2499",
      },
    ],
  },
};

export function getBusinessPreset(categorySlug?: string): CategoryFeaturePreset {
  if (!categorySlug) return DEFAULT_BUSINESS_PRESET;
  return BUSINESS_FEATURES_BY_CATEGORY[categorySlug] || DEFAULT_BUSINESS_PRESET;
}

/* ─── MARKETPLACE FORM CATALOGS ─── */
export interface ClassifiedCategoryOption {
  id: string;
  name: string;
  slug: string;
  icon: string;
  subCategories: { id: string; name: string }[];
  additionalFields: AdditionalFieldConfig[];
}

export const MARKETPLACE_CATEGORIES: ClassifiedCategoryOption[] = [
  {
    id: "mkt-electronics",
    name: "Electronics & Laptops",
    slug: "electronics-laptops",
    icon: "💻",
    subCategories: [
      { id: "sub-laptops", name: "Laptops & Desktops" },
      { id: "sub-monitors", name: "Monitors & Accessories" },
      { id: "sub-audio", name: "Speakers & Headphones" },
      { id: "sub-cameras", name: "Cameras & Lenses" },
    ],
    additionalFields: [
      { id: "mk_brand", label: "Brand / Manufacturer", type: "text", placeholder: "e.g. Apple, Dell, Sony", required: true },
      { id: "mk_warranty", label: "Warranty Status", type: "dropdown", dropdownItems: ["Under Brand Warranty", "Seller Warranty", "Out of Warranty"] },
    ],
  },
  {
    id: "mkt-mobiles",
    name: "Mobiles & Tablets",
    slug: "mobiles-tablets",
    icon: "📱",
    subCategories: [
      { id: "sub-smartphones", name: "Smartphones" },
      { id: "sub-tablets", name: "iPads & Tablets" },
      { id: "sub-watches", name: "Smartwatches" },
    ],
    additionalFields: [
      { id: "mk_storage", label: "Storage Capacity", type: "dropdown", dropdownItems: ["64 GB", "128 GB", "256 GB", "512 GB", "1 TB"] },
      { id: "mk_bill", label: "Original Box & GST Bill", type: "dropdown", dropdownItems: ["Yes, Both Available", "Only Box", "No"] },
    ],
  },
  {
    id: "mkt-furniture",
    name: "Furniture & Decor",
    slug: "furniture-decor",
    icon: "🛋️",
    subCategories: [
      { id: "sub-sofas", name: "Sofas & Living Room" },
      { id: "sub-beds", name: "Beds & Wardrobes" },
      { id: "sub-office", name: "Office Chairs & Desks" },
    ],
    additionalFields: [
      { id: "mk_material", label: "Primary Material", type: "dropdown", dropdownItems: ["Sheesham Solid Wood", "Teak Wood", "Engineered Wood", "Metal & Fabric"] },
      { id: "mk_age", label: "Age of Item", type: "dropdown", dropdownItems: ["Less than 6 months", "6-12 months", "1-3 years", "3+ years"] },
    ],
  },
  {
    id: "mkt-vehicles",
    name: "Cars & Two-Wheelers",
    slug: "cars-two-wheelers",
    icon: "🏍️",
    subCategories: [
      { id: "sub-cars", name: "Pre-Owned Cars" },
      { id: "sub-bikes", name: "Motorcycles & Scooters" },
      { id: "sub-ev", name: "Electric Scooters" },
    ],
    additionalFields: [
      { id: "mk_km", label: "Kilometers Driven", type: "number", placeholder: "e.g. 24000" },
      { id: "mk_fuel", label: "Fuel Type", type: "dropdown", dropdownItems: ["Petrol", "Diesel", "CNG", "Electric", "Hybrid"] },
    ],
  },
  {
    id: "mkt-appliances",
    name: "Home & Office Appliances",
    slug: "home-appliances",
    icon: "❄️",
    subCategories: [
      { id: "sub-ac-fridge", name: "ACs & Refrigerators" },
      { id: "sub-washing", name: "Washing Machines" },
      { id: "sub-office-equip", name: "Printers & Projectors" },
    ],
    additionalFields: [
      { id: "mk_energy", label: "Energy Rating", type: "dropdown", dropdownItems: ["5 Star Inverter", "4 Star", "3 Star", "Commercial Grade"] },
    ],
  },
];

export const MARKETPLACE_CONDITIONS = [
  { value: "Brand New", label: "Brand New" },
  { value: "Like New", label: "Like New" },
  { value: "Used - Good", label: "Used - Good" },
  { value: "Used - Fair", label: "Used - Fair" },
];

export const PRICE_TYPE_OPTIONS = [
  { value: "amount", label: "Fixed Price (INR ₹)" },
  { value: "negotiable", label: "Negotiable Price (INR ₹)" },
  { value: "contact", label: "Contact for Price" },
  { value: "free", label: "Free / Giveaway" },
];

/* ─── PROPERTY FORM CATALOGS ─── */
export const PROPERTY_CATEGORIES: ClassifiedCategoryOption[] = [
  {
    id: "prop-residential",
    name: "Residential",
    slug: "residential",
    icon: "🏡",
    subCategories: [
      { id: "sub-apt", name: "Apartments" },
      { id: "sub-villa", name: "Villas" },
      { id: "sub-floor", name: "Builder Floor" },
      { id: "sub-penthouse", name: "Penthouses" },
      { id: "sub-studio", name: "Studios" },
      { id: "sub-pg", name: "PG / Co-Living" },
    ],
    additionalFields: [
      { id: "pr_furnish", label: "Furnishing Status", type: "dropdown", dropdownItems: ["Furnished", "Semi-Furnished", "Unfurnished"], required: true },
      { id: "pr_bedrooms", label: "Bedrooms (BHK)", type: "dropdown", dropdownItems: ["1", "2", "3", "4", "5+"] },
      { id: "pr_bathrooms", label: "Bathrooms", type: "dropdown", dropdownItems: ["1", "2", "3", "4+"] },
      { id: "pr_facing", label: "Facing Direction", type: "dropdown", dropdownItems: ["North-East", "North", "East", "West", "South"] },
      { id: "pr_amenities", label: "Society Amenities", type: "checkbox", checkboxItems: ["Lift", "Power Backup", "Covered Parking", "24x7 Security", "Clubhouse", "Swimming Pool", "Gym"] },
    ],
  },
  {
    id: "prop-commercial",
    name: "Commercial",
    slug: "commercial",
    icon: "🏢",
    subCategories: [
      { id: "sub-office", name: "Office Space" },
      { id: "sub-shop", name: "Shop / Showroom" },
      { id: "sub-warehouse", name: "Warehouse / Godown" },
      { id: "sub-cowork", name: "Co-Working Seat" },
    ],
    additionalFields: [
      { id: "pr_furnish", label: "Fit-Out Condition", type: "dropdown", dropdownItems: ["Warm Shell", "Plug & Play Furnished", "Bare Shell"], required: true },
      { id: "pr_washrooms", label: "Washrooms / Pantry", type: "dropdown", dropdownItems: ["Private Washroom + Pantry", "Shared Washroom", "Cafeteria Access"] },
      { id: "pr_amenities", label: "Building Features", type: "checkbox", checkboxItems: ["Central AC", "100% DG Backup", "High-Speed Lifts", "Fire NOC", "Visitor Parking"] },
    ],
  },
  {
    id: "prop-land",
    name: "Land & Plots",
    slug: "land-plots",
    icon: "🏞️",
    subCategories: [
      { id: "sub-res-plot", name: "Residential Plot" },
      { id: "sub-com-land", name: "Commercial Land" },
      { id: "sub-farm", name: "Farmhouse Land" },
    ],
    additionalFields: [
      { id: "pr_boundary", label: "Boundary Wall Built?", type: "dropdown", dropdownItems: ["Yes", "Partially", "Open Plot"] },
      { id: "pr_corner", label: "Plot Type", type: "checkbox", checkboxItems: ["Corner Plot", "Park Facing", "Approved Authority Colony", "Freehold Registry"] },
    ],
  },
];

export const PROPERTY_PURPOSE_OPTIONS = [
  { value: "For Sale", label: "For Sale" },
  { value: "For Rent", label: "For Rent" },
  { value: "For Lease", label: "For Lease" },
];

export const PROPERTY_SOLDBY_OPTIONS = [
  { value: "Owner", label: "Direct Owner (Zero Brokerage)" },
  { value: "Broker / Agent", label: "Certified Agent / Broker" },
  { value: "Builder", label: "Builder / Developer" },
];

/* ─── JOB FORM CATALOGS ─── */
export const JOB_CATEGORY_OPTIONS = [
  { value: "IT & Software Engineering", label: "IT & Software Engineering", slug: "it-software" },
  { value: "Sales & Business Development", label: "Sales & Business Development", slug: "sales-bd" },
  { value: "Accounts, Finance & CA", label: "Accounts, Finance & CA", slug: "accounts-finance" },
  { value: "Digital Marketing & Content", label: "Digital Marketing & Content", slug: "marketing-content" },
  { value: "Operations & Logistics", label: "Operations & Logistics", slug: "operations-logistics" },
  { value: "Healthcare & Medical", label: "Healthcare & Medical", slug: "healthcare-medical" },
  { value: "Teaching & Academic", label: "Teaching & Academic", slug: "teaching-academic" },
];

export const JOB_SUBCATEGORIES: Record<string, { value: string; label: string }[]> = {
  "IT & Software Engineering": [
    { value: "Frontend / React / Next.js", label: "Frontend / React / Next.js" },
    { value: "Backend / Node / Python", label: "Backend / Node / Python" },
    { value: "Full Stack Engineer", label: "Full Stack Engineer" },
    { value: "QA & DevOps", label: "QA & DevOps" },
  ],
  "Sales & Business Development": [
    { value: "Inside Sales Executive", label: "Inside Sales Executive" },
    { value: "B2B Field Sales", label: "B2B Field Sales" },
    { value: "Key Account Manager", label: "Key Account Manager" },
  ],
  "Accounts, Finance & CA": [
    { value: "Chartered Accountant / Audit", label: "Chartered Accountant / Audit" },
    { value: "Tally & GST Executive", label: "Tally & GST Executive" },
  ],
};

export const JOB_SECTOR_OPTIONS = [
  { value: "Technology & SaaS", label: "Technology & SaaS" },
  { value: "Real Estate & Infra", label: "Real Estate & Infra" },
  { value: "Retail & E-commerce", label: "Retail & E-commerce" },
  { value: "Banking & Finance", label: "Banking & Finance" },
  { value: "Healthcare & Pharma", label: "Healthcare & Pharma" },
  { value: "Hospitality & Travel", label: "Hospitality & Travel" },
  { value: "Education & EdTech", label: "Education & EdTech" },
];

export const JOB_TYPE_OPTIONS = [
  { value: "Full Time", label: "Full Time" },
  { value: "Part Time", label: "Part Time" },
  { value: "Contract", label: "Contract" },
  { value: "Internship", label: "Internship" },
  { value: "Work from Home", label: "Work from Home" },
];

export const JOB_WORK_MODE_OPTIONS = [
  { value: "On-site", label: "On-site (Work from Office)" },
  { value: "Hybrid", label: "Hybrid" },
  { value: "Remote", label: "Remote / Work from Home" },
];

export const JOB_EXPERIENCE_OPTIONS = [
  { value: "Fresher (0-1 Yrs)", label: "Fresher (0-1 Yrs)" },
  { value: "Junior (1-3 Yrs)", label: "Junior (1-3 Yrs)" },
  { value: "Mid-Level (3-6 Yrs)", label: "Mid-Level (3-6 Yrs)" },
  { value: "Senior (6+ Yrs)", label: "Senior (6+ Yrs)" },
];

export const JOB_SALARY_OPTIONS = [
  { value: "15000-25000", label: "₹15,000 – ₹25,000 / mo", min: 15000, max: 25000 },
  { value: "25000-45000", label: "₹25,000 – ₹45,000 / mo", min: 25000, max: 45000 },
  { value: "45000-75000", label: "₹45,000 – ₹75,000 / mo", min: 45000, max: 75000 },
  { value: "75000-120000", label: "₹75,000 – ₹1,20,000 / mo", min: 75000, max: 120000 },
  { value: "120000-200000", label: "₹1,20,000+ / mo", min: 120000, max: 200000 },
  { value: "negotiable", label: "Negotiable / Best in Industry", min: 30000, max: 60000 },
];

export const JOB_EDUCATION_OPTIONS = [
  { value: "12th Pass / Diploma", label: "12th Pass / Diploma" },
  { value: "Any Graduate", label: "Any Graduate" },
  { value: "B.Tech / B.E / MCA", label: "B.Tech / B.E / MCA" },
  { value: "MBA / PGDM / CA", label: "MBA / PGDM / CA" },
];

export const JOB_GENDER_OPTIONS = [
  { value: "Any Gender", label: "Any Gender" },
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
];

export const JOB_BENEFIT_OPTIONS = [
  "Health Insurance",
  "PF & Gratuity",
  "Performance Bonus",
  "Paid Annual Leave",
  "Laptop / WFH Setup",
  "Cab / Travel Allowance",
];

export const JOB_LANGUAGE_OPTIONS = [
  "English",
  "Hindi",
  "Marathi",
  "Kannada",
  "Tamil",
  "Telugu",
  "Bengali",
  "Gujarati",
];

/* ─── POSTING TIPS BY FORM ─── */
export interface PostingTipStep {
  step: number;
  fields: { title: string; tip: string }[];
}

export const BUSINESS_POSTING_TIPS: PostingTipStep[] = [
  {
    step: 1,
    fields: [
      { title: "Business Name", tip: "Use your exact GST / signage business name without promotional taglines." },
      { title: "Description", tip: "Write at least 80-700 characters describing your USP. Avoid phone numbers or URLs in the description." },
      { title: "Facilities & Hours", tip: "Select accurate opening hours and facilities so search filters match your listing." },
    ],
  },
  {
    step: 2,
    fields: [
      { title: "Phone & WhatsApp", tip: "Enter an active +91 mobile number (or select another country code) so buyers can call or WhatsApp immediately." },
      { title: "City & Locality", tip: "Pick both City and Locality for higher ranking in neighborhood searches." },
    ],
  },
  {
    step: 3,
    fields: [
      { title: "Logo & Gallery", tip: "Upload a clean square/landscape logo plus at least 3 high-resolution photos of your workspace or products." },
    ],
  },
];
