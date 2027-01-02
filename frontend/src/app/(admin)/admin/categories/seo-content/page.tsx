"use client";

import React, { useState } from "react";
import { Plus, Trash2, Edit3, Search, FileText, MapPin, Tag } from "lucide-react";
import { CategorySeoEntry, FAQItem } from "@/types";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { Modal } from "@/components/common/Modals";
import { fmtDate } from "@/utils/formatters";
import { apiClient } from "@/lib/http/apiClient";
import { AdminPaginationBar } from "@/components/admin/AdminTablePrimitives";

export default function AdminCategorySeoContentPage() {
  const { seoEntries, setSeoEntries } = useAdminContext();
  const { categories, cities } = useClassifieds();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategorySeoEntry | null>(null);

  const [categoryId, setCategoryId] = useState("");
  const [cityId, setCityId] = useState("");
  const [heading, setHeading] = useState("");
  const [contentHtml, setContentHtml] = useState("");
  const [faqs, setFaqs] = useState<FAQItem[]>([]);

  const visible = seoEntries.filter((e) =>
    `${e.categoryName} ${e.cityName} ${e.heading}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );
  const totalPages = Math.max(1, Math.ceil(visible.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedSeo = visible.slice((safePage - 1) * perPage, safePage * perPage);

  const openCreate = () => {
    setEditing(null);
    setCategoryId(categories[0]?.id || "");
    setCityId(cities[0]?.id || "");
    setHeading("");
    setContentHtml("<p>Discover top verified Indian businesses with customer reviews...</p>");
    setFaqs([{ question: "", answer: "" }]);
    setModalOpen(true);
  };

  const openEdit = (entry: CategorySeoEntry) => {
    setEditing(entry);
    setCategoryId(entry.categoryId);
    setCityId(entry.cityId);
    setHeading(entry.heading);
    setContentHtml(entry.contentHtml);
    setFaqs(entry.faqs.length ? entry.faqs : [{ question: "", answer: "" }]);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === categoryId) || categories[0];
    const city = cities.find((c) => c.id === cityId) || cities[0];
    if (!cat || !city) {
      showToast("Please select a valid category and city", "error");
      return;
    }
    const cleanFaqs = faqs.filter((f) => f.question.trim() && f.answer.trim());
    const finalHeading = heading.trim() || `${cat.name} in ${city.name}`;

    try {
      if (editing) {
        const updated = await apiClient.put<any>(`/seo-content/${editing.id}`, {
          categoryId: Number(cat.id),
          cityId: Number(city.id),
          heading: finalHeading,
          contentHtml,
          faqs: cleanFaqs,
        });
        setSeoEntries((prev) =>
          prev.map((item) =>
            item.id === editing.id
              ? {
                  ...item,
                  categoryId: String(updated?.categoryId ?? cat.id),
                  categoryName: updated?.category?.name || cat.name,
                  cityId: String(updated?.cityId ?? city.id),
                  cityName: updated?.city?.name || city.name,
                  heading: updated?.heading || finalHeading,
                  contentHtml: updated?.contentHtml ?? contentHtml,
                  faqs: Array.isArray(updated?.faqs) ? updated.faqs : cleanFaqs,
                  updatedAt: updated?.updatedAt || new Date().toISOString(),
                }
              : item
          )
        );
        showToast(`Updated SEO content for ${cat.name} — ${city.name}`);
      } else {
        const created = await apiClient.post<any>("/seo-content", {
          categoryId: Number(cat.id),
          cityId: Number(city.id),
          heading: finalHeading,
          contentHtml,
          faqs: cleanFaqs,
        });
        const next: CategorySeoEntry = {
          id: String(created?.id ?? `seo-${Date.now()}`),
          categoryId: String(created?.categoryId ?? cat.id),
          categoryName: created?.category?.name || cat.name,
          cityId: String(created?.cityId ?? city.id),
          cityName: created?.city?.name || city.name,
          heading: created?.heading || finalHeading,
          contentHtml: created?.contentHtml ?? contentHtml,
          faqs: Array.isArray(created?.faqs) ? created.faqs : cleanFaqs,
          updatedAt: created?.updatedAt || new Date().toISOString(),
        };
        setSeoEntries((prev) => {
          const existsIdx = prev.findIndex((p) => p.id === next.id);
          if (existsIdx !== -1) {
            return prev.map((p) => (p.id === next.id ? next : p));
          }
          return [next, ...prev];
        });
        showToast(`Published SEO entry for ${cat.name} in ${city.name}`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save SEO content", "error");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header matching AE SeoEditor */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-extrabold text-gray-900">
            City + Category SEO Content ({visible.length})
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Create rich SEO intro blocks &amp; structured FAQ schemas for /{`{category}/{city}`} pages
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search category or city..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:border-orange-500 w-56"
            />
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={15} /> Add SEO Entry
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      {visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center mx-auto">
            <FileText size={24} className="text-orange-500" />
          </div>
          <p className="text-sm font-bold text-gray-900">No SEO entries matching search</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginatedSeo.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col justify-between gap-3 hover:shadow-md transition"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 bg-orange-50 border border-orange-200 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-orange-600">
                      <Tag size={11} /> {item.categoryName}
                    </span>
                    <p className="flex items-center gap-1 text-xs text-gray-500">
                      <MapPin size={11} /> {item.cityName}
                    </p>
                  </div>

                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer"
                    >
                      <Edit3 size={14} className="text-gray-600" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiClient.delete(`/seo-content/${item.id}`);
                          setSeoEntries((prev) => prev.filter((x) => x.id !== item.id));
                          showToast("Deleted SEO entry", "info");
                        } catch (err) {
                          showToast(err instanceof Error ? err.message : "Failed to delete SEO entry", "error");
                        }
                      }}
                      className="p-1.5 rounded-lg border border-red-100 bg-rose-50 hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 size={14} className="text-red-500" />
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-gray-900">{item.heading}</h3>
                <p className="text-[11px] text-gray-500">{item.faqs.length} FAQ items attached</p>
              </div>

              <div className="border-t border-gray-100 pt-2 flex justify-between items-center text-[11px] text-gray-400">
                <span>Updated {fmtDate(item.updatedAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 px-4 py-3">
        <AdminPaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={visible.length}
          entriesPerPage={perPage}
          itemLabel="SEO entries"
          entriesOptions={[25, 50, 100]}
          onEntriesPerPageChange={(n) => {
            setPerPage(n);
            setPage(1);
          }}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      {/* SEO Entry Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit SEO — ${editing.categoryName}` : "Create Category + City SEO Content"}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white font-semibold"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">City *</label>
              <select
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white font-semibold"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">SEO Heading (H1 / H2)</label>
            <input
              type="text"
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="e.g. Best Restaurants in Mumbai"
              className="w-full px-3 py-2 rounded-lg border border-gray-300"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Rich HTML Description</label>
            <RichTextEditor value={contentHtml} onChange={setContentHtml} minHeight={200} />
          </div>

          {/* FAQ Builder */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="font-bold text-gray-700">Structured FAQs ({faqs.length})</label>
              <button
                type="button"
                onClick={() => setFaqs([...faqs, { question: "", answer: "" }])}
                className="px-2.5 py-1 rounded bg-orange-50 border border-orange-200 text-orange-700 font-bold cursor-pointer"
              >
                + Add FAQ
              </button>
            </div>
            {faqs.map((faq, idx) => (
              <div key={idx} className="p-3 rounded-xl border border-gray-200 space-y-2 bg-gray-50">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-gray-500">FAQ #{idx + 1}</span>
                  {faqs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setFaqs(faqs.filter((_, i) => i !== idx))}
                      className="text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => {
                    const next = [...faqs];
                    next[idx].question = e.target.value;
                    setFaqs(next);
                  }}
                  placeholder="Question"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white"
                />
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...faqs];
                    next[idx].answer = e.target.value;
                    setFaqs(next);
                  }}
                  placeholder="Answer"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-gray-200 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-orange-500 text-white font-bold cursor-pointer"
            >
              Save SEO Entry
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
