"use strict";
const fs = require("node:fs");
const html = fs.readFileSync("public/index.html", "utf8");
const scripts = [...html.matchAll(/<script>([\\s\\S]*?)<\\/script>/gi)];
if (scripts.length !== 1) throw new Error("Esperado exatamente um script inline no painel.");
new Function(scripts[0][1]);
if (!/<meta name="robots" content="noindex,nofollow,noarchive">/i.test(html)) {
  throw new Error("O painel precisa declarar noindex/nofollow.");
}
console.log("HTML do painel: JavaScript válido e noindex presente.");
