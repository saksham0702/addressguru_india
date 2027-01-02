"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, CheckCircle2, XCircle, ExternalLink } from "lucide-react";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";
import { BlogPost, ListingStatus } from "@/types";
import { fmtDate } from "@/utils/formatters";
import { ConfirmModal } from "@/components/common/Modals";
import { AdminPaginationBar } from "@/components/admin/AdminTablePrimitives";

export default function AdminBlogsListPage() {
  const { blogs, setBlogs } = useAdminContext();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [approveTarget, setApproveTarget] = useState<BlogPost | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);

  const visible = blogs.filter((b) => {
    const st = b.status || "approved";
    if (statusFilter !== "all" && st !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        b.title.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(visible.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedBlogs = visible.slice((safePage - 1) * perPage, safePage * perPage);

  const setStatus = (id: string, status: ListingStatus) => {
    setBlogs((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    showToast(`Blog post marked ${status}`);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">
            Blog Posts Management ({visible.length})
          </h1>
          <p className="text-xs text-slate-500">
            Moderate editorial guides, approve author posts &amp; manage blog SEO metadata
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search blogs..."
            className="px-3 py-1.5 rounded-lg border border-gray-300 bg-gray-50 w-52"
          />
          <Link
            href="/admin/blogs/blog-categories"
            className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 font-bold text-gray-700"
          >
            Blog Categories
          </Link>
          <Link
            href="/admin/blogs/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-bold"
          >
            <Plus size={14} /> Create Blog
          </Link>
        </div>
      </div>

      <div className="px-5 py-2.5 bg-slate-50 border-b border-gray-200 flex gap-1.5 text-xs">
        {["all", "approved", "pending", "rejected"].map((st) => (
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
                : "bg-white border-gray-200 text-gray-600"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[820px]">
          <thead>
            <tr className="bg-slate-50 border-b border-gray-200 text-slate-700 font-bold">
              <th className="py-3 px-4">Cover &amp; Title</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Author &amp; Read Time</th>
              <th className="py-3 px-4">Published</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {paginatedBlogs.map((blog) => {
              const st = blog.status || "approved";
              return (
                <tr key={blog.id} className="hover:bg-orange-50/20">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={blog.coverImage}
                        alt={blog.title}
                        className="w-16 h-11 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                      <div className="max-w-xs">
                        <Link
                          href={`/blogs/${blog.slug}`}
                          target="_blank"
                          className="font-bold text-slate-900 hover:text-orange-600 inline-flex items-center gap-1"
                        >
                          <span className="line-clamp-1">{blog.title}</span>
                          <ExternalLink size={11} className="shrink-0" />
                        </Link>
                        <p className="text-[11px] text-gray-500 line-clamp-1">{blog.excerpt}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 font-bold text-[10px]">
                      {blog.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-gray-800">{blog.author}</p>
                    <p className="text-[11px] text-gray-400">{blog.readTime}</p>
                  </td>
                  <td className="py-3.5 px-4 text-gray-500 whitespace-nowrap">
                    {fmtDate(blog.publishedAt)}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        st === "approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : st === "rejected"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {st}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex justify-end gap-1.5">
                      {st !== "approved" && (
                        <button
                          type="button"
                          onClick={() => setApproveTarget(blog)}
                          className="p-1.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          title="Approve Blog"
                        >
                          <CheckCircle2 size={14} />
                        </button>
                      )}
                      {st !== "rejected" && (
                        <button
                          type="button"
                          onClick={() => setStatus(blog.id, "rejected")}
                          className="p-1.5 rounded border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                          title="Reject Blog"
                        >
                          <XCircle size={14} />
                        </button>
                      )}
                      <Link
                        href={`/admin/blogs/update/${blog.id}`}
                        className="p-1.5 rounded border border-gray-200 text-blue-600 hover:bg-blue-50"
                        title="Edit Blog"
                      >
                        <Pencil size={14} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(blog)}
                        className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Delete Blog"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="px-5 py-3 border-t border-gray-200 bg-slate-50/70">
        <AdminPaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={visible.length}
          entriesPerPage={perPage}
          itemLabel="blogs"
          entriesOptions={[25, 50, 100]}
          onEntriesPerPageChange={(n) => {
            setPerPage(n);
            setPage(1);
          }}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      {/* Exact AE ApproveModal */}
      <ConfirmModal
        isOpen={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title="Approve Blog Post?"
        message={`Approve and publish "${approveTarget?.title}" live on AddressGuru India?`}
        confirmText="Approve & Publish"
        onConfirm={() => {
          if (!approveTarget) return;
          setStatus(approveTarget.id, "approved");
          setApproveTarget(null);
        }}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Blog?"
        message={`Permanently delete "${deleteTarget?.title}"?`}
        confirmText="Delete Blog"
        danger
        onConfirm={() => {
          if (!deleteTarget) return;
          setBlogs((prev) => prev.filter((b) => b.id !== deleteTarget.id));
          showToast(`Deleted "${deleteTarget.title}"`, "info");
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
