"use client";

import React from "react";
import { Plus, Trash2, ArrowUp, ArrowDown, HelpCircle } from "lucide-react";
import type { BlogFaqItem } from "@/types";

export function normalizeBlogFaqs(rawFaqs: unknown): BlogFaqItem[] {
  let list = rawFaqs;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list.map((f: any) => ({
    question: String(f?.question || ""),
    answer: String(f?.answer || ""),
  }));
}

interface BlogFaqBuilderProps {
  faqs: BlogFaqItem[];
  onChange: (nextFaqs: BlogFaqItem[]) => void;
}

export function BlogFaqBuilder({ faqs = [], onChange }: BlogFaqBuilderProps) {
  const handleAdd = () => {
    onChange([...faqs, { question: "", answer: "" }]);
  };

  const handleRemove = (index: number) => {
    onChange(faqs.filter((_, i) => i !== index));
  };

  const handleUpdate = (index: number, field: keyof BlogFaqItem, value: string) => {
    const next = faqs.map((item, i) => (i === index ? { ...item, [field]: value } : item));
    onChange(next);
  };

  const handleMove = (index: number, direction: number) => {
    const target = index + direction;
    if (target < 0 || target >= faqs.length) return;
    const next = [...faqs];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const validCount = faqs.filter((f) => f.question?.trim() && f.answer?.trim()).length;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#FF6E04]" />
            <span>FAQs (Optional — SEO FAQPage Schema)</span>
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            FAQPage JSON-LD schema is generated automatically only when at least 1 complete Q&amp;A is added.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FF6E04] hover:bg-orange-600 text-white transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add FAQ</span>
        </button>
      </div>

      <div className="p-5 space-y-4">
        {faqs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50/70 p-6 text-center">
            <p className="text-xs md:text-sm text-gray-500">
              No FAQs added for this blog yet.
            </p>
            <p className="text-[11px] text-gray-400 mt-1">
              Leave empty for standard blog posts, or click &ldquo;Add FAQ&rdquo; to add questions &amp; answers.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-gray-200 bg-gray-50/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-700">FAQ #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-200/70 disabled:opacity-30 cursor-pointer"
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === faqs.length - 1}
                      className="p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-200/70 disabled:opacity-30 cursor-pointer"
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      className="p-1 rounded text-red-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Remove FAQ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Question <span className="text-[#FF6E04]">*</span>
                  </label>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => handleUpdate(idx, "question", e.target.value)}
                    placeholder="e.g. How do I list my business on AddressGuru India?"
                    className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400/40 focus:border-[#FF6E04]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Answer <span className="text-[#FF6E04]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={faq.answer}
                    onChange={(e) => handleUpdate(idx, "answer", e.target.value)}
                    placeholder="Provide a clear, concise answer..."
                    className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400/40 focus:border-[#FF6E04]"
                  />
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
              <span>
                {validCount} complete FAQ{validCount === 1 ? "" : "s"} will be saved &amp; used for SEO schema
              </span>
              <button
                type="button"
                onClick={handleAdd}
                className="text-[#FF6E04] hover:text-orange-700 font-semibold cursor-pointer"
              >
                + Add another FAQ
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
