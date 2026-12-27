"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("a página administrativa não solicita senha nem contém credenciais", () => {
  const html = fs.readFileSync("public/index.html", "utf8");
  assert.match(html, /Entrar com WordPress\\.com/);
  assert.doesNotMatch(html, /type=["']password["']/i);
  assert.doesNotMatch(html, /client_secret|access_token|appPassword/i);
  assert.match(html, /noindex,nofollow,noarchive/);
});

test("a página administrativa só usa endpoints locais de autenticação e proxy", () => {
  const html = fs.readFileSync("public/index.html", "utf8");
  assert.match(html, /\/api\/auth\/login/);
  assert.match(html, /\/api\/auth\/session/);
  assert.match(html, /\/api\/wp\\?path=/);
});
