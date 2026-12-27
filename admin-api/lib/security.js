"use strict";

const crypto = require("node:crypto");

const COOKIE_NAME = "eco_admin_session";
const STATE_COOKIE = "eco_oauth_state";
const SESSION_TTL_SECONDS = 60 * 60 * 8;

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Configuração ausente no servidor: ${name}`);
  return value;
}

function secretKey() {
  const raw = requiredEnv("ADMIN_SESSION_SECRET");
  if (Buffer.byteLength(raw, "utf8") < 32) {
    throw new Error("ADMIN_SESSION_SECRET precisa ter pelo menos 32 bytes.");
  }
  return crypto.createHash("sha256").update(raw).digest();
}

function seal(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", secretKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(value), "utf8"),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function unseal(value) {
  try {
    const data = Buffer.from(value, "base64url");
    if (data.length < 29) return null;
    const iv = data.subarray(0, 12);
    const tag = data.subarray(12, 28);
    const encrypted = data.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", secretKey(), iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
    return JSON.parse(plain);
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
  return Object.fromEntries(raw.split(";").map(part => {
    const index = part.indexOf("=");
    if (index < 0) return ["", ""];
    return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
  }).filter(([key]) => key));
}

function cookie(name, value, options = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, "Path=/", "Secure", "HttpOnly", "SameSite=Lax"];
  if (options.maxAge !== undefined) parts.push(`Max-Age=${options.maxAge}`);
  return parts.join("; ");
}

function clearCookie(name) {
  return cookie(name, "", { maxAge: 0 });
}

function setNoStore(res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Vary", "Cookie");
}

function sendJson(res, status, data) {
  setNoStore(res);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.status(status).send(JSON.stringify(data));
}

function getSession(req) {
  const value = parseCookies(req)[COOKIE_NAME];
  if (!value) return null;
  const session = unseal(value);
  if (!session || !session.token || !session.expiresAt || session.expiresAt <= Date.now()) return null;
  return session;
}

function createSession(token, user) {
  return seal({
    token,
    user: { id: user.ID || user.id, email: user.email, displayName: user.display_name || user.displayName || user.username },
    expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000
  });
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function siteDomain() {
  const raw = requiredEnv("WP_SITE_DOMAIN").trim();
  const parsed = new URL(raw.includes("://") ? raw : "https://" + raw);
  if (parsed.protocol !== "https:" || parsed.pathname !== "/" || parsed.search || parsed.hash) {
    throw new Error("WP_SITE_DOMAIN deve conter apenas o domínio HTTPS do site WordPress.");
  }
  return parsed.hostname.toLowerCase();
}

function assertSameOrigin(req) {
  const origin = req.headers.origin;
  const fetchSite = req.headers["sec-fetch-site"];
  const expected = new URL(requiredEnv("ADMIN_BASE_URL")).origin;
  if (fetchSite === "cross-site" || (origin && origin !== expected)) throw new Error("Origem não autorizada.");
}

function allowedUser(user) {
  const allowedEmail = requiredEnv("WP_ALLOWED_EMAIL").trim().toLowerCase();
  return Boolean(user && user.email && safeEqual(user.email.trim().toLowerCase(), allowedEmail));
}

module.exports = {
  COOKIE_NAME, STATE_COOKIE, SESSION_TTL_SECONDS,
  requiredEnv, seal, unseal, parseCookies, cookie, clearCookie,
  sendJson, setNoStore, getSession, createSession, safeEqual, siteDomain, allowedUser, assertSameOrigin
};
