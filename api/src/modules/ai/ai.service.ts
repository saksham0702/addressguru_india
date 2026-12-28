import { env } from "../../config/env.js";
import { searchService } from "../search/search.service.js";

const CANDIDATE_MODELS = [
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-2.5-flash",
  "gemini-1.5-pro",
];

function extractGeminiText(data: any): string {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts
    .filter((p: any) => p && typeof p.text === "string" && !p.thought)
    .map((p: any) => p.text)
    .join("\n")
    .trim();
}

export const aiService = {
  async getAvailableModels() {
    const apiKey = (env.GEMINI_API_KEY || "").trim();
    if (!apiKey || apiKey.length <= 10) {
      return { configured: false, models: [] as string[] };
    }
    return { configured: true, models: CANDIDATE_MODELS };
  },

  async generateText(
    prompt: string,
    options: { models?: string[]; temperature?: number; maxOutputTokens?: number } = {}
  ) {
    const apiKey = (env.GEMINI_API_KEY || "").trim();
    if (!apiKey || apiKey.length <= 10) {
      return { text: null as string | null, model: null as string | null };
    }

    const models = options.models?.length ? options.models : CANDIDATE_MODELS;
    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: "You are a copywriter for AddressGuru India. Output ONLY the final requested text as plain prose.",
                  },
                ],
              },
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: options.temperature ?? 0.7,
                maxOutputTokens: options.maxOutputTokens ?? 700,
              },
            }),
            signal: AbortSignal.timeout(15000),
          }
        );
        if (!res.ok) continue;
        const json = await res.json();
        const text = extractGeminiText(json);
        if (text) return { text, model };
      } catch {
        continue;
      }
    }

    return { text: null, model: null };
  },

  async aiSearch(query: string, city?: string) {
    const results = await searchService.unifiedSearch(query, city, 8);
    return {
      query,
      city: city || null,
      ...results,
    };
  },
};
