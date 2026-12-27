"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

process.env.ADMIN_SESSION_SECRET = "test-secret-with-at-least-thirty-two-bytes-long";

const security = require("../lib/security");

test("sela e abre dados de sessão sem expor o conteúdo em claro", () => {
  const payload = { token: "wp-token-secret", expiresAt: Date.now() + 10000 };
  const sealed = security.seal(payload);
  assert.equal(typeof sealed, "string");
  assert.equal(sealed.includes("wp-token-secret"), false);
  assert.deepEqual(security.unseal(sealed), payload);
});

test("rejeita cookie adulterado", () => {
  const sealed = security.seal({ token: "abc", expiresAt: Date.now() + 10000 });
  const changed = sealed.slice(0, -1) + (sealed.endsWith("a") ? "b" : "a");
  assert.equal(security.unseal(changed), null);
});

test("compara valores sem aceitar diferença de tamanho", () => {
  assert.equal(security.safeEqual("email@example.com", "email@example.com"), true);
  assert.equal(security.safeEqual("email@example.com", "other@example.com"), false);
  assert.equal(security.safeEqual("a", "aa"), false);
});
