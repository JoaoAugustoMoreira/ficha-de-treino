// Servidor local do site: npm run web (gera publico/ e serve com os cabeçalhos do vercel.json).
// Por padrão usa um Supabase de mentira, no navegador (web/dev). Com --real, usa o projeto de verdade.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { execFileSync } from "node:child_process";
const montar = () => execFileSync(process.execPath, [new URL("./build-web.mjs", import.meta.url).pathname], { stdio: ["ignore", "ignore", "inherit"] });
montar();
const raiz = p => new URL("../" + p, import.meta.url), real = process.argv.includes("--real"), PORTA = 5192;
const cab = Object.fromEntries(JSON.parse(readFileSync(raiz("vercel.json"), "utf8")).headers[0].headers.map(h => [h.key, h.value]));
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
createServer((q, s) => {
  const p = new URL(q.url, "http://x").pathname.slice(1) || "index.html";
  if (!/^[\w.-]+$/.test(p)) return s.writeHead(404).end();
  if (p === "index.html") try { montar(); } catch { } // abrir a página já refaz o site
  if (p === "auditoria.js") return s.writeHead(200, { "Content-Type": T[".js"] }).end(readFileSync(raiz("web/dev/auditoria.js")));
  try { const b = readFileSync(!real && p === "supabase.js" ? raiz("web/dev/supabase-falso.js") : raiz("publico/" + p)); s.writeHead(200, { ...cab, "Content-Type": T[extname(p)] || "application/octet-stream", "Cache-Control": "no-store" }).end(b); }
  catch { s.writeHead(404).end("não achei"); }
}).listen(PORTA, "127.0.0.1", () => console.log(`http://localhost:${PORTA} · ${real ? "Supabase real" : "Supabase de mentira"}`));
