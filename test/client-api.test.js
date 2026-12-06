import assert from "node:assert/strict";
import test from "node:test";
import {
  apiRequest,
  clearSession,
  loadSession,
  saveSession,
} from "../client/src/api.js";

const originalFetch = globalThis.fetch;
const originalSessionStorage = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalSessionStorage) {
    Object.defineProperty(globalThis, "sessionStorage", originalSessionStorage);
  } else {
    delete globalThis.sessionStorage;
  }
});

test("API client sends the bearer token and parses JSON", async () => {
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestOptions = { url, ...options };
    return new Response(JSON.stringify({ data: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const result = await apiRequest("/api/students", { token: "test-token" });

  assert.deepEqual(result, { data: [] });
  assert.equal(requestOptions.headers.Authorization, "Bearer test-token");
  assert.equal(requestOptions.headers.Accept, "application/json");
});

test("API client exposes server errors", async () => {
  globalThis.fetch = async () => new Response(
    JSON.stringify({ message: "Email is already registered" }),
    { status: 409, headers: { "Content-Type": "application/json" } },
  );

  await assert.rejects(apiRequest("/api/auth/register"), {
    message: "Email is already registered",
    status: 409,
  });
});

test("session helpers save, restore, and clear the session", () => {
  const values = new Map();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    },
  });
  const session = { token: "test-token", user: { role: "student" } };

  saveSession(session);
  assert.deepEqual(loadSession(), session);
  clearSession();
  assert.equal(loadSession(), null);
});
