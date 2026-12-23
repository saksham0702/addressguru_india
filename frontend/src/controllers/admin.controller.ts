import { BusinessListing, Enquiry, ListingStatus } from "@/types";
import { fmtDate } from "@/utils/formatters";

export const adminController = {
  computeListingSummary(listings: BusinessListing[]) {
    return {
      total: listings.length,
      approved: listings.filter((l) => l.status === "approved").length,
      pending: listings.filter((l) => l.status === "pending").length,
      rejected: listings.filter((l) => l.status === "rejected").length,
      trusted: listings.filter((l) => l.isTrusted).length,
      totalViews: listings.reduce((acc, l) => acc + (l.views || 0), 0),
    };
  },

  /**
   * Returns true only if the listing was genuinely modified more than 60s after creation.
   * Mirrors the updated-date display fix from AE.
   */
  hasGenuineUpdate(createdAt?: string, updatedAt?: string): boolean {
    if (!createdAt || !updatedAt || createdAt === updatedAt) return false;
    const diff = Math.abs(new Date(updatedAt).getTime() - new Date(createdAt).getTime());
    return diff > 60_000;
  },

  exportLeadsCsv(leads: Enquiry[], filename = "addressguru-india-leads.csv") {
    if (typeof window === "undefined") return;
    const headers = ["Name", "Phone", "Email", "Target Listing", "Type", "Status", "Message", "Date"];
    const escape = (val: string) => `"${String(val || "").replace(/"/g, '""')}"`;

    const rows = leads.map((l) => [
      escape(l.senderName),
      escape(l.senderPhone),
      escape(l.senderEmail),
      escape(l.listingTitle),
      escape(l.listingType),
      escape(l.status),
      escape(l.message),
      escape(fmtDate(l.createdAt)),
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  getStatusBadgeClass(status: ListingStatus): string {
    switch (status) {
      case "approved":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "rejected":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  },
};
