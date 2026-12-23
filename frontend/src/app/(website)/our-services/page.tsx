import React from "react";
import Link from "next/link";
import { Code, Globe, TrendingUp, Check, ArrowRight, Star } from "lucide-react";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";

export const metadata = {
  title: "Digital Services in India | App, Web & Digital Marketing | AddressGuru India",
  description:
    "Grow your Indian business with custom mobile app development, SEO-ready websites, and local digital marketing campaigns by AddressGuru India.",
};

const SERVICES = [
  {
    id: 1,
    icon: Code,
    title: "App Development",
    price: "₹49,999",
    description:
      "Custom iOS & Android mobile applications engineered for Indian startups and service enterprises.",
    features: [
      "iOS & Android Development",
      "Cross-Platform React Native / Flutter",
      "UI/UX Design Included",
      "Play Store & App Store Launch",
      "UPI Payment Gateway Integration",
      "Post-Launch Maintenance",
    ],
    popular: false,
  },
  {
    id: 2,
    icon: Globe,
    title: "Web Development",
    price: "₹14,999",
    description:
      "High-converting Next.js business websites engineered for speed, Google rankings, and direct leads.",
    features: [
      "Responsive Mobile-First Design",
      "Technical SEO & Schema Markup",
      "Sub-Second Page Speed",
      "Admin Dashboard CMS",
      "WhatsApp & Call Lead Capture",
      "SSL & Security Setup",
    ],
    popular: true,
  },
  {
    id: 3,
    icon: TrendingUp,
    title: "Digital Marketing",
    price: "₹19,999",
    description:
      "Full-funnel local SEO, Google Ads, and Meta lead generation tailored to Indian metro cities.",
    features: [
      "Local SEO & Google Maps 3-Pack",
      "Search & Performance Max Ads",
      "Social Media Management",
      "Monthly Conversion Reporting",
      "WhatsApp Funnel Integration",
      "Landing Page Optimization",
    ],
    popular: false,
  },
];

export default function OurServicesPage() {
  return (
    <div className="bg-[#F8F7F7] min-h-screen pb-14">
      {/* Exact AE our-services container: max-w-[2000px] mx-auto 2xl:max-w-[80%] bg-white */}
      <div className="min-h-screen bg-white w-full xl:w-[80%] mx-auto px-4 sm:px-6 lg:px-10 py-8 shadow-2xs">
        <div className="mb-6">
          <Breadcrumbs items={[{ label: "Our Digital Services" }]} />
        </div>

        <section className="pt-4 text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-orange-50 text-orange-700 px-4 py-1.5 rounded-full text-xs font-semibold mb-5">
            <Star className="w-4 h-4 fill-orange-500 text-orange-500" />
            <span>Professional Digital Services in India</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-4 leading-tight">
            Transform Your Business with{" "}
            <span className="block text-[#FF6E04] mt-1">Expert Digital Solutions</span>
          </h1>

          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            From mobile applications to fast websites and performance marketing campaigns, we help Indian MSMEs scale faster across digital channels.
          </p>
        </section>

        <section className="py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <div
                key={service.id}
                className={`rounded-2xl p-6 flex flex-col justify-between transition bg-white ${
                  service.popular
                    ? "border-2 border-[#FF6E04] shadow-md relative"
                    : "border border-gray-200 shadow-2xs"
                }`}
              >
                <div>
                  {service.popular && (
                    <span className="inline-block bg-[#FF6E04] text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase mb-3">
                      Most Popular
                    </span>
                  )}
                  <div className="w-12 h-12 rounded-xl bg-orange-50 text-[#FF6E04] flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">{service.title}</h2>
                  <p className="text-2xl font-black text-[#FF6E04] mt-2">
                    {service.price}{" "}
                    <span className="text-xs font-medium text-gray-500">starting</span>
                  </p>
                  <p className="text-xs text-gray-600 mt-2 leading-relaxed">{service.description}</p>

                  <ul className="space-y-2 mt-5 pt-4 border-t border-gray-100">
                    {service.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2 text-xs text-gray-700">
                        <Check className="w-4 h-4 text-[#FF6E04] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/contact-us"
                  className={`mt-6 w-full py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    service.popular
                      ? "bg-[#FF6E04] hover:bg-orange-600 text-white"
                      : "bg-gray-900 hover:bg-black text-white"
                  }`}
                >
                  <span>Request Free Quote</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
