import { Router } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { unifiedSearch } from "./search.controller.js";

export const searchRouter = Router();

searchRouter.get("/", asyncHandler(unifiedSearch));
