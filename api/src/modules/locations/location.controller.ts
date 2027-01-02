import type { Request, Response } from "express";
import { locationService } from "./location.service.js";
import { sendSuccess } from "../../common/utils/response.js";

export async function listLocationsAdmin(req: Request, res: Response): Promise<void> {
  const rawType = typeof req.query["type"] === "string" ? req.query["type"].toUpperCase() : "CITY";
  const type: "STATE" | "CITY" | "LOCALITY" =
    rawType === "STATE" || rawType === "LOCALITY" ? rawType : "CITY";
  const page = Math.max(1, Number(req.query["page"]) || 1);
  const limit = Math.min(200, Math.max(1, Number(req.query["limit"]) || 50));
  const search = typeof req.query["search"] === "string" ? req.query["search"].trim() : undefined;
  const stateName = typeof req.query["state"] === "string" ? req.query["state"].trim() : undefined;
  const stateId = req.query["stateId"] ? Number(req.query["stateId"]) : undefined;
  const cityId = req.query["cityId"] ? Number(req.query["cityId"]) : undefined;
  const rawFilter = typeof req.query["filter"] === "string" ? req.query["filter"].toLowerCase() : "all";
  const filter: "all" | "popular" | "active" | "inactive" =
    rawFilter === "popular" || rawFilter === "active" || rawFilter === "inactive" ? rawFilter : "all";
  const rawSort = typeof req.query["sortBy"] === "string" ? req.query["sortBy"].toLowerCase() : "default";
  const sortBy: "default" | "name_asc" | "name_desc" | "popular" | "order" =
    rawSort === "name_asc" || rawSort === "name_desc" || rawSort === "popular" || rawSort === "order"
      ? rawSort
      : "default";

  const result = await locationService.listAdmin({
    type,
    page,
    limit,
    search,
    stateName,
    stateId: Number.isFinite(stateId) ? stateId : undefined,
    cityId: Number.isFinite(cityId) ? cityId : undefined,
    filter,
    sortBy,
  });
  sendSuccess(res, result, "Admin locations retrieved successfully");
}

export async function listStatesSummary(_req: Request, res: Response): Promise<void> {
  const summary = await locationService.getStatesSummary();
  sendSuccess(res, summary, "States summary retrieved successfully");
}

export async function listCities(req: Request, res: Response): Promise<void> {
  const parentId = req.query["parentId"] ? Number(req.query["parentId"]) : undefined;
  const search = typeof req.query["search"] === "string" ? req.query["search"] : undefined;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : undefined;
  const cities = await locationService.listLocations("CITY", parentId, search, limit);
  sendSuccess(res, cities, "Cities retrieved successfully");
}

export async function listStates(_req: Request, res: Response): Promise<void> {
  const states = await locationService.listLocations("STATE");
  sendSuccess(res, states, "States retrieved successfully");
}

export async function createCity(req: Request, res: Response): Promise<void> {
  const body = { ...req.body };
  if (body.state && !body.stateName) {
    body.stateName = body.state;
  }
  delete body.state;
  const city = await locationService.createLocation({ ...body, type: "CITY" });
  sendSuccess(res, city, "City created successfully", 201);
}

export async function createState(req: Request, res: Response): Promise<void> {
  const body = { ...req.body };
  delete body.state;
  const state = await locationService.createLocation({ ...body, type: "STATE" });
  sendSuccess(res, state, "State created successfully", 201);
}

export async function listLocations(req: Request, res: Response): Promise<void> {
  const type = req.query["type"] as "STATE" | "CITY" | "LOCALITY" | undefined;
  const parentId = req.query["parentId"] ? Number(req.query["parentId"]) : undefined;
  const search = typeof req.query["search"] === "string" ? req.query["search"] : undefined;
  const limit = req.query["limit"] ? Number(req.query["limit"]) : undefined;

  const locations = await locationService.listLocations(type, parentId, search, limit);
  sendSuccess(res, locations, "Locations retrieved successfully");
}

export async function createOrEnsureLocality(req: Request, res: Response): Promise<void> {
  const cityId = Number(req.body?.cityId ?? req.body?.parentId);
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const pincode = typeof req.body?.pincode === "string" ? req.body.pincode.trim() : undefined;

  if (!Number.isInteger(cityId) || cityId <= 0) {
    res.status(400).json({ success: false, message: "Valid cityId is required" });
    return;
  }
  if (name.length < 2 || name.length > 100) {
    res.status(400).json({ success: false, message: "Locality name must be between 2 and 100 characters" });
    return;
  }

  const loc = await locationService.ensureLocality(cityId, name, pincode);
  if (!loc) {
    res.status(404).json({ success: false, message: "Selected city was not found" });
    return;
  }
  sendSuccess(res, loc, "Locality saved successfully", 201);
}

export async function getLocationByIdOrSlug(req: Request, res: Response): Promise<void> {
  const idOrSlug = req.params["idOrSlug"] as string;
  const parentId = req.query["parentId"] ? Number(req.query["parentId"]) : undefined;

  const location = await locationService.getLocation(idOrSlug, parentId);
  sendSuccess(res, location, "Location retrieved successfully");
}

export async function createLocation(req: Request, res: Response): Promise<void> {
  const location = await locationService.createLocation(req.body);
  sendSuccess(res, location, "Location created successfully", 201);
}

export async function updateLocation(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  const location = await locationService.updateLocation(id, req.body);
  sendSuccess(res, location, "Location updated successfully");
}

export async function deleteLocation(req: Request, res: Response): Promise<void> {
  const id = Number(req.params["id"]);
  await locationService.deleteLocation(id);
  sendSuccess(res, { deleted: true }, "Location deleted successfully");
}
