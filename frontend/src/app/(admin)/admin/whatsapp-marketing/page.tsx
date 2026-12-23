"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Layers,
  Play,
  CheckCircle2,
  ShieldCheck,
  MessageCircle,
  QrCode,
  Settings,
  Pause,
  Square,
  Eye,
  Trash2,
  X,
  Send,
} from "lucide-react";
import { WhatsappCampaign } from "@/types";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";
import { formatWhatsAppToHtml } from "@/utils/whatsappTemplates";

const STATUS_CHIPS = [
  { id: "all", label: "All Campaigns" },
  { id: "running", label: "Running" },
  { id: "paused", label: "Paused" },
  { id: "completed", label: "Completed" },
  { id: "draft", label: "Draft" },
];

export default function AdminWhatsappMarketingPage() {
  const { waStatus, openScanner, campaigns, setCampaigns, templates } = useAdminContext();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [detailCampaign, setDetailCampaign] = useState<WhatsappCampaign | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Cloud Config State
  const [metaPhoneId, setMetaPhoneId] = useState("10928374650192");
  const [metaToken, setMetaToken] = useState("");
  const [cloudConfigured, setCloudConfigured] = useState(true);

  // Create Campaign 3-Step Wizard State
  const [step, setStep] = useState(1);
  const [campName, setCampName] = useState("");
  const [provider, setProvider] = useState<"baileys" | "cloud_api">("baileys");
  const [selectedModules, setSelectedModules] = useState<string[]>(["business", "property"]);
  const [messageText, setMessageText] = useState(
    "🚀 *Grow {{businessName}}* on AddressGuru India! Reply YES for our festive featured upgrade."
  );

  const runningCount = campaigns.filter((c) => c.status === "running").length;
  const totalDelivered = campaigns.reduce((acc, c) => acc + c.stats.delivered, 0);

  const visibleCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        return c.name.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    });
  }, [campaigns, statusFilter, searchQuery]);

  const setCampaignStatus = (id: string, status: WhatsappCampaign["status"]) => {
    setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
    showToast(`Campaign status changed to ${status}`);
  };

  const handleLaunchCampaign = () => {
    if (!campName.trim()) {
      showToast("Enter campaign name", "error");
      return;
    }
    const next: WhatsappCampaign = {
      id: `camp-${Date.now()}`,
      name: campName.trim(),
      status: "running",
      provider,
      sourceType: "database",
      messageText,
      modules: selectedModules,
      stats: { total: 85, sent: 12, delivered: 12, failed: 0, pending: 73 },
      recipients: [
        {
          id: "rec-new-1",
          name: "Rohan Mehta",
          businessName: "AdxVenture India Digital Media",
          phone: "9820123456",
          countryCode: "+91",
          city: "Mumbai",
          sourceModule: "business",
          status: "delivered",
        },
      ],
      createdAt: new Date().toISOString(),
    };
    setCampaigns((prev) => [next, ...prev]);
    setCreateModalOpen(false);
    setStep(1);
    setCampName("");
    showToast(`Campaign "${next.name}" launched!`);
  };

  const isBaileysConnected = waStatus.status === "connected";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            WhatsApp Bulk Marketing Studio
          </h1>
          <p className="text-xs text-slate-500">
            Launch targeted multi-channel WhatsApp broadcasts with anti-ban jitter &amp; Meta Cloud fallback
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setStep(1);
            setCreateModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer w-fit"
        >
          <Plus size={15} /> New Bulk Campaign
        </button>
      </div>

      {/* Exact AE 4-Col CampaignMetrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Total Campaigns</p>
            <p className="text-xl font-black text-slate-800 mt-0.5">{campaigns.length}</p>
          </div>
          <div className="p-2 bg-slate-100 rounded-lg text-slate-600"><Layers size={16} /></div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Running Active</p>
            <p className="text-xl font-black text-orange-600 mt-0.5">{runningCount}</p>
          </div>
          <div className="p-2 bg-orange-50 rounded-lg text-orange-600"><Play size={16} /></div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Delivered</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">{totalDelivered}</p>
          </div>
          <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><CheckCircle2 size={16} /></div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Anti-Ban Safety</p>
            <p className="text-xs font-bold text-emerald-700 mt-1 flex items-center gap-1">
              <ShieldCheck size={14} /> 3s–20s Jitter
            </p>
          </div>
          <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><ShieldCheck size={16} /></div>
        </div>
      </div>

      {/* Exact AE ConnectionStatusBanner */}
      <div className="p-3.5 bg-white border border-slate-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2.5 pr-4 md:border-r border-slate-200">
            <div
              className={`p-2 rounded-lg border ${
                isBaileysConnected
                  ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                  : "bg-rose-50 text-rose-600 border-rose-200"
              }`}
            >
              <MessageCircle size={16} />
            </div>
            <div>
              <p className="font-bold text-slate-800">
                Baileys Web:{" "}
                <span className={isBaileysConnected ? "text-emerald-700" : "text-rose-600"}>
                  {isBaileysConnected ? waStatus.phoneNumber : "Disconnected"}
                </span>
              </p>
              <p className="text-[10px] text-slate-400">
                {isBaileysConnected ? "Ready for QR campaigns" : "Link device via QR"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className={`p-2 rounded-lg border ${
                cloudConfigured
                  ? "bg-blue-50 text-blue-600 border-blue-200"
                  : "bg-slate-50 text-slate-400 border-slate-200"
              }`}
            >
              <ShieldCheck size={16} />
            </div>
            <div>
              <p className="font-bold text-slate-800">
                Official Meta Cloud API:{" "}
                <span className={cloudConfigured ? "text-blue-700" : "text-slate-500"}>
                  {cloudConfigured ? "Configured & Active" : "Not Configured"}
                </span>
              </p>
              <p className="text-[10px] text-slate-400">Zero-ban official business broadcast</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCloudModalOpen(true)}
            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Settings size={13} /> Meta API Config
          </button>
          <button
            type="button"
            onClick={openScanner}
            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <QrCode size={13} /> {isBaileysConnected ? "WA Session" : "Scan QR"}
          </button>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_CHIPS.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                  statusFilter === st.id
                    ? "bg-slate-800 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search campaigns..."
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 w-56"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[850px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="py-3 px-4">Campaign Name &amp; Provider</th>
                <th className="py-3 px-4">Target Modules</th>
                <th className="py-3 px-4">Progress (Delivered / Total)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleCampaigns.map((c) => {
                const pct = c.stats.total
                  ? Math.round((c.stats.sent / c.stats.total) * 100)
                  : 0;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-[11px] text-slate-500">
                        Provider:{" "}
                        <span className="font-semibold uppercase">
                          {c.provider === "cloud_api" ? "Meta Cloud API" : "Baileys QR"}
                        </span>
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {c.modules.map((m) => (
                          <span
                            key={m}
                            className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold capitalize"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 w-56">
                      <div className="flex justify-between text-[11px] font-semibold mb-1">
                        <span>{c.stats.delivered} delivered</span>
                        <span>{c.stats.total} total ({pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          c.status === "running"
                            ? "bg-emerald-100 text-emerald-800"
                            : c.status === "paused"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex gap-1.5">
                        {c.status === "running" ? (
                          <button
                            type="button"
                            onClick={() => setCampaignStatus(c.id, "paused")}
                            className="p-1.5 rounded border border-amber-200 bg-amber-50 text-amber-700 cursor-pointer"
                            title="Pause"
                          >
                            <Pause size={13} />
                          </button>
                        ) : (
                          c.status !== "completed" && (
                            <button
                              type="button"
                              onClick={() => setCampaignStatus(c.id, "running")}
                              className="p-1.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 cursor-pointer"
                              title="Start / Resume"
                            >
                              <Play size={13} />
                            </button>
                          )
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailCampaign(c)}
                          className="p-1.5 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                          title="Inspect Recipients"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCampaigns((prev) => prev.filter((x) => x.id !== c.id));
                            showToast(`Deleted campaign "${c.name}"`, "info");
                          }}
                          className="p-1.5 rounded border border-red-200 bg-red-50 text-red-600 cursor-pointer"
                          title="Delete Campaign"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3-Step Create Campaign Modal */}
      {createModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCreateModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">New WhatsApp Bulk Campaign</h3>
                <p className="text-[11px] text-slate-500">
                  Step {step} of 3:{" "}
                  {step === 1
                    ? "Audience Modules & Sending Channel"
                    : step === 2
                    ? "Message & WhatsApp Phone Preview"
                    : "Launch Summary"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {step === 1 && (
                <>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Campaign Name *</label>
                    <input
                      type="text"
                      value={campName}
                      onChange={(e) => setCampName(e.target.value)}
                      placeholder="e.g. Q4 Upgrade Drive — North India"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">Provider Gateway</label>
                    <div className="grid grid-cols-2 gap-3">
                      {(
                        [
                          { id: "baileys", label: "Baileys QR Session", sub: "Humanized 3s–20s delay" },
                          { id: "cloud_api", label: "Meta Cloud API", sub: "Official Cloud broadcast" },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setProvider(g.id)}
                          className={`p-3 rounded-xl border-2 text-left cursor-pointer ${
                            provider === g.id
                              ? "border-emerald-500 bg-emerald-50/50"
                              : "border-slate-200"
                          }`}
                        >
                          <p className="font-bold text-slate-900">{g.label}</p>
                          <p className="text-[11px] text-slate-500">{g.sub}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">Target Modules</label>
                    <div className="flex flex-wrap gap-2">
                      {["business", "property", "marketplace", "jobs", "users"].map((m) => {
                        const active = selectedModules.includes(m);
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() =>
                              setSelectedModules((prev) =>
                                prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                              )
                            }
                            className={`px-3 py-1.5 rounded-lg font-bold capitalize border cursor-pointer ${
                              active
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "bg-white border-slate-200 text-slate-700"
                            }`}
                          >
                            {m}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {step === 2 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2.5">
                    <label className="block font-bold text-slate-700">Apply Saved Template</label>
                    <select
                      onChange={(e) => {
                        const found = templates.find((t) => t.id === e.target.value);
                        if (found) setMessageText(found.content);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="">Pick saved template...</option>
                      {templates
                        .filter((t) => t.type === "whatsapp")
                        .map((t) => (
                          <option key={t.id} value={t.id}>{t.title}</option>
                        ))}
                    </select>
                    <textarea
                      rows={9}
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      className="w-full p-3 rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                  <div className="bg-[#efeae2] rounded-xl p-4 border border-slate-300 flex flex-col justify-end min-h-[240px]">
                    <div className="bg-[#dcf8c6] p-3 rounded-xl shadow-xs border border-[#c4e6a8]">
                      <div
                        dangerouslySetInnerHTML={{
                          __html: formatWhatsAppToHtml(
                            messageText
                              .replace(/\{\{businessName\}\}/g, "AdxVenture India Digital Media")
                              .replace(/\{\{city\}\}/g, "Mumbai")
                          ),
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <p className="font-bold text-emerald-900">Ready to Broadcast</p>
                  <p>Campaign: <strong>{campName || "Untitled Campaign"}</strong></p>
                  <p>Gateway: <strong>{provider}</strong></p>
                  <p>Modules: <strong>{selectedModules.join(", ")}</strong></p>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-between">
              <button
                type="button"
                onClick={() => (step === 1 ? setCreateModalOpen(false) : setStep(step - 1))}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                {step === 1 ? "Cancel" : "Back"}
              </button>
              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep(step + 1)}
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                >
                  Next Step &rarr;
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLaunchCampaign}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Send size={13} /> Launch Broadcast
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Campaign Recipients Detail Modal */}
      {detailCampaign && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailCampaign(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{detailCampaign.name}</h3>
              <button
                type="button"
                onClick={() => setDetailCampaign(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 max-h-[60vh] overflow-y-auto space-y-2 text-xs">
              {detailCampaign.recipients.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-slate-900">{r.businessName}</p>
                    <p className="text-slate-500">
                      {r.name} · {r.countryCode} {r.phone} · {r.city}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      r.status === "delivered"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Meta Cloud API Modal */}
      {cloudModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCloudModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-5 space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-slate-900">Meta Cloud API Configuration</h3>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone Number ID</label>
              <input
                type="text"
                value={metaPhoneId}
                onChange={(e) => setMetaPhoneId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Permanent Access Token</label>
              <input
                type="password"
                value={metaToken}
                onChange={(e) => setMetaToken(e.target.value)}
                placeholder="EAAG..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCloudModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setCloudConfigured(true);
                  setCloudModalOpen(false);
                  showToast("Saved Official Meta Cloud API configuration");
                }}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white font-bold cursor-pointer"
              >
                Save Credentials
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
