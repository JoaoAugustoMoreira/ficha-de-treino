// Dados da versão web: nada se perde sem internet e nada passa de uma conta para outra.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import vm from "node:vm";
const m = { exports: {} }; vm.runInThisContext(`(function(module){${readFileSync(new URL("../src/nuvem.js", import.meta.url), "utf8")}})`)(m);
const { criarNuvem, limparAparelho } = m.exports;
const armazem = () => { const d = {}; return { d, getItem: k => k in d ? d[k] : null, setItem: (k, v) => { d[k] = String(v); }, removeItem: k => { delete d[k]; } }; };
function servidor() { const s = { docs: {}, modo: "ok", gravacoes: 0, espera: null };
  s.cliente = uid => ({ from: () => { const q = {}; const o = { select: () => (q.op = "ler", o), upsert: v => (q.op = "por", q.v = v, o), delete: () => (q.op = "tirar", o), eq: (k, v) => (q[k] = v, o), order: () => o, range: (a, b) => (q.a = a, q.b = b, o),
    then: (a, b) => (async () => { if (s.espera) await s.espera; if (s.modo === "caiu") return { error: new Error("fetch"), status: 0 }; if (s.modo === "recusa" && q.op !== "ler") return { error: { code: "42501" }, status: 403 };
      const t = s.docs[uid] ??= {}; if (q.op === "ler") return { data: Object.keys(t).sort().map(id => ({ id, data: t[id] })).slice(q.a, q.b + 1), status: 200 };
      s.gravacoes++; if (q.op === "por") t[q.v.id] = structuredClone(q.v.data); else delete t[q.id]; return { error: null, status: 201 }; })().then(a, b) }; return o; } });
  return s; }
const ids = async n => (await n.collection().get()).docs.map(d => d.id);

test("grava, lê, atualiza e apaga como o banco do claude.ai", async () => { const s = servidor(), n = criarNuvem(s.cliente("a"), "a", { armazem: armazem() }), c = n.collection("data/users/a");
  await c.doc("perfil").set({ x: 1 }); await c.doc("perfil").update({ y: 2 }); assert.deepEqual(s.docs.a.perfil, { x: 1, y: 2 }); await assert.rejects(c.doc("nada").update({ z: 1 }));
  const g = await c.get(); assert.equal(g.docs[0].id, "perfil"); assert.deepEqual(g.docs[0].data(), { x: 1, y: 2 }); await c.doc("perfil").delete(); assert.deepEqual(await ids(n), []); });
test("sem internet: o treino fica no aparelho, sobrevive a fechar o app e sobe depois", async () => { const s = servidor(), ls = armazem(); let n = criarNuvem(s.cliente("a"), "a", { armazem: ls }); await n.collection().doc("perfil").set({ x: 1 }); await ids(n);
  s.modo = "caiu"; await n.collection().doc("s_1").set({ kg: 80 }); assert.equal(n.pendentes(), 1); n = criarNuvem(s.cliente("a"), "a", { armazem: ls }); assert.deepEqual((await ids(n)).sort(), ["perfil", "s_1"]);
  s.modo = "ok"; assert.equal((await n.enviar()).ok, true); assert.deepEqual(s.docs.a.s_1, { kg: 80 }); assert.equal(n.pendentes(), 0); });
test("primeira abertura sem internet é erro, nunca um app vazio", async () => { const s = servidor(); s.modo = "caiu"; await assert.rejects(criarNuvem(s.cliente("a"), "a", { armazem: armazem() }).collection().get()); });
test("outra conta no mesmo aparelho não vê nem envia o que ficou", async () => { const s = servidor(), ls = armazem(), a = criarNuvem(s.cliente("a"), "a", { armazem: ls }); s.modo = "caiu"; await a.collection().doc("s_1").set({ kg: 80 }); s.modo = "ok";
  const b = criarNuvem(s.cliente("b"), "b", { armazem: ls }); assert.equal(b.pendentes(), 0); assert.deepEqual(await ids(b), []); limparAparelho(ls); assert.deepEqual(Object.keys(ls.d), []); });
test("servidor recusou: erro na tela, sem travar a fila", async () => { const s = servidor(), n = criarNuvem(s.cliente("a"), "a", { armazem: armazem() }); s.modo = "recusa"; await assert.rejects(n.collection().doc("x").set({})); s.modo = "ok"; await n.collection().doc("y").set({ v: 1 }); assert.deepEqual(Object.keys(s.docs.a), ["y"]); });
test("sinal fraco: a tela não fica presa e a última versão vence", async () => { const s = servidor(), n = criarNuvem(s.cliente("a"), "a", { armazem: armazem(), prazo: 20 }); let solta; s.espera = new Promise(r => solta = r);
  await n.collection().doc("r").set({ v: 1 }); await n.collection().doc("r").set({ v: 2 }); solta(); s.espera = null; await new Promise(r => setTimeout(r, 20)); await n.enviar(); assert.deepEqual(s.docs.a.r, { v: 2 }); assert.equal(n.pendentes(), 0); });
test("mais de 1.000 registros vêm inteiros", async () => { const s = servidor(); s.docs.a = Object.fromEntries([...Array(2300).keys()].map(i => ["s_" + i, { i }])); assert.equal((await ids(criarNuvem(s.cliente("a"), "a", { armazem: armazem() }))).length, 2300); });
test("site: sem chave secreta, sem script na página e artifact sem código da web", () => { const r = p => readFileSync(new URL("../" + p, import.meta.url), "utf8"); assert.doesNotMatch(r("src/web.js"), /service_role|sb_secret/); assert.doesNotMatch(r("dist/ficha-de-treino.html"), /supabase\.createClient/);
  assert.doesNotMatch(r("web/index.html"), /<script(?![^>]*src)/); assert.doesNotMatch(r("src/app.js") + r("src/web.js") + r("src/shell.html"), /\son(click|input|change|load)="/); });
