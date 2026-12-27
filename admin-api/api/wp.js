"use strict";

const { getSession, requiredEnv, siteDomain, sendJson } = require("./_lib/security");

module.exports.config = { api: { bodyParser: false } };

const SAFE_ROUTES = [
  /^posts(?:\\/\\d+)?$/,
  /^categories(?:\\/\\d+)?$/,
  /^tags(?:\\/\\d+)?$/,
  /^media$/,
  /^stats\\/summary$/
];

function allowed(path, method) {
  if (!SAFE_ROUTES.some(rule => rule.test(path))) return false;
  if (path.startsWith("stats/")) return method === "GET";
  if (path === "media") return method === "POST" || method === "GET";
  if (method === "GET" || method === "POST") return true;
  return false;
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

module.exports = async function handler(req, res) {
  if (!["GET", "POST"].includes(req.method)) return res.status(405).end();
  const session = getSession(req);
  if (!session) return sendJson(res, 401, { error: "Sessão expirada. Entre novamente com WordPress.com." });

  const query = new URL(req.url, "https://admin.invalid");
  const path = (query.searchParams.get("path") || "").replace(/^\\/+|\\/+$/g, "");
  if (!path || path.includes("..") || !allowed(path, req.method)) {
    return sendJson(res, 400, { error: "Operação não permitida pela API administrativa." });
  }

  const site = encodeURIComponent(siteDomain());
  const isStats = path.startsWith("stats/");
  const endpoint = isStats
    ? `https://public-api.wordpress.com/rest/v1.4/sites/${site}/${path}`
    : `https://public-api.wordpress.com/wp/v2/sites/${site}/${path}`;

  try {
    const headers = { Authorization: "Bearer " + session.token };
    const contentType = req.headers["content-type"];
    if (contentType) headers["Content-Type"] = contentType;
    if (req.headers["content-disposition"]) headers["Content-Disposition"] = req.headers["content-disposition"];

    const options = { method: req.method, headers };
    if (req.method === "POST") {
      const body = await readBody(req);
      if (body.length > 12 * 1024 * 1024) return sendJson(res, 413, { error: "Arquivo ou conteúdo excede o limite de 12 MB." });
      options.body = body;
    }

    const upstream = await fetch(endpoint + (query.search || ""), options);
    const text = await upstream.text();
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", upstream.headers.get("content-type") || "application/json; charset=utf-8");
    for (const header of ["x-wp-total", "x-wp-totalpages"]) {
      const value = upstream.headers.get(header);
      if (value) res.setHeader(header, value);
    }
    res.status(upstream.status).send(text);
  } catch (error) {
    sendJson(res, 502, { error: "Não foi possível comunicar com o WordPress.com.", detail: error.message });
  }
};
