import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import { authenticate } from "../server/middleware/auth.js";

const response = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("authentication rejects a missing token", () => {
  const res = response();
  let continued = false;

  authenticate({ headers: {} }, res, () => {
    continued = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test("authentication accepts a signed token", () => {
  process.env.JWT_SECRET = "test-secret";
  const req = {
    headers: {
      authorization: `Bearer ${jwt.sign({ id: "user-1", role: "student" }, process.env.JWT_SECRET)}`,
    },
  };
  const res = response();
  let continued = false;

  authenticate(req, res, () => {
    continued = true;
  });

  assert.equal(continued, true);
  assert.equal(req.user.role, "student");
});
