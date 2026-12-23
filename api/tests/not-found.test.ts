import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../src/app.js";

describe("404 Not Found Handler", () => {
  it("GET /api/v1/unknown-endpoint should return JSON 404 with NOT_FOUND code", async () => {
    const res = await request(app).get("/api/v1/unknown-endpoint");

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, "NOT_FOUND");
    assert.match(res.body.error.message, /Route not found/);
    assert.ok(res.headers["x-request-id"]);
  });
});
