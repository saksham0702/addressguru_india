"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Plus, Pencil, Trash2 } from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { catalogService } from "@/services/catalog.service";
import { CategoryVisual } from "@/components/common/CategoryVisual";
import { SubCategory } from "@/types";
import { Modal } from "@/components/common/Modals";

export default function AdminCategorySubcategoriesPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const { categories } = useClassifieds();
  const { showToast } = useToast();

  const category = categories.find((c) => c.slug === slug);
  const [subs, setSubs] = useState<SubCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SubCategory | null>(null);
  const [subName, setSubName] = useState("");
  const [subSlug, setSubSlug] = useState("");
  const [subIconSvg, setSubIconSvg] = useState("");
  const [subIconUrl, setSubIconUrl] = useState("");

  const loadSubs = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const parentIdOrSlug = category?.id || slug;
      const list = await catalogService.getSubCategories(parentIdOrSlug);
      setSubs(
        Array.isArray(list)
          ? list.map((s: any) => ({
              ...s,
              id: String(s.id),
              categoryId: String(s.parentId ?? category?.id ?? slug),
            }))
          : []
      );
    } catch {
      setSubs(category?.subCategories || []);
    } finally {
      setLoading(false);
    }
  }, [slug, category?.id, category?.subCategories]);

  useEffect(() => {
    loadSubs();
  }, [loadSubs]);

  const openCreate = () => {
    setEditing(null);
    setSubName("");
    setSubSlug("");
    setSubIconSvg("");
    setSubIconUrl("");
    setModalOpen(true);
  };

  const openEdit = (sub: SubCategory) => {
    setEditing(sub);
    setSubName(sub.name);
    setSubSlug(sub.slug || "");
    setSubIconSvg(sub.iconSvg || "");
    setSubIconUrl(sub.image || sub.iconPng || "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: subName.trim(),
        slug:
          subSlug.trim() ||
          subName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, ""),
        iconSvg: subIconSvg.trim() || null,
        image: subIconUrl.trim() || null,
        iconPng: subIconUrl.trim() || null,
      };
      if (editing) {
        await catalogService.updateCategory(editing.id, payload);
        showToast(`Updated subcategory "${subName.trim()}"`);
      } else {
        if (!category?.id) {
          showToast("Parent category not loaded yet", "error");
          return;
        }
        await catalogService.createCategory({
          ...payload,
          slug: payload.slug,
          type: String(category.type || "BUSINESS").toUpperCase(),
          parentId: Number(category.id),
          iconSvg: payload.iconSvg,
          image: payload.image,
          iconPng: payload.iconPng,
        });
        showToast(`Created subcategory "${subName.trim()}"`);
      }
      setModalOpen(false);
      await loadSubs();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save subcategory", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (sub: SubCategory) => {
    try {
      await catalogService.deleteCategory(String(sub.id));
      setSubs((prev) => prev.filter((s) => s.id !== sub.id));
      showToast(`Removed subcategory "${sub.name}"`, "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to remove subcategory", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/categories"
            className="w-10 h-10 rounded-full bg-green-100 text-green-700 hover:bg-green-200 flex items-center justify-center"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="text-xl font-bold text-gray-900">
            <span className="text-blue-600 capitalize">{category?.name || slug}</span>{" "}
            Subcategories
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
        >
          <Plus size={15} /> Create Sub Category
        </button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold">
              <th className="py-3.5 px-5 w-14">#</th>
              <th className="py-3.5 px-5 w-20">Icon</th>
              <th className="py-3.5 px-5">Subcategory Name</th>
              <th className="py-3.5 px-5">Slug</th>
              <th className="py-3.5 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-gray-400">
                  Loading subcategories...
                </td>
              </tr>
            ) : subs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-gray-400">
                  No subcategories added under {category?.name || slug} yet.
                </td>
              </tr>
            ) : (
              subs.map((sub, i) => (
                <tr key={sub.id} className="hover:bg-gray-50">
                  <td className="py-3.5 px-5 font-mono text-gray-400">{i + 1}</td>
                  <td className="py-3.5 px-5">
                    <div
                      className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center bg-slate-50"
                      style={sub.color ? { backgroundColor: sub.color } : undefined}
                    >
                      <CategoryVisual
                        name={sub.name}
                        image={sub.image}
                        iconPng={sub.iconPng}
                        iconSvg={sub.iconSvg}
                        icon={sub.icon}
                        imgClassName="w-6 h-6 object-contain"
                        iconClassName="w-5 h-5 text-[#FF6E04]"
                      />
                    </div>
                  </td>
                  <td className="py-3.5 px-5 font-bold text-gray-900">{sub.name}</td>
                  <td className="py-3.5 px-5 font-mono text-blue-600">/{sub.slug}</td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(sub)}
                        className="p-1.5 rounded border border-gray-200 text-blue-600 hover:bg-blue-50 cursor-pointer"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(sub)}
                        className="p-1.5 rounded border border-gray-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Subcategory" : "Create Subcategory"}
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Subcategory Name *</label>
            <input
              type="text"
              required
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Slug (optional)</label>
            <input
              type="text"
              value={subSlug}
              onChange={(e) => setSubSlug(e.target.value)}
              placeholder="auto-generated from name"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Icon Image URL (optional)</label>
            <input
              type="text"
              value={subIconUrl}
              onChange={(e) => setSubIconUrl(e.target.value)}
              placeholder="https://... or /uploads/..."
              className="w-full px-3 py-2 rounded-lg border border-gray-300"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Inline SVG Code (optional)</label>
            <textarea
              rows={3}
              value={subIconSvg}
              onChange={(e) => setSubIconSvg(e.target.value)}
              placeholder="<svg ...>...</svg>"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 font-mono"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-gray-200 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-blue-600 disabled:opacity-60 text-white font-bold cursor-pointer"
            >
              {saving ? "Saving..." : "Save Subcategory"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
