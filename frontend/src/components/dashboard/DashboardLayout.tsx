"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { PostAdsModal, PostAdModuleType } from "./PostAdsModal";
import {
  LayoutDashboard,
  Building2,
  Home,
  ShoppingBag,
  Briefcase,
  Users,
  MessageSquare,
  Star,
  UserCheck,
  CreditCard,
  Plus,
  Globe,
  LogOut,
  ShieldCheck,
  ShieldAlert,
  Menu,
  X,
  FileText,
} from "lucide-react";

const SIDEBAR_W = 240;
const NAVBAR_H = 70;
const RIGHT_BANNER_W = 220;

const FORM_ROUTES = [
  "/dashboard/listing-forms",
  "/dashboard/jobs-listing",
  "/dashboard/marketplace-listing",
  "/dashboard/properties-listing",
  "/dashboard/blogs/create",
  "/dashboard/blogs/update",
];

const DASHBOARD_NAV = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Listings", href: "/dashboard/listings", icon: Building2 },
  { label: "Properties", href: "/dashboard/properties", icon: Home },
  { label: "Marketplace", href: "/dashboard/marketplace", icon: ShoppingBag },
  { label: "Jobs", href: "/dashboard/jobs", icon: Briefcase },
  { label: "Blogs", href: "/dashboard/blogs", icon: FileText },
  { label: "My leads", href: "/dashboard/my-leads", icon: Users },
  { label: "My Engagements", href: "/dashboard/my-engagements", icon: MessageSquare },
  { label: "My Reviews", href: "/dashboard/my-reviews", icon: Star },
  { label: "My Reports", href: "/dashboard/my-reports", icon: ShieldAlert },
  { label: "Payment History", href: "/dashboard/payment-history", icon: CreditCard },
  { label: "My Profile", href: "/dashboard/my-profile", icon: UserCheck },
];

const MOBILE_BOTTOM_NAV = [
  { label: "Home", href: "/", icon: Home },
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "MarketPlace", href: "/dashboard/marketplace", icon: ShoppingBag },
  { label: "Jobs", href: "/dashboard/jobs", icon: Briefcase },
  { label: "Properties", href: "/dashboard/properties", icon: Building2 },
];

const VALID_MODULES: PostAdModuleType[] = ["business", "property", "marketplace", "job"];

function PostAdQueryListener({
  onTrigger,
}: {
  onTrigger: (mod?: PostAdModuleType) => void;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const shouldOpen = searchParams.get("postAd") === "true";
    if (!shouldOpen) return;
    const rawMod = searchParams.get("postModule")?.toLowerCase() as PostAdModuleType | undefined;
    const mod = rawMod && VALID_MODULES.includes(rawMod) ? rawMod : undefined;
    onTrigger(mod);

    const next = new URLSearchParams(searchParams.toString());
    next.delete("postAd");
    next.delete("postModule");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [searchParams, pathname, router, onTrigger]);

  return null;
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authReady, isAuthenticated, isAdmin, logout, openLoginModal } = useAuth();
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [postModalModule, setPostModalModule] = useState<PostAdModuleType | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarPopOpen, setAvatarPopOpen] = useState(false);

  const openPostAds = useCallback((mod?: PostAdModuleType) => {
    setPostModalModule(mod);
    setPostModalOpen(true);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-500 text-sm">
          <div className="w-7 h-7 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
          <span>Loading your dashboard...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
          <img
            src="/assets/addressguru_logo.png"
            alt="AddressGuru India"
            className="h-9 w-auto object-contain mx-auto mb-5"
          />
          <h1 className="text-xl font-bold text-gray-900">
            Sign in to access your Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-2">
            Log in with your business owner account to manage listings, leads, and reviews.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => openLoginModal(pathname || "/dashboard")}
              className="w-full py-2.5 bg-[#FF6E04] hover:bg-[#e55f00] text-white font-semibold rounded-lg text-sm transition cursor-pointer"
            >
              Login Now
            </button>
            <Link
              href="/"
              className="w-full py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium rounded-lg text-sm transition"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Full-screen wizard chrome matching AE pages/dashboard/*-listing & listing-forms
  const isFormPage = FORM_ROUTES.some((route) => pathname?.startsWith(route));
  if (isFormPage) {
    return <div className="min-h-screen bg-white">{children}</div>;
  }

  return (
    <div className="flex min-h-screen bg-white">
      {/* FIXED LEFT SIDEBAR (AE 240px on lg+) */}
      <aside
        className={`${
          mobileMenuOpen ? "fixed inset-y-0 left-0 z-50 block" : "hidden"
        } lg:block fixed left-0 top-0 h-screen w-60 z-40 bg-white border-r border-gray-200`}
        style={{ width: SIDEBAR_W }}
      >
        <div className="flex flex-col justify-between h-full overflow-y-auto custom-scrollbar">
          <div>
            {/* Mobile Close */}
            <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <img src="/assets/addressguru_logo.png" alt="AddressGuru India" className="h-7 w-auto object-contain" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* AE Circular Avatar Profile Block */}
            <div className="p-2 text-center mt-4">
              <div className="w-12 h-12 rounded-full mx-auto overflow-hidden border border-orange-200 bg-orange-500 flex items-center justify-center text-white font-bold">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-full h-full object-cover rounded-full"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  user?.name?.slice(0, 1).toUpperCase() || "P"
                )}
              </div>
              <p className="text-sm font-semibold truncate mt-2 px-3 text-gray-900">
                {user?.name || "Business Partner"}
              </p>
              <p className="text-[11px] text-gray-500 truncate px-3">
                {user?.city || "Delhi"} Account
              </p>
            </div>

            {/* AE Menu List */}
            <nav className="flex-1 py-2">
              {DASHBOARD_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`mb-1 cursor-pointer flex items-center gap-2.5 py-2 px-3 mx-2 rounded-lg transition-all ${
                      isActive
                        ? "bg-orange-500 text-white shadow-md"
                        : "text-gray-700 hover:bg-orange-100"
                    }`}
                  >
                    <Icon size={18} />
                    <span className="text-sm font-medium">{item.label}</span>
                  </Link>
                );
              })}

              <Link
                href="/"
                className="mb-1 cursor-pointer flex items-center gap-2.5 py-2 px-3 mx-2 rounded-lg text-gray-700 hover:bg-orange-100 transition-all"
              >
                <Globe size={18} />
                <span className="text-sm font-medium">Visit Website</span>
              </Link>
            </nav>
          </div>

          {/* AE Bottom Dashed Need Help + Live Support */}
          <div className="border-t p-4 border-gray-200 flex flex-col items-center gap-3">
            <Link
              href="/faq"
              className="w-[88%] mx-auto bg-[#FFF8F3] text-center flex flex-col items-center justify-around p-3 border-orange-500 border-dashed border rounded-xl hover:bg-orange-50 transition"
            >
              <h4 className="font-semibold text-xs text-gray-900">Need Help</h4>
              <p className="text-[11px] font-medium tracking-tight text-gray-600">
                Check our FAQ documentation
              </p>
            </Link>

            <Link
              href="/contact-us"
              className="bg-[#FFF8F3] border border-orange-100 flex gap-2 items-center px-4 rounded-xl text-xs font-semibold text-gray-800 py-1.5 hover:bg-orange-100/70 transition"
            >
              <span className="text-[#FF6E04] font-bold">●</span>
              <span>Live Support</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* MAIN COLUMN (lg:ml-60 matching AE SIDEBAR_W=240) */}
      <div className="flex-1 lg:ml-60 w-full lg:w-[calc(100%-240px)]">
        {/* FIXED HEADER (NAVBAR_H = 70) */}
        <header
          className="fixed top-0 left-0 lg:left-[240px] right-0 z-30 bg-white border-b border-gray-200"
          style={{ height: NAVBAR_H }}
        >
          <nav className="w-full h-full px-3 lg:px-6 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label="Toggle Menu"
              >
                <Menu size={20} />
              </button>

              <Link href="/" className="shrink-0">
                <img
                  src="/assets/addressguru_logo.png"
                  alt="AddressGuru India"
                  className="h-8 w-28 lg:h-10 lg:w-40 object-contain"
                />
              </Link>
            </div>

            <div className="flex items-center gap-2 lg:gap-4">
              {isAdmin && (
                <Link
                  href="/admin"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-purple-200 bg-purple-50 text-purple-700 text-xs font-semibold hover:bg-purple-100"
                >
                  <ShieldCheck size={14} /> Admin Panel
                </Link>
              )}

              {/* Post Ads — Desktop */}
              <button
                type="button"
                onClick={() => openPostAds()}
                className="hidden lg:block px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-semibold rounded-md shadow-sm hover:shadow-md hover:scale-105 transition duration-300 cursor-pointer"
              >
                Post Your Ads +
              </button>

              {/* Avatar Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAvatarPopOpen((v) => !v)}
                  className="w-8 h-8 lg:w-9 lg:h-9 border border-orange-500 text-orange-500 rounded-full flex items-center justify-center text-sm lg:text-base font-semibold cursor-pointer hover:scale-105 transition-all"
                >
                  {user?.name?.slice(0, 1).toUpperCase() || "P"}
                </button>

                {avatarPopOpen && (
                  <div className="absolute right-0 top-11 lg:top-12 w-52 bg-white rounded-xl shadow-lg border border-orange-200 py-4 flex flex-col items-center gap-3 z-50">
                    <p className="text-gray-800 font-semibold text-sm px-3 truncate max-w-full">
                      Welcome {user?.name}
                    </p>
                    <div className="w-[80%] h-px bg-gray-200" />
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarPopOpen(false);
                        logout();
                        router.push("/");
                      }}
                      className="w-[80%] py-1.5 bg-red-500 text-white rounded-md hover:bg-red-600 transition text-sm flex items-center justify-center gap-1.5"
                    >
                      <LogOut size={14} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </nav>
        </header>

        {/* SCROLLING CONTENT AREA matching AE xl:mr-[220px] */}
        <main
          className="md:px-3 px-2 lg:px-6 pt-3 lg:pt-4 pb-24 lg:pb-8 xl:mr-[220px]"
          style={{
            marginTop: NAVBAR_H,
            minHeight: `calc(100vh - ${NAVBAR_H}px)`,
          }}
        >
          {children}
        </main>
      </div>

      {/* RIGHT FIXED AD BANNER matching AE RIGHT_BANNER_W = 220 on xl+ */}
      <aside
        className="hidden xl:block fixed right-0 z-20"
        style={{
          top: NAVBAR_H,
          width: RIGHT_BANNER_W,
          height: `calc(100vh - ${NAVBAR_H}px)`,
        }}
      >
        <div className="h-full py-6 pr-6 pl-3">
          <Link href="/our-plans" className="block h-full">
            <img
              src="/assets/ads-banner-dashboard.jpeg"
              alt="Promote Business on AddressGuru India"
              className="w-full h-full object-contain rounded-lg"
            />
          </Link>
        </div>
      </aside>

      {/* MOBILE BOTTOM NAV matching AE MobileBottomNav */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 flex"
        style={{ boxShadow: "0 -2px 12px rgba(0,0,0,0.06)" }}
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 relative transition-all"
            >
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-b-full bg-orange-500" />
              )}
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-xl ${
                  isActive ? "bg-orange-50" : ""
                }`}
              >
                <Icon size={18} className={isActive ? "text-orange-500" : "text-gray-400"} />
              </div>
              <span
                className={`text-[10px] font-semibold ${
                  isActive ? "text-orange-500" : "text-gray-400"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Floating Post-Ad button on mobile/tablet */}
      <button
        type="button"
        onClick={() => openPostAds()}
        className="lg:hidden fixed bottom-20 right-5 z-40 w-14 h-14 rounded-full bg-orange-500 text-white shadow-lg flex items-center justify-center active:scale-95 transition"
        aria-label="Post your ad"
      >
        <Plus size={26} />
      </button>

      <Suspense fallback={null}>
        <PostAdQueryListener onTrigger={openPostAds} />
      </Suspense>

      <PostAdsModal
        isOpen={postModalOpen}
        onClose={() => {
          setPostModalOpen(false);
          setPostModalModule(undefined);
        }}
        initialModule={postModalModule}
      />
    </div>
  );
}
