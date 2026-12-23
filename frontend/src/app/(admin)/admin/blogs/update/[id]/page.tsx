"use client";

import React from "react";
import { useParams } from "next/navigation";
import { useAdminContext } from "@/components/admin/AdminContext";
import { AdminBlogForm } from "@/components/admin/AdminBlogForm";

export default function AdminUpdateBlogPage() {
  const params = useParams();
  const id = String(params?.id || "");
  const { blogs } = useAdminContext();
  const blog = blogs.find((b) => b.id === id) || null;

  return <AdminBlogForm initialBlog={blog} />;
}
