// Perguntas novas do questionário (0.19): frequência atual, equipamento em casa, estilo preferido e volta gradual.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { carregarMotor, perfil } from "./carregar.mjs";
const M = carregarMotor();
const hoje = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();
const precisa = {}; M.DATA.exercicios.forEach(e => { if (e.precisa) precisa[e.nome] = e.precisa; });
const tem = (equip, n) => precisa[n] && precisa[n].every(r => r.split("|").some(x => equip.includes(x)));
const exs = p => p.days.flatMap(d => d.ex);

test("todo exercício de casa diz de que equipamento precisa, com nomes válidos", () => {
  const ok = new Set([...Object.keys(M.EQUIP), "roda"]);
  for (const e of M.DATA.exercicios) {
    if (e.locais.casa == null) continue;
    assert.ok(Array.isArray(e.precisa), "sem classificação: " + e.nome);
    for (const r of e.precisa) for (const x of r.split("|")) assert.ok(ok.has(x), `${e.nome}: ${x}`);
  }
});

test("equipamento: 600 perfis de casa só recebem o que a pessoa tem, dentro do tempo, sem dia vazio e sem ignorar a dor", () => {
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const pick = a => a[Math.floor(rnd() * a.length)];
  for (let i = 0; i < 600; i++) {
    const dias = [1, 2, 3, 4, 5, 6, 0].filter(() => rnd() < 0.6); while (dias.length < 2) dias.push([1, 3, 5].find(d => !dias.includes(d)));
    const equip = Object.keys(M.EQUIP).filter(() => rnd() < 0.4);
    const pf = perfil({ local: "casa", equip, dias, exp: pick(["nunca", "ate6", "6a12", "mais1"]), objetivo: pick(["hipertrofia", "forca", "saude", "emagrecimento", "misto"]),
      tempo: pick([30, 45, 60, 75, 90]), dores: ["joelho", "ombro", "lombar"].filter(() => rnd() < 0.3), divisao: pick(["auto", "auto", ...Object.keys(M.SPLITS)]),
      estilo: pick(["", ...Object.keys(M.ESTILOS)]), habilidades: Object.keys(M.HAB).filter(() => rnd() < 0.15),
      esportes: rnd() < 0.4 ? [{ mod: pick(Object.keys(M.SPORTS)), dias: [pick([0, 1, 2, 3, 4, 5, 6])], int: "forte" }] : [] });
    const p = M.buildPlan(pf), quem = JSON.stringify({ equip, dores: pf.dores, div: pf.divisao, dias: dias.length, tempo: pf.tempo });
    for (const d of p.days) {
      assert.ok(d.ex.length, "dia vazio " + quem);
      assert.ok(d.min <= pf.tempo + 3, `passa do tempo: ${d.min} ${quem}`);
      const nomes = d.ex.map(e => e.opts[0]); assert.equal(new Set(nomes).size, nomes.length, "repetido " + quem);
      for (const e of d.ex) {
        for (const o of e.opts) assert.ok(tem(equip, o), `${o} sem equipamento ${quem}`);
        const casa = M.LIB[e.p].o.casa, fora = n => pf.dores.filter(x => { const l = (M.LIB[e.p][x] || []).filter(y => precisa[y]); return l.length && !l.includes(n); }).length;
        assert.ok(fora(e.opts[0]) <= Math.min(...casa.map(fora)), `${e.opts[0]} ignora a dor ${quem}`);
      }
    }
  }
});

test("só com o corpo: sem dia de força e com 8 a 20 repetições", () => {
  const p = M.buildPlan(perfil({ local: "casa", equip: [], exp: "mais1", dias: [1, 2, 4, 5] }));
  assert.ok(!p.days.some(d => /Força/.test(d.n)));
  const f = exs(p).find(e => /flexão/i.test(e.opts[0])); assert.equal(f.lo, 8); assert.equal(f.hi, 20);
});

test("estilo põe na frente o tipo preferido e não passa por cima de dor nem de nível", () => {
  for (const estilo of Object.keys(M.ESTILOS)) {
    const conta = pf => exs(M.buildPlan(pf)).filter(e => M.doEstilo(e.opts[0], { ...pf, estilo })).length;
    assert.ok(conta(perfil({ exp: "mais1", estilo })) >= conta(perfil({ exp: "mais1" })), estilo);
    for (const e of exs(M.buildPlan(perfil({ estilo })))) assert.ok(M.complexity(e.opts[0]) <= 2, `${estilo}, iniciante: ${e.opts[0]}`);
    for (const dor of ["joelho", "ombro", "lombar"]) for (const e of exs(M.buildPlan(perfil({ exp: "mais1", estilo, dores: [dor] }))))
      if (M.LIB[e.p][dor]) assert.ok(M.LIB[e.p][dor].includes(e.opts[0]), `${estilo} com dor (${dor}): ${e.opts[0]}`);
  }
});

test("volta gradual: esforço até 7 por 2 semanas a partir da resposta, só para quem já treinou", () => {
  const max = pf => Math.max(...exs(M.buildPlan(pf)).flatMap(e => e.rpe));
  assert.ok(max(perfil({ exp: "mais1", freqMusc: "0-1", retorno: hoje })) <= 7);
  assert.ok(max(perfil({ exp: "mais1", freqMusc: "0-1", retorno: "2026-01-01" })) > 7);
  assert.ok(max(perfil({ exp: "mais1", freqMusc: "4-5", inicio: hoje })) > 7);
  assert.equal(M.voltando(perfil({ exp: "nunca", freqMusc: "0-1", retorno: hoje })), false);
});

test("salto grande de dias só avisa: o plano continua com os dias que a pessoa marcou", () => {
  const pf = perfil({ exp: "mais1", dias: [1, 2, 3, 4, 5], freqAtual: "0-1" }), p = M.buildPlan(pf);
  assert.equal(p.days.length, 5); assert.ok(p.notes.some(n => /0 a 1 dias/.test(n)));
  assert.equal(M.saltoDias(perfil({ dias: [1, 3, 5], freqAtual: "0-1" })), null);
  assert.equal(M.saltoDias(perfil({ dias: [1, 3, 5] })), null);
});

test("questionário grava os campos novos e nunca grava undefined (a conta recusa)", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  for (const c of ["freqAtual", "freqMusc", "estilo"]) assert.match(app, new RegExp(c + ":chipVal\\("), c);
  assert.match(app, /\.\.\.\(chipVal\("local"\)==="casa"\?\{equip:/);
});
