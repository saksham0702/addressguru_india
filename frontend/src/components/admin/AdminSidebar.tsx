"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Layers2,
  MapPin,
  ShoppingBag,
  MessageSquareQuote,
  Users,
  Headphones,
  CreditCard,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Globe,
  ShieldCheck,
  FileCheck2,
  Mail,
  UserCheck,
  ReceiptIndianRupee,
  FileText,
  BookOpen,
  Sliders,
  Link2Off,
  SearchCheck,
  MessageCircle,
  MapPinned,
  Sparkles,
  BarChart3,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { apiClient } from "@/lib/http/apiClient";
import { cn } from "@/utils/cn";

interface NavItem {
  title: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  children?: { title: string; href: string; badge?: number }[];
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authReady, logout } = useAuth();
  const [badges, setBadges] = useState({
    businesses: 0,
    properties: 0,
    marketplace: 0,
    jobs: 0,
    claims: 0,
    reviews: 0,
    reports: 0,
    enquiries: 0,
    contacts: 0,
  });
  const [collapsed, setCollapsed] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    Listings: true,
    Category: false,
    Blogs: false,
    Engagement: true,
  });

  useEffect(() => {
    if (!authReady || !apiClient.hasAuthToken()) return;
    let active = true;
    const loadBadges = () => {
      apiClient
        .get<any>("/admin-notifications/badge-counts")
        .then((res) => {
          if (active && res) {
            setBadges({
              businesses: Number(res.businesses || 0),
              properties: Number(res.properties || 0),
              marketplace: Number(res.marketplace || 0),
              jobs: Number(res.jobs || 0),
              claims: Number(res.claims || 0),
              reviews: Number(res.reviews || 0),
              reports: Number(res.reports || 0),
              enquiries: Number(res.enquiries || 0),
              contacts: Number(res.contacts || 0),
            });
          }
        })
        .catch(() => {});
    };
    loadBadges();
    const timer = setInterval(loadBadges, 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [authReady, pathname]);

  const totalPendingListings =
    badges.businesses + badges.jobs + badges.marketplace + badges.properties;
  const totalEngagementPending =
    badges.claims + badges.reviews + badges.reports + badges.contacts;

  const toggleSection = (title: string) => {
    setOpenSections((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const navItems: NavItem[] = [
    {
      title: "Dashboard",
      href: "/admin",
      icon: LayoutDashboard,
    },
    {
      title: "Features",
      href: "/admin/features",
      icon: Sparkles,
    },
    {
      title: "Category",
      icon: Layers2,
      children: [
        { title: "All Categories", href: "/admin/categories" },
        { title: "SEO Pages", href: "/admin/pages" },
        { title: "Customization", href: "/admin/customization" },
        { title: "SEO Content", href: "/admin/categories/seo-content" },
        { title: "Bulk Features", href: "/admin/categories/bulk-features" },
      ],
    },
    {
      title: "Listing Tracking",
      href: "/admin/listing-tracking",
      icon: BarChart3,
    },
    {
      title: "Activity Logs",
      href: "/admin/logs",
      icon: FileText,
    },
    {
      title: "Metros & Cities",
      href: "/admin/cities",
      icon: MapPin,
    },
    {
      title: "Blogs",
      icon: BookOpen,
      children: [
        { title: "Blog Categories", href: "/admin/blogs/blog-categories" },
        { title: "All Blogs", href: "/admin/blogs/list" },
        { title: "Create Blog", href: "/admin/blogs/create" },
      ],
    },
    {
      title: "Users",
      href: "/admin/users",
      icon: Users,
    },
    {
      title: "Leads & CRM",
      href: "/admin/leads",
      icon: Headphones,
      badge: badges.enquiries > 0 ? badges.enquiries : undefined,
    },
    {
      title: "Listings",
      icon: ShoppingBag,
      badge: totalPendingListings > 0 ? totalPendingListings : undefined,
      children: [
        {
          title: "Business Listings",
          href: "/admin/business-listings",
          badge: badges.businesses > 0 ? badges.businesses : undefined,
        },
        {
          title: "Jobs Listings",
          href: "/admin/jobs-listings",
          badge: badges.jobs > 0 ? badges.jobs : undefined,
        },
        {
          title: "Marketplace Listings",
          href: "/admin/marketplace-listings",
          badge: badges.marketplace > 0 ? badges.marketplace : undefined,
        },
        {
          title: "Property Listings",
          href: "/admin/property-listings",
          badge: badges.properties > 0 ? badges.properties : undefined,
        },
      ],
    },
    {
      title: "Engagement",
      icon: MessageSquareQuote,
      badge: totalEngagementPending > 0 ? totalEngagementPending : undefined,
      children: [
        {
          title: "Reviews",
          href: "/admin/reviews",
          badge: badges.reviews > 0 ? badges.reviews : undefined,
        },
        {
          title: "Claims",
          href: "/admin/claims",
          badge: badges.claims > 0 ? badges.claims : undefined,
        },
        {
          title: "Reported Listings",
          href: "/admin/reports",
          badge: badges.reports > 0 ? badges.reports : undefined,
        },
        {
          title: "Contact Inquiries",
          href: "/admin/contacts",
          badge: badges.contacts > 0 ? badges.contacts : undefined,
        },
      ],
    },
    {
      title: "Followup Configs",
      href: "/admin/business-configs",
      icon: Sliders,
    },
    {
      title: "Templates",
      href: "/admin/templates",
      icon: Mail,
    },
    {
      title: "WhatsApp Marketing",
      href: "/admin/whatsapp-marketing",
      icon: MessageCircle,
    },
    {
      title: "Broken Links",
      href: "/admin/broken-link",
      icon: Link2Off,
    },
    {
      title: "Website SEO Audit",
      href: "/admin/website-audit",
      icon: SearchCheck,
    },
    {
      title: "GBP Tracker",
      href: "/admin/gbp-tracker",
      icon: MapPinned,
    },
    {
      title: "Plans & Pricing",
      href: "/admin/plans",
      icon: CreditCard,
    },
    {
      title: "Payment History",
      href: "/admin/payment-history",
      icon: ReceiptIndianRupee,
    },
    {
      title: "My Profile",
      href: "/admin/my-profile",
      icon: UserCheck,
    },
  ];

  return (
    <aside
      className={cn(
        "sticky top-0 h-screen bg-slate-900 text-slate-200 border-r border-slate-800 transition-all duration-300 flex flex-col z-30 select-none flex-shrink-0",
        collapsed ? "w-20" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/40">
        {!collapsed && (
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#FF6E04] to-amber-500 flex items-center justify-center text-white font-black text-sm shadow-md shadow-orange-600/30">
              AG
            </div>
            <div>
              <span className="text-sm font-bold text-white tracking-tight flex items-center gap-1">
                AddressGuru <span className="text-[10px] bg-orange-500/20 text-orange-400 px-1 py-0.2 rounded font-semibold">IN</span>
              </span>
              <p className="text-[10px] text-slate-400 font-medium">Admin Control</p>
            </div>
          </Link>
        )}

        <div className="flex items-center gap-1">
          {!collapsed && (
            <Link
              href="/"
              target="_blank"
              title="Visit Public Website"
              className="w-7 h-7 rounded flex items-center justify-center text-slate-400 hover:text-orange-400 hover:bg-slate-800 transition"
            >
              <Globe className="w-4 h-4" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="w-7 h-7 rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const hasChildren = Boolean(item.children?.length);
          const isActive = item.href ? pathname === item.href : item.children?.some((c) => pathname === c.href);
          const isOpen = openSections[item.title];

          if (hasChildren) {
            return (
              <div key={item.title} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleSection(item.title)}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                    isActive
                      ? "text-orange-400 bg-slate-800/80 font-bold"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                  )}
                  title={item.title}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    {!collapsed && <span className="truncate">{item.title}</span>}
                  </div>
                  {!collapsed && (
                    <div className="flex items-center gap-1.5">
                      {item.badge !== undefined && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-500 text-slate-950">
                          {item.badge}
                        </span>
                      )}
                      <ChevronDown
                        className={cn("w-3.5 h-3.5 transition-transform duration-200", isOpen && "rotate-180")}
                      />
                    </div>
                  )}
                </button>

                {!collapsed && isOpen && (
                  <div className="pl-7 pr-1 space-y-1 border-l border-slate-800 ml-4 py-1">
                    {item.children?.map((sub) => {
                      const isSubActive = pathname === sub.href;
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          className={cn(
                            "flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition",
                            isSubActive
                              ? "bg-orange-500/15 text-orange-400 font-bold"
                              : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                          )}
                        >
                          <span className="truncate">{sub.title}</span>
                          {sub.badge !== undefined && (
                            <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-full bg-amber-500/20 text-amber-400">
                              {sub.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.title}
              href={item.href || "/admin"}
              className={cn(
                "flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all",
                isActive
                  ? "bg-[#FF6E04] text-white shadow-md shadow-orange-600/20"
                  : "text-slate-300 hover:text-white hover:bg-slate-800/50"
              )}
              title={item.title}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={cn("w-4 h-4 flex-shrink-0", isActive ? "text-white" : "text-slate-400")} />
                {!collapsed && <span className="truncate">{item.title}</span>}
              </div>
              {!collapsed && item.badge !== undefined && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-500 text-slate-950">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      {/* User profile footer */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/60">
        <div className="flex items-center justify-between gap-2">
          {!collapsed && (
            <div className="min-w-0 flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                {(user?.name || "A").charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user?.name || "Admin User"}</p>
                <p className="text-[10px] text-amber-400 font-medium flex items-center gap-1 uppercase">
                  <ShieldCheck className="w-3 h-3" />
                  {user?.role || "admin"}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              logout();
              router.replace("/admin/login");
            }}
            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded transition cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
