"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MOCK_BLOGS } from "@/data/mock";
import { Clock, ArrowRight, Layers } from "lucide-react";
import { fmtDate } from "@/utils/formatters";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";

export default function BlogsPage() {
  const [selectedCat, setSelectedCat] = useState("all");
  const categories = Array.from(
    new Map(MOCK_BLOGS.map((b) => [b.category, MOCK_BLOGS.filter((x) => x.category === b.category).length])).entries()
  );

  const filtered =
    selectedCat === "all"
      ? MOCK_BLOGS
      : MOCK_BLOGS.filter((b) => b.category === selectedCat);

  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-16">
      <div className="w-full mx-auto bg-white md:px-8 px-4 py-6 shadow-2xs space-y-6">
        <Breadcrumbs items={[{ label: "Blogs & Business Guides" }]} />

        <div className="border-b border-gray-100 pb-4">
          <h1 className="text-2xl font-bold text-gray-900">AddressGuru India Insights &amp; Blogs</h1>
          <p className="text-xs text-gray-500 mt-1">
            Local SEO guides, business growth strategies, real estate trends &amp; India market updates
          </p>
        </div>

        {/* AE Blogs 2-col layout: left articles grid, right sidebar category filter + ad banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((post) => (
              <Link
                key={post.id}
                href={`/blogs/${post.slug}`}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs hover:shadow-lg transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="aspect-video w-full overflow-hidden bg-gray-100">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4">
                    <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-[#FF6E04] text-[10px] font-bold uppercase">
                      {post.category}
                    </span>
                    <h2 className="text-base font-bold text-gray-900 mt-2 line-clamp-2 group-hover:text-[#FF6E04]">
                      {post.title}
                    </h2>
                    <p className="text-xs text-gray-600 line-clamp-3 mt-2 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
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

          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-2xs">
              <div className="flex items-center gap-2 pb-3 mb-3 border-b border-gray-100">
                <Layers className="w-4 h-4 text-[#FF6E04]" />
                <h3 className="text-sm font-bold text-gray-900">Blog Categories</h3>
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCat("all")}
                  className={`w-full flex justify-between items-center p-2.5 rounded-lg text-left transition-all border-l-4 cursor-pointer ${
                    selectedCat === "all"
                      ? "bg-orange-50 border-[#FF6E04] text-[#FF6E04] font-semibold"
                      : "hover:bg-gray-50 border-transparent text-gray-700 font-medium"
                  }`}
                >
                  <span className="text-sm">All Articles</span>
                  <span className="bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                    {MOCK_BLOGS.length}
                  </span>
                </button>

                {categories.map(([catName, count]) => (
                  <button
                    key={catName}
                    type="button"
                    onClick={() => setSelectedCat(catName)}
                    className={`w-full flex justify-between items-center p-2.5 rounded-lg text-left transition-all border-l-4 cursor-pointer ${
                      selectedCat === catName
                        ? "bg-orange-50 border-[#FF6E04] text-[#FF6E04] font-semibold"
                        : "hover:bg-gray-50 border-transparent text-gray-700 font-medium"
                    }`}
                  >
                    <span className="text-sm line-clamp-1">{catName}</span>
                    <span className="bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                      {count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <Link href="/advertise" className="block rounded-xl overflow-hidden border border-gray-200">
              <img
                src="/assets/blog-digital-marketing-ad.webp"
                alt="Promote your business"
                width={400}
                height={250}
                loading="lazy"
                decoding="async"
                className="w-full h-auto object-cover"
              />
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
