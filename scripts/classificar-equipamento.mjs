// Preenche "precisa" nos exercícios que dá para fazer em casa: o equipamento que a pessoa tem de ter.
// Cada item é obrigatório; "a|b" quer dizer um OU outro. Lista vazia = só o corpo (e um apoio comum: cadeira, mesa, degrau, toalha).
// Rode depois de adicionar exercícios com local "casa": node scripts/classificar-equipamento.mjs
import { readFileSync, writeFileSync } from "node:fs";
const P = new URL("../data/exercicios.json", import.meta.url);
const ex = JSON.parse(readFileSync(P, "utf8"));
// feitos com um peso só, segurado junto ao corpo ou no chão: servem halter ou kettlebell
const UM_PESO = /goblet|sumô|ponte de glúteo com halter|elevação pélvica com halter|good morning com halter|stiff|terra com halteres|pullover|swing com halter|afundo com|búlgaro|step-up com|supino (com halteres|alternado) no chão|no chão com halteres|panturrilha (com halteres|sentado)|remada unilateral com halter|rotação russa com/i;
// dá para fazer só com o corpo (o peso extra é opcional)
const CORPO = /^(step-up|passada \(caminhando\)|afundo reverso|agachamento sissy|abdominal reverso)$/i;
const BANCO = /inclinad[oa]|declinad[oa]|banco|apoiada|scott/i;
// "banco" aqui é apoio comum: cadeira, sofá ou parede resolvem
const SEM_BANCO = /flexão|mergulho|até o banco|mãos no banco/i;
let n = 0;
for (const e of ex) {
  if (e.locais.casa == null) { delete e.precisa; continue; }
  const nome = e.nome, r = [];
  if (/elástico/i.test(nome)) r.push("elastico");
  if (/barra fixa/i.test(nome)) r.push("barrafixa");
  if (/roda abdominal/i.test(nome)) r.push("roda");
  if (!CORPO.test(nome) && !/elástico|barra fixa/i.test(nome)) {
    if (/kettlebell/i.test(nome) || nome === "Remada renegada") r.push(nome === "Remada renegada" ? "halteres|kettlebell" : "kettlebell");
    else if (UM_PESO.test(nome)) r.push("halteres|kettlebell");
    else if (/halter|arnold|crucifixo|rosca|elevação lateral|y-raise|tríceps (francês|coice)|supino|desenvolvimento/i.test(nome) || /halteres/.test(e.equipamento || "")) r.push("halteres");
  }
  if (BANCO.test(nome) && !SEM_BANCO.test(nome)) r.push("banco");
  e.precisa = r; n++;
}
writeFileSync(P, JSON.stringify(ex, null, 2) + "\n");
console.log(`equipamento: ${n} exercícios de casa classificados`);
if (process.argv.includes("--listar")) for (const e of ex.filter(e => e.precisa)) console.log(`${e.padrao.padEnd(9)} ${e.nome}  → ${e.precisa.join(" + ") || "só o corpo"}`);
