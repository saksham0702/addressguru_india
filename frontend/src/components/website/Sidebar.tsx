"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  X,
  Home,
  Briefcase,
  Building2,
  ShoppingBag,
  Tag,
  Megaphone,
  BookOpen,
  Info,
  Phone,
  ShieldCheck,
  FileCheck,
  SearchCheck,
  Sparkles,
  LogIn,
  LayoutDashboard,
  PlusCircle,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { SOCIAL_LINKS } from "@/config/socialLinks";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const MENU_ITEMS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Jobs", href: "/jobs", icon: Briefcase },
  { label: "To Let / Properties", href: "/properties", icon: Building2 },
  { label: "Marketplace", href: "/marketplace", icon: ShoppingBag },
  { label: "Our Plans", href: "/our-plans", icon: Tag },
  { label: "Advertise With Us", href: "/advertise", icon: Megaphone },
  { label: "GMB Auditor", href: "/gmb-auditor", icon: FileCheck },
  { label: "Website Audit", href: "/website-audit", icon: SearchCheck },
  { label: "Our Services", href: "/our-services", icon: Sparkles },
  { label: "Blogs", href: "/blogs", icon: BookOpen },
  { label: "About Us", href: "/about-us", icon: Info },
  { label: "Contact Us", href: "/contact-us", icon: Phone },
];

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { isAuthenticated, user, logout, openLoginModal } = useAuth();

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-[70] bg-black/50 backdrop-blur-[1px] transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Slide-out Drawer matching AE Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-[80] h-full w-[290px] sm:w-[320px] bg-white shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <Link href="/" onClick={onClose} className="flex items-center">
            <img
              src="/assets/addressguru_logo.png"
              alt="AddressGuru India"
              className="h-[34px] w-auto object-contain"
            />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-orange-200 text-[#FF6E04] hover:bg-orange-50 flex items-center justify-center transition cursor-pointer"
            aria-label="Close Menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1 orange-scrollbar">
          {isAuthenticated && user ? (
            <div className="mb-3 p-3 rounded-xl bg-orange-50/70 border border-orange-100 flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-900 truncate">{user.name}</p>
                <p className="text-[11px] text-gray-500 truncate">{user.email}</p>
              </div>
              <Link
                href="/dashboard"
                onClick={onClose}
                className="shrink-0 text-[11px] font-bold text-white bg-orange-600 hover:bg-orange-700 px-2.5 py-1 rounded-lg flex items-center gap-1"
              >
                <LayoutDashboard className="w-3 h-3" />
                Dashboard
              </Link>
            </div>
          ) : (
            <div className="mb-3 p-3 bg-[#FFF8F3] rounded-md">
              <p className="text-[13px] mb-2 text-gray-800">
                Login to post &amp; grow your business
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openLoginModal("/dashboard");
                }}
                className="flex gap-2 items-center bg-[#FF6E04] hover:bg-orange-600 px-3 py-1.5 text-sm rounded-md text-white font-semibold cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Login
              </button>
            </div>
          )}

          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition ${
                  active
                    ? "bg-[#FFF3EC] text-[#FF6E04] font-semibold"
                    : "text-gray-700 hover:bg-gray-50 hover:text-[#FF6E04]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-2 mt-2 border-t border-gray-100 space-y-1.5">
            {isAuthenticated ? (
              <>
                <Link
                  href="/dashboard/listing-forms"
                  onClick={onClose}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border-2 border-[#EE7630] text-[#EE7630] font-semibold text-xs hover:bg-[#EE7630] hover:text-white transition"
                >
                  <PlusCircle className="w-4 h-4" />
                  Post Free Ads +
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    onClose();
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-gray-100 text-gray-700 font-semibold text-xs hover:bg-gray-200 transition cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openLoginModal("/dashboard/listing-forms");
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border-2 border-[#EE7630] text-[#EE7630] font-semibold text-xs hover:bg-[#EE7630] hover:text-white transition cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Post Free Ads +
              </button>
            )}
          </div>
        </div>

        {/* Footer Social + Policy Links */}
        <div className="px-5 py-3.5 border-t border-gray-100 bg-gray-50/70">
          <div className="flex items-center justify-between mb-3">
            {SOCIAL_LINKS.filter((s) => Boolean(s.href)).map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:border-[#FF6E04] hover:scale-105 transition"
                title={s.label}
              >
                <img src={s.img} alt={s.label} className="w-3.5 h-3.5 object-contain" />
              </a>
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px] text-gray-500">
            <Link href="/privacy-policy" onClick={onClose} className="hover:text-[#FF6E04] flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Privacy Policy
            </Link>
            <Link href="/posting-rules" onClick={onClose} className="hover:text-[#FF6E04]">
              Posting Rules
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
