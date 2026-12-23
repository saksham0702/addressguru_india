import React from "react";
import { PolicyPageShell, PolicySection } from "@/components/website/PolicyPageShell";

const SECTIONS: PolicySection[] = [
  {
    id: "trademark-copyright",
    heading: "Intellectual Property Respect",
    paragraphs: [
      "AddressGuru India respects copyrights, registered trademarks, trade names, and brand photography owned by Indian and international enterprises under applicable IP law.",
    ],
  },
  {
    id: "takedown-notice",
    heading: "Submitting an Infringement Notice",
    paragraphs: [
      "If you believe a listing, photograph, or brand name published on AddressGuru India infringes your registered trademark or copyright, submit a formal notice containing the following:",
    ],
    bullets: [
      "Exact infringing listing URL (e.g., https://addressguru.in/sample-slug).",
      "Documentary evidence of trademark certificate, copyright ownership, or authorized legal representation.",
      "Direct contact details (+91 phone number and corporate email domain).",
    ],
  },
  {
    id: "resolution-sla",
    heading: "Review & Action Timeline",
    paragraphs: [
      "Valid infringement notices are audited within 48 business hours. Disputed assets or unauthorized logos are promptly taken offline pending proof from the listing owner.",
    ],
  },
];

export default function InfringementPolicyPage() {
  return (
    <PolicyPageShell
      title="Infringement & Takedown Policy"
      subtitle="Procedures for reporting unauthorized trademark usage, brand impersonation, or copyrighted media on AddressGuru India."
      lastUpdated="November 2026"
      breadcrumbLabel="Infringement Policy"
      sections={SECTIONS}
    />
  );
}
