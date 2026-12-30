"use client";

import React from "react";
import { WebsiteHeader } from "@/components/website/Header";
import { WebsiteFooter } from "@/components/website/Footer";
import { SimpleNotFoundContent } from "@/components/common/SimpleNotFoundContent";

export default function NotFoundPage() {
  return (
    <div className="flex justify-center min-h-screen bg-[#F8F7F7]">
      <div className="w-full max-w-[1750px] relative flex flex-col min-h-screen">
        <div className="fixed top-0 left-0 right-0 z-50 flex justify-center">
          <div className="w-full max-w-[1750px]">
            <WebsiteHeader />
          </div>
        </div>

        <main className="flex-1 pt-[110px] pb-16 px-4 sm:px-6 flex items-center justify-center">
          <SimpleNotFoundContent />
        </main>

        <WebsiteFooter />
      </div>
    </div>
  );
}
