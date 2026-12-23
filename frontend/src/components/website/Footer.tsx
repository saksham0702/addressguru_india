"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { SOCIAL_LINKS } from "@/config/socialLinks";

const MENU_LINKS = [
  { name: "About Us", path: "/about-us" },
  { name: "Blogs", path: "/blogs" },
  { name: "Properties", path: "/properties" },
  { name: "Marketplace", path: "/marketplace" },
  { name: "Jobs", path: "/jobs" },
  { name: "Posting Rules", path: "/posting-rules" },
];

const QUICK_LINKS = [
  { name: "Our Plans", path: "/our-plans" },
  { name: "Contact Us", path: "/contact-us" },
  { name: "GMB Auditor", path: "/gmb-auditor" },
  { name: "Website Auditor", path: "/website-audit" },
  { name: "Privacy Policy", path: "/privacy-policy" },
  { name: "Terms & Conditions", path: "/terms-and-conditions" },
  { name: "Infringement Policy", path: "/infringement-policy" },
];

export function WebsiteFooter() {
  const { city } = useAuth();
  const citySlug = (city || "delhi").toLowerCase().replace(/\s+/g, "-");

  return (
    <footer className="flex flex-col bg-white pt-5 items-center max-md:hidden xl:w-[80%] mx-auto w-full border-t border-gray-100">
      {/* Foot1 — Exact AE structure: dashed logo card, MENU, QUICK LINKS, Download App */}
      <div className="flex pl-20 pr-12 max-xl:px-8 justify-between w-full">
        {/* First Section */}
        <div className="w-xs flex flex-col text-center">
          <Link href="/">
            <div className="mb-4 border w-50 p-2 border-dashed rounded-xl border-[#FF6E04] cursor-pointer">
              <img
                src="/assets/addressguru_logo.png"
                alt="AddressGuru India Logo"
                className="bg-white shadow-lg py-3 px-4 w-full rounded-xl object-contain"
              />
            </div>
          </Link>

          <p className="text-sm text-gray-900 font-semibold w-xs text-start mb-6">
            AddressGuru India is an online local business directory that provides
            information about your daily needs just one click away.
          </p>

          {/* Social Icons */}
          <div className="flex gap-2 relative bottom-3 text-xl">
            {SOCIAL_LINKS.map((s) => (
              <Link
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
              >
                <img
                  src={s.img}
                  alt={s.label}
                  className="h-7 w-7 cursor-pointer object-contain"
                />
              </Link>
            ))}
          </div>
        </div>

        {/* Menu Section */}
        <div className="mt-5">
          <h3 className="font-bold mb-2 text-base">MENU</h3>
          <ul className="space-y-1">
            {MENU_LINKS.map((item) => (
              <li key={item.path}>
                <Link
                  href={item.path}
                  className="hover:underline text-sm font-semibold text-gray-800 hover:text-[#FF6E04]"
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Quick Links Section */}
        <div className="mt-5">
          <h3 className="font-bold mb-2 text-base">QUICK LINKS</h3>
          <ul className="space-y-1">
            {QUICK_LINKS.map((item) => (
              <li key={item.path}>
                <Link
                  href={item.path}
                  className="hover:underline text-sm font-semibold text-gray-800 hover:text-[#FF6E04]"
                >
                  {item.name}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={`/restaurants/${citySlug}`}
                className="hover:underline text-sm font-semibold text-gray-800 hover:text-[#FF6E04]"
              >
                Explore {city || "Delhi"}
              </Link>
            </li>
          </ul>
        </div>

        {/* App Download Section */}
        <div className="mt-4">
          <h3 className="uppercase font-bold text-gray-900">Download our app here..</h3>
          <div className="flex flex-col px-2 gap-4 my-5 w-sm">
            <a href="#download-android" aria-label="Download Android App">
              <img
                src="/assets/Png/last-banner/play-store.png"
                alt="Play Store"
                className="w-40 h-12 cursor-pointer object-contain"
              />
            </a>
            <a href="#download-ios" aria-label="Download iOS App">
              <img
                src="/assets/Png/last-banner/app-store.png"
                alt="App Store"
                className="w-40 h-12 cursor-pointer object-contain"
              />
            </a>
          </div>
        </div>
      </div>

      {/* Foot2 — Exact AE 4-column info strip */}
      <div className="py-6 flex w-full px-20 max-xl:px-8 justify-between items-start text-sm text-gray-800">
        {/* Section 1: Feedback */}
        <div className="mb-4">
          <h3 className="font-semibold mb-1">Give Your Feedback</h3>
          <p className="font-bold">contact@addressguru.in</p>
          <p className="text-xs text-gray-500">Help us improve!</p>
        </div>

        {/* Section 2: Support & Operations */}
        <div className="mb-4 max-w-xs">
          <h3 className="font-semibold mb-1">Services &amp; Support</h3>
          <p className="font-bold text-gray-900">+91 9389775269</p>
          <p className="text-xs text-gray-600 mt-0.5 leading-snug">
            29 Tagore Villa, Above Bank of Baroda, Connaught Place, Dehradun Uttarakhand
          </p>
          <p className="text-[11px] font-bold text-orange-600 mt-1 uppercase tracking-wide">
            Operated from India
          </p>
        </div>

        {/* Section 3: Our Partners */}
        <div className="mb-4">
          <h3 className="font-semibold mb-2">Our Partners</h3>
          <div className="flex gap-2 items-center">
            <img
              src="/assets/Png/footer/adxventure.png"
              alt="AdxVenture"
              className="w-[100px] h-[30px] object-contain"
            />
            <img
              src="/assets/Png/footer/partner2.png"
              alt="Verified"
              className="w-[40px] h-[40px] object-contain"
            />
            <img
              src="/assets/Png/footer/partner3.png"
              alt="DMCA"
              className="w-[50px] h-[40px] object-contain"
            />
          </div>
        </div>

        {/* Section 4: Payment Partners */}
        <div className="mb-4">
          <h3 className="font-semibold mb-2">Payment Partners</h3>
          <div className="flex gap-2 items-center">
            <img
              src="/assets/Png/footer/master-card.png"
              alt="MasterCard"
              className="w-[40px] h-[25px] object-contain"
            />
            <img
              src="/assets/Png/footer/maestro.png"
              alt="Maestro"
              className="w-[40px] h-[25px] object-contain"
            />
            <img
              src="/assets/Png/footer/visa-1.png"
              alt="Visa"
              className="w-[40px] h-[25px] object-contain"
            />
            <img
              src="/assets/Png/footer/visa-2.png"
              alt="Visa Electron"
              className="w-[40px] h-[25px] object-contain"
            />
          </div>
        </div>
      </div>

      {/* Descriptions — Exact AE Disclaimer block */}
      <div className="text-xs w-full px-20 max-xl:px-8 font-semibold flex flex-col gap-0.5 mb-5 text-zinc-600">
        <span>
          <b className="text-black">Disclaimer:</b> The information provided on AddressGuru India is
          submitted by users and businesses and is for general informational purposes only. All
          trademarks, logos, and brand names mentioned belong to their respective owners.
        </span>
        <br />
        <p>
          AddressGuru India is not responsible for any losses, damages, or disputes arising from
          user interactions, including but not limited to financial transactions or service
          agreements. You are free to use our platform for commercial purposes, but any other kind
          of use is strictly prohibited. We reserve the right to remove any content or Ad that does
          not comply with our posting policies. Before posting anything or becoming a partner of
          AddressGuru India, carefully review all posting guidelines.
        </p>
      </div>

      {/* Bottom dark bar — Exact AE h-[60px] bg-[#181D2D] */}
      <div className="h-[60px] w-full bg-[#181D2D] text-white flex items-center justify-between font-bold px-7 text-xs md:text-sm">
        <h3 className="text-gray-300">150+ Live Ads</h3>
        <div className="text-xs text-gray-400 font-normal hidden sm:block">
          Operated from India • Phone:{" "}
          <span className="text-white font-semibold">+91 9389775269</span>
        </div>
        <h3>
          &copy; {new Date().getFullYear()} AddressGuru | by :
          <Link
            href="https://adxventure.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-orange-400 transition-colors"
          >
            {" "}
            AdxVenture
          </Link>
        </h3>
      </div>
    </footer>
  );
}
