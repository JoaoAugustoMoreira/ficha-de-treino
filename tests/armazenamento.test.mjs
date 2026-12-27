// Contrato de armazenamento: quem já usa o Kora não pode perder o histórico numa atualização.
// Se este teste quebrar, alguém mudou uma chave, um caminho ou um id de documento: desfaça, ou escreva uma migração
// que leia o formato antigo e só então atualize o teste.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");

test("armazenamento: chaves do navegador não mudam entre versões", () => {
  assert.match(app, /const LS="ficha-iniciante";/, "chave do localStorage (dados de quem usa sem conta)");
  assert.match(app, /const DK="ficha-iniciante-rascunho";/, "chave do rascunho");
});

test("armazenamento: caminho e documentos na conta não mudam entre versões", () => {
  assert.match(app, /collection\("data\/users\/"\+this\.uid\)/, "caminho por pessoa na conta");
  for (const doc of ['"perfil"', '"prefs"', '"rascunho"', '"rascunho_bak"', '"analise"', '"s_"\\+', '"ck_"\\+'])
    assert.match(app, new RegExp(doc), "documento " + doc);
});

test("armazenamento: falha ao carregar a conta não abre um app vazio", () => {
  assert.match(app, /if\(o\.failed\)/, "a inicialização trata a falha da conta");
  assert.doesNotMatch(app, /catch\(e\)\{ this\.mode="local"; \}/, "não pode cair para o modo local em silêncio");
});

test("armazenamento: navegador que não guarda nada não finge que salvou", () => {
  assert.match(app, /localStorage\.setItem\(k,"1"\)/, "a inicialização testa se o navegador guarda dados");
  assert.match(app, /if\(!this\.saveLocal\(\)\) throw/, "no modo local, gravação que falhou vira erro na tela");
  assert.match(app, /function noSaveWarn\(\)/, "aviso para quem está num navegador que apaga tudo");
});

test("armazenamento: importar backup grava também o último treino", async () => {
  const src = app.slice(app.indexOf("async function importBackup"), app.indexOf("/* ---------- análise pelo Claude"));
  const montar = (falha) => {
    const state = { sessions: [{ type: "session", ts: 1 }], checkins: [], pf: null, prefs: { extra: {} } };
    const gravado = { sessions: [] };
    const status = [];
    /* igual ao modo local: cada put grava a lista inteira que está na memória */
    const store = { async put() { if (falha) throw new Error("local"); gravado.sessions = state.sessions.map((s) => s.ts); } };
    const importar = new Function("state", "store", "setStatus", "render", "falhaMsg", src + "; return importBackup;")(state, store, (t) => status.push(t), () => {}, (t) => t);
    return { state, gravado, status, importar };
  };
  const bk = JSON.stringify({ kora: 1, sessions: [2, 3].map((ts) => ({ type: "session", ts })) });
  const ok = montar(false);
  await ok.importar(bk);
  assert.deepEqual(ok.gravado.sessions, [1, 2, 3]);
  const ruim = montar(true);
  await ruim.importar(bk);
  assert.deepEqual(ruim.state.sessions.map((s) => s.ts), [1], "o que não gravou não fica na tela como importado");
  assert.match(ruim.status.at(-1), /Falha ao importar/);
});
