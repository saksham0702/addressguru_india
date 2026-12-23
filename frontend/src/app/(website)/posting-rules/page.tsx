import React from "react";
import { PolicyPageShell, PolicySection } from "@/components/website/PolicyPageShell";

const SECTIONS: PolicySection[] = [
  {
    id: "eligibility",
    heading: "Listing Eligibility & Authenticity",
    paragraphs: [
      "Every business, property, job opening, or marketplace listing published on AddressGuru India must represent a genuine, legally operating entity or genuine private seller within India.",
    ],
    bullets: [
      "Provide complete, accurate business names matching GST / MSME / Shop Act registration where applicable.",
      "Use real +91 landline or mobile contact numbers where customers can reach your support team.",
      "Do not create duplicate profiles for the exact same office branch.",
    ],
  },
  {
    id: "prohibited-content",
    heading: "Prohibited Categories & Content",
    paragraphs: [
      "To maintain trust across India's business ecosystem, strict moderation applies to restricted goods, deceptive claims, and unverified financial offers.",
    ],
    bullets: [
      "Illegal substances, weapons, counterfeit merchandise, and unauthorized pharmaceuticals are strictly forbidden.",
      "Fake job postings demanding upfront candidate security fees are removed immediately.",
      "Keywords stuffed into business titles solely to manipulate city rankings will be edited or rejected.",
    ],
  },
  {
    id: "media-guidelines",
    heading: "Photos, Logos & Property Media Standards",
    paragraphs: [
      "Clear photography dramatically boosts conversion rates across local searches and builds long-term customer confidence.",
    ],
    bullets: [
      "Upload clear photos of storefronts, offices, real estate properties, or products without competitor watermarks.",
      "Obscene, copyrighted stock photos, or misleading promotional banners are subject to rejection.",
    ],
  },
  {
    id: "moderation-timeline",
    heading: "Review & Moderation Turnaround",
    paragraphs: [
      "New submissions stay in Pending review while our editorial moderation desk validates address accuracy, city match, and category fit. Approved profiles appear immediately at their permanent /{slug} URL.",
    ],
  },
];

export default function PostingRulesPage() {
  return (
    <PolicyPageShell
      title="Posting Rules & Moderation Guidelines"
      subtitle="Clear quality rules for posting verified businesses, properties, marketplace goods, and jobs on AddressGuru India."
      lastUpdated="November 2026"
      breadcrumbLabel="Posting Rules"
      sections={SECTIONS}
    />
  );
}
