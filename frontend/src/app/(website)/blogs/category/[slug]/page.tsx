"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { MOCK_BLOGS } from "@/data/mock";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { Clock, ArrowRight } from "lucide-react";
import { fmtDate } from "@/utils/formatters";

export default function BlogCategoryPage() {
  const params = useParams();
  const rawSlug = decodeURIComponent(String(params?.slug || "all"));
  const categorySlug = rawSlug.toLowerCase();

  const allCategories = Array.from(
    new Map(MOCK_BLOGS.map((b) => [b.categorySlug, b.category])).entries()
  );

  const posts =
    categorySlug === "all"
      ? MOCK_BLOGS
      : MOCK_BLOGS.filter((b) => b.categorySlug.toLowerCase() === categorySlug);

  const activeName =
    allCategories.find(([s]) => s.toLowerCase() === categorySlug)?.[1] ||
    rawSlug.replace(/-/g, " ");

  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-16">
      <div className="w-full xl:w-[80%] mx-auto bg-white px-4 md:px-6 pt-5 pb-10 space-y-6 shadow-2xs">
        <Breadcrumbs
          items={[
            { label: "Blogs", href: "/blogs" },
            { label: activeName },
          ]}
        />

        <div className="bg-white p-6 rounded-2xl border border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900 capitalize">{activeName} Guides</h1>
            <p className="text-xs text-gray-500 mt-1">
              {posts.length} article{posts.length === 1 ? "" : "s"} curated for Indian businesses and consumers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/blogs"
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-orange-50"
            >
              All Topics
            </Link>
            {allCategories.map(([slug, label]) => (
              <Link
                key={slug}
                href={`/blogs/category/${slug}`}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  slug.toLowerCase() === categorySlug
                    ? "bg-[#FF6E04] text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-orange-50"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        {posts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <p className="text-sm font-bold text-gray-800">No articles found in this category yet.</p>
            <Link href="/blogs" className="text-xs font-bold text-[#FF6E04] hover:underline mt-2 inline-block">
              Browse all articles →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blogs/${post.slug}`}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs hover:shadow-lg transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="aspect-video w-full overflow-hidden bg-gray-100">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5">
                    <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-[#FF6E04] text-[10px] font-bold uppercase">
                      {post.category}
                    </span>
                    <h2 className="text-base font-bold text-gray-900 mt-2 line-clamp-2 group-hover:text-[#FF6E04]">
                      {post.title}
                    </h2>
                    <p className="text-xs text-gray-600 line-clamp-3 mt-2 leading-relaxed">{post.excerpt}</p>
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                  <span className="flex items-center gap-1">
                    <Clock size={12} /> {post.readTime} · {fmtDate(post.publishedAt)}
                  </span>
                  <span className="text-[#FF6E04] font-bold flex items-center gap-1">
                    Read <ArrowRight size={12} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
