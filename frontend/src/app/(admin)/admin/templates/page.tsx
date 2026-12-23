"use client";

import React, { useMemo, useState } from "react";
import {
  MessageSquare,
  Mail,
  Plus,
  Search,
  Trash2,
  Edit,
  RotateCcw,
  Copy,
  X,
} from "lucide-react";
import { MessageTemplate } from "@/types";
import { MOCK_TEMPLATES } from "@/data/mock";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";
import { formatWhatsAppToHtml } from "@/utils/whatsappTemplates";

const MODULES = [
  { id: "all", label: "All Modules" },
  { id: "business", label: "🏢 Business Listings" },
  { id: "jobs", label: "💼 Jobs Listings" },
  { id: "marketplace", label: "🛍️ Marketplace" },
  { id: "property", label: "🏠 Property Listings" },
  { id: "general", label: "📝 General / Custom" },
];

const CATEGORIES = [
  { id: "all", label: "All Workflows" },
  { id: "bulk_marketing", label: "📢 Bulk Marketing" },
  { id: "business_pitch", label: "🚀 Pitch & Upgrade" },
  { id: "listing_approved", label: "✅ Listing Approved" },
  { id: "listing_rejected", label: "⚠️ Listing Rejected" },
  { id: "claim_verification", label: "🔒 Claim Verification" },
  { id: "lead_notification", label: "🔔 Lead Alert" },
  { id: "custom", label: "📝 Custom Template" },
];

const VARS = [
  "name",
  "businessName",
  "plansList",
  "upgradeLink",
  "listingUrl",
  "dashboardUrl",
  "rejectionReason",
  "leadName",
  "leadPhone",
  "leadMessage",
];

export default function AdminTemplatesPage() {
  const { templates, setTemplates } = useAdminContext();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"whatsapp" | "email">("whatsapp");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MessageTemplate | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    type: "whatsapp" as "whatsapp" | "email",
    module: "business" as MessageTemplate["module"],
    category: "business_pitch" as MessageTemplate["category"],
    subject: "",
    content: "",
  });

  const waCount = templates.filter((t) => t.type === "whatsapp").length;
  const emailCount = templates.filter((t) => t.type === "email").length;

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (t.type !== activeTab) return false;
      if (moduleFilter !== "all" && t.module !== moduleFilter) return false;
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.content.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [templates, activeTab, moduleFilter, categoryFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setFormData({
      title: "",
      type: activeTab,
      module: "business",
      category: "custom",
      subject: "",
      content: "",
    });
    setModalOpen(true);
  };

  const openEdit = (t: MessageTemplate) => {
    setEditing(t);
    setFormData({
      title: t.title,
      type: t.type,
      module: t.module,
      category: t.category,
      subject: t.subject || "",
      content: t.content,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) return;
    if (editing) {
      setTemplates((prev) =>
        prev.map((t) =>
          t.id === editing.id
            ? {
                ...t,
                title: formData.title.trim(),
                type: formData.type,
                module: formData.module,
                category: formData.category,
                subject: formData.subject,
                content: formData.content,
                updatedAt: new Date().toISOString(),
              }
            : t
        )
      );
      showToast(`Updated template "${formData.title}"`);
    } else {
      const next: MessageTemplate = {
        id: `tpl-${Date.now()}`,
        slug: formData.title.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_"),
        title: formData.title.trim(),
        type: formData.type,
        module: formData.module,
        category: formData.category,
        subject: formData.subject,
        content: formData.content,
        updatedAt: new Date().toISOString(),
      };
      setTemplates((prev) => [next, ...prev]);
      showToast(`Created template "${next.title}"`);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">
            WhatsApp &amp; Email Message Templates
          </h1>
          <p className="text-xs text-slate-500">
            Reusable dynamic templates with &#123;&#123;variables&#125;&#125; used across moderation &amp; bulk campaigns
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTemplates(MOCK_TEMPLATES);
              showToast("Restored default India templates");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <RotateCcw size={14} /> Reset Defaults
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={15} /> Create Template
          </button>
        </div>
      </div>

      {/* Tabs + Search + Filter Chips matching AE */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("whatsapp")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                activeTab === "whatsapp"
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              <MessageSquare size={15} /> WhatsApp ({waCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("email")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                activeTab === "email"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              <Mail size={15} /> Email ({emailCount})
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${activeTab} templates...`}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 uppercase mr-1 shrink-0">
            Module:
          </span>
          {MODULES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModuleFilter(m.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                moduleFilter === m.id
                  ? "bg-orange-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase mr-1 shrink-0">
            Workflow:
          </span>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(c.id)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                categoryFilter === c.id
                  ? "bg-slate-800 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTemplates.map((tpl) => (
          <div
            key={tpl.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3 shadow-2xs hover:shadow-md transition"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{tpl.title}</h3>
                  <div className="flex gap-1.5 mt-1">
                    <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-700 text-[10px] font-bold uppercase">
                      {tpl.module}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                      {tpl.category.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(tpl.content);
                      showToast("Copied template content");
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
                    title="Copy"
                  >
                    <Copy size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(tpl)}
                    className="p-1.5 rounded-lg border border-slate-200 text-blue-600 hover:bg-blue-50 cursor-pointer"
                    title="Edit"
                  >
                    <Edit size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTemplates((prev) => prev.filter((x) => x.id !== tpl.id));
                      showToast(`Deleted template "${tpl.title}"`, "info");
                    }}
                    className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {tpl.subject && (
                <p className="text-[11px] font-semibold text-blue-700 bg-blue-50/70 px-2.5 py-1 rounded-lg">
                  Subject: {tpl.subject}
                </p>
              )}

              <div
                className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-40 overflow-y-auto leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html:
                    tpl.type === "whatsapp"
                      ? formatWhatsAppToHtml(tpl.content)
                      : tpl.content,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editing ? `Edit Template — ${editing.title}` : "Create Message Template"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs overflow-y-auto">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Template Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Module</label>
                  <select
                    value={formData.module}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        module: e.target.value as MessageTemplate["module"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="business">Business Listings</option>
                    <option value="jobs">Jobs</option>
                    <option value="marketplace">Marketplace</option>
                    <option value="property">Property</option>
                    <option value="general">General</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Workflow Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        category: e.target.value as MessageTemplate["category"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="business_pitch">Pitch / Growth Plans</option>
                    <option value="bulk_marketing">Bulk Marketing</option>
                    <option value="listing_approved">Listing Approved</option>
                    <option value="listing_rejected">Listing Rejected</option>
                    <option value="claim_verification">Claim Verification</option>
                    <option value="lead_notification">Lead Alert</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              </div>

              {formData.type === "email" && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Subject</label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-1 mb-1.5">
                  <span className="font-bold text-slate-700 mr-1">Insert Variable:</span>
                  {VARS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() =>
                        setFormData({ ...formData, content: `${formData.content} {{${v}}}` })
                      }
                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-orange-50 hover:text-orange-700 font-mono text-[10px] cursor-pointer"
                    >
                      +&#123;&#123;{v}&#125;&#125;
                    </button>
                  ))}
                </div>
                <textarea
                  rows={7}
                  required
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold cursor-pointer"
                >
                  Save Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
