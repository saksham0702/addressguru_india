import React from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";

export interface PolicySection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

interface PolicyPageShellProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  breadcrumbLabel: string;
  sections: PolicySection[];
}

/**
 * AE-matched Policy & Posting Rules shell (`mx-auto md:w-[80%] min-h-screen bg-white`)
 */
export function PolicyPageShell({
  title,
  subtitle,
  lastUpdated,
  breadcrumbLabel,
  sections,
}: PolicyPageShellProps) {
  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-14">
      <div className="mx-auto max-w-[2000px] min-h-screen bg-white xl:w-[80%] w-full shadow-2xs">
        <div className="px-4 md:px-10 lg:px-16 py-8">
          <div className="mb-5">
            <Breadcrumbs items={[{ label: breadcrumbLabel }]} />
          </div>

          {/* Exact AE Policy Header: title + h-[3px] w-12 bg-orange-500 + orange subtitle */}
          <div className="mb-8">
            <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
            <div className="h-[3px] w-12 bg-orange-500 rounded mt-1.5 mb-2" />
            <p className="text-sm font-medium text-orange-500">{subtitle}</p>
            <p className="text-xs text-gray-400 mt-1">Last Updated: {lastUpdated}</p>
          </div>

          <div className="space-y-8">
            {sections.map((sec, idx) => (
              <section key={sec.id} id={sec.id} className="scroll-mt-24 pb-6 border-b border-gray-100 last:border-0">
                <h2 className="text-lg font-medium text-gray-900 mb-1">
                  {idx + 1}. {sec.heading}
                </h2>
                <div className="h-[2px] w-8 bg-orange-400 rounded mb-4" />

                <div className="space-y-3">
                  {sec.paragraphs.map((p, i) => (
                    <p key={i} className="text-sm text-gray-600 leading-relaxed">
                      {p}
                    </p>
                  ))}
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="space-y-2 pt-1">
                      {sec.bullets.map((b, j) => (
                        <li key={j} className="flex items-start gap-2.5 text-sm text-gray-600">
                          <span className="mt-[7px] min-w-[7px] h-[7px] rounded-full bg-orange-500 inline-block" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-10 p-5 rounded-xl bg-[#FFF8F3] border border-orange-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-gray-700 font-medium">
              Have questions about our directory compliance policies or need a listing reviewed?
            </p>
            <Link
              href="/contact-us"
              className="px-5 py-2.5 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold shrink-0 transition"
            >
              Contact Compliance Desk
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
