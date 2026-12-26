"use client";

import React from "react";
import { WebsiteHeader } from "@/components/website/Header";
import { WebsiteFooter } from "@/components/website/Footer";
import { MobileBottomNav } from "@/components/website/MobileBottomNav";
import { MobileSearchBar } from "@/components/website/MobileSearchBar";
import { WebsiteChromeProvider, useWebsiteChromeState } from "@/components/website/WebsiteChromeContext";

function WebsiteShellInner({ children }: { children: React.ReactNode }) {
  const { isDetailMobileMode } = useWebsiteChromeState();

  return (
    <div className="min-h-screen w-full bg-[#F8F7F7] flex flex-col items-center">
      {/* Fixed Justdial-style max-w-[1440px] Header Wrapper */}
      <div className="main-header-wrapper fixed top-0 left-0 right-0 z-50 flex justify-center pointer-events-none">
        <div className="w-full max-w-[1440px] pointer-events-auto bg-white shadow-sm border-b border-gray-100 xl:border-x xl:border-gray-200/70">
          <WebsiteHeader hideOnMobile={isDetailMobileMode} />
          {!isDetailMobileMode && <MobileSearchBar />}
        </div>
      </div>

      {/* Unified Centered White Card Sheet (max-w-[1440px] on desktop, full width on smaller screens) */}
      <div className="w-full max-w-[1440px] flex-1 flex flex-col min-h-screen bg-white shadow-sm xl:border-x xl:border-gray-200/70">
        <main
          className={`flex-1 flex flex-col pb-16 md:pb-0 ${
            isDetailMobileMode ? "pt-0 md:pt-[70px]" : "pt-[70px] max-md:pt-[110px]"
          }`}
        >
          {children}
        </main>

        <MobileBottomNav />
        <WebsiteFooter />
      </div>
    </div>
  );
}

export default function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WebsiteChromeProvider>
      <WebsiteShellInner>{children}</WebsiteShellInner>
    </WebsiteChromeProvider>
  );
}
