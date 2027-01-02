"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Mail, PhoneCall, Eye, Trash2, Save } from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { ContactInquiry } from "@/types";
import { useToast } from "@/providers/ToastProvider";
import { fmtDate } from "@/utils/formatters";
import { ConfirmModal, Modal } from "@/components/common/Modals";
import { AdminPaginationBar } from "@/components/admin/AdminTablePrimitives";

export default function AdminContactsPage() {
  const { showToast } = useToast();
  const [contacts, setContacts] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [selected, setSelected] = useState<ContactInquiry | null>(null);
  const [adminNoteDraft, setAdminNoteDraft] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ContactInquiry | null>(null);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    try {
      const list = await catalogService.getContacts();
      setContacts(Array.isArray(list) ? list : []);
    } catch {
      setContacts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const filtered = contacts.filter((c) => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.message.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedContacts = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  const updateTicketStatus = async (id: string, status: ContactInquiry["status"]) => {
    try {
      await catalogService.updateContact(id, { status });
      setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      showToast(`Ticket status changed to "${status}"`);
    } catch (e: any) {
      showToast(e?.message || "Failed to update status", "error");
    }
  };

  const openDetails = (item: ContactInquiry) => {
    setSelected(item);
    setAdminNoteDraft(item.adminNote || "");
  };

  const saveAdminNote = async () => {
    if (!selected) return;
    try {
      await catalogService.updateContact(selected.id, { adminNote: adminNoteDraft });
      setContacts((prev) =>
        prev.map((c) => (c.id === selected.id ? { ...c, adminNote: adminNoteDraft } : c))
      );
      showToast("Internal admin note saved");
      setSelected(null);
    } catch (e: any) {
      showToast(e?.message || "Failed to save note", "error");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await catalogService.deleteContact(deleteTarget.id);
      setContacts((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      showToast("Contact ticket deleted");
      setDeleteTarget(null);
    } catch (e: any) {
      showToast(e?.message || "Failed to delete ticket", "error");
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Contact Us Support Messages ({filtered.length})
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Direct helpdesk messages submitted from the India Contact Us page
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {["all", "open", "replied", "closed", "resolved"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                statusFilter === st
                  ? "bg-orange-500 border-orange-500 text-white"
                  : "bg-gray-50 border-gray-200 text-gray-600"
              }`}
            >
              {st}
            </button>
          ))}
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search sender, subject..."
            className="px-3 py-1.5 rounded-lg border border-gray-300 bg-gray-50 focus:outline-none focus:border-orange-500 w-52"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[820px]">
          <thead>
            <tr className="bg-slate-50 border-b border-gray-200 text-slate-700 font-bold">
              <th className="py-3 px-4">Received</th>
              <th className="py-3 px-4">Contact</th>
              <th className="py-3 px-4">Subject</th>
              <th className="py-3 px-4">Message Preview</th>
              <th className="py-3 px-4">Inline Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="py-10 text-center text-gray-400">Loading messages...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="py-10 text-center text-gray-400">No contact inquiries yet.</td></tr>
            ) : (
              paginatedContacts.map((item) => (
                <tr key={item.id} className="hover:bg-orange-50/25">
                  <td className="py-3.5 px-4 text-gray-500 whitespace-nowrap">{fmtDate(item.createdAt)}</td>
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-gray-900">{item.name}</p>
                    <p className="text-[11px] text-gray-500 flex items-center gap-1"><Mail className="w-3 h-3" /> {item.email}</p>
                    <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1"><PhoneCall className="w-3 h-3" /> {item.countryCode} {item.mobileNumber}</p>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-gray-800">{item.subject}</td>
                  <td className="py-3.5 px-4 max-w-xs text-gray-600">
                    <p className="line-clamp-2">{item.message}</p>
                    {item.adminNote && <p className="text-[10px] text-orange-700 mt-1 font-semibold">Note: {item.adminNote}</p>}
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={item.status}
                      onChange={(e) => updateTicketStatus(item.id, e.target.value as ContactInquiry["status"])}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold uppercase cursor-pointer focus:outline-none ${
                        item.status === "resolved" || item.status === "closed"
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : item.status === "replied"
                            ? "bg-blue-50 border-blue-200 text-blue-700"
                            : "bg-amber-50 border-amber-200 text-amber-800"
                      }`}
                    >
                      <option value="open">Open</option>
                      <option value="replied">Replied</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => openDetails(item)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 font-semibold cursor-pointer">
                        <Eye className="w-3 h-3" /> Details
                      </button>
                      <button type="button" onClick={() => setDeleteTarget(item)} className="p-1.5 rounded border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer" title="Delete Ticket">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-5 py-3 border-t border-gray-200 bg-slate-50/70">
        <AdminPaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          entriesPerPage={perPage}
          itemLabel="messages"
          entriesOptions={[25, 50, 100]}
          onEntriesPerPageChange={(n) => {
            setPerPage(n);
            setPage(1);
          }}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      {selected && (
        <Modal isOpen={!!selected} onClose={() => setSelected(null)} title={`Message from ${selected.name}`}>
          <div className="space-y-3 text-xs">
            <p className="font-bold text-gray-800">{selected.subject}</p>
            <p className="text-gray-600 bg-gray-50 p-3 rounded-lg border whitespace-pre-wrap">{selected.message}</p>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Admin Note</label>
              <textarea
                rows={3}
                value={adminNoteDraft}
                onChange={(e) => setAdminNoteDraft(e.target.value)}
                className="w-full p-2 border rounded-lg focus:outline-none focus:border-orange-500"
              />
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={saveAdminNote} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF6E04] text-white font-bold cursor-pointer">
                <Save className="w-3.5 h-3.5" /> Save Note
              </button>
            </div>
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          isOpen={!!deleteTarget}
          title="Delete Contact Inquiry"
          message={`Delete message from "${deleteTarget.name}"?`}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
