import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  verifyJwt,
  signJwt,
} from "../src/common/utils/token.js";
import { requireRoles, requirePermissions } from "../src/middleware/auth.js";
import type { Request, Response } from "express";

describe("Token Management & Cryptographic Verification", () => {
  it("should generate and verify valid access tokens", () => {
    const payload = {
      userId: 101,
      email: "user@addressguru.in",
      name: "Test User",
      roles: ["USER"],
      permissions: ["businesses:read", "jobs:apply"],
    };

    const token = generateAccessToken(payload, 3600);
    assert.ok(typeof token === "string");
    assert.equal(token.split(".").length, 3);

    const verified = verifyAccessToken(token);
    assert.equal(verified.userId, 101);
    assert.equal(verified.email, "user@addressguru.in");
    assert.deepEqual(verified.roles, ["USER"]);
    assert.equal(verified.tokenType, "access");
  });

  it("should generate and verify refresh/authorize tokens", () => {
    const payload = {
      userId: 202,
      email: "admin@addressguru.in",
      roles: ["ADMIN"],
    };

    const refreshToken = generateRefreshToken(payload, 86400);
    assert.ok(typeof refreshToken === "string");

    const verified = verifyRefreshToken(refreshToken);
    assert.equal(verified.userId, 202);
    assert.equal(verified.tokenType, "refresh");

    // Access token verification should reject refresh tokens
    assert.throws(
      () => verifyAccessToken(refreshToken),
      /Token is not a valid access token/
    );
  });

  it("should reject tampered or corrupted token signatures", () => {
    const token = generateAccessToken({ userId: 1, roles: ["USER"] });
    const parts = token.split(".");
    // Tamper the payload segment
    const tamperedPayload = Buffer.from(JSON.stringify({ userId: 1, roles: ["ADMIN"] })).toString("base64url");
    const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;

    assert.throws(
      () => verifyJwt(tamperedToken),
      /Invalid token signature/
    );
  });

  it("should reject expired tokens", () => {
    // Generate token with 0 seconds lifespan
    const expiredToken = signJwt({ userId: 99, tokenType: "access" }, undefined, -10);

    assert.throws(
      () => verifyAccessToken(expiredToken),
      /Authentication token has expired/
    );
  });
});

describe("RBAC and Permissions Middleware Guards", () => {
  it("requireRoles should allow users with matched role", () => {
    const guard = requireRoles("BUSINESS_OWNER", "MODERATOR");
    const req = {
      user: { id: 5, roles: ["BUSINESS_OWNER"], permissions: [] },
    } as unknown as Request;
    const res = {} as Response;
    let nextCalled = false;

    guard(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
  });

  it("requireRoles should automatically allow ADMIN superuser", () => {
    const guard = requireRoles("BUSINESS_OWNER");
    const req = {
      user: { id: 1, roles: ["ADMIN"], permissions: [] },
    } as unknown as Request;
    let nextCalled = false;

    guard(req, {} as Response, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
  });

  it("requireRoles should reject users missing the required role", () => {
    const guard = requireRoles("MODERATOR");
    const req = {
      user: { id: 8, roles: ["USER"], permissions: [] },
    } as unknown as Request;

    assert.throws(
      () => guard(req, {} as Response, () => {}),
      /Insufficient role privileges/
    );
  });

  it("requirePermissions should allow users possessing all required permissions", () => {
    const guard = requirePermissions("businesses:update", "reviews:moderate");
    const req = {
      user: {
        id: 7,
        roles: ["MODERATOR"],
        permissions: ["businesses:update", "reviews:moderate", "jobs:read"],
      },
    } as unknown as Request;
    let nextCalled = false;

    guard(req, {} as Response, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
  });

  it("requirePermissions should allow users with wildcard '*' permission", () => {
    const guard = requirePermissions("some:custom:secret:perm");
    const req = {
      user: {
        id: 3,
        roles: ["USER"],
        permissions: ["*"],
      },
    } as unknown as Request;
    let nextCalled = false;

    guard(req, {} as Response, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
  });

  it("requirePermissions should reject users missing fine-grained permissions", () => {
    const guard = requirePermissions("businesses:delete");
    const req = {
      user: {
        id: 12,
        roles: ["USER"],
        permissions: ["businesses:read", "businesses:create"],
      },
    } as unknown as Request;

    assert.throws(
      () => guard(req, {} as Response, () => {}),
      /Missing required permissions: businesses:delete/
    );
  });
});
