import { Router } from "express";
import {
  listLocations,
  listLocationsAdmin,
  listStatesSummary,
  listCities,
  listStates,
  createCity,
  createState,
  createOrEnsureLocality,
  getLocationByIdOrSlug,
  createLocation,
  updateLocation,
  deleteLocation,
} from "./location.controller.js";
import { requireAuth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validate-request.js";
import {
  getLocationParamsSchema,
  createLocationSchema,
  updateLocationSchema,
} from "./location.schema.js";
import { asyncHandler } from "../../middleware/async-handler.js";

export const locationRouter = Router();

locationRouter.get("/", asyncHandler(listLocations));
locationRouter.get("/admin", asyncHandler(listLocationsAdmin));
locationRouter.get("/states-summary", asyncHandler(listStatesSummary));
locationRouter.get("/cities", asyncHandler(listCities));
locationRouter.post("/localities", requireAuth, asyncHandler(createOrEnsureLocality));
locationRouter.post("/cities", validateRequest({ body: createLocationSchema }), asyncHandler(createCity));
locationRouter.delete("/cities/:id", asyncHandler(deleteLocation));
locationRouter.get("/states", asyncHandler(listStates));
locationRouter.post("/states", validateRequest({ body: createLocationSchema }), asyncHandler(createState));
locationRouter.delete("/states/:id", asyncHandler(deleteLocation));
locationRouter.get("/:idOrSlug", validateRequest({ params: getLocationParamsSchema }), asyncHandler(getLocationByIdOrSlug));
locationRouter.post("/", validateRequest({ body: createLocationSchema }), asyncHandler(createLocation));
locationRouter.put("/:id", validateRequest({ body: updateLocationSchema }), asyncHandler(updateLocation));
locationRouter.patch("/:id", validateRequest({ body: updateLocationSchema }), asyncHandler(updateLocation));
locationRouter.delete("/:id", asyncHandler(deleteLocation));
