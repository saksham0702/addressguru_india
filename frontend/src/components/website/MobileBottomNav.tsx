"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutDashboard, ShoppingBag, Briefcase, Building2 } from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();
  const items = [
    { label: "Home", href: "/", icon: Home },
    { label: "MarketPlace", href: "/marketplace", icon: ShoppingBag },
    { label: "Jobs", href: "/jobs", icon: Briefcase },
    { label: "Properties", href: "/properties", icon: Building2 },
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  ];

  return (
    <div className="md:hidden fixed h-16 bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 px-2 py-1 flex items-center justify-around shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold transition ${
              active ? "text-[#FF6E04]" : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <Icon className="w-[18px] h-[18px]" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
