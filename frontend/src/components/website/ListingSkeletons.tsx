import React from "react";

function SkeletonBox({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

/**
 * Exact AE LandingPageSkeleton port for /[slug] detail & loading states.
 */
export function LandingPageSkeleton() {
  return (
    <div className="h-auto flex flex-col items-center w-full bg-white mt-2">
      <div className="flex flex-col w-full bg-white md:px-6 px-3 pb-7">
        {/* Breadcrumb */}
        <SkeletonBox className="h-4 w-48 mt-4" />

        {/* Title + Logo (Desktop) */}
        <div className="max-md:hidden mt-5 flex items-start gap-5">
          <SkeletonBox className="h-[132px] w-[132px] rounded-lg shrink-0" />
          <div className="flex-1 space-y-3 pt-1">
            <SkeletonBox className="h-7 w-72" />
            <SkeletonBox className="h-5 w-64" />
            <SkeletonBox className="h-4 w-96 max-w-full" />
            <div className="flex gap-2 pt-1">
              <SkeletonBox className="h-8 w-28" />
              <SkeletonBox className="h-8 w-28" />
              <SkeletonBox className="h-8 w-24" />
              <SkeletonBox className="h-8 w-20" />
            </div>
          </div>
        </div>

        <div className="flex w-full justify-between max-md:flex-col mt-4 gap-4">
          {/* LEFT */}
          <div className="md:w-[64.5%] w-full">
            {/* Slider */}
            <SkeletonBox className="w-full h-64 rounded-md" />

            {/* Mobile Title */}
            <div className="md:hidden mt-3 space-y-2.5">
              <SkeletonBox className="h-6 w-3/4" />
              <SkeletonBox className="h-4 w-full" />
              <div className="flex justify-between items-center py-2 border-y border-gray-100">
                <SkeletonBox className="h-4 w-32" />
                <SkeletonBox className="h-5 w-24 rounded-full" />
              </div>
              <div className="flex justify-between items-center">
                <SkeletonBox className="h-5 w-36" />
                <SkeletonBox className="h-7 w-24 rounded-full" />
              </div>
              <div className="flex gap-2 pt-1">
                <SkeletonBox className="h-9 flex-1" />
                <SkeletonBox className="h-9 flex-1" />
                <SkeletonBox className="h-9 w-9" />
              </div>
            </div>

            {/* About */}
            <div className="mt-6 md:pl-2 px-1 space-y-2.5">
              <SkeletonBox className="h-5 w-36 mb-3" />
              <SkeletonBox className="h-3.5 w-full" />
              <SkeletonBox className="h-3.5 w-[92%]" />
              <SkeletonBox className="h-3.5 w-[80%]" />
            </div>

            {/* Facilities */}
            <div className="max-w-4xl mt-7 md:pl-2 px-1">
              <SkeletonBox className="h-5 w-32 mb-4" />
              <div className="grid grid-cols-2 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <SkeletonBox key={i} className="h-4 w-[80%]" />
                ))}
              </div>
            </div>

            {/* Services */}
            <div className="max-w-4xl mt-7 md:pl-2 px-1">
              <SkeletonBox className="h-5 w-32 mb-4" />
              <div className="grid grid-cols-2 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <SkeletonBox key={i} className="h-4 w-[80%]" />
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT */}
          <div className="md:w-[34%] max-md:hidden h-auto mb-10 flex flex-col gap-5">
            <SkeletonBox className="h-52 w-full rounded-md" />
            <SkeletonBox className="h-[28rem] w-full rounded-md" />
            <SkeletonBox className="h-40 w-full rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Exact AE BusinessCardSkeleton port for /[slug]/[city] directory loading states.
 */
export function BusinessCardSkeleton() {
  return (
    <div className="animate-pulse w-full bg-white rounded-xl">
      <div className="rounded-xl md:border border-gray-200 flex gap-4 md:p-3 p-2">
        {/* Left Image Skeleton */}
        <div className="bg-gray-200 md:h-[190px] md:w-[150px] max-md:h-[110px] max-md:max-w-[34%] w-full rounded-sm shrink-0" />

        {/* Right Content */}
        <div className="flex flex-col md:gap-5 max-md:gap-3 gap-3 w-full py-1">
          <div className="bg-gray-200 h-6 w-2/3 rounded" />
          <div className="bg-gray-200 h-4 md:w-1/2 w-3/4 rounded" />

          <div className="flex gap-2 mt-1">
            <div className="bg-gray-200 h-6 w-16 rounded" />
            <div className="bg-gray-200 h-6 w-20 rounded-full" />
          </div>

          <div className="bg-gray-200 h-8 w-40 rounded mt-auto" />
        </div>
      </div>
    </div>
  );
}
