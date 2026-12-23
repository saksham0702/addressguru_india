import React from "react";
import { PolicyPageShell, PolicySection } from "@/components/website/PolicyPageShell";

const SECTIONS: PolicySection[] = [
  {
    id: "data-collected",
    heading: "Information We Collect",
    paragraphs: [
      "AddressGuru India collects business contact information, public directory listings, user account credentials, and voluntary customer lead enquiries to connect Indian consumers with verified local service providers.",
    ],
    bullets: [
      "Account details: full name, email address, +91 phone number, city preference, and company profile.",
      "Published directory details: business address, GST number (optional), opening hours, photos, and service tags.",
      "Usage telemetry: search queries and enquiry interactions stored strictly to improve local discovery.",
    ],
  },
  {
    id: "data-usage",
    heading: "How Your Information Is Used",
    paragraphs: [
      "Contact details submitted inside lead enquiry forms are transmitted directly to the selected business owner or recruiter so they can respond to your request.",
      "We never sell personal phone numbers to third-party telemarketing brokers or unauthorized external lists.",
    ],
  },
  {
    id: "dpdp-rights",
    heading: "Your Rights Under India DPDP Act",
    paragraphs: [
      "In accordance with the Digital Personal Data Protection (DPDP) Act, 2023 and IT Rules in India, users may inspect, update, correct, or request erasure of their account data anytime.",
    ],
    bullets: [
      "Edit or deactivate your business listing directly from the Owner Dashboard.",
      "Submit formal data export or deletion inquiries via our Contact Desk.",
    ],
  },
  {
    id: "cookies",
    heading: "Cookies & Local Browser Storage",
    paragraphs: [
      "We use lightweight session storage and essential cookies to remember your selected Indian metro city, preserve login tokens safely, and count daily phone reveal limits.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PolicyPageShell
      title="Privacy Policy"
      subtitle="How AddressGuru India collects, safeguards, and processes directory and customer data transparently."
      lastUpdated="November 2026"
      breadcrumbLabel="Privacy Policy"
      sections={SECTIONS}
    />
  );
}
