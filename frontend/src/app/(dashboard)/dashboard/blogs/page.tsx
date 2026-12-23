"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, ExternalLink, FileText, Loader2 } from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { fmtDate } from "@/utils/formatters";

export default function DashboardBlogsPage() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBlogs = async () => {
    setLoading(true);
    try {
      const list = await catalogService.getMyBlogs();
      setBlogs(Array.isArray(list) ? list : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBlogs();
  }, []);

  const handleDelete = async (id: string | number) => {
    await catalogService.deleteBlog(id);
    setBlogs((prev) => prev.filter((b) => String(b.id) !== String(id)));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#FF6E04]" />
            <span>My Blogs</span>
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Create and manage your articles and optional FAQ sections.
          </p>
        </div>

        <Link
          href="/dashboard/blogs/create"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#FF6E04] hover:bg-orange-600 text-white transition"
        >
          <Plus className="w-4 h-4" />
          <span>Create Blog</span>
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#FF6E04]" />
            <span>Loading blogs...</span>
          </div>
        ) : blogs.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="text-sm text-gray-500">You haven&apos;t created any blogs yet.</p>
            <Link
              href="/dashboard/blogs/create"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#FF6E04] text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Write Your First Blog</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs md:text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                <tr>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">FAQs</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {blogs.map((blog) => {
                  const faqCount = Array.isArray(blog.faqs) ? blog.faqs.length : 0;
                  return (
                    <tr key={blog.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-semibold text-gray-900">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate max-w-[260px]">{blog.title}</span>
                          {blog.slug && (
                            <Link
                              href={`/blogs/${blog.slug}`}
                              target="_blank"
                              className="text-[#FF6E04] hover:text-orange-600"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {blog.category?.name || blog.category || "—"}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-xs font-medium">
                          {faqCount} FAQ{faqCount === 1 ? "" : "s"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            blog.status === "published"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {blog.status || "draft"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-500">
                        {blog.publishedAt || blog.createdAt
                          ? fmtDate(blog.publishedAt || blog.createdAt)
                          : "—"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/dashboard/blogs/update/${blog.id}`}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                            title="Edit blog"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(blog.id)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                            title="Delete blog"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
