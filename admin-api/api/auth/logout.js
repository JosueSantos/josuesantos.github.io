"use strict";

const { clearCookie, sendJson } = require("../_lib/security");

module.exports = function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  res.setHeader("Set-Cookie", clearCookie("eco_admin_session"));
  return sendJson(res, 200, { ok: true });
};
