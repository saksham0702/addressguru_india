import { blogRepository } from "./blog.repository.js";
import { NotFoundError } from "../../common/errors/app-error.js";

export class BlogService {
  async listCategories() {
    return blogRepository.listCategories();
  }

  async createCategory(data: { name: string; slug?: string; description?: string }) {
    return blogRepository.createCategory(data);
  }

  async deleteCategory(id: number) {
    return blogRepository.deleteCategory(id);
  }

  async listPublic(params: {
    page?: number | undefined;
    limit?: number | undefined;
    search?: string | undefined;
    category?: string | undefined;
  }) {
    return blogRepository.listPublic(params);
  }

  async listMostViewed(limit = 5) {
    return blogRepository.listMostViewed(limit);
  }

  async listByAuthor(authorId: number, page = 1, limit = 20) {
    return blogRepository.listByAuthor(authorId, page, limit);
  }

  async listAllAdmin(params: {
    page?: number | undefined;
    limit?: number | undefined;
    status?: string | undefined;
    search?: string | undefined;
  }) {
    return blogRepository.listAllAdmin(params);
  }

  async getBySlugOrId(slugOrId: string) {
    const blog = await blogRepository.findBySlugOrId(slugOrId);
    if (!blog) throw new NotFoundError(`Blog '${slugOrId}' not found`);
    return blog;
  }

  async create(authorId: number, input: any) {
    return blogRepository.create(authorId, input);
  }

  async update(id: number, userId: number, input: any) {
    const updated = await blogRepository.update(id, userId, input);
    if (!updated) throw new NotFoundError(`Blog ${id} not found`);
    return updated;
  }

  async updateStatus(id: number, status: string, rejectionReason?: string | null) {
    const updated = await blogRepository.updateStatus(id, status, rejectionReason);
    if (!updated) throw new NotFoundError(`Blog ${id} not found`);
    return updated;
  }

  async delete(id: number) {
    return blogRepository.delete(id);
  }
}

export const blogService = new BlogService();
