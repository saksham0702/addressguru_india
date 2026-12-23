import { prisma } from "../../lib/prisma.js";
import type {
  CreateAdditionalFieldInput,
  UpdateAdditionalFieldInput,
  AdditionalFieldFilterQuery,
} from "./additional-field.types.js";

export class AdditionalFieldRepository {
  async findAll(query: AdditionalFieldFilterQuery) {
    const where: any = {
      categoryId: query.categoryId,
      isDeleted: false,
    };

    if (query.subCategoryId !== undefined) {
      where.subCategoryId = query.subCategoryId;
    }
    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }
    if (query.isInsideForm !== undefined) {
      where.isInsideForm = query.isInsideForm;
    }

    return prisma.additionalField.findMany({
      where,
      orderBy: { displayOrder: "asc" },
    });
  }

  async findById(id: number) {
    return prisma.additionalField.findFirst({
      where: { id, isDeleted: false },
    });
  }

  async create(data: CreateAdditionalFieldInput) {
    return prisma.additionalField.create({
      data: {
        categoryId: data.categoryId,
        subCategoryId: data.subCategoryId ?? null,
        fieldLabel: data.fieldLabel,
        fieldType: data.fieldType,
        isLogo: data.isLogo ?? false,
        isQuickinfo: data.isQuickinfo ?? false,
        isDescription: data.isDescription ?? false,
        isAdditional: data.isAdditional ?? false,
        isInsideForm: data.isInsideForm ?? true,
        checkboxItems: data.checkboxItems ?? [],
        dropdownItems: data.dropdownItems ?? [],
        isFilterOut: data.isFilterOut ?? false,
        isRequired: data.isRequired ?? false,
        placeholder: data.placeholder ?? null,
        displayOrder: data.displayOrder ?? 0,
        createdById: data.createdById ?? null,
      },
    });
  }

  async update(id: number, data: UpdateAdditionalFieldInput) {
    return prisma.additionalField.update({
      where: { id },
      data,
    });
  }

  async softDelete(id: number) {
    return prisma.additionalField.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        isActive: false,
      },
    });
  }
}

export const additionalFieldRepository = new AdditionalFieldRepository();
