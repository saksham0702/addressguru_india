import { additionalFieldRepository, AdditionalFieldRepository } from "./additional-field.repository.js";
import { NotFoundError } from "../../common/errors/app-error.js";
import type {
  CreateAdditionalFieldInput,
  UpdateAdditionalFieldInput,
  AdditionalFieldFilterQuery,
} from "./additional-field.types.js";

export class AdditionalFieldService {
  constructor(private readonly repo: AdditionalFieldRepository = additionalFieldRepository) {}

  async listFields(query: AdditionalFieldFilterQuery) {
    return this.repo.findAll(query);
  }

  async getField(id: number) {
    const field = await this.repo.findById(id);
    if (!field) {
      throw new NotFoundError(`Additional field with ID '${id}' not found`);
    }
    return field;
  }

  async createField(input: CreateAdditionalFieldInput) {
    return this.repo.create(input);
  }

  async updateField(id: number, input: UpdateAdditionalFieldInput) {
    await this.getField(id);
    return this.repo.update(id, input);
  }

  async deleteField(id: number) {
    await this.getField(id);
    return this.repo.softDelete(id);
  }
}

export const additionalFieldService = new AdditionalFieldService();
