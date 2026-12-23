"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Send,
  MessageCircle,
  Mail,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  QrCode,
  Eye,
  Edit3,
  Paperclip,
  FileText,
  Trash2,
} from "lucide-react";
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  INDIA_SITE_URL,
  formatWhatsAppToHtml,
  interpolateTemplate,
} from "@/utils/whatsappTemplates";
import { useAdminContext } from "./AdminContext";
import { MOCK_PLANS } from "@/data/mock";
import { formatCurrency } from "@/utils/formatters";

const QUICK_EMOJIS = ["🎉", "📍", "⚠️", "👉", "✨", "🚀", "👍", "📝", "📞", "💬", "✅", "🔔"];

export interface WhatsappMessageConfirmPayload {
  sendEmail: boolean;
  sendWhatsapp: boolean;
  whatsappMessage: string | null;
  whatsappPhone: string;
  whatsappCountryCode: string;
  attachedFileName?: string;
}

export interface WhatsappTargetData {
  id?: string;
  title?: string;
  businessName?: string;
  name?: string;
  contactPersonName?: string;
  email?: string;
  phone?: string;
  mobileNumber?: string;
  alternateMobileNumber?: string;
  countryCode?: string;
  altCountryCode?: string;
  slug?: string;
  rejectionReason?: string;
  leadName?: string;
  leadPhone?: string;
  leadMessage?: string;
  category?: string;
  createdByPhone?: string;
}

export default function WhatsappMessageModal({
  isOpen,
  onClose,
  onConfirm,
  actionType = "pitch_plans",
  module = "business",
  data = {},
  loading = false,
  title,
  subtitle,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (payload: WhatsappMessageConfirmPayload) => Promise<void> | void;
  actionType?:
    | "approved"
    | "rejected"
    | "pitch_plans"
    | "claim_verify"
    | "transfer_ownership"
    | "claim_rejected"
    | "lead_notification"
    | "custom";
  module?: "business" | "jobs" | "marketplace" | "property" | "general";
  data?: WhatsappTargetData;
  loading?: boolean;
  title?: string;
  subtitle?: string;
}) {
  const { waStatus, openScanner, templates } = useAdminContext();
  const isWaConnected = waStatus.status === "connected";

  const [sendEmail, setSendEmail] = useState(actionType === "approved" || actionType === "rejected");
  const [sendWhatsapp, setSendWhatsapp] = useState(true);
  const [activeTab, setActiveTab] = useState<"editor" | "preview" | "split">("split");
  const [selectedPhoneType, setSelectedPhoneType] = useState<
    "primary" | "alternate" | "user" | "custom"
  >("primary");
  const [countryCode, setCountryCode] = useState(data.countryCode || "+91");
  const [phone, setPhone] = useState(data.mobileNumber || data.phone || "");
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string>("PITCH_PLANS");
  const [message, setMessage] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const templateVars = useMemo(() => {
    const bName = data.businessName || data.title || "Your Listing";
    const ownerName = data.contactPersonName || data.name || "Valued Partner";
    const slugPath =
      module === "jobs"
        ? `jobs/${data.slug || ""}`
        : module === "marketplace"
        ? `marketplace/${data.slug || ""}`
        : module === "property"
        ? `properties/${data.slug || ""}`
        : `${data.slug || ""}`;
    const listingUrl = `${INDIA_SITE_URL}/${slugPath.replace(/^\//, "")}`;
    const dashboardUrl = `${INDIA_SITE_URL}/dashboard`;
    const upgradeLink = `${INDIA_SITE_URL}/dashboard/plans`;
    const plansList = MOCK_PLANS.map(
      (p) => `• *${p.name}*: ${p.price === 0 ? "Free" : `${formatCurrency(p.price)} / ${p.billingPeriod}`}`
    ).join("\n");

    return {
      name: ownerName,
      businessName: bName,
      plansList,
      upgradeLink,
      listingUrl,
      dashboardUrl,
      rejectionReason: data.rejectionReason || "Listing information needs verification.",
      leadName: data.leadName || "Prospective Customer",
      leadPhone: data.leadPhone || "+91 98110 00000",
      leadMessage: data.leadMessage || "Interested in your services.",
    };
  }, [data, module]);

  // Pick initial template matching actionType & module
  useEffect(() => {
    if (!isOpen) return;
    setCountryCode(data.countryCode || "+91");
    setPhone(data.mobileNumber || data.phone || data.createdByPhone || "");
    setSelectedPhoneType("primary");
    setAttachedFile(null);

    let defaultKey = "PITCH_PLANS";
    if (actionType === "approved") {
      defaultKey =
        module === "jobs"
          ? "JOB_APPROVED"
          : module === "marketplace"
          ? "MARKETPLACE_APPROVED"
          : module === "property"
          ? "PROPERTY_APPROVED"
          : "LISTING_APPROVED";
    } else if (actionType === "rejected") {
      defaultKey =
        module === "jobs"
          ? "JOB_REJECTED"
          : module === "marketplace"
          ? "MARKETPLACE_REJECTED"
          : module === "property"
          ? "PROPERTY_REJECTED"
          : "LISTING_REJECTED";
    } else if (actionType === "claim_verify") {
      defaultKey = "CLAIM_VERIFICATION_REQUEST";
    } else if (actionType === "transfer_ownership") {
      defaultKey = "CLAIM_TRANSFERRED";
    } else if (actionType === "claim_rejected") {
      defaultKey = "CLAIM_REJECTED";
    } else if (actionType === "lead_notification") {
      defaultKey = "LEAD_NOTIFICATION";
    }

    setSelectedTemplateKey(defaultKey);
    const dynamicMatch = templates.find(
      (t) => t.type === "whatsapp" && (t.slug === defaultKey || t.id === defaultKey)
    );
    const rawBody =
      dynamicMatch?.content ||
      DEFAULT_WHATSAPP_TEMPLATES[defaultKey] ||
      DEFAULT_WHATSAPP_TEMPLATES.PITCH_PLANS;
    setMessage(interpolateTemplate(rawBody, templateVars));
  }, [isOpen, actionType, module, data, templates, templateVars]);

  if (!isOpen) return null;

  const isApprove = actionType === "approved" || actionType === "transfer_ownership";
  const isReject = actionType === "rejected" || actionType === "claim_rejected";
  const isPitch = actionType === "pitch_plans";

  const handleTemplateChange = (key: string) => {
    setSelectedTemplateKey(key);
    const customTpl = templates.find((t) => t.id === key || t.slug === key);
    const body = customTpl?.content || DEFAULT_WHATSAPP_TEMPLATES[key] || "";
    if (body) {
      setMessage(interpolateTemplate(body, templateVars));
    }
  };

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setMessage((m) => m + snippet);
      return;
    }
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const next = message.slice(0, start) + snippet + message.slice(end);
    setMessage(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 10);
  };

  const insertFormatting = (wrap: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const selected = message.slice(start, end) || "text";
    const wrapped = `${wrap}${selected}${wrap}`;
    setMessage(message.slice(0, start) + wrapped + message.slice(end));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`px-6 py-4 flex items-center justify-between text-white shrink-0 ${
            isApprove
              ? "bg-gradient-to-r from-emerald-600 to-teal-600"
              : isReject
              ? "bg-gradient-to-r from-red-600 to-rose-600"
              : isPitch
              ? "bg-gradient-to-r from-orange-500 to-amber-600"
              : "bg-gradient-to-r from-slate-800 to-slate-900"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              {isApprove ? (
                <CheckCircle size={20} />
              ) : isReject ? (
                <AlertTriangle size={20} />
              ) : isPitch ? (
                <Sparkles size={20} />
              ) : (
                <MessageCircle size={20} />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold truncate">
                {title ||
                  (isApprove
                    ? "Approve & Send WhatsApp Confirmation"
                    : isReject
                    ? "Reject & Notify Business Owner"
                    : isPitch
                    ? "Send WhatsApp Message / Pitch Plans"
                    : "Dispatch WhatsApp Notification")}
              </h2>
              <p className="text-xs text-white/85 truncate">
                {subtitle ||
                  `${data.businessName || data.title || "Selected Listing"} · Select channel, phone & customize message`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* WhatsApp Status Strip + Channel Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div
              onClick={() => setSendWhatsapp(!sendWhatsapp)}
              className={`p-3 rounded-xl border-2 cursor-pointer flex items-center justify-between transition ${
                sendWhatsapp
                  ? "border-emerald-500 bg-emerald-50/50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <MessageCircle
                  size={18}
                  className={sendWhatsapp ? "text-emerald-600" : "text-slate-400"}
                />
                <div>
                  <p className="text-xs font-bold text-slate-900">WhatsApp Dispatch</p>
                  <p className="text-[10px] text-slate-500">
                    {isWaConnected ? `Connected (${waStatus.phoneNumber})` : "Not linked"}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={sendWhatsapp}
                onChange={(e) => setSendWhatsapp(e.target.checked)}
                className="accent-emerald-600 w-4 h-4"
              />
            </div>

            <div
              onClick={() => setSendEmail(!sendEmail)}
              className={`p-3 rounded-xl border-2 cursor-pointer flex items-center justify-between transition ${
                sendEmail
                  ? "border-blue-500 bg-blue-50/50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Mail size={18} className={sendEmail ? "text-blue-600" : "text-slate-400"} />
                <div>
                  <p className="text-xs font-bold text-slate-900">Email Notification</p>
                  <p className="text-[10px] text-slate-500 truncate max-w-[140px]">
                    {data.email || "No email on record"}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="accent-blue-600 w-4 h-4"
              />
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-700">Baileys Gateway</p>
                <p className="text-[10px] text-slate-500">
                  {isWaConnected ? "Online & ready" : "Scan QR to connect"}
                </p>
              </div>
              <button
                type="button"
                onClick={openScanner}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                <QrCode size={13} /> {isWaConnected ? "Session" : "Link QR"}
              </button>
            </div>
          </div>

          {sendWhatsapp && (
            <div className="space-y-3">
              {/* Target Phone & Template Dropdown */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  Target WhatsApp Number:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPhoneType("primary");
                      setCountryCode(data.countryCode || "+91");
                      setPhone(data.mobileNumber || data.phone || "");
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      selectedPhoneType === "primary"
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Primary
                  </button>
                  {data.alternateMobileNumber && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPhoneType("alternate");
                        setCountryCode(data.altCountryCode || "+91");
                        setPhone(data.alternateMobileNumber || "");
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        selectedPhoneType === "alternate"
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      Alternate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedPhoneType("custom")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      selectedPhoneType === "custom"
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Custom
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={countryCode}
                    onChange={(e) => {
                      setCountryCode(e.target.value);
                      setSelectedPhoneType("custom");
                    }}
                    className="w-20 px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                    placeholder="+91"
                  />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setSelectedPhoneType("custom");
                    }}
                    placeholder="98112 34567"
                    className="flex-1 px-3 py-2 text-xs font-medium text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <select
                  value={selectedTemplateKey}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <optgroup label="System Saved WhatsApp Templates">
                    {templates
                      .filter((t) => t.type === "whatsapp")
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          📝 {t.title}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Quick Fallback Presets">
                    <option value="PITCH_PLANS">🚀 Pitch Business Growth Plans</option>
                    <option value="LISTING_APPROVED">✅ Business Approved &amp; Live</option>
                    <option value="LISTING_REJECTED">⚠️ Business Rejected / Needs Edits</option>
                    <option value="JOB_APPROVED">💼 Job Approved &amp; Live</option>
                    <option value="PROPERTY_APPROVED">🏠 Property Approved &amp; Live</option>
                    <option value="MARKETPLACE_APPROVED">🛍️ Marketplace Approved</option>
                    <option value="LEAD_NOTIFICATION">🔔 Lead Notification</option>
                  </optgroup>
                </select>
              </div>

              {/* Media Attachment Bar */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Paperclip size={13} className="text-emerald-600" />
                  Attached Brochure / Media File
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept="image/*,application/pdf,.doc,.docx"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAttachedFile(f);
                  }}
                />
                {attachedFile ? (
                  <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-xs">
                    <FileText size={13} className="text-emerald-600" />
                    <span className="font-semibold text-slate-800 truncate max-w-[180px]">
                      {attachedFile.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedFile(null)}
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    + Attach Image / PDF
                  </button>
                )}
              </div>

              {/* Editor / Preview Mode Switcher + Formatting Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <button
                    type="button"
                    onClick={() => insertFormatting("*")}
                    className="w-7 h-7 rounded hover:bg-slate-200 font-bold text-xs cursor-pointer"
                    title="Bold"
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting("_")}
                    className="w-7 h-7 rounded hover:bg-slate-200 italic text-xs cursor-pointer"
                    title="Italic"
                  >
                    I
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting("~")}
                    className="w-7 h-7 rounded hover:bg-slate-200 line-through text-xs cursor-pointer"
                    title="Strike"
                  >
                    S
                  </button>
                  <span className="h-4 w-px bg-slate-300 mx-1" />
                  {QUICK_EMOJIS.slice(0, 7).map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => insertAtCursor(em)}
                      className="w-7 h-7 rounded hover:bg-slate-200 text-sm cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                  <span className="h-4 w-px bg-slate-300 mx-1" />
                  {[
                    { label: "Name", v: templateVars.name },
                    { label: "Business", v: templateVars.businessName },
                    { label: "Live URL", v: templateVars.listingUrl },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => insertAtCursor(chip.v)}
                      className="px-2 py-0.5 rounded bg-white border border-slate-200 hover:border-emerald-400 text-[11px] font-medium text-slate-700 cursor-pointer"
                    >
                      +{chip.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex rounded-lg bg-slate-100 p-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setActiveTab("editor")}
                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                      activeTab === "editor" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                    }`}
                  >
                    <Edit3 size={12} className="inline mr-1" /> Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("preview")}
                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                      activeTab === "preview" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                    }`}
                  >
                    <Eye size={12} className="inline mr-1" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("split")}
                    className={`hidden md:inline-flex items-center px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                      activeTab === "split" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                    }`}
                  >
                    Split View
                  </button>
                </div>
              </div>

              {/* Split View: Textarea + Live WhatsApp Bubble */}
              <div
                className={`grid gap-4 ${
                  activeTab === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
                }`}
              >
                {(activeTab === "editor" || activeTab === "split") && (
                  <textarea
                    ref={textareaRef}
                    rows={10}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full min-h-[220px] p-3.5 text-xs font-mono border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-500 leading-relaxed resize-none"
                    placeholder="Write your WhatsApp message..."
                  />
                )}

                {(activeTab === "preview" || activeTab === "split") && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden flex flex-col bg-[#E5DDD5]">
                    <div className="px-3.5 py-2 bg-[#075E54] text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-emerald-400/30 flex items-center justify-center font-bold text-xs">
                          AG
                        </div>
                        <div>
                          <p className="text-xs font-bold leading-tight">AddressGuru India</p>
                          <p className="text-[10px] text-emerald-100/80">Official Business Desk</p>
                        </div>
                      </div>
                      <span className="text-[10px] bg-white/15 px-2 py-0.5 rounded">Live Preview</span>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-end min-h-[200px]">
                      <div className="max-w-[95%] self-start bg-white rounded-2xl rounded-tl-sm p-3.5 shadow-sm border border-slate-200/60">
                        {attachedFile && (
                          <div className="mb-2 p-2 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 flex items-center gap-2">
                            <FileText size={16} className="text-emerald-600" />
                            <span className="truncate">{attachedFile.name}</span>
                          </div>
                        )}
                        <div
                          className="text-xs text-slate-800 leading-relaxed break-words"
                          dangerouslySetInnerHTML={{
                            __html:
                              formatWhatsAppToHtml(message) ||
                              "<span class='text-slate-400 italic'>Preview will appear here...</span>",
                          }}
                        />
                        <div className="flex items-center justify-end gap-1 mt-1.5 text-[10px] text-slate-400">
                          <span>Now</span>
                          <span className="text-blue-500 font-bold">✓✓</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {!sendEmail && !sendWhatsapp && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <AlertTriangle size={16} className="shrink-0" />
              No notification channels selected — status action will run silently without alerting the user.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={loading || (sendWhatsapp && !phone.trim())}
            onClick={() =>
              onConfirm({
                sendEmail,
                sendWhatsapp,
                whatsappMessage: sendWhatsapp ? message : null,
                whatsappPhone: phone,
                whatsappCountryCode: countryCode,
                attachedFileName: attachedFile?.name,
              })
            }
            className={`px-5 py-2.5 rounded-xl font-bold text-xs text-white flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50 ${
              isPitch
                ? "bg-orange-600 hover:bg-orange-700"
                : isApprove
                ? "bg-emerald-600 hover:bg-emerald-700"
                : isReject
                ? "bg-red-600 hover:bg-red-700"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            <Send size={14} />
            {loading
              ? "Sending..."
              : isPitch
              ? "Send Growth Plans Pitch"
              : isApprove
              ? "Approve & Send Notification"
              : isReject
              ? "Reject & Send Notification"
              : "Confirm & Send WhatsApp"}
          </button>
        </div>
      </div>
    </div>
  );
}
