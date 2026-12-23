import React from "react";
import { PolicyPageShell, PolicySection } from "@/components/website/PolicyPageShell";

const SECTIONS: PolicySection[] = [
  {
    id: "plan-billing",
    heading: "Membership & Sponsored Placement Fees",
    paragraphs: [
      "All Silver, Gold, and Platinum visibility memberships and banner advertisements are billed upfront in Indian Rupees (₹ INR) for the chosen annual or campaign duration.",
    ],
  },
  {
    id: "eligibility-refund",
    heading: "Cancellation & Refund Eligibility",
    paragraphs: [
      "If a paid listing submission is declined during editorial compliance review and cannot be rectified under our Posting Rules, 100% of the plan fee paid is eligible for refund.",
    ],
    bullets: [
      "Duplicate accidental payments for the same order ID are refunded within 5-7 working days.",
      "Refund requests must be raised within 7 calendar days of payment if verified benefits have not yet been activated.",
      "Active, published featured campaigns are non-refundable once search placement and badge exposure commence.",
    ],
  },
  {
    id: "how-to-request",
    heading: "Raising a Billing Dispute",
    paragraphs: [
      "Share your registered email address, Order ID (available inside Dashboard -> Payment History), and payment reference via our Contact Us portal for priority reconciliation.",
    ],
  },
];

export default function RefundPolicyPage() {
  return (
    <PolicyPageShell
      title="Refund & Cancellation Policy"
      subtitle="Transparent refund eligibility and billing resolution guidelines for paid plans and sponsored ads on AddressGuru India."
      lastUpdated="November 2026"
      breadcrumbLabel="Refund Policy"
      sections={SECTIONS}
    />
  );
}
