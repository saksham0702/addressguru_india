import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../src/app.js";

describe("Health Check API", () => {
  it("GET /health should return 200 with service status", async () => {
    const res = await request(app).get("/health");

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.service, "addressguru-api");
    assert.ok(typeof res.body.data.uptimeSeconds === "number");
    assert.ok(res.body.data.components.database);
    assert.ok(res.headers["x-request-id"]);
  });
});
