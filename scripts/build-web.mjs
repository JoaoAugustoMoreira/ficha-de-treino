// Gera o site em publico/ (não vai para o git): npm run build:web
// Scripts e estilos em arquivos separados, para a política de segurança (CSP em vercel.json) não precisar aceitar script na página.
import { writeFileSync, mkdirSync, copyFileSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { r, version, montarJs } from "./montar.mjs";
const raiz = p => new URL("../" + p, import.meta.url), out = p => raiz("publico/" + p);
rmSync(out(""), { recursive: true, force: true }); mkdirSync(out(""), { recursive: true });
const pecas = { "app.js": montarJs(`${r("src/nuvem.js")}\n${r("src/web.js")}\n`), "app.css": r("web/fontes.css") + r("src/styles.css") + r("src/web.css") };
for (const [n, t] of Object.entries(pecas)) writeFileSync(out(n), t);
copyFileSync(raiz("node_modules/@supabase/supabase-js/dist/umd/supabase.js"), out("supabase.js"));
copyFileSync(raiz("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"), out("inter.woff2"));
copyFileSync(raiz("node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2"), out("space-grotesk.woff2"));
for (const f of readdirSync(raiz("web/icones"))) copyFileSync(raiz("web/icones/" + f), out(f));
const V = createHash("sha256"); for (const f of ["app.js", "app.css", "supabase.js"]) V.update(readFileSync(out(f))); 
const shell = r("src/shell.html"), corpo = shell.slice(shell.indexOf('<div class="wrap">'), shell.lastIndexOf("<script>")).replace('<div class="wrap">', '<div class="wrap" hidden>');
for (const f of ["index.html", "privacidade.html", "termos.html", "manifest.webmanifest"]) V.update(r("web/" + f)); V.update(corpo).update(r("web/sw.js"));
const v = V.digest("hex").slice(0, 10), por = t => t.replaceAll("@V@", v).replace("<!--@CORPO@-->", () => corpo);
for (const f of ["index.html", "privacidade.html", "termos.html", "manifest.webmanifest", "sw.js"]) writeFileSync(out(f), por(r("web/" + f)));
console.log(`site ok · v${version} · ${v}`);
