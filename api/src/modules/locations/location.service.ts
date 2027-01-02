import { locationRepository, LocationRepository, type AdminLocationQuery } from "./location.repository.js";
import { NotFoundError } from "../../common/errors/app-error.js";
import type { CreateLocationInput, UpdateLocationInput } from "./location.types.js";

export class LocationService {
  constructor(private readonly repo: LocationRepository = locationRepository) {}

  async listLocations(
    type?: "STATE" | "CITY" | "LOCALITY",
    parentId?: number,
    search?: string,
    limit?: number
  ) {
    return this.repo.findAll(type, parentId, search, limit);
  }

  async listAdmin(query: AdminLocationQuery) {
    return this.repo.findAdminPaginated(query);
  }

  async getStatesSummary() {
    return this.repo.getStatesSummary();
  }

  async getLocation(idOrSlug: string | number, parentId?: number) {
    const isNum = !Number.isNaN(Number(idOrSlug));
    const location = isNum
      ? await this.repo.findById(Number(idOrSlug))
      : await this.repo.findBySlug(String(idOrSlug), parentId);

    if (!location) {
      throw new NotFoundError(`Location '${idOrSlug}' not found`);
    }

    return location;
  }

  async createLocation(input: CreateLocationInput) {
    return this.repo.create(input);
  }

  async updateLocation(id: number, input: UpdateLocationInput) {
    await this.getLocation(id);
    return this.repo.update(id, input);
  }

  async deleteLocation(id: number) {
    await this.getLocation(id);
    return this.repo.softDelete(id);
  }

  async ensureLocality(
    cityId: number | null | undefined,
    name: string | null | undefined,
    pincode?: string | null | undefined
  ) {
    return this.repo.ensureLocality(cityId, name, pincode);
  }
}

export const locationService = new LocationService();
