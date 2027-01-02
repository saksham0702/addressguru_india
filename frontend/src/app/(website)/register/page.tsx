"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Phone, Lock, User, Eye, EyeOff, Search, ChevronDown } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import CountryCodePhoneInput from "@/components/common/CountryCodePhoneInput";
import { DEFAULT_COUNTRY_CODE, validatePhoneDigits } from "@/utils/phone";
import { LastBannerSection } from "@/components/website/HomeSections";

function NumberCard({
  img,
  color,
  number,
  text,
}: {
  img: string;
  color: string;
  number: string;
  text: string;
}) {
  return (
    <div
      style={{ backgroundColor: color }}
      className="max-md:h-14 max-md:w-full rounded-xl p-1 min-w-[125px] shadow-md"
    >
      <div className="h-full w-full border border-white border-dashed rounded-xl flex max-md:flex-row md:flex-col items-center max-md:gap-3 md:gap-1 px-3 py-2">
        <img
          src={`/assets/register/${img}.svg`}
          alt={text}
          className="h-7 w-7 shrink-0 object-contain"
        />
        <div className="max-md:leading-tight text-left md:text-center">
          <p className="font-bold text-lg max-md:text-sm text-gray-900 leading-none">
            {number === "Live" ? number : `${number}+`}
          </p>
          <p className="whitespace-nowrap text-[10px] font-semibold text-gray-700 mt-0.5">{text}</p>
        </div>
      </div>
    </div>
  );
}

const REGISTER_STEPS = [
  {
    icon: "/assets/register/create-account.png",
    title: "Create Account",
    text: "Enter your name, +91 mobile & email in 30 seconds.",
  },
  {
    icon: "/assets/register/business-category.png",
    title: "Select Category",
    text: "Choose your primary service category, hours & city.",
  },
  {
    icon: "/assets/register/add-business.png",
    title: "Publish Free",
    text: "Upload photos & go live across India with verified badge.",
  },
];

const REVIEWS = [
  {
    name: "Vikramaditya Joshi",
    role: "Managing Partner, Joshi Legal Delhi",
    text: "Within 3 weeks of listing on AddressGuru India, we received 18 verified corporate inquiries directly via WhatsApp.",
  },
  {
    name: "Meera Nair",
    role: "Director, Nair Interior Studio Kochi",
    text: "Clean business profile layout, gallery showcase, and zero commission middlemen made this our highest ROI local directory.",
  },
  {
    name: "Siddharth Verma",
    role: "Founder, Apex Car Care Gurugram",
    text: "Our verified profile ranks right at the top for local searchers. Daily direct phone calls have grown steadily.",
  },
];

const REGISTER_FAQS = [
  {
    cat: "Listing",
    q: "How long does it take to get my business listed?",
    a: "Creating your business listing takes under 2 minutes. Our moderation team reviews new submissions within 24 hours.",
  },
  {
    cat: "Register",
    q: "Is listing my business on AddressGuru India really free?",
    a: "Yes! Our core listing plan is 100% free forever with address, contact info, map pin, and gallery photos.",
  },
  {
    cat: "Payments",
    q: "How can I upgrade for Gold Trusted visibility?",
    a: "Once registered, head to Dashboard -> Plans & Upgrades to pick Silver, Gold Trusted, or Platinum City Leader in INR.",
  },
  {
    cat: "AddressGuru Mobile App",
    q: "Will I receive instant lead notifications?",
    a: "Yes, enquiries submitted on your storefront appear immediately in your User Dashboard and email inbox.",
  },
];

export default function RegisterBusinessPage() {
  const router = useRouter();
  const { register, verifyEmailOtp, resendEmailOtp } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [reviewIdx, setReviewIdx] = useState(0);
  const [faqQuery, setFaqQuery] = useState("");
  const [activeCat, setActiveCat] = useState("All");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const t = setInterval(() => {
      setReviewIdx((p) => (p + 1) % REVIEWS.length);
    }, 3500);
    return () => clearInterval(t);
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const phoneErr = validatePhoneDigits(mobile, countryCode, "Mobile number");
    if (!fullName.trim() || !email.trim()) {
      showToast("Please fill your full name and business email.", "error");
      return;
    }
    if (phoneErr) {
      showToast(phoneErr, "error");
      return;
    }
    if (!password || password.length < 6) {
      showToast("Password must be at least 6 characters", "error");
      return;
    }
    setSubmitting(true);
    try {
      await register({
        name: fullName.trim(),
        email: email.trim(),
        password,
        phone: mobile.trim(),
        countryCode,
      });
      setOtpStep(true);
      showToast("OTP sent to your email! Please enter the 6-digit code.");
    } catch (err: any) {
      showToast(err?.message || "Failed to register", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      showToast("Please enter a valid 6-digit OTP", "error");
      return;
    }
    setSubmitting(true);
    try {
      await verifyEmailOtp(email.trim(), otp.trim());
      showToast("Email verified! Welcome to your dashboard.");
      router.push("/dashboard");
    } catch (err: any) {
      showToast(err?.message || "Invalid or expired OTP", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      await resendEmailOtp(email.trim());
      showToast("A new OTP has been sent to your email.");
    } catch (err: any) {
      showToast(err?.message || "Failed to resend OTP", "error");
    }
  };

  const filteredFaqs = REGISTER_FAQS.filter((item) => {
    const catMatch = activeCat === "All" || item.cat === activeCat;
    const textMatch =
      !faqQuery.trim() || `${item.q} ${item.a}`.toLowerCase().includes(faqQuery.toLowerCase());
    return catMatch && textMatch;
  });

  return (
    <div className="h-full w-full flex flex-col items-center bg-[#F8F7F7] overflow-hidden pb-10">
      {/* Exact AE container: md:w-[80%] max-md:w-full bg-white */}
      <div className="w-full mx-auto bg-white shadow-2xs">
        {/* Desktop Hero Section matching AE #FFF8F3 + orange circle + floating NumberCards */}
        <div className="max-md:hidden relative overflow-hidden bg-[#FFF8F3] p-8 min-h-[520px]">
          <div className="relative z-20 max-w-xl">
            <h1 className="font-bold text-3xl text-gray-900 leading-tight">
              List Your Business in 2 Min{" "}
              <strong className="text-orange-500">- Absolutely Free!</strong>
            </h1>
            <p className="font-medium text-lg text-gray-700 mt-1">
              Trusted by Businesses Across India
            </p>

            {/* Embedded Compact AE RegistrationForm Card */}
            {otpStep ? (
              <form
                onSubmit={handleVerifyOtp}
                className="mt-8 w-[360px] bg-white rounded-xl border border-orange-100 shadow-lg p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-gray-900">Verify Your Email OTP</h2>
                <p className="text-xs text-gray-500">
                  Enter the 6-digit OTP sent to <strong>{email}</strong>
                </p>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full text-center tracking-widest font-bold text-base border border-gray-300 rounded-md px-3 py-2.5 focus:outline-none focus:border-[#FF6E04]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-[#FF6E04] hover:bg-orange-600 text-white text-sm font-bold rounded-md transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Verifying..." : "Verify OTP & Continue →"}
                </button>
                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    className="text-[#FF6E04] font-semibold hover:underline cursor-pointer"
                  >
                    Resend OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => setOtpStep(false)}
                    className="text-gray-500 hover:underline cursor-pointer"
                  >
                    Change Email
                  </button>
                </div>
              </form>
            ) : (
            <form
              onSubmit={handleRegister}
              className="mt-8 w-[360px] bg-white rounded-xl border border-orange-100 shadow-lg p-5 space-y-3"
            >
              <h2 className="text-sm font-bold text-gray-900">Create Business Account</h2>

              <div className="flex items-center border border-gray-300 rounded-md px-3 py-2 focus-within:border-[#FF6E04]">
                <User className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
                <input
                  type="text"
                  placeholder="Full Name *"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-sm outline-none bg-transparent"
                />
              </div>

              <div className="flex items-center border border-gray-300 rounded-md px-3 py-2 focus-within:border-[#FF6E04]">
                <Mail className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
                <input
                  type="email"
                  placeholder="Business Email *"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm outline-none bg-transparent"
                />
              </div>

              <CountryCodePhoneInput
                rounded="rounded-md"
                countryCode={countryCode}
                setCountryCode={setCountryCode}
                value={mobile}
                onValueChange={setMobile}
                placeholder="Mobile Number *"
              />

              <div className="flex items-center border border-gray-300 rounded-md px-3 py-2 focus-within:border-[#FF6E04]">
                <Lock className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
                <input
                  type={showPass ? "text" : "password"}
                  placeholder="Create Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-sm outline-none bg-transparent"
                />
                <button type="button" onClick={() => setShowPass((v) => !v)} className="text-gray-400">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#FF6E04] hover:bg-orange-600 text-white text-sm font-bold rounded-md transition cursor-pointer"
              >
                Register &amp; List Business Free →
              </button>

              <p className="text-[11px] text-center text-gray-500">
                Already listed?{" "}
                <Link href="/login" className="text-[#FF6E04] font-semibold hover:underline">
                  Login here
                </Link>
              </p>
            </form>
            )}
          </div>

          <img
            src="/assets/register/man-phone.png"
            alt="List Business on AddressGuru India"
            className="h-[68%] w-auto absolute bottom-0 right-16 z-20 object-contain pointer-events-none"
          />

          {/* Giant Orange Circle & NumberCards */}
          <div className="rounded-full h-[640px] w-[640px] absolute bg-orange-500 -right-28 top-16 z-10">
            <div className="absolute top-16 left-6 z-30">
              <NumberCard img="leads" color="#FFF1BF" number="5 Lakhs" text="Leads Generated" />
            </div>
            <div className="absolute top-10 right-36 z-30">
              <NumberCard img="daily-calls" color="#FCE1C4" number="10k" text="Direct Call Daily" />
            </div>
            <div className="absolute -top-6 left-52 z-30">
              <NumberCard img="verified-business" color="#F8D4FC" number="45k" text="Verified Businesses" />
            </div>
            <div className="absolute top-52 -left-8 z-30">
              <NumberCard img="whatsapp" color="#C4F4D2" number="45k" text="WhatsApp Leads" />
            </div>
            <div className="absolute top-88 left-6 z-30">
              <NumberCard img="live" color="#9FD4FF" number="Live" text="Direct Chat" />
            </div>
          </div>
        </div>

        {/* Mobile Hero Section */}
        <div className="md:hidden bg-[#FFF8F3] px-4 py-6 space-y-5">
          <div className="text-center">
            <h1 className="font-bold text-2xl text-gray-900">
              List Your Business in 2 Min{" "}
              <strong className="text-orange-500">- Absolutely Free!</strong>
            </h1>
            <p className="text-xs font-medium text-gray-600 mt-1">
              Trusted by Businesses Across India
            </p>
          </div>

          <form onSubmit={handleRegister} className="bg-white rounded-xl p-4 shadow-md space-y-3 border border-orange-100">
            <input
              type="text"
              placeholder="Full Name *"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md"
            />
            <input
              type="email"
              placeholder="Email Address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md"
            />
            <CountryCodePhoneInput
              rounded="rounded-md"
              countryCode={countryCode}
              setCountryCode={setCountryCode}
              value={mobile}
              onValueChange={setMobile}
              placeholder="Mobile Number *"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-[#FF6E04] text-white text-xs font-bold rounded-md"
            >
              Register Free →
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2.5">
            <NumberCard img="leads" color="#FFF1BF" number="5 Lakhs" text="Leads Generated" />
            <NumberCard img="daily-calls" color="#FCE1C4" number="10k" text="Direct Calls" />
            <NumberCard img="verified-business" color="#F8D4FC" number="45k" text="Verified Businesses" />
            <NumberCard img="whatsapp" color="#C4F4D2" number="45k" text="WhatsApp Leads" />
          </div>
        </div>

        {/* HowDoesItWork matching AE */}
        <div className="w-full flex justify-center py-14 px-4">
          <div className="bg-white md:shadow-lg rounded-xl md:border border-gray-100 md:w-[82%] w-full flex flex-col gap-8 items-center text-center py-10 px-6">
            <div>
              <h2 className="md:text-3xl text-xl font-semibold text-gray-900">
                How does AddressGuru India work?
              </h2>
              <p className="text-xs md:text-sm font-medium text-gray-600 mt-1">
                List Your Business for FREE - Just 3 Easy Steps!
              </p>
            </div>

            <div className="flex flex-col md:flex-row items-center justify-center gap-6">
              {REGISTER_STEPS.map((item, idx) => (
                <React.Fragment key={item.title}>
                  <div className="flex flex-col items-center text-center max-w-[200px] gap-2">
                    <img src={item.icon} alt={item.title} className="w-16 md:w-20 h-auto object-contain" />
                    <h3 className="font-semibold text-base text-[#323232]">{item.title}</h3>
                    <p className="text-xs text-gray-600">{item.text}</p>
                  </div>
                  {idx < REGISTER_STEPS.length - 1 && (
                    <span className="text-[#FF6E04] font-black text-2xl max-md:rotate-90">→</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* Customer Success Stories matching AE #E8F4FF */}
        <div className="w-full bg-[#E8F4FF] md:flex items-center justify-between py-10 px-6 md:px-12 gap-8">
          <div className="md:w-[360px] space-y-3">
            <h3 className="md:text-2xl text-xl text-[#323232] font-extrabold">
              Our Customer Success Stories
            </h3>
            <p className="font-medium text-xs md:text-sm text-gray-700">
              <strong className="text-lg text-orange-500 font-bold">45,000+</strong> businesses trust AddressGuru India to bring them closer to local buyers and grow revenue.
            </p>
            <h4 className="text-lg font-extrabold text-orange-500">Hurry, be one of them!</h4>
          </div>

          <div className="flex-1 max-w-xl bg-orange-500 text-white rounded-2xl p-6 shadow-xl mt-6 md:mt-0">
            <p className="text-sm leading-relaxed italic">
              &ldquo;{REVIEWS[reviewIdx].text}&rdquo;
            </p>
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/25">
              <div>
                <p className="text-sm font-bold">{REVIEWS[reviewIdx].name}</p>
                <p className="text-[11px] text-orange-100">{REVIEWS[reviewIdx].role}</p>
              </div>
              <div className="flex gap-1.5">
                {REVIEWS.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setReviewIdx(i)}
                    className={`h-2 rounded-full transition-all ${
                      i === reviewIdx ? "w-5 bg-white" : "w-2 bg-white/40"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Customer Care Showcase matching AE CustomerCare.js */}
        <div className="w-full flex flex-col md:flex-row items-center justify-between py-12 px-6 md:px-10 gap-8">
          <div className="space-y-4 md:w-1/2">
            <h3 className="text-2xl md:text-3xl font-bold text-gray-900">
              <span className="text-[#FF6E04]">Complete Care</span> Every Step of the Way
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Dedicated merchant onboarding team in India assisting with photo optimization, Google Maps pin accuracy, and category placement.
            </p>
            <div className="grid grid-cols-3 gap-3 pt-2">
              <img src="/assets/register/customer-care-left1.png" alt="Care 1" className="rounded-xl w-full h-28 object-cover border border-gray-100" />
              <img src="/assets/register/customer-care-left2.png" alt="Care 2" className="rounded-xl w-full h-28 object-cover border border-gray-100" />
              <img src="/assets/register/customer-care-left3.png" alt="Care 3" className="rounded-xl w-full h-28 object-cover border border-gray-100" />
            </div>
          </div>

          <div className="md:w-1/2 rounded-2xl bg-[#FF6E04] text-white p-7 space-y-4 shadow-lg">
            <h4 className="text-lg font-bold">Direct Support Hotline</h4>
            <p className="text-xs text-orange-50 leading-relaxed">
              Need help setting up your storefront or upgrading to Gold Trusted Partner? Call our merchant desk directly.
            </p>
            <a
              href="tel:+919389775269"
              className="inline-flex items-center gap-2 bg-white text-black px-5 py-2.5 rounded-lg text-xs font-bold shadow-xs"
            >
              <Phone className="w-4 h-4 text-[#FF6E04]" /> Call Now: +91 9389775269
            </a>
            <div className="pt-2">
              <p className="font-bold uppercase text-xs mb-2">Download Our App Today</p>
              <div className="flex gap-3">
                <img src="/assets/Png/last-banner/play-store.webp" alt="Google Play" width={120} height={36} loading="lazy" decoding="async" className="h-9 w-auto object-contain" />
                <img src="/assets/Png/last-banner/app-store.webp" alt="App Store" width={120} height={36} loading="lazy" decoding="async" className="h-9 w-auto object-contain" />
              </div>
            </div>
          </div>
        </div>

        {/* NeedSupport + FAQ matching AE Register bottom */}
        <div className="flex flex-col md:flex-row justify-between px-4 md:px-8 py-8 gap-6 border-t border-gray-100">
          <div className="bg-[#FFFAF6] md:w-72 w-full rounded-3xl p-6 flex flex-col items-center text-center justify-center border border-orange-100 shrink-0">
            <img
              src="/assets/register/support-illustrator.png"
              alt="Support"
              className="h-44 w-auto object-contain mb-3"
            />
            <h4 className="font-semibold text-xl text-gray-900 mb-3">
              Not finding the help you need?
            </h4>
            <Link
              href="/contact-us"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition"
            >
              Need Support
            </Link>
          </div>

          <div className="flex-1 border border-gray-200 rounded-3xl overflow-hidden">
            <div className="relative bg-[#E8F4FF] p-6 space-y-3 overflow-hidden">
              <img
                src="/assets/register/FAQ-balls.png"
                alt=""
                className="hidden sm:block h-28 w-44 absolute top-4 right-10 pointer-events-none opacity-80"
              />
              <h3 className="font-bold text-3xl text-gray-900 relative z-10">FAQ</h3>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
                <p className="text-xs font-medium text-gray-700">Quick answers for new merchants</p>
                <div className="flex items-center bg-white border border-gray-200 rounded-lg px-3 py-1.5 sm:w-64">
                  <Search className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
                  <input
                    type="text"
                    value={faqQuery}
                    onChange={(e) => setFaqQuery(e.target.value)}
                    placeholder="SEARCH YOUR QUERY..."
                    className="w-full text-xs outline-none bg-transparent"
                  />
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap gap-2">
                {["All", "Listing", "Register", "Payments", "AddressGuru Mobile App"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setActiveCat(c)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full transition cursor-pointer ${
                      activeCat === c
                        ? "bg-orange-500 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-orange-50"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-gray-200">
                {filteredFaqs.map((faq, i) => (
                  <div key={i} className="py-3">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="w-full flex items-center justify-between text-left gap-3"
                    >
                      <span className="text-sm font-semibold text-gray-900">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-gray-500 transition-transform ${
                          openFaq === i ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {openFaq === i && (
                      <p className="text-xs text-gray-600 mt-2 leading-relaxed">{faq.a}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <LastBannerSection />
      </div>
    </div>
  );
}
