import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../src/app.js";

describe("Rate Limiting Middleware", () => {
  it("requests should receive RateLimit draft-7 headers when rate limiting is enabled", async () => {
    const res = await request(app).get("/health");

    assert.equal(res.status, 200);
    // draft-7 sends 'ratelimit' (containing limit, remaining, reset) and 'ratelimit-policy'
    const hasRateLimitHeader =
      res.headers["ratelimit"] !== undefined ||
      res.headers["ratelimit-policy"] !== undefined ||
      res.headers["ratelimit-limit"] !== undefined;

    assert.ok(hasRateLimitHeader, "Expected rate limit header to be present");
  });
});
