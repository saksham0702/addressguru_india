import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../src/app.js";

describe("Upload System & Security", () => {
  it("POST /api/v1/media/single without a profile should reject with 400", async () => {
    const res = await request(app)
      .post("/api/v1/media/single")
      .attach("file", Buffer.from("fake image content"), "test.jpg");

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.error.message, /profile/i);
  });

  it("POST /api/v1/media/single with disallowed extension (.exe) should reject with 400", async () => {
    const res = await request(app)
      .post("/api/v1/media/single?profile=listingImage")
      .attach("file", Buffer.from("binary executable"), "malicious.exe");

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.error.message, /invalid file extension/i);
  });

  it("GET /api/v1/media/public/jobs/2026/resume.pdf should return 403 Forbidden for private files", async () => {
    const res = await request(app).get("/api/v1/media/public/jobs/2026/resume.pdf");

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
    assert.match(res.body.error.message, /restricted/i);
  });
});
