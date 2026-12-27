"use strict";

const { getSession, sendJson } = require("../../lib/security");

module.exports = function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const session = getSession(req);
  if (!session) return sendJson(res, 200, { authenticated: false });
  return sendJson(res, 200, {
    authenticated: true,
    user: { displayName: session.user.displayName, email: session.user.email }
  });
};
