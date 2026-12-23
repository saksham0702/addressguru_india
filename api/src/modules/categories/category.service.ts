import { categoryRepository, CategoryRepository } from "./category.repository.js";
import { NotFoundError } from "../../common/errors/app-error.js";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
  CategoryFilterQuery,
} from "./category.types.js";

export class CategoryService {
  constructor(private readonly repo: CategoryRepository = categoryRepository) {}

  async listCategories(options?: CategoryFilterQuery) {
    return this.repo.findAll(options);
  }

  async getCategoryTree(type?: string) {
    return this.repo.findTree(type);
  }

  async getSubCategories(idOrSlug: string | number) {
    const parent = await this.getCategory(idOrSlug);
    return this.repo.findSubCategories(parent.id);
  }

  async getCategory(idOrSlug: string | number) {
    const isNum = !Number.isNaN(Number(idOrSlug));
    const category = isNum
      ? await this.repo.findById(Number(idOrSlug))
      : await this.repo.findBySlug(String(idOrSlug));

    if (!category) {
      throw new NotFoundError(`Category '${idOrSlug}' not found`);
    }

    return category;
  }

  async createCategory(input: CreateCategoryInput) {
    return this.repo.create(input);
  }

  async updateCategory(id: number, input: UpdateCategoryInput) {
    await this.getCategory(id);
    return this.repo.update(id, input);
  }

  async deleteCategory(id: number) {
    await this.getCategory(id);
    return this.repo.softDelete(id);
  }
}

export const categoryService = new CategoryService();
