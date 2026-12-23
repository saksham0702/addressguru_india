"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Save, Send } from "lucide-react";
import { catalogService } from "@/services/catalog.service";
import { BlogFaqBuilder, normalizeBlogFaqs } from "@/components/common/BlogFaqBuilder";
import type { BlogFaqItem } from "@/types";

interface BlogFormClientProps {
  blogId?: string;
}

export function BlogFormClient({ blogId }: BlogFormClientProps) {
  const router = useRouter();
  const isEdit = Boolean(blogId);

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [categories, setCategories] = useState<Array<{ id: number | string; name: string; slug: string }>>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [tags, setTags] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [faqs, setFaqs] = useState<BlogFaqItem[]>([]);

  useEffect(() => {
    catalogService
      .getBlogCategories()
      .then((list) => setCategories(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!blogId) return;
    setLoading(true);
    catalogService
      .getBlogBySlug(blogId)
      .then((blog: any) => {
        if (!blog) {
          setError("Blog not found");
          return;
        }
        setTitle(blog.title || "");
        setSlug(blog.slug || "");
        setCategoryId(String(blog.categoryId || blog.category?.id || ""));
        setExcerpt(blog.excerpt || "");
        setContent(blog.content || "");
        setCoverImage(blog.coverImage || "");
        setTags(Array.isArray(blog.tags) ? blog.tags.join(", ") : "");
        setStatus(blog.status === "published" ? "published" : "draft");
        setSeoTitle(blog.seo?.title || "");
        setSeoDescription(blog.seo?.description || "");
        setSeoKeywords(
          Array.isArray(blog.seo?.keywords) ? blog.seo.keywords.join(", ") : ""
        );
        setFaqs(normalizeBlogFaqs(blog.faqs));
      })
      .catch((err) => setError(err?.message || "Failed to load blog"))
      .finally(() => setLoading(false));
  }, [blogId]);

  const handleSubmit = async (e: React.FormEvent, overrideStatus?: "draft" | "published") => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!title.trim() || title.trim().length < 3) {
      setError("Title must be at least 3 characters.");
      return;
    }
    if (!content.trim()) {
      setError("Content is required.");
      return;
    }

    const cleanFaqs = faqs
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
      .filter((f) => f.question && f.answer);

    const payload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      categoryId: categoryId ? Number(categoryId) : undefined,
      excerpt: excerpt.trim() || undefined,
      content,
      coverImage: coverImage.trim() || undefined,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      status: overrideStatus || status,
      seoTitle: seoTitle.trim() || undefined,
      seoDescription: seoDescription.trim() || undefined,
      seoKeywords: seoKeywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      faqs: cleanFaqs,
    };

    setSubmitting(true);
    try {
      if (isEdit && blogId) {
        await catalogService.updateBlog(blogId, payload);
        setSuccess("Blog updated successfully!");
      } else {
        await catalogService.createBlog(payload);
        setSuccess("Blog created successfully!");
      }
      setTimeout(() => router.push("/dashboard/blogs"), 800);
    } catch (err: any) {
      setError(err?.message || "Failed to save blog");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-sm text-gray-500">
        <Loader2 className="w-5 h-5 animate-spin text-[#FF6E04]" />
        <span>Loading blog...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/blogs"
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {isEdit ? "Edit Blog Post" : "Create New Blog Post"}
            </h1>
            <p className="text-xs text-gray-500">
              Write your article, configure SEO metadata, and optionally add FAQs for FAQPage schema.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={(e) => handleSubmit(e, "draft")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={(e) => handleSubmit(e, "published")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#FF6E04] hover:bg-orange-600 text-white disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{isEdit ? "Update & Publish" : "Publish Blog"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs md:text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs md:text-sm text-emerald-700">
          {success}
        </div>
      )}

      <form onSubmit={(e) => handleSubmit(e)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wide">
              Article Details
            </h2>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Title <span className="text-[#FF6E04]">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter blog title..."
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Custom Slug (Optional)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated-from-title"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Excerpt
              </label>
              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Short summary for blog cards..."
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Content <span className="text-[#FF6E04]">*</span>
              </label>
              <textarea
                rows={12}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your blog content (HTML or plain text)..."
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04]"
              />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wide">
              SEO Metadata
            </h2>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                SEO Title
              </label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Meta title..."
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                SEO Description (max 160 chars)
              </label>
              <textarea
                rows={2}
                maxLength={160}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Meta description..."
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                SEO Keywords (comma separated)
              </label>
              <input
                type="text"
                value={seoKeywords}
                onChange={(e) => setSeoKeywords(e.target.value)}
                placeholder="local business, india directory, tips"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04]"
              />
            </div>
          </div>

          <BlogFaqBuilder faqs={faqs} onChange={setFaqs} />
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wide">
              Publish Settings
            </h2>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#FF6E04]"
              >
                <option value="">Select category...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="guide, business, delhi"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Cover Image URL
              </label>
              <input
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="https://... or /uploads/..."
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6E04]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "draft" | "published")}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#FF6E04]"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
