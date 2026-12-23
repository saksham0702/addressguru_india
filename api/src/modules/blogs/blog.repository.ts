import { prisma } from "../../lib/prisma.js";

function slugifyText(input: string): string {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function calculateReadingTime(html: string): number {
  const words = String(html || "")
    .replace(/<[^>]+>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function parseStringArray(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((v) => String(v || "").trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((v) => String(v || "").trim()).filter(Boolean);
      }
    } catch {
      return value
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
    }
  }
  return [];
}

export function parseFaqs(rawFaqs: unknown): Array<{ question: string; answer: string }> {
  let list: unknown = rawFaqs;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((item: any) => ({
      question: String(item?.question || "").trim(),
      answer: String(item?.answer || "").trim(),
    }))
    .filter((item) => item.question.length > 0 && item.answer.length > 0);
}

export class BlogRepository {
  async listCategories() {
    return prisma.blogCategory.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      include: {
        _count: { select: { blogs: true } },
      },
    });
  }

  async createCategory(data: { name: string; slug?: string; description?: string }) {
    const baseSlug = slugifyText(data.slug || data.name) || `category-${Date.now()}`;
    const existing = await prisma.blogCategory.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now()}` : baseSlug;

    return prisma.blogCategory.create({
      data: {
        name: data.name,
        slug,
        description: data.description || null,
      },
    });
  }

  async deleteCategory(id: number) {
    return prisma.blogCategory.delete({ where: { id } });
  }

  async listPublic(params: {
    page?: number | undefined;
    limit?: number | undefined;
    search?: string | undefined;
    category?: string | undefined;
  }) {
    const page = Math.max(1, Number(params.page || 1));
    const limit = Math.min(50, Math.max(1, Number(params.limit || 15)));
    const skip = (page - 1) * limit;

    const where: any = { status: "published" };
    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: "insensitive" } },
        { excerpt: { contains: params.search, mode: "insensitive" } },
      ];
    }
    if (params.category) {
      const catId = Number(params.category);
      if (!Number.isNaN(catId) && catId > 0) {
        where.categoryId = catId;
      } else {
        where.category = { slug: params.category };
      }
    }

    const [blogs, total] = await Promise.all([
      prisma.blog.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        include: {
          category: { select: { id: true, name: true, slug: true } },
          author: { select: { id: true, name: true, avatar: true } },
        },
      }),
      prisma.blog.count({ where }),
    ]);

    return {
      blogs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async listMostViewed(limit = 5) {
    return prisma.blog.findMany({
      where: { status: "published" },
      take: limit,
      orderBy: [{ views: "desc" }, { publishedAt: "desc" }],
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async listByAuthor(authorId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [blogs, total] = await Promise.all([
      prisma.blog.findMany({
        where: { authorId },
        skip,
        take: limit,
        orderBy: { updatedAt: "desc" },
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.blog.count({ where: { authorId } }),
    ]);

    return {
      blogs,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async listAllAdmin(params: {
    page?: number | undefined;
    limit?: number | undefined;
    status?: string | undefined;
    search?: string | undefined;
  }) {
    const page = Math.max(1, Number(params.page || 1));
    const limit = Math.min(100, Math.max(1, Number(params.limit || 20)));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.status && params.status !== "all") where.status = params.status;
    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: "insensitive" } },
        { slug: { contains: params.search, mode: "insensitive" } },
      ];
    }

    const [blogs, total] = await Promise.all([
      prisma.blog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          author: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.blog.count({ where }),
    ]);

    return {
      blogs,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async findBySlugOrId(slugOrId: string) {
    const numId = Number(slugOrId);
    const where = !Number.isNaN(numId) && numId > 0 ? { id: numId } : { slug: slugOrId };
    const blog = await prisma.blog.findUnique({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        author: { select: { id: true, name: true, avatar: true, email: true } },
        updatedBy: { select: { id: true, name: true, email: true } },
      },
    });
    if (blog) {
      await prisma.blog
        .update({
          where: { id: blog.id },
          data: { views: { increment: 1 } },
        })
        .catch(() => {});
    }
    return blog;
  }

  async create(authorId: number, input: any) {
    const baseSlug = slugifyText(input.slug || input.title) || `blog-${Date.now()}`;
    const existing = await prisma.blog.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now()}` : baseSlug;

    const status = input.status || "draft";
    const categoryId = input.categoryId || input.category_id || null;
    const seoKeywords = parseStringArray(input.seoKeywords || input.seo?.keywords);

    return prisma.blog.create({
      data: {
        title: input.title,
        slug,
        content: input.content,
        excerpt: input.excerpt || null,
        coverImage: input.coverImage || null,
        categoryId: categoryId ? Number(categoryId) : null,
        tags: parseStringArray(input.tags),
        authorId,
        status,
        publishedAt: status === "published" ? new Date() : null,
        featured: input.featured === true || input.featured === "true",
        readingTime: calculateReadingTime(input.content),
        seo: {
          title: input.seoTitle || input.seo?.title || "",
          description: input.seoDescription || input.seo?.description || "",
          keywords: seoKeywords,
          ogImage: input.seo?.ogImage || input.coverImage || "",
        },
        faqs: parseFaqs(input.faqs),
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async update(id: number, userId: number, input: any) {
    const existing = await prisma.blog.findUnique({ where: { id } });
    if (!existing) return null;

    const data: any = { updatedById: userId };
    if (input.title !== undefined) data.title = input.title;
    if (input.slug) {
      const nextSlug = slugifyText(input.slug);
      if (nextSlug && nextSlug !== existing.slug) {
        const conflict = await prisma.blog.findFirst({
          where: { slug: nextSlug, id: { not: id } },
        });
        data.slug = conflict ? `${nextSlug}-${Date.now()}` : nextSlug;
      }
    }
    if (input.content !== undefined) {
      data.content = input.content;
      data.readingTime = calculateReadingTime(input.content);
    }
    if (input.excerpt !== undefined) data.excerpt = input.excerpt;
    if (input.coverImage !== undefined) data.coverImage = input.coverImage;
    if (input.categoryId !== undefined || input.category_id !== undefined) {
      const cid = input.categoryId ?? input.category_id;
      data.categoryId = cid ? Number(cid) : null;
    }
    if (input.tags !== undefined) data.tags = parseStringArray(input.tags);
    if (input.status !== undefined) {
      data.status = input.status;
      if (input.status === "published" && !existing.publishedAt) {
        data.publishedAt = new Date();
      }
    }
    if (input.featured !== undefined) {
      data.featured = input.featured === true || input.featured === "true";
    }
    if (input.faqs !== undefined) {
      data.faqs = parseFaqs(input.faqs);
    }
    if (
      input.seo !== undefined ||
      input.seoTitle !== undefined ||
      input.seoDescription !== undefined ||
      input.seoKeywords !== undefined
    ) {
      const prevSeo = (existing.seo as Record<string, any>) || {};
      data.seo = {
        title: input.seoTitle ?? input.seo?.title ?? prevSeo.title ?? "",
        description:
          input.seoDescription ?? input.seo?.description ?? prevSeo.description ?? "",
        keywords:
          input.seoKeywords !== undefined
            ? parseStringArray(input.seoKeywords)
            : input.seo?.keywords ?? prevSeo.keywords ?? [],
        ogImage: input.seo?.ogImage ?? prevSeo.ogImage ?? data.coverImage ?? "",
      };
    }

    return prisma.blog.update({
      where: { id },
      data,
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async updateStatus(id: number, status: string, rejectionReason?: string | null) {
    const existing = await prisma.blog.findUnique({ where: { id } });
    if (!existing) return null;

    return prisma.blog.update({
      where: { id },
      data: {
        status,
        rejectionReason: status === "rejected" ? rejectionReason || null : null,
        publishedAt:
          status === "published" && !existing.publishedAt ? new Date() : existing.publishedAt,
      },
    });
  }

  async delete(id: number) {
    return prisma.blog.delete({ where: { id } });
  }
}

export const blogRepository = new BlogRepository();
