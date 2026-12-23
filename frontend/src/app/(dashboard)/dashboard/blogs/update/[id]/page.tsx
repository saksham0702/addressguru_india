import { BlogFormClient } from "@/components/dashboard/BlogFormClient";

export default async function DashboardUpdateBlogPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BlogFormClient blogId={id} />;
}
