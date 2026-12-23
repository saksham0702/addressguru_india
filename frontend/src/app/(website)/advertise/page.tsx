"use client";

import React, { useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useInView } from "framer-motion";
import { ArrowRight, Check, ChevronDown, X } from "lucide-react";
import { useToast } from "@/providers/ToastProvider";

const CITIES = ["Delhi NCR", "Mumbai", "Bengaluru", "Hyderabad", "Pune"];
const LISTING_TYPES = ["Business Listing", "Property", "Job Posting", "Marketplace Item"];

const STEPS = [
  {
    n: "1",
    title: "Tell us about your listing",
    body: "Share a few details about your Indian business, property or vacancy — it takes under two minutes.",
  },
  {
    n: "2",
    title: "We match you with a specialist",
    body: "An SEO, ads or property growth expert reviews your profile and crafts a city-targeted visibility plan.",
  },
  {
    n: "3",
    title: "You start hearing from real buyers",
    body: "Verified local customers reach out via direct call and WhatsApp from day one, with tracked reporting.",
  },
];

const PLANS = [
  {
    name: "Starter",
    price: "₹1,999",
    tagline: "For a single listing that needs to stand out locally.",
    highlighted: false,
    features: [
      "AG Verified premium listing badge",
      "Up to 25 qualified enquiries per month",
      "Monthly impressions & call summary",
      "Live in 1 metro city of your choice",
      "Priority email support",
    ],
  },
  {
    name: "Growth",
    price: "₹4,999",
    tagline: "For growing brands wanting a steady stream of local leads.",
    highlighted: true,
    tag: "Most requested",
    features: [
      "Everything in Starter",
      "Up to 75 qualified leads per month",
      "Gold Trusted Partner badge & featured slot",
      "Google + Meta local ads managed for you",
      "Live across 3 Indian metro cities",
      "WhatsApp support & monthly strategy review",
    ],
  },
  {
    name: "Enterprise",
    price: "₹9,999",
    tagline: "For multi-branch portfolios needing dominant city reach.",
    highlighted: false,
    features: [
      "Everything in Growth",
      "Unlimited qualified leads & calls",
      "Pan-India category banner ad campaigns",
      "Dedicated account manager & local SEO team",
      "Custom promoted micro-landing page",
      "Weekly performance audits",
    ],
  },
];

const EXPERTS = [
  {
    name: "Aarav Sharma",
    role: "Local SEO Lead",
    focus: "Ranks your business on top searches",
    img: "https://i.pravatar.cc/300?img=12",
  },
  {
    name: "Neha Kulkarni",
    role: "Performance Ads Specialist",
    focus: "Manages your Google & Meta campaigns",
    img: "https://i.pravatar.cc/300?img=47",
  },
  {
    name: "Rohan Deshmukh",
    role: "Real Estate Growth Advisor",
    focus: "Positions luxury & rental listings",
    img: "https://i.pravatar.cc/300?img=51",
  },
  {
    name: "Ananya Iyer",
    role: "Business Onboarding Manager",
    focus: "Turns enquiries into loyal buyers",
    img: "https://i.pravatar.cc/300?img=32",
  },
  {
    name: "Kabir Malhotra",
    role: "Partner Success Lead",
    focus: "Your dedicated point of contact",
    img: "https://i.pravatar.cc/300?img=45",
  },
];

const RESULTS = [
  {
    caption: "Bandra West SaaS Consultancy",
    metric: "46 direct calls in 3 weeks",
    img: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=700&h=550&fit=crop&q=80",
  },
  {
    caption: "Gurugram Multi-brand Garage",
    metric: "3.2x more bookings in 15 days",
    img: "https://images.unsplash.com/photo-1613214149922-f1809c99b414?w=700&h=550&fit=crop&q=80",
  },
  {
    caption: "Indiranagar Wedding Caterers",
    metric: "Fully booked weekend season",
    img: "https://images.unsplash.com/photo-1555244162-803834f70033?w=700&h=550&fit=crop&q=80",
  },
  {
    caption: "South Delhi Residential Apartments",
    metric: "34 verified site visits booked",
    img: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=700&h=550&fit=crop&q=80",
  },
];

function Counter({ value, suffix = "", duration = 1.4 }: { value: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [isInView, value, duration]);

  return (
    <span ref={ref}>
      {display.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

export default function AdvertisePage() {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [selectedExpert, setSelectedExpert] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    name: "",
    business: "",
    phone: "",
    email: "",
    city: CITIES[0],
    type: LISTING_TYPES[0],
    notes: "",
  });

  const openModal = ({ plan = null, expert = null }: { plan?: string | null; expert?: string | null } = {}) => {
    setSelectedPlan(plan);
    setSelectedExpert(expert);
    setSubmitted(false);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      showToast("Please enter your name and mobile number.", "error");
      return;
    }
    setSubmitted(true);
    showToast("Advertising consultation requested! Our advisor will contact you soon.");
  };

  return (
    <div className="h-auto flex flex-col items-center w-full bg-[#F8F7F7]">
      {/* Exact AE Advertise container: md:w-[80%] max-w-[98%] w-full bg-white md:px-10 px-4 py-8 sm:py-12 */}
      <div className="flex flex-col xl:w-[80%] w-full relative bg-white md:px-10 px-4 py-8 sm:py-12 shadow-2xs">
        <main className="flex flex-col divide-y divide-gray-100">
          {/* HeroSection matching AE HeroSection.js */}
          <section className="relative pb-12 sm:pb-16 pt-2">
            <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] items-start">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3.5 py-1 text-xs sm:text-sm text-gray-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#EF5F1D]" />
                  <span>Now onboarding in Delhi NCR, Mumbai, Bengaluru, Hyderabad &amp; Pune</span>
                </div>

                <h1 className="mt-5 text-3xl sm:text-4xl lg:text-[40px] font-medium text-gray-900 leading-[1.15] max-w-xl">
                  Get Your Listing in Front of{" "}
                  <span className="text-[#EF5F1D]">Buyers Who Are Already Searching</span>
                </h1>

                <p className="mt-4 text-sm sm:text-base text-gray-600 leading-relaxed max-w-lg">
                  AddressGuru India puts your business, property, job or classified in front of high-intent customers — with verified placement, managed ad campaigns and tracked leads delivered directly to you.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openModal()}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EF5F1D] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#d85215] cursor-pointer"
                  >
                    <span>Book a Free Session</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#plans"
                    className="inline-flex items-center justify-center rounded-full border border-gray-200 bg-white px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
                  >
                    Compare Plans
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7">
                  <p className="text-xs sm:text-sm text-gray-500">Lead activity across active listings</p>
                  <p className="mt-2 text-3xl sm:text-4xl font-medium text-gray-900">
                    <Counter value={1420} suffix="+" />
                  </p>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">enquiries delivered this month</p>

                  <div className="mt-6 grid grid-cols-2 gap-6 border-t border-gray-100 pt-5">
                    <div>
                      <p className="text-xl sm:text-2xl font-medium text-gray-900">
                        <Counter value={8} suffix=" min" />
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">avg. response time</p>
                    </div>
                    <div>
                      <p className="text-xl sm:text-2xl font-medium text-gray-900">
                        <Counter value={10} suffix="+" />
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">major Indian metros</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>

          {/* HowItWorksSection */}
          <section id="how-it-works" className="py-12 sm:py-16">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-medium text-gray-900">
                Three steps to your next lead
              </h2>
              <p className="mt-2 text-sm sm:text-base text-gray-500 leading-relaxed">
                From submission to live verified traffic — it takes under 48 hours.
              </p>
            </div>

            <div className="mt-10 grid gap-8 sm:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.n}>
                  <span className="text-4xl sm:text-5xl font-medium text-[#EF5F1D]/20 leading-none block">
                    0{step.n}
                  </span>
                  <h3 className="mt-3 text-base sm:text-lg font-medium text-gray-900">{step.title}</h3>
                  <p className="mt-2 text-sm text-gray-500 leading-relaxed">{step.body}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ResultsShowcase */}
          <section id="results" className="py-12 sm:py-16">
            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl font-medium text-gray-900">
                Recent placements &amp; outcomes
              </h2>
              <p className="mt-2 text-sm sm:text-base text-gray-500 max-w-md leading-relaxed">
                Real Indian listings we promoted — and the verified customer enquiries they generated.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {RESULTS.map((item) => (
                <div
                  key={item.caption}
                  className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-900"
                >
                  <img
                    src={item.img}
                    alt={item.caption}
                    className="h-60 sm:h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <p className="text-xs sm:text-sm text-white/80">{item.caption}</p>
                    <p className="text-base sm:text-lg font-medium text-white mt-1">{item.metric}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* PlansSection */}
          <section id="plans" className="py-12 sm:py-16">
            <div className="text-center max-w-xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-medium text-gray-900">
                Choose how visible you want to be
              </h2>
              <p className="mt-2 text-sm sm:text-base text-gray-500 leading-relaxed">
                Every plan includes an AG Verified badge and dedicated account specialist tracking your enquiries.
              </p>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={`flex flex-col rounded-2xl bg-white p-6 sm:p-7 ${
                    plan.highlighted ? "border-2 border-[#EF5F1D]" : "border border-gray-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg sm:text-xl font-medium text-gray-900">{plan.name}</h3>
                    {plan.tag && (
                      <span className="rounded-full bg-orange-50 border border-orange-200 px-3 py-0.5 text-xs font-medium text-[#EF5F1D]">
                        {plan.tag}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-gray-500">{plan.tagline}</p>
                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-medium text-gray-900">{plan.price}</span>
                    <span className="text-xs sm:text-sm text-gray-500">/ month</span>
                  </div>
                  <ul className="mt-6 flex flex-1 flex-col gap-3">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-600">
                        <Check className="w-4 h-4 mt-0.5 shrink-0 text-[#EF5F1D]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => openModal({ plan: plan.name })}
                      className={`w-full rounded-full px-5 py-2.5 text-sm font-medium transition cursor-pointer ${
                        plan.highlighted
                          ? "bg-[#EF5F1D] text-white hover:bg-[#d85215]"
                          : "bg-gray-900 text-white hover:bg-black"
                      }`}
                    >
                      Book a Free Session
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ExpertsSection */}
          <section id="experts" className="py-12 sm:py-16">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-medium text-gray-900">
                Talk to someone who&apos;s done this before
              </h2>
              <p className="mt-2 text-sm sm:text-base text-gray-500 leading-relaxed">
                Every growth plan comes with a specialist assigned directly to your listing.
              </p>
            </div>

            <div className="mt-8 grid gap-5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
              {EXPERTS.map((ex) => (
                <div
                  key={ex.name}
                  className="flex flex-col items-center rounded-2xl border border-gray-200 bg-white p-5 text-center hover:border-gray-300 transition"
                >
                  <img
                    src={ex.img}
                    alt={ex.name}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover"
                  />
                  <p className="mt-3 text-sm sm:text-base font-medium text-gray-900">{ex.name}</p>
                  <p className="mt-0.5 text-xs font-medium text-[#EF5F1D]">{ex.role}</p>
                  <p className="mt-1 text-xs text-gray-500 line-clamp-2">{ex.focus}</p>
                  <button
                    type="button"
                    onClick={() => openModal({ expert: ex.name })}
                    className="mt-4 w-full rounded-full border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                  >
                    Book a session
                  </button>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>

      {/* AE LeadModal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-[#1C1D21]/50 backdrop-blur-sm"
              onClick={() => setModalOpen(false)}
            />
            <motion.div
              className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white sm:rounded-3xl p-6 sm:p-8"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
            >
              <div className="flex items-start justify-between pb-4 border-b border-gray-100">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {submitted ? "Request Received!" : "Book a Free Advertising Session"}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {selectedPlan ? `${selectedPlan} Plan · ` : ""}
                    {selectedExpert ? `With ${selectedExpert} · ` : ""}
                    No obligation, quick 10-minute growth call.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-gray-100"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {submitted ? (
                <div className="py-10 text-center space-y-3">
                  <div className="w-14 h-14 bg-orange-50 text-[#EF5F1D] rounded-full flex items-center justify-center mx-auto">
                    <Check className="w-7 h-7" />
                  </div>
                  <p className="text-sm text-gray-700">
                    Thank you, <strong>{form.name}</strong>. Our specialist will call{" "}
                    <strong>{form.phone}</strong> shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-6 py-2.5 rounded-full bg-[#EF5F1D] text-white text-xs font-bold"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5 pt-4 overflow-y-auto">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Your Full Name *"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-[#EF5F1D]"
                    />
                    <input
                      type="text"
                      placeholder="Business / Brand Name"
                      value={form.business}
                      onChange={(e) => setForm({ ...form, business: e.target.value })}
                      className="px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-[#EF5F1D]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="tel"
                      placeholder="Mobile (+91) *"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-[#EF5F1D]"
                    />
                    <input
                      type="email"
                      placeholder="Work Email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-[#EF5F1D]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="relative">
                      <select
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg bg-white outline-none focus:border-[#EF5F1D]"
                      >
                        {CITIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <div className="relative">
                      <select
                        value={form.type}
                        onChange={(e) => setForm({ ...form, type: e.target.value })}
                        className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg bg-white outline-none focus:border-[#EF5F1D]"
                      >
                        {LISTING_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Goals or notes (optional)"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg outline-none focus:border-[#EF5F1D] resize-none"
                  />
                  <button
                    type="submit"
                    className="w-full py-3 rounded-full bg-[#EF5F1D] hover:bg-[#d85215] text-white text-sm font-semibold cursor-pointer"
                  >
                    Submit Advertising Enquiry
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
