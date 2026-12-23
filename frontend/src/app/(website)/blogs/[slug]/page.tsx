"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { MOCK_BLOGS } from "@/data/mock";
import { catalogService } from "@/services/catalog.service";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { Clock, User } from "lucide-react";
import { fmtDate } from "@/utils/formatters";
import type { BlogFaqItem } from "@/types";

export default function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [post, setPost] = useState<any>(
    () => MOCK_BLOGS.find((b) => b.slug === slug) || null
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    catalogService
      .getBlogBySlug(slug)
      .then((res) => {
        if (!active || !res) return;
        setPost(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const activePost = post || MOCK_BLOGS[0];

  const validFaqs: BlogFaqItem[] = (() => {
    try {
      const raw =
        typeof activePost?.faqs === "string"
          ? JSON.parse(activePost.faqs)
          : activePost?.faqs;
      if (!Array.isArray(raw)) return [];
      return raw
        .map((f: any) => ({
          question: String(f?.question || "").trim(),
          answer: String(f?.answer || "").trim(),
        }))
        .filter((f) => f.question.length > 0 && f.answer.length > 0);
    } catch {
      return [];
    }
  })();

  const categoryLabel =
    typeof activePost?.category === "object"
      ? activePost?.category?.name
      : activePost?.category || "Blog";

  const authorLabel =
    typeof activePost?.author === "object"
      ? activePost?.author?.name
      : activePost?.author || "AddressGuru Editorial";

  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-16">
      {/* Conditional FAQPage Schema — only rendered when valid FAQs exist */}
      {validFaqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: validFaqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.answer,
                },
              })),
            }),
          }}
        />
      )}

      <div className="max-w-4xl mx-auto px-4 pt-6 space-y-6">
        <Breadcrumbs
          items={[
            { label: "Blogs", href: "/blogs" },
            { label: activePost.title },
          ]}
        />

        {loading && !post ? (
          <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center text-sm text-gray-500">
            Loading article...
          </div>
        ) : (
          <article className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-xs">
            {activePost.coverImage && (
              <img
                src={activePost.coverImage}
                alt={activePost.title}
                className="w-full h-72 md:h-96 object-cover"
              />
            )}
            <div className="p-6 md:p-10 space-y-5">
              <span className="px-3 py-1 rounded-full bg-orange-50 text-[#FF6E04] text-xs font-bold uppercase">
                {categoryLabel}
              </span>
              <h1 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight">
                {activePost.title}
              </h1>
              <div className="flex items-center gap-4 text-xs text-gray-500 pb-4 border-b border-gray-100">
                <span className="flex items-center gap-1">
                  <User size={13} /> {authorLabel}
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={13} />{" "}
                  {activePost.readTime ||
                    (activePost.readingTime ? `${activePost.readingTime} min read` : "3 min read")}
                </span>
                {activePost.publishedAt && <span>{fmtDate(activePost.publishedAt)}</span>}
              </div>

              <div
                className="text-sm text-gray-700 leading-relaxed whitespace-pre-line"
                dangerouslySetInnerHTML={{ __html: activePost.content || "" }}
              />

              {/* FAQ Section — only rendered when valid FAQs exist */}
              {validFaqs.length > 0 && (
                <div className="pt-6 border-t border-gray-100">
                  <h2 className="text-xl font-bold text-gray-900 mb-2">
                    Frequently Asked Questions
                  </h2>
                  <div className="w-16 h-1 bg-[#FF6E04] mb-5" />
                  <div className="space-y-3">
                    {validFaqs.map((faq, idx) => (
                      <details
                        key={idx}
                        className="group border border-gray-200 rounded-xl overflow-hidden"
                      >
                        <summary className="flex justify-between items-center p-4 cursor-pointer bg-gray-50 hover:bg-orange-50 transition-colors list-none">
                          <span className="font-semibold text-sm text-gray-800 pr-4">
                            {faq.question}
                          </span>
                          <span className="text-[#FF6E04] font-bold text-lg shrink-0 group-open:rotate-45 transition-transform duration-200">
                            +
                          </span>
                        </summary>
                        <div className="p-4 text-sm text-gray-600 leading-relaxed border-t border-gray-100 bg-white">
                          {faq.answer}
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-6 border-t border-gray-100 flex items-center justify-between">
                <Link
                  href="/blogs"
                  className="text-xs font-bold text-[#FF6E04] hover:underline"
                >
                  ← Back to All Blogs
                </Link>
                <Link
                  href="/dashboard/listing-forms"
                  className="px-4 py-2 rounded-lg bg-[#FF6E04] text-white text-xs font-bold"
                >
                  List Your Business Free
                </Link>
              </div>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
