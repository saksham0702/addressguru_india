import { Router, type Request, type Response } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";

export const websiteAuditRouter = Router();

websiteAuditRouter.post(
  "/analyze",
  asyncHandler(async (req: Request, res: Response) => {
    const rawUrl = String(req.body?.url || "").trim();
    if (!rawUrl) throw new BadRequestError("url is required");

    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const started = Date.now();
    const response = await fetch(normalizedUrl, {
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
    });
    const loadTimeMs = Date.now() - started;
    const html = await response.text();

    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || "";
    const metaDesc =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]?.trim() ||
      "";
    const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
    const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
    const hasCanonical = /<link[^>]+rel=["']canonical["']/i.test(html);
    const isHttps = response.url.startsWith("https://");

    let score = 0;
    if (isHttps) score += 20;
    if (title.length >= 10 && title.length <= 70) score += 20;
    else if (title.length > 0) score += 10;
    if (metaDesc.length >= 50 && metaDesc.length <= 170) score += 20;
    else if (metaDesc.length > 0) score += 10;
    if (h1Count === 1) score += 15;
    else if (h1Count > 0) score += 8;
    if (hasViewport) score += 15;
    if (hasCanonical) score += 10;

    sendSuccess(
      res,
      {
        url: response.url,
        status: response.status,
        loadTimeMs,
        score,
        checks: { isHttps, title, metaDescription: metaDesc, h1Count, hasViewport, hasCanonical },
      },
      "Website audit completed"
    );
  })
);
