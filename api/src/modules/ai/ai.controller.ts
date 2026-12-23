import type { Request, Response } from "express";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";
import { aiService } from "./ai.service.js";

export async function getAiModels(_req: Request, res: Response): Promise<void> {
  const data = await aiService.getAvailableModels();
  sendSuccess(res, data, "AI configuration retrieved");
}

export async function generateAiText(req: Request, res: Response): Promise<void> {
  const { prompt, models, temperature, maxOutputTokens } = req.body || {};
  if (!prompt || typeof prompt !== "string") {
    throw new BadRequestError("prompt is required");
  }
  const data = await aiService.generateText(prompt, {
    models,
    temperature,
    maxOutputTokens,
  });
  sendSuccess(res, data, "AI generation completed");
}

export async function aiSearch(req: Request, res: Response): Promise<void> {
  const query = String(req.body?.query ?? req.query["q"] ?? "").trim();
  const city = req.body?.city ? String(req.body.city) : undefined;
  if (!query) {
    throw new BadRequestError("query is required");
  }
  const data = await aiService.aiSearch(query, city);
  sendSuccess(res, data, "AI search completed");
}
