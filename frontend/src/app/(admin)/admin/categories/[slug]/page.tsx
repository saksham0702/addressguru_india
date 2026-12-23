"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Plus, Pencil, Trash2 } from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";
import { useToast } from "@/providers/ToastProvider";
import { SubCategory } from "@/types";
import { Modal } from "@/components/common/Modals";

export default function AdminCategorySubcategoriesPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const { categories } = useClassifieds();
  const { showToast } = useToast();

  const category = categories.find((c) => c.slug === slug) || categories[0];
  const [subs, setSubs] = useState<SubCategory[]>(category?.subCategories || []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SubCategory | null>(null);
  const [subName, setSubName] = useState("");

  const openCreate = () => {
    setEditing(null);
    setSubName("");
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) return;
    if (editing) {
      setSubs((prev) =>
        prev.map((s) =>
          s.id === editing.id
            ? {
                ...s,
                name: subName.trim(),
                slug: subName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
              }
            : s
        )
      );
      showToast(`Updated subcategory "${subName.trim()}"`);
    } else {
      const next: SubCategory = {
        id: `sub-${Date.now()}`,
        name: subName.trim(),
        slug: subName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        categoryId: category?.id || slug,
        count: 0,
      };
      setSubs((prev) => [...prev, next]);
      showToast(`Created subcategory "${next.name}"`);
    }
    setModalOpen(false);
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
              <th className="py-3.5 px-5">Subcategory Name</th>
              <th className="py-3.5 px-5">Slug</th>
              <th className="py-3.5 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {subs.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-12 text-center text-gray-400">
                  No subcategories added under {category?.name || slug} yet.
                </td>
              </tr>
            ) : (
              subs.map((sub, i) => (
                <tr key={sub.id} className="hover:bg-gray-50">
                  <td className="py-3.5 px-5 font-mono text-gray-400">{i + 1}</td>
                  <td className="py-3.5 px-5 font-bold text-gray-900">{sub.name}</td>
                  <td className="py-3.5 px-5 font-mono text-blue-600">/{sub.slug}</td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(sub);
                          setSubName(sub.name);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded border border-gray-200 text-blue-600 hover:bg-blue-50 cursor-pointer"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSubs((prev) => prev.filter((s) => s.id !== sub.id));
                          showToast(`Removed subcategory "${sub.name}"`, "info");
                        }}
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
              className="px-5 py-2 rounded-lg bg-blue-600 text-white font-bold cursor-pointer"
            >
              Save Subcategory
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
