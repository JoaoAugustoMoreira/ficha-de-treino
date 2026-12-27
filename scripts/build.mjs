// Gera o app em um arquivo só, com os dados embutidos:
//  - index.html             página completa (GitHub Pages / navegador)
//  - dist/ficha-de-treino.html  versão para publicar no Claude (sem <html>/<head>)
import { writeFileSync, mkdirSync } from "node:fs";
import { r, version, DATA, montarJs } from "./montar.mjs";
const js = montarJs();
const page = r("src/shell.html").replace("/*@CSS*/", () => r("src/styles.css")).replace("/*@JS*/", () => js);
mkdirSync(new URL("../dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("../dist/ficha-de-treino.html", import.meta.url), page);
const full = `<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n${page.replace('<div class="wrap">', '</head>\n<body>\n<div class="wrap">')}\n</body>\n</html>\n`;
writeFileSync(new URL("../index.html", import.meta.url), full);
console.log(`build ok · v${version} · ${DATA.exercicios.length} exercícios · ${DATA.evidencias.length} evidências`);
