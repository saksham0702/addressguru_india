import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../src/app.js";
import { isModuleEnabled, getEnabledModules } from "../src/config/modules.js";

describe("Dynamic Module Registry", () => {
  it("should enable core modules (health, users, auth, media)", () => {
    assert.equal(isModuleEnabled("health"), true);
    assert.equal(isModuleEnabled("users"), true);
    assert.equal(isModuleEnabled("auth"), true);
    assert.equal(isModuleEnabled("media"), true);
  });

  it("should keep unfinalized domain modules disabled by default", () => {
    assert.equal(isModuleEnabled("listings"), false);
  });

  it("should enable finalized domain modules", () => {
    assert.equal(isModuleEnabled("properties"), true);
    assert.equal(isModuleEnabled("marketplace"), true);
    assert.equal(isModuleEnabled("jobs"), true);
    assert.equal(isModuleEnabled("enquiries"), true);
    assert.equal(isModuleEnabled("claims"), true);
    assert.equal(isModuleEnabled("reviews"), true);
    assert.equal(isModuleEnabled("stats"), true);
    assert.equal(isModuleEnabled("roles"), true);
    assert.equal(isModuleEnabled("blogs"), true);
  });

  it("GET /api/v1/blogs should return 200 because blogs module is enabled", async () => {
    const res = await request(app).get("/api/v1/blogs");
    assert.equal(res.status, 200);
  });

  it("GET /api/v1/listings should return 404 because module is disabled", async () => {
    const res = await request(app).get("/api/v1/listings");
    assert.equal(res.status, 404);
  });
});
