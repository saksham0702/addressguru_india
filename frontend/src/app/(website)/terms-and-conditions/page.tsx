import React from "react";
import { PolicyPageShell, PolicySection } from "@/components/website/PolicyPageShell";

const SECTIONS: PolicySection[] = [
  {
    id: "acceptance",
    heading: "Acceptance of Terms",
    paragraphs: [
      "By accessing AddressGuru India (web directory, owner dashboard, or APIs), publishing classifieds, or contacting listed vendors, you agree to abide by these Terms & Conditions and Indian statutory laws.",
    ],
  },
  {
    id: "directory-role",
    heading: "Platform Role & Verification Scope",
    paragraphs: [
      "AddressGuru India serves as an online discovery and lead facilitation platform connecting customers with independent Indian businesses, real estate agents, recruiters, and sellers.",
      "While our moderation team verifies basic business identifiers, commercial contracts and monetary settlements take place directly between buyer and vendor.",
    ],
  },
  {
    id: "claim-rights",
    heading: "Ownership Claims & Profile Control",
    paragraphs: [
      "Verified owners of existing directory listings may submit a Claim Request accompanied by official GST, business card, or domain verification proof to assume full dashboard editing control.",
    ],
  },
  {
    id: "termination",
    heading: "Suspension & Content Removal",
    paragraphs: [
      "AddressGuru India reserves the right to pause or permanently remove profiles engaged in spam, fraudulent solicitation, intellectual property infringement, or repeated customer complaints.",
    ],
  },
];

export default function TermsPage() {
  return (
    <PolicyPageShell
      title="Terms & Conditions"
      subtitle="Platform governance terms for visitors, business partners, recruiters, and property advertisers on AddressGuru India."
      lastUpdated="November 2026"
      breadcrumbLabel="Terms & Conditions"
      sections={SECTIONS}
    />
  );
}
