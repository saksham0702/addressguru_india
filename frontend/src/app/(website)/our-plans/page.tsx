"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MOCK_PLANS } from "@/data/mock";
import { PricingTable } from "@/components/website/PricingTable";
import { Search, ChevronDown } from "lucide-react";

const REGISTER_REVIEWS = [
  {
    name: "Manish Rawat",
    text: "Our coaching institute leads jumped 3x within two months on AddressGuru. Direct calls convert fast!",
    image: "/assets/Png/customer-img/default.png",
  },
  {
    name: "Priya Kapoor",
    text: "The clean profile page ranks on Google for our Dehradun keywords and sends genuine buyer queries.",
    image: "/assets/Png/customer-img/default.png",
  },
  {
    name: "Arjun Mehta",
    text: "Zero commission middlemen and instant WhatsApp leads make the Gold plan a no-brainer.",
    image: "/assets/Png/customer-img/default.png",
  },
];

const WHAT_WE_OFFER = [
  { id: "01", title: "100% Free Listing", description: "No charges. No hidden fees – list your business absolutely free and start getting visibility." },
  { id: "02", title: "Pan India Reach", description: "Your business can be discovered by users from Delhi, Mumbai, Bengaluru, Dehradun & across India." },
  { id: "03", title: "SEO Optimized Profiles", description: "Get found on Google with search engine-friendly /{slug} listings crafted to boost visibility." },
  { id: "04", title: "Get More Leads", description: "Potential customers can call, email, or visit your website directly from your listing." },
  { id: "05", title: "Mobile-Friendly Platform", description: "Optimized for all devices – your business looks sharp on mobile, tablet & desktop." },
  { id: "06", title: "Real-Time Updates", description: "Easily update your contact info, services, and business hours anytime from your dashboard." },
  { id: "07", title: "Business Reviews & Ratings", description: "Collect positive reviews and build trust among local Indian customers." },
  { id: "08", title: "Add Photos & Offers", description: "Make your listing attractive with gallery photos, facilities, and special service promotions." },
  { id: "09", title: "Share on WhatsApp & Social", description: "Share your clean profile link instantly with prospective clients via WhatsApp and LinkedIn." },
  { id: "10", title: "Growing Local Network", description: "Join thousands of Indian SMBs already listed and growing through AddressGuru India." },
];

const FAQS = [
  {
    q: "How do I list my business on AddressGuru India?",
    a: "Click Post Free Ads, complete the 4-step business wizard with your +91 contact and GST/address info, and your /{slug} page goes live after quick moderation.",
    cat: "Listing",
  },
  {
    q: "Can I upgrade from the Free Plan to Gold later?",
    a: "Yes! Visit Dashboard -> My Listings anytime and click Upgrade Plan to activate your Trusted badge and priority placement.",
    cat: "Payments",
  },
  {
    q: "Are GST invoices provided for paid plans?",
    a: "Yes, every INR ₹ membership invoice is recorded inside Dashboard -> Payment History with order ID and tax summary.",
    cat: "Payments",
  },
  {
    q: "How do customers contact me?",
    a: "Visitors can click Show Number, dial directly, message you via WhatsApp, or submit the lead enquiry form right on your listing page.",
    cat: "Register",
  },
];

export default function OurPlansPage() {
  const router = useRouter();
  const [selectedPlanId, setSelectedPlanId] = useState<string>(MOCK_PLANS[2]?.id || MOCK_PLANS[0].id);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const t = setInterval(() => {
      setReviewIdx((prev) => (prev + 1) % REGISTER_REVIEWS.length);
    }, 3500);
    return () => clearInterval(t);
  }, []);

  const filteredFaqs = FAQS.filter(
    (f) => !faqQuery.trim() || `${f.q} ${f.a}`.toLowerCase().includes(faqQuery.toLowerCase())
  );

  return (
    <div className="flex items-center h-full w-full overflow-hidden justify-center bg-[#F8F7F7]">
      <div className="w-full mx-auto bg-white pb-10">
        {/* Heading + Comparison PricingTable */}
        <section className="flex flex-col gap-3 items-center mt-10 px-4 md:px-0">
          <svg width="250" height="6" viewBox="0 0 329 6" fill="none">
            <path
              d="M0.113249 3L3 5.88675L5.88675 3L3 0.113249L0.113249 3ZM328.887 3L326 0.113249L323.113 3L326 5.88675L328.887 3ZM3 3V3.5H326V3V2.5H3V3Z"
              fill="#FF6E04"
            />
          </svg>
          <h1 className="text-2xl font-bold text-gray-900">PLANS WE OFFER</h1>
          <svg width="250" height="6" viewBox="0 0 329 6" fill="none">
            <path
              d="M0.113249 3L3 5.88675L5.88675 3L3 0.113249L0.113249 3ZM328.887 3L326 0.113249L323.113 3L326 5.88675L328.887 3ZM3 3V3.5H326V3V2.5H3V3Z"
              fill="#FF6E04"
            />
          </svg>
          <p className="text-xs font-medium text-gray-600 text-center">
            Explore plans tailored to your selected categories in INR (₹). Choose one &amp; start growing your business today.
          </p>

          <PricingTable
            plans={MOCK_PLANS}
            selectedPlanId={selectedPlanId}
            onSelect={(plan) => {
              setSelectedPlanId(plan.id);
              router.push("/dashboard/listing-forms");
            }}
          />
        </section>

        {/* Customer Success Stories (#E8F4FF banner + Review Slider) */}
        <div className="w-full bg-[#E8F4FF] flex flex-col lg:flex-row justify-between items-center py-10 px-6 md:px-10 gap-8 mt-12">
          <div className="w-full lg:w-[22rem] space-y-3">
            <svg width="70" height="70" viewBox="0 0 119 119" fill="none">
              <path
                d="M75.8711 118.779V72.486C75.8711 26.7258 90.2518 2.5638 119 0V24.839C108.614 29.2083 103.423 38.9174 103.423 53.9706H119V118.779H75.8711Z"
                fill="#FF6E04"
              />
              <path
                d="M0 118.779V72.486C0 26.7258 14.3808 2.5638 43.1287 0V24.839C32.7426 29.2083 27.5473 38.9174 27.5473 53.9706H43.1287V118.779H0Z"
                fill="#FF6E04"
              />
            </svg>
            <h2 className="text-2xl text-[#323232] mt-2 tracking-wider font-extrabold">
              Our Customer Success Stories
            </h2>
            <p className="text-sm font-medium text-gray-700">
              <strong className="font-bold text-lg text-[#FF6E04]">45,000+</strong> businesses trust AddressGuru to bring them closer to their customers &amp; grow their reach.
            </p>
            <Link
              href="/register"
              className="inline-block text-[11px] font-semibold bg-[#FF6E04] px-4 py-2 rounded-sm text-white uppercase"
            >
              See more stories
            </Link>
            <h3 className="text-xl font-black text-[#FF6E04]">Hurry, be one of them!</h3>
          </div>

          <div className="w-full max-w-2xl grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            {REGISTER_REVIEWS.map((r, i) => {
              const isActive = i === reviewIdx;
              return (
                <div
                  key={r.name}
                  onClick={() => setReviewIdx(i)}
                  className={`rounded-xl p-5 shadow-md text-center flex flex-col items-center cursor-pointer transition-all duration-300 ${
                    isActive
                      ? "bg-[#FF6E04] text-white scale-105 z-10"
                      : "bg-white text-gray-800 opacity-90 hover:opacity-100"
                  }`}
                >
                  <span className="flex gap-3 items-center mb-3 opacity-80">
                    <span className="h-[2px] bg-current w-8" />
                    <span className="font-black text-base">“”</span>
                    <span className="h-[2px] bg-current w-8" />
                  </span>
                  <p className="text-xs leading-relaxed mb-3">&ldquo;{r.text}&rdquo;</p>
                  <h4 className="font-bold text-xs">{r.name}</h4>
                  <img
                    src="/assets/our-plans/sliderimg.webp"
                    alt={r.name}
                    width={48}
                    height={48}
                    loading="lazy"
                    decoding="async"
                    className="w-12 h-12 rounded-full object-cover border-2 border-white mt-3"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* What We Offer (AE 01-10 grid with peach numbers + what-we-offer.png) */}
        <div className="px-4 md:px-10">
          <div className="flex items-center gap-4 my-10">
            <h3 className="uppercase text-xl font-semibold text-gray-900">What we offer</h3>
            <hr className="w-30 h-[2px] bg-[#FF6E04] border-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {WHAT_WE_OFFER.map((feature) => (
              <div
                key={feature.id}
                className="bg-[#FFF8F3CC] p-5 rounded-xl shadow-sm border border-gray-100 min-h-[160px]"
              >
                <div className="text-[#FFAC6F] text-6xl font-bold mb-1 leading-none">{feature.id}</div>
                <h4 className="font-bold text-md text-gray-900 mb-1 mt-2">{feature.title}</h4>
                <p className="text-xs text-gray-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
            <div className="col-span-1 sm:col-span-2 flex items-center justify-center">
              <img
                src="/assets/our-plans/what-we-offer.png"
                alt="AddressGuru India Growth"
                className="w-full h-full max-h-52 object-contain"
              />
            </div>
          </div>
        </div>

        {/* Need Support & Interactive FAQ (exact AE Register bottom layout) */}
        <div className="flex flex-col md:flex-row justify-between px-4 md:px-8 py-10 gap-6 w-full">
          <div className="bg-[#FFFAF6] md:w-80 w-full flex md:flex-col items-center py-6 px-5 rounded-3xl border border-orange-100/70 shrink-0">
            <img
              src="/assets/register/support-illustrator.png"
              alt="Support Illustrator"
              className="md:h-[210px] w-[45%] md:w-auto object-contain"
            />
            <div className="max-md:px-3 text-center">
              <h4 className="font-semibold md:text-2xl text-base my-3 text-gray-900">
                Not finding the help you need?
              </h4>
              <Link
                href="/contact-us"
                className="inline-block w-full md:w-56 text-xs hover:bg-blue-500 transition bg-blue-600 text-white font-semibold py-2.5 px-4 rounded-md"
              >
                Need Support
              </Link>
            </div>
          </div>

          <div className="flex-1 border border-gray-200 rounded-3xl overflow-hidden bg-white">
            <div className="relative bg-[#E8F4FF] px-6 py-6 overflow-hidden">
              <img
                src="/assets/register/FAQ-balls.png"
                alt="FAQ Graphic"
                className="h-36 w-52 absolute top-3 right-8 opacity-80 pointer-events-none object-contain"
              />
              <h3 className="font-bold text-4xl mb-4 text-gray-900 relative z-10">FAQ</h3>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
                <p className="text-sm text-gray-700 font-medium">Not finding the help you need?</p>
                <div className="relative w-full sm:w-72 bg-white rounded-lg border border-gray-200 flex items-center px-3 py-2">
                  <Search size={15} className="text-gray-400 mr-2 shrink-0" />
                  <input
                    type="text"
                    value={faqQuery}
                    onChange={(e) => setFaqQuery(e.target.value)}
                    placeholder="SEARCH YOUR QUERY HERE"
                    className="w-full text-xs outline-none bg-transparent text-gray-700"
                  />
                </div>
              </div>
            </div>

            <div className="p-5 space-y-2.5">
              <h4 className="text-lg font-semibold text-gray-900 mb-3">Top Questions</h4>
              {filteredFaqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="border border-gray-200 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-4 py-3 text-left flex items-center justify-between text-xs sm:text-sm font-semibold text-gray-900 hover:bg-gray-50"
                    >
                      <span>{item.q}</span>
                      <ChevronDown size={15} className={`transition-transform ${isOpen ? "rotate-180 text-[#FF6E04]" : "text-gray-400"}`} />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3.5 pt-2 text-xs text-gray-600 border-t border-gray-100 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
