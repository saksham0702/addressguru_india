import { Router, type Request, type Response } from "express";
import { asyncHandler } from "../../middleware/async-handler.js";
import { sendSuccess } from "../../common/utils/response.js";
import { BadRequestError } from "../../common/errors/app-error.js";

export const brokenLinksRouter = Router();

brokenLinksRouter.post(
  "/scan",
  asyncHandler(async (req: Request, res: Response) => {
    const rawUrl = String(req.body?.url || "").trim();
    if (!rawUrl) throw new BadRequestError("url is required");

    const baseUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const pageRes = await fetch(baseUrl, { signal: AbortSignal.timeout(10000) });
    const html = await pageRes.text();

    const hrefMatches = Array.from(html.matchAll(/href=["']([^"'#]+)["']/gi))
      .map((m) => m[1]!)
      .filter((href) => !/^(mailto:|tel:|javascript:)/i.test(href));

    const uniqueLinks = Array.from(
      new Set(
        hrefMatches
          .map((href) => {
            try {
              return new URL(href, baseUrl).toString();
            } catch {
              return null;
            }
          })
          .filter((u): u is string => Boolean(u))
      )
    ).slice(0, 25);

    const results = await Promise.all(
      uniqueLinks.map(async (link) => {
        try {
          const r = await fetch(link, { method: "HEAD", signal: AbortSignal.timeout(5000) });
          return { url: link, status: r.status, broken: r.status >= 400 };
        } catch {
          return { url: link, status: 0, broken: true };
        }
      })
    );

    sendSuccess(
      res,
      {
        scannedUrl: baseUrl,
        totalChecked: results.length,
        brokenCount: results.filter((r) => r.broken).length,
        results,
      },
      "Broken link scan completed"
    );
  })
);
