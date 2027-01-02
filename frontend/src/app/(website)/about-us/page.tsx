import React from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";

export const metadata = {
  title: "About Us | AddressGuru India",
  description:
    "Learn about AddressGuru India — India's trusted online business directory, local services hub, and classifieds portal.",
};

function AboutTitle({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="flex gap-2 max-md:gap-1.5 items-center whitespace-nowrap mt-8 mb-3">
      <div className="h-7 w-6 max-md:scale-90 shrink-0 flex items-center">
        <img src={`/assets/about-us/${icon}.svg`} alt={text} className="w-6 h-6 object-contain" />
      </div>
      <h2 className="font-semibold text-lg max-md:text-base text-gray-900">{text}</h2>
      <span className="bg-[#FF6E04] h-[3px] max-md:h-[2px] max-md:w-16 w-24 rounded-full" />
    </div>
  );
}

export default function AboutUsPage() {
  return (
    <div className="h-auto w-full flex flex-col items-center bg-[#F8F7F7] pb-14">
      {/* Top Banner matching AE about-us/index.js (b1.png desktop, b1-mobile.png mobile) */}
      <div className="w-full mx-auto bg-white shadow-2xs">
        <div className="hidden md:block w-full h-[260px] lg:h-[320px] overflow-hidden">
          <img
            src="/assets/about-us/b1.webp"
            alt="About AddressGuru India"
            width={1440}
            height={320}
            fetchPriority="high"
            decoding="sync"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="md:hidden w-full h-44 overflow-hidden">
          <img
            src="/assets/about-us/b1-mobile.webp"
            alt="About AddressGuru India"
            width={640}
            height={176}
            fetchPriority="high"
            decoding="sync"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Main Content matching AE md:px-16 px-4 py-6 */}
        <div className="md:px-14 px-4 py-6 space-y-6">
          <Breadcrumbs items={[{ label: "About Us" }]} />

          <section>
            <AboutTitle icon="about" text="About AddressGuru India" />
            <div className="text-sm text-gray-700 leading-relaxed space-y-3">
              <p>
                AddressGuru India is an online local business directory where Indian enterprises, MSMEs, consultants, clinics, property dealers, and local service providers are listed, verified, and discovered effortlessly.
              </p>
              <p>
                Whether you are searching for digital marketing agencies in Mumbai, multi-brand garages in Delhi NCR, caterers in Bengaluru, chartered accountants in Hyderabad, or rental properties in Pune, AddressGuru India bridges customers and trusted partners on a clean, ad-free storefront — just one click away.
              </p>
            </div>
          </section>

          <section>
            <AboutTitle icon="mission" text="Our Mission" />
            <p className="text-sm text-gray-700 leading-relaxed">
              Our mission is to empower local Indian businesses with transparent digital visibility, verified contact channels (direct call, WhatsApp, and lead enquiry forms), and zero commission middlemen across Tier 1 and Tier 2 cities.
            </p>
          </section>

          <section>
            <AboutTitle icon="sparkle" text="Why AddressGuru India?" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div className="p-5 rounded-xl border border-gray-200 bg-[#FFF8F3]/60 space-y-2">
                <img src="/assets/about-us/background-checking.svg" alt="Verified" className="w-8 h-8" />
                <h3 className="font-bold text-sm text-gray-900">Verified Listings</h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Every AG Verified &amp; Gold Trusted listing is checked for accurate phone numbers, GST/business registration, and physical address details.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-gray-200 bg-slate-50/70 space-y-2">
                <img src="/assets/about-us/cancel.svg" alt="No Middlemen" className="w-8 h-8" />
                <h3 className="font-bold text-sm text-gray-900">Zero Spam Guarantee</h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  We protect customer privacy and connect you directly with authentic service providers without reselling your phone number to unrelated telemarketers.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-gray-200 bg-red-50/40 space-y-2">
                <img src="/assets/about-us/violation.svg" alt="Compliance" className="w-8 h-8" />
                <h3 className="font-bold text-sm text-gray-900">Zero Policy Tolerance</h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Duplicate listings, misleading pricing, or unverified claims are actively audited and removed under our strict Indian directory posting rules.
                </p>
              </div>
            </div>
          </section>

          <div className="pt-4 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="px-6 py-2.5 rounded-lg bg-[#FF6E04] hover:bg-[#ea580c] text-white text-xs font-bold shadow-xs transition"
            >
              Register Your Business Free
            </Link>
            <Link
              href="/contact-us"
              className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-50 transition"
            >
              Contact India Desk
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
