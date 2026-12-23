// WhatsApp & Email message template helpers for AddressGuru India Admin

export const INDIA_SITE_URL = "https://addressguru.in";

export const DEFAULT_WHATSAPP_TEMPLATES: Record<string, string> = {
  PITCH_PLANS:
    "🚀 *Grow {{businessName}} on AddressGuru India!*\n\nHi {{name}},\nVerified partners receive *4x more direct calls & WhatsApp leads* across Indian cities.\n\n*Available Upgrade Plans:*\n{{plansList}}\n\n👉 View & activate in your dashboard:\n{{upgradeLink}}",
  UPGRADE_PLAN_OFFER:
    "⭐ *Exclusive Upgrade Offer for {{businessName}}*\n\nHi {{name}}, upgrade today to unlock the Verified Trusted Badge, clickable Website Link, and Top Search placement:\n{{upgradeLink}}",
  LISTING_APPROVED:
    "🎉 *Good news {{name}}!*\n\nYour business listing *{{businessName}}* is now *APPROVED & LIVE* on AddressGuru India!\n\n👉 Live Profile:\n{{listingUrl}}\n\n📊 Manage photos, hours & enquiries anytime:\n{{dashboardUrl}}",
  LISTING_REJECTED:
    "⚠️ *Update Required for {{businessName}}*\n\nHi {{name}}, your listing requires a quick revision before going live:\n\n📝 *Reason:* {{rejectionReason}}\n\nPlease edit and re-submit via your dashboard:\n{{dashboardUrl}}",
  MARKETPLACE_APPROVED:
    "🛍️ *Your Marketplace Ad is LIVE!*\n\nHi {{name}}, *{{businessName}}* is now published on AddressGuru India:\n{{listingUrl}}",
  MARKETPLACE_REJECTED:
    "⚠️ *Marketplace Ad Needs Attention*\n\nHi {{name}}, *{{businessName}}* could not be approved:\n{{rejectionReason}}\n\nEdit in dashboard: {{dashboardUrl}}",
  PROPERTY_APPROVED:
    "🏠 *Property Listing Approved & Live!*\n\nHi {{name}}, *{{businessName}}* is live on AddressGuru India Real Estate:\n{{listingUrl}}",
  PROPERTY_REJECTED:
    "⚠️ *Property Listing Revision Needed*\n\nHi {{name}}, please update *{{businessName}}*:\n{{rejectionReason}}\n\nDashboard: {{dashboardUrl}}",
  JOB_APPROVED:
    "💼 *Job Opening Approved & Live!*\n\nHi {{name}}, your opening *{{businessName}}* is now accepting applications on AddressGuru India:\n{{listingUrl}}",
  JOB_REJECTED:
    "⚠️ *Job Opening Needs Updates*\n\nHi {{name}}, please update *{{businessName}}*:\n{{rejectionReason}}\n\nDashboard: {{dashboardUrl}}",
  CLAIM_VERIFICATION_REQUEST:
    "🔒 *Ownership 2-Step Verification — {{businessName}}*\n\nHi {{name}}, kindly reply with a quick GST certificate photo or store front photo to complete ownership transfer.",
  CLAIM_TRANSFERRED:
    "🎉 *Ownership Transferred — {{businessName}}!*\n\nHi {{name}}, your claim has been approved! Manage your profile now:\n{{dashboardUrl}}",
  CLAIM_REJECTED:
    "❌ *Claim Request Declined — {{businessName}}*\n\nHi {{name}}, we could not verify ownership due to: {{rejectionReason}}",
  LEAD_NOTIFICATION:
    "🔔 *New Lead Alert — {{businessName}}!*\n\n👤 *Name:* {{leadName}}\n📞 *Phone:* {{leadPhone}}\n💬 *Enquiry:* {{leadMessage}}\n\n👉 Respond fast in dashboard: {{dashboardUrl}}",
  LEAD_NOTIFICATION_FREE:
    "🔔 *New Lead Waiting for {{businessName}}!*\n\n👤 *Name:* {{leadName}} has enquired about your business.\n\nUpgrade your plan to unlock full phone & email contact details immediately:\n{{upgradeLink}}",
  LEAD_REPLY:
    "💬 Hi *{{leadName}}*, thank you for enquiring about *{{businessName}}* on AddressGuru India! Let us know how we can assist you.",
};

export function interpolateTemplate(
  template: string,
  vars: Record<string, string | number | undefined | null>
): string {
  if (!template) return "";
  return template.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) => {
    const val = vars[key];
    return val !== undefined && val !== null && String(val).trim() !== ""
      ? String(val)
      : `{{${key}}}`;
  });
}

export function formatWhatsAppToHtml(text: string): string {
  if (!text) return "";
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return escaped
    .replace(/```([^`]+)```/g, '<code class="bg-gray-100 px-1 py-0.5 rounded font-mono text-[11px]">$1</code>')
    .replace(/\*([^*]+)\*/g, "<strong>$1</strong>")
    .replace(/_([^_]+)_/g, "<em>$1</em>")
    .replace(/~([^~]+)~/g, "<del>$1</del>")
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" class="text-blue-600 underline">$1</a>')
    .replace(/\n/g, "<br />");
}
