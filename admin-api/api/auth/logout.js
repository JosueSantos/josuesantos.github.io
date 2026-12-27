"use strict";

const { clearCookie, sendJson, assertSameOrigin } = require("../../lib/security");

module.exports = function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  try { assertSameOrigin(req); } catch { return sendJson(res, 403, { error: "Origem não autorizada." }); }
  res.setHeader("Set-Cookie", clearCookie("eco_admin_session"));
  return sendJson(res, 200, { ok: true });
};
