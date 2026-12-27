"use strict";

const {
  requiredEnv, parseCookies, clearCookie, cookie, STATE_COOKIE,
  createSession, allowedUser, sendJson, setNoStore, safeEqual
} = require("../../lib/security");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const query = new URL(req.url, "https://admin.invalid").searchParams;
  const state = query.get("state");
  const expected = parseCookies(req)[STATE_COOKIE];

  if (!state || !expected || !safeEqual(state, expected)) {
    res.setHeader("Set-Cookie", clearCookie(STATE_COOKIE));
    return sendJson(res, 400, { error: "A autorização expirou ou não pôde ser validada. Tente novamente." });
  }
  if (query.get("error")) {
    res.setHeader("Set-Cookie", clearCookie(STATE_COOKIE));
    return sendJson(res, 401, { error: "A autorização no WordPress.com foi cancelada." });
  }

  try {
    const code = query.get("code");
    if (!code) throw new Error("O WordPress.com não retornou o código de autorização.");

    const base = requiredEnv("ADMIN_BASE_URL").replace(/\\/$/, "");
    const redirectUri = base + "/api/auth/callback";
    const form = new URLSearchParams({
      client_id: requiredEnv("WP_CLIENT_ID"),
      client_secret: requiredEnv("WP_CLIENT_SECRET"),
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri
    });
    const tokenResponse = await fetch("https://public-api.wordpress.com/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || "Não foi possível concluir a autorização.");
    }

    const meResponse = await fetch("https://public-api.wordpress.com/rest/v1.4/me", {
      headers: { Authorization: "Bearer " + tokenData.access_token }
    });
    const user = await meResponse.json();
    if (!meResponse.ok) throw new Error("Não foi possível confirmar sua conta WordPress.com.");
    if (!allowedUser(user)) throw new Error("Esta conta WordPress.com não está autorizada a usar o editor privado.");

    const session = createSession(tokenData.access_token, user);
    setNoStore(res);
    res.setHeader("Set-Cookie", [
      cookie("eco_admin_session", session, { maxAge: 60 * 60 * 8 }),
      clearCookie(STATE_COOKIE)
    ]);
    res.status(302).setHeader("Location", base + "/");
    res.end();
  } catch (error) {
    res.setHeader("Set-Cookie", clearCookie(STATE_COOKIE));
    sendJson(res, 401, { error: error.message || "Falha na autenticação." });
  }
};
