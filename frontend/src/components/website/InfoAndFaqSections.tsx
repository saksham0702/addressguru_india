"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { FAQItem } from "@/types";

/** Standard AE orange check icon used for InfoSection lists */
function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
      <circle cx="10" cy="10" r="10" fill="#FFE9D9" />
      <path
        d="M17.15 5.32c-.46-.43-1.21-.43-1.68 0L7.9 12.34 4.53 9.22c-.47-.43-1.22-.43-1.69 0-.46.43-.46 1.13 0 1.56L7.06 14.7c.23.21.53.33.84.33s.61-.12.84-.33l8.42-7.8c.47-.43.47-1.13 0-1.56z"
        fill="#FF6E04"
      />
    </svg>
  );
}

/**
 * Exact match to AE `components/SeeDetails/Popups/InfoSection.js`
 */
export function InfoSection({
  title,
  description,
  items = [],
  useGrid = true,
}: {
  title: string;
  description?: string;
  items: string[];
  useGrid?: boolean;
}) {
  if (!items || items.length === 0) return null;

  return (
    <div className="max-w-5xl mt-5 md:pl-2 px-1">
      <h2 className="font-semibold uppercase text-lg md:text-xl text-black tracking-tight">
        {title}
      </h2>

      {description && (
        <p className="text-[14px] text-black font-normal mt-2 mb-3">
          {description}
        </p>
      )}

      <div
        className={
          useGrid
            ? "grid grid-cols-1 md:grid-cols-2 gap-4"
            : "flex flex-col gap-4"
        }
      >
        {items.map((item, index) => (
          <div key={index} className="flex items-center space-x-2">
            <CheckIcon />
            <span className="text-[14px] font-normal text-black">{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Exact match to AE `components/SeeDetails/FAQSection.js`
 */
export function FAQSection({ faqs }: { faqs?: FAQItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (!faqs || faqs.length === 0) return null;

  const toggle = (i: number) => setOpenIndex(openIndex === i ? null : i);

  return (
    <div className="mt-5 md:pl-2 px-1">
      <div className="mb-4">
        <h3 className="font-semibold uppercase text-lg md:text-xl text-black">
          Frequently Asked Questions
        </h3>
      </div>

      <div>
        {faqs.map((faq, i) => (
          <div key={i} className="border-b border-gray-200">
            <button
              type="button"
              onClick={() => toggle(i)}
              className="w-full py-3.5 flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span className="font-medium text-black text-[14px]">
                {faq.question}
              </span>
              <ChevronDown
                className={`w-4 h-4 flex-shrink-0 text-black transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                  openIndex === i ? "rotate-180" : ""
                }`}
              />
            </button>

            <div
              className="grid transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]"
              style={{ gridTemplateRows: openIndex === i ? "1fr" : "0fr" }}
            >
              <div className="overflow-hidden">
                <p className="text-[14px] text-black leading-relaxed pb-3.5">
                  {faq.answer}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
