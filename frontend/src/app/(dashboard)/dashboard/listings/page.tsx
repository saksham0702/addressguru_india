"use client";

import React, { useState } from "react";
import { MyListingsView } from "@/components/dashboard/MyListingsView";
import { PostAdsModal } from "@/components/dashboard/PostAdsModal";

export default function DashboardMyListingsPage() {
  const [postOpen, setPostOpen] = useState(false);

  return (
    <>
      <MyListingsView onOpenPostAds={() => setPostOpen(true)} />
      <PostAdsModal isOpen={postOpen} onClose={() => setPostOpen(false)} />
    </>
  );
}
