// Junta dados, motor e interface num script só. Usado por build.mjs (artifact e arquivo único) e build-web.mjs (site).
import { readFileSync } from "node:fs";
export const r = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
export const version = JSON.parse(r("package.json")).version;
export const DATA = Object.fromEntries(["padroes", "exercicios", "divisoes", "objetivos", "esportes", "evidencias", "habilidades"].map(k => [k, JSON.parse(r(`data/${k}.json`))]));
export const montarJs = (antes = "") => `const APP_VERSION=${JSON.stringify(version)};\nconst DATA=${JSON.stringify(DATA)};\n${r("src/engine.js")}\n${antes}${r("src/app.js")}\n${r("src/corpo.js")}\n${r("src/charts.js")}`;
