import React from "react";
import { BusinessCardSkeleton } from "@/components/website/ListingSkeletons";

export default function CategoryCityLoading() {
  return (
    <div className="min-h-screen bg-white py-4">
      <div className="w-full mx-auto bg-white md:px-6 px-3 py-3 space-y-4">
        <div className="animate-pulse space-y-2">
          <div className="h-4 w-48 bg-gray-200 rounded" />
          <div className="h-7 w-80 max-w-full bg-gray-200 rounded" />
        </div>
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="animate-pulse h-9 w-28 bg-gray-200 rounded-md shrink-0" />
          ))}
        </div>
        <div className="space-y-4 pt-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <BusinessCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
