"use strict";
const fs = require("node:fs");
const html = fs.readFileSync("public/index.html", "utf8");
const start = html.indexOf("<script>");
const end = html.indexOf("</script>", start);
if (start < 0 || end < 0 || html.indexOf("<script>", start + 1) >= 0) {
  throw new Error("Esperado exatamente um script inline no painel.");
}
new Function(html.slice(start + 8, end));
if (!html.includes('<meta name="robots" content="noindex,nofollow,noarchive">')) {
  throw new Error("O painel precisa declarar noindex/nofollow.");
}
console.log("HTML do painel: JavaScript válido e noindex presente.");
