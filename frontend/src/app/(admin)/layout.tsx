import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";

export const metadata = {
  title: "Admin Control Center | AddressGuru India",
  description: "Manage business listings, leads, users, categories and moderation for AddressGuru India.",
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminLayout>{children}</AdminLayout>;
}
