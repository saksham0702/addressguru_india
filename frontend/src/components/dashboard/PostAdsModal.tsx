"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Home, ShoppingBag, Briefcase, X, ArrowRight, ArrowLeft, FolderOpen } from "lucide-react";
import { useClassifieds } from "@/providers/ClassifiedsProvider";

interface PostAdsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialModule?: ModuleType;
}

type ModuleType = "business" | "property" | "marketplace" | "job";

const POST_OPTIONS: {
  type: ModuleType;
  title: string;
  subtitle: string;
  href: string;
  icon: React.ComponentType<{ size?: number }>;
  badge: string;
  accent: string;
}[] = [
  {
    type: "business",
    title: "Business Listings",
    subtitle: "Publish company profile at /{slug}, receive direct calls & leads",
    href: "/dashboard/listing-forms",
    icon: Building2,
    badge: "Free & Paid Plans",
    accent: "bg-orange-50 text-[#FF6E04] border-orange-200",
  },
  {
    type: "property",
    title: "Properties",
    subtitle: "Post flats, villas, commercial offices or plots for rent/sale",
    href: "/dashboard/properties-listing",
    icon: Home,
    badge: "INR ₹",
    accent: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    type: "job",
    title: "Jobs",
    subtitle: "Hire across Indian metros with zero agency commission",
    href: "/dashboard/jobs-listing",
    icon: Briefcase,
    badge: "Instant Applicants",
    accent: "bg-purple-50 text-purple-700 border-purple-200",
  },
  {
    type: "marketplace",
    title: "Marketplace",
    subtitle: "Sell electronics, furniture, vehicles or industrial supplies",
    href: "/dashboard/marketplace-listing",
    icon: ShoppingBag,
    badge: "Direct Buyer Chat",
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

/**
 * Reusable 2-step Post Ads selector modal:
 * Step 1: Modules (Business Listings, Properties, Jobs, Marketplace)
 * Step 2: Live Categories for the selected module
 */
export function PostAdsModal({ isOpen, onClose, initialModule }: PostAdsModalProps) {
  const router = useRouter();
  const { categories } = useClassifieds();
  const [selectedModule, setSelectedModule] = useState<(typeof POST_OPTIONS)[number] | null>(() =>
    initialModule ? POST_OPTIONS.find((o) => o.type === initialModule) || null : null
  );

  const moduleCategories = useMemo(() => {
    if (!selectedModule) return [];
    return categories.filter((c) => {
      const t = String(c.type || "business").toLowerCase();
      return t === selectedModule.type;
    });
  }, [categories, selectedModule]);

  if (!isOpen) return null;

  const handleClose = () => {
    setSelectedModule(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            {selectedModule && (
              <button
                type="button"
                onClick={() => setSelectedModule(null)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 cursor-pointer"
                aria-label="Back to modules"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <div>
              <h2 className="text-lg font-black text-gray-900">
                {selectedModule
                  ? `Select ${selectedModule.title} Category`
                  : "Post Ads — Choose a Module"}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {selectedModule
                  ? `Pick a category under ${selectedModule.title} to start your listing.`
                  : "Step 1: Select a module (Business Listings, Properties, Jobs, or Marketplace)."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {!selectedModule ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-5">
            {POST_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const catCount = categories.filter(
                (c) => String(c.type || "business").toLowerCase() === opt.type
              ).length;
              return (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => setSelectedModule(opt)}
                  className="text-left group p-4 rounded-xl border border-gray-200 hover:border-[#FF6E04] hover:shadow-md transition-all flex flex-col justify-between gap-3 bg-white cursor-pointer"
                >
                  <div className="flex items-start justify-between w-full">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${opt.accent}`}>
                      <Icon size={18} />
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      {catCount} Categories
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#FF6E04] flex items-center justify-between">
                      <span>{opt.title}</span>
                      <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </h3>
                    <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{opt.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {moduleCategories.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-gray-200 text-center space-y-3">
                <FolderOpen size={24} className="mx-auto text-gray-300" />
                <p className="text-xs text-gray-500">
                  No categories configured for {selectedModule.title} yet. You can still open the posting form directly.
                </p>
                <Link
                  href={selectedModule.href}
                  onClick={handleClose}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF6E04] hover:bg-orange-600 text-white text-xs font-bold"
                >
                  Continue to {selectedModule.title} Form <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
                  {moduleCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        handleClose();
                        router.push(`${selectedModule.href}?category=${encodeURIComponent(cat.slug)}`);
                      }}
                      className="flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:border-[#FF6E04] hover:bg-orange-50/40 text-left transition cursor-pointer"
                    >
                      <div>
                        <p className="text-xs font-bold text-gray-900">{cat.name}</p>
                        <p className="text-[10px] text-gray-400">/{cat.slug}</p>
                      </div>
                      <ArrowRight size={14} className="text-[#FF6E04]" />
                    </button>
                  ))}
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setSelectedModule(null)}
                    className="text-xs font-semibold text-gray-500 hover:text-gray-800 cursor-pointer"
                  >
                    &larr; Change Module
                  </button>
                  {selectedModule.type !== "business" && (
                    <Link
                      href={selectedModule.href}
                      onClick={handleClose}
                      className="text-xs font-bold text-[#FF6E04] hover:underline"
                    >
                      Open {selectedModule.title} Form &rarr;
                    </Link>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
