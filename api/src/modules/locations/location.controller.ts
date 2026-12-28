import type { Request, Response } from "express";
import { locationService } from "./location.service.js";
import { sendSuccess } from "../../common/utils/response.js";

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

  const locations = await locationService.listLocations(type, parentId);
  sendSuccess(res, locations, "Locations retrieved successfully");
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
