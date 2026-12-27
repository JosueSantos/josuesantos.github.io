"use strict";

const crypto = require("node:crypto");
const { requiredEnv, cookie, STATE_COOKIE, setNoStore, siteDomain } = require("../../lib/security");

module.exports = function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  try {
    const state = crypto.randomBytes(32).toString("base64url");
    const base = requiredEnv("ADMIN_BASE_URL").replace(/\\/$/, "");
    const redirectUri = base + "/api/auth/callback";
    const params = new URLSearchParams({
      client_id: requiredEnv("WP_CLIENT_ID"),
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "posts media taxonomy stats users",
      state,
      blog: siteDomain()
    });
    setNoStore(res);
    res.setHeader("Set-Cookie", cookie(STATE_COOKIE, state, { maxAge: 600 }));
    res.status(302).setHeader("Location", "https://public-api.wordpress.com/oauth2/authorize?" + params.toString());
    res.end();
  } catch (error) {
    res.status(500).send(error.message);
  }
};
