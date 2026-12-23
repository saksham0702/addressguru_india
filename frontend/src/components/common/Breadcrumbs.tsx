"use client";

import React from "react";
import Link from "next/link";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs flex items-center flex-wrap gap-1.5 text-gray-500">
      <Link href="/" className="hover:text-[#FF6E04] transition-colors">
        Home
      </Link>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={idx}>
            <span className="text-gray-400">/</span>
            {item.href && !isLast ? (
              <Link href={item.href} className="hover:text-[#FF6E04] capitalize transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? "text-gray-800 font-semibold capitalize" : "capitalize"}>
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
