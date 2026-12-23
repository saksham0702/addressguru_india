"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Pencil, Trash2, ArrowLeft, Plus } from "lucide-react";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";
import { BlogCategoryItem } from "@/types";
import { ConfirmModal, Modal } from "@/components/common/Modals";

export default function AdminBlogCategoriesPage() {
  const { blogCategories, setBlogCategories } = useAdminContext();
  const { showToast } = useToast();

  const [editTarget, setEditTarget] = useState<BlogCategoryItem | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [descInput, setDescInput] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<BlogCategoryItem | null>(null);

  const openEdit = (cat: BlogCategoryItem) => {
    setEditTarget(cat);
    setNameInput(cat.name);
    setDescInput(cat.description);
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !nameInput.trim()) return;
    setBlogCategories((prev) =>
      prev.map((c) =>
        c.id === editTarget.id
          ? {
              ...c,
              name: nameInput.trim(),
              slug: nameInput.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
              description: descInput.trim(),
            }
          : c
      )
    );
    showToast(`Updated blog category "${nameInput.trim()}"`);
    setEditTarget(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/blogs/list"
            className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-lg font-extrabold text-gray-900">
              Blog Categories ({blogCategories.length})
            </h1>
            <p className="text-xs text-gray-500">
              Organize editorial topics for AddressGuru India Blog
            </p>
          </div>
        </div>

        <Link
          href="/admin/blogs/create-blog-category"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold"
        >
          <Plus size={14} /> Create Blog Category
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-gray-200 text-slate-600 font-bold">
              <th className="py-3 px-5 w-12">#</th>
              <th className="py-3 px-5">Category Name</th>
              <th className="py-3 px-5">Slug</th>
              <th className="py-3 px-5">Description</th>
              <th className="py-3 px-5">Posts</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {blogCategories.map((cat, idx) => (
              <tr key={cat.id} className="hover:bg-orange-50/25">
                <td className="py-3.5 px-5 font-mono text-gray-400">{idx + 1}</td>
                <td className="py-3.5 px-5 font-bold text-gray-900">{cat.name}</td>
                <td className="py-3.5 px-5 font-mono text-blue-600">/blogs/category/{cat.slug}</td>
                <td className="py-3.5 px-5 text-gray-600 max-w-sm">{cat.description}</td>
                <td className="py-3.5 px-5 font-bold">{cat.blogCount}</td>
                <td className="py-3.5 px-5 text-right">
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="p-1.5 rounded border border-gray-200 text-blue-600 hover:bg-blue-50 cursor-pointer"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cat)}
                      className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit Blog Category — ${editTarget?.name || ""}`}
      >
        <form onSubmit={handleUpdate} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Category Name *</label>
            <input
              type="text"
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 rounded-lg border border-gray-200 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-orange-500 text-white font-bold cursor-pointer"
            >
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Blog Category?"
        message={`Remove "${deleteTarget?.name}"?`}
        confirmText="Delete"
        danger
        onConfirm={() => {
          if (!deleteTarget) return;
          setBlogCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
          showToast(`Removed category "${deleteTarget.name}"`, "info");
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
