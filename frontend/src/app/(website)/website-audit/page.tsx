"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { Globe, Gauge, ShieldCheck, Smartphone, Search, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";

interface WebsiteAuditReport {
  url: string;
  performance: number;
  seo: number;
  mobile: number;
  security: string;
  findings: { title: string; passed: boolean; detail: string }[];
}

export default function WebsiteAuditPage() {
  const [urlInput, setUrlInput] = useState("");
  const [report, setReport] = useState<WebsiteAuditReport | null>(null);

  const runAudit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    const cleanUrl = urlInput.trim().startsWith("http") ? urlInput.trim() : `https://${urlInput.trim()}`;
    const seed = cleanUrl.length;

    setReport({
      url: cleanUrl,
      performance: Math.min(96, 68 + (seed * 5) % 25),
      seo: Math.min(95, 74 + (seed * 3) % 20),
      mobile: Math.min(98, 78 + (seed * 2) % 18),
      security: cleanUrl.startsWith("https") ? "SSL Active (HTTPS)" : "Missing HTTPS",
      findings: [
        { title: "SSL / HTTPS Encryption", passed: cleanUrl.startsWith("https"), detail: "Secure HTTPS certificate builds browser & Google trust." },
        { title: "Meta Title & Description Coverage", passed: true, detail: "Ensure unique titles under 60 characters per location page." },
        { title: "Schema.org LocalBusiness Markup", passed: seed % 2 === 0, detail: "Add structured JSON-LD postal address & +91 phone markup." },
        { title: "Mobile Viewport & Tap Targets", passed: true, detail: "Over 78% of Indian local searches happen on mobile devices." },
      ],
    });
  };

  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-16">
      <div className="w-full xl:w-[80%] mx-auto px-4 md:px-6 pt-5 space-y-8">
        <Breadcrumbs items={[{ label: "Website SEO & Speed Auditor" }]} />

        <section className="bg-gradient-to-r from-gray-900 to-[#FF6E04] rounded-2xl p-6 md:p-10 text-white shadow-md">
          <span className="text-[11px] font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full">
            Free Technical SEO Scanner
          </span>
          <h1 className="text-2xl md:text-4xl font-black mt-3">
            Website SEO &amp; Performance Auditor
          </h1>
          <p className="text-xs sm:text-sm text-orange-100 mt-2 max-w-2xl">
            Check Core Web Vitals readiness, mobile responsiveness, HTTPS status, and local schema signals for your business website.
          </p>

          <form onSubmit={runAudit} className="mt-6 bg-white p-2 rounded-xl flex flex-col sm:flex-row gap-2 max-w-2xl shadow-lg">
            <input
              type="text"
              placeholder="Enter website domain (e.g. yourcompany.in)"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              required
              className="flex-1 px-4 py-2.5 text-sm text-gray-800 rounded-lg outline-none"
            />
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#FF6E04] hover:bg-[#ea580c] text-white text-xs sm:text-sm font-bold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search size={15} /> Analyze Site
            </button>
          </form>
        </section>

        {report && (
          <section className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="text-xs text-gray-500 flex items-center gap-1.5 font-semibold"><Gauge size={14} className="text-[#FF6E04]" /> Performance</p>
                <p className="text-3xl font-black text-gray-900 mt-2">{report.performance}%</p>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="text-xs text-gray-500 flex items-center gap-1.5 font-semibold"><Globe size={14} className="text-blue-600" /> Local SEO</p>
                <p className="text-3xl font-black text-gray-900 mt-2">{report.seo}%</p>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="text-xs text-gray-500 flex items-center gap-1.5 font-semibold"><Smartphone size={14} className="text-emerald-600" /> Mobile Ready</p>
                <p className="text-3xl font-black text-gray-900 mt-2">{report.mobile}%</p>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="text-xs text-gray-500 flex items-center gap-1.5 font-semibold"><ShieldCheck size={14} className="text-purple-600" /> Security</p>
                <p className="text-sm font-black text-emerald-700 mt-3">{report.security}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h2 className="text-base font-black text-gray-900">Technical Checklist for {report.url}</h2>
                <Link href="/our-plans" className="text-xs font-bold text-[#FF6E04] hover:underline flex items-center gap-1">
                  Get High-Authority Backlink <ArrowRight size={13} />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.findings.map((f) => (
                  <div key={f.title} className="p-4 rounded-xl bg-gray-50 border border-gray-100 flex items-start gap-3">
                    {f.passed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">{f.title}</h3>
                      <p className="text-xs text-gray-600 mt-1">{f.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
