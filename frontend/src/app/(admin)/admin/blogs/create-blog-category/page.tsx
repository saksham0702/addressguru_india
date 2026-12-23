"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";

export default function AdminCreateBlogCategoryPage() {
  const router = useRouter();
  const { setBlogCategories } = useAdminContext();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const clean = name.trim();
    setBlogCategories((prev) => [
      {
        id: `bc-${Date.now()}`,
        name: clean,
        slug: clean.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: description.trim(),
        blogCount: 0,
      },
      ...prev,
    ]);
    showToast(`Created blog category "${clean}"`);
    router.push("/admin/blogs/blog-categories");
  };

  return (
    <div className="max-w-xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 bg-slate-50 border-b border-gray-200 flex items-center gap-3">
        <Link
          href="/admin/blogs/blog-categories"
          className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100"
        >
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="text-base font-bold text-gray-900">Create Blog Category</h1>
          <p className="text-xs text-gray-500">Add a new blog topic hub for India articles</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
        <div>
          <label className="block font-bold text-gray-700 mb-1">Category Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Startup & MSME Funding"
            className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
          />
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-1">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary for category archive header..."
            className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Link
            href="/admin/blogs/blog-categories"
            className="px-4 py-2 rounded-xl border border-gray-200 font-semibold text-gray-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold cursor-pointer"
          >
            <Plus size={14} /> Save Category
          </button>
        </div>
      </form>
    </div>
  );
}
