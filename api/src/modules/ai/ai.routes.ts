import { Router } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { getAiModels, generateAiText, aiSearch } from "./ai.controller.js";

export const aiRouter = Router();

aiRouter.get("/models", asyncHandler(getAiModels));
aiRouter.post("/generate", asyncHandler(generateAiText));
aiRouter.post("/search", asyncHandler(aiSearch));
