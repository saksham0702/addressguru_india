"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Image as ImageIcon, Plus, X, Save } from "lucide-react";
import { BlogFaqItem, BlogPost } from "@/types";
import { useAdminContext } from "@/components/admin/AdminContext";
import { useToast } from "@/providers/ToastProvider";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { catalogService } from "@/services/catalog.service";
import { BlogFaqBuilder, normalizeBlogFaqs } from "@/components/common/BlogFaqBuilder";

export function AdminBlogForm({ initialBlog }: { initialBlog?: BlogPost | null }) {
  const router = useRouter();
  const { blogCategories, setBlogs } = useAdminContext();
  const { showToast } = useToast();
  const isEdit = Boolean(initialBlog);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState(blogCategories[0]?.name || "Digital Marketing");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("<p>Write your article body here...</p>");
  const [coverImage, setCoverImage] = useState(
    "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80"
  );
  const [author, setAuthor] = useState("AdxVenture Editorial Team");
  const [readTime, setReadTime] = useState("4 min read");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>(["India Business", "SEO"]);
  const [faqs, setFaqs] = useState<BlogFaqItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialBlog) {
      setTitle(initialBlog.title);
      setSlug(initialBlog.slug);
      setCategory(initialBlog.category);
      setExcerpt(initialBlog.excerpt);
      setContent(initialBlog.content);
      setCoverImage(initialBlog.coverImage);
      setAuthor(initialBlog.author);
      setReadTime(initialBlog.readTime);
      setTags(initialBlog.tags || []);
      setFaqs(normalizeBlogFaqs(initialBlog.faqs));
    }
  }, [initialBlog]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEdit) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
  };

  const addTag = () => {
    const clean = tagInput.trim();
    if (!clean || tags.includes(clean)) return;
    setTags([...tags, clean]);
    setTagInput("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const catObj = blogCategories.find((c) => c.name === category);
    const catSlug =
      catObj?.slug || category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const cleanFaqs = faqs
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
      .filter((f) => f.question && f.answer);

    setSubmitting(true);
    try {
      if (isEdit && initialBlog) {
        const updated = await catalogService.updateBlog(initialBlog.id, {
          title: title.trim(),
          slug: slug.trim() || initialBlog.slug,
          category,
          categorySlug: catSlug,
          excerpt: excerpt.trim(),
          content,
          coverImage: coverImage.trim(),
          author: author.trim(),
          readTime: readTime.trim(),
          tags,
          faqs: cleanFaqs,
          status: "published",
        });
        setBlogs((prev) =>
          prev.map((b) =>
            b.id === initialBlog.id ? { ...b, ...updated, faqs: cleanFaqs } : b
          )
        );
        showToast(`Updated blog "${title.trim()}"`);
      } else {
        const created = await catalogService.createBlog({
          title: title.trim(),
          slug: slug.trim() || `post-${Date.now()}`,
          category,
          categorySlug: catSlug,
          excerpt: excerpt.trim() || title.trim(),
          content,
          coverImage: coverImage.trim(),
          author: author.trim(),
          readTime: readTime.trim(),
          tags,
          faqs: cleanFaqs,
          status: "published",
        });
        setBlogs((prev) => [created, ...prev]);
        showToast(`Published article "${created.title}"`);
      }
      router.push("/admin/blogs/list");
    } catch (err: any) {
      showToast(err?.message || "Failed to save blog", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 bg-slate-50 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/blogs/list"
            className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-base font-bold text-gray-900">
              {isEdit ? `Edit Blog — ${initialBlog?.title}` : "Create New Blog Post"}
            </h1>
            <p className="text-xs text-gray-500">
              Publish rich SEO editorial content for AddressGuru India Blogs
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left 2 cols */}
          <div className="lg:col-span-2 space-y-4">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Blog Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Top 10 Coworking Spaces in Bengaluru for Startups"
                className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">URL Slug</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Blog Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white font-semibold"
                >
                  {blogCategories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Short Excerpt</label>
              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Concise summary for cards and meta description..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Article Body Content</label>
              <RichTextEditor value={content} onChange={setContent} minHeight={260} />
            </div>

            <BlogFaqBuilder faqs={faqs} onChange={setFaqs} />
          </div>

          {/* Right sidebar fields */}
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-gray-200 bg-slate-50/70 space-y-3">
              <label className="font-bold text-gray-700 flex items-center gap-1.5">
                <ImageIcon size={14} /> Cover Image URL
              </label>
              {coverImage && (
                <img
                  src={coverImage}
                  alt="Cover preview"
                  className="w-full h-36 object-cover rounded-lg border border-gray-200 bg-white"
                />
              )}
              <input
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white"
              />
            </div>

            <div className="p-4 rounded-xl border border-gray-200 bg-slate-50/70 space-y-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Author</label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Estimated Read Time</label>
                <input
                  type="text"
                  value={readTime}
                  onChange={(e) => setReadTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Tags</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                    placeholder="Add tag..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-white font-bold cursor-pointer"
                  >
                    <Plus size={13} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-orange-800 font-semibold"
                    >
                      {t}
                      <button
                        type="button"
                        onClick={() => setTags(tags.filter((x) => x !== t))}
                        className="cursor-pointer hover:text-red-600"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-4 border-t border-gray-100">
          <Link
            href="/admin/blogs/list"
            className="px-4 py-2 rounded-xl border border-gray-300 font-semibold text-gray-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-6 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold disabled:opacity-50 cursor-pointer"
          >
            <Save size={14} /> {submitting ? "Saving..." : isEdit ? "Update Blog" : "Publish Blog"}
          </button>
        </div>
      </form>
    </div>
  );
}
