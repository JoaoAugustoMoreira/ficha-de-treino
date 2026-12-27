# Kora — guia do projeto para o Claude

Kora (core + cor, "coração" em latim) é um app de treino de musculação para leigos: monta o plano pela rotina de cada pessoa, acompanha os treinos e avalia a progressão, sempre com base em evidência científica. Slogan: *Treino com ciência e coração.* Dono: João Augusto Camargo Moreira. Idioma do app e do código: português do Brasil.

## Como rodar
- `npm test` — roda todos os testes (`node --test tests/*.test.mjs`). Rode antes de qualquer commit.
- `npm run build` — gera `index.html` (página completa, GitHub Pages/navegador) e `dist/ficha-de-treino.html` (versão publicada como artifact no claude.ai). **Sempre rebuild e commit os dois arquivos**: o CI falha se estiverem desatualizados.
- `npm run auditar` — audita 2.000 perfis contra `auditoria/referencias.json` e escreve `auditoria/relatorio.md`. Rode depois de mudar o motor ou os dados.
- Abrir `index.html` no navegador funciona sem servidor (dados ficam no localStorage).

## Versão web (site com conta própria)
- `npm run web` — gera `publico/` e serve em http://localhost:5192 com um Supabase de mentira no navegador (`web/dev/`); `-- --real` usa o projeto de verdade.
- `scripts/build-web.mjs` junta o mesmo motor e interface com `src/nuvem.js` (dados na conta + fila offline), `src/web.js` (login, consentimento, conta) e `src/web.css`. Em `app.js`, `WEB` é null fora do site: o que for só da web fica atrás dele.
- Banco: Supabase `kora` (`kejorukyauqfrztasvmr`), SQL em `banco/`. Tabela `docs` com os mesmos ids do artifact; RLS por conta. Mudou o banco? Novo arquivo em `banco/`, nunca editar o antigo. Só a chave pública entra no código.
- Mudou o texto de privacidade ou termos de forma relevante? Suba `TERMOS` em `web.js` para pedir o aceite de novo.
- A CSP (`vercel.json`) proíbe script e `onclick=` na página.

## Estrutura
- `src/engine.js` — motor sem DOM: gera o plano (`buildPlan`) a partir do perfil. Testado em `tests/`.
- Progressão de carga: `sugerirCarga` e `workSets` no `engine.js` (testes em `tests/progressao.test.mjs`). Nunca coloque regra de progressão na interface.
- `src/app.js` — interface (telas, registro de treino, rascunho, histórico, análise semanal com o Claude).
- `src/charts.js` — Desempenho: mapa muscular, treinos/semana, dias de treino, volume semanal, equilíbrio muscular.
- `src/corpo.js` — contornos anatômicos do boneco (gerado por `scripts/importar-corpo.mjs` a partir de react-native-body-highlighter, MIT; licença em `vendor/`). Não edite à mão.
- `src/styles.css`, `src/shell.html` — estilo e casca da página.
- `data/*.json` — base: `exercicios.json` (366 exercícios), `padroes.json`, `divisoes.json`, `objetivos.json`, `esportes.json`, `habilidades.json`, `evidencias.json` (47 evidências com DOI).
- `scripts/gerar-dicas.mjs` — gera a dica de execução de cada exercício (regras por família de movimento). Rode depois de adicionar exercícios.
- `scripts/classificar-equipamento.mjs` — preenche `precisa` (equipamento) nos exercícios de casa. Rode depois de adicionar exercícios com local `casa`.
- `scripts/importar-free-exercise-db.mjs` — importa exercícios do free-exercise-db (domínio público).

## Regras do motor (não quebrar)
1. Recuperação (sono/estresse) só avisa; **nunca corta volume** (decisão do dono).
2. Metas de séries por músculo por objetivo × nível; contagem fracionada (auxiliar = meia série).
3. Distribuição por treino em passes dentro do tempo: compostos com 2 séries (entra primeiro o do músculo mais longe da meta) → prioridades → compostos até 3 séries → acessórios de músculos grandes → compostos completos → acessórios de músculos pequenos → completa treino curto (respeitando a preferência de volume). Treino de 30 min: descanso de 2 min nos compostos. `exMinutes = sets*(0.75+rest/60)+1`, mais 5 min de aquecimento.
4. Bíceps e tríceps têm metas separadas; hipertrofia garante 2 séries diretas de cada na semana.
5. Escolha do exercício: **dor vem antes de tudo** (nenhuma variação, prevenção ou nível troca um exercício seguro por um inseguro; com mais de uma dor, conta todas); local respeitado; sem repetir exercício no mesmo dia (se a única opção segura já está no treino, o exercício repetido sai); iniciante prefere variações estáveis e não faz menos de 6 reps nos compostos.
8. Braço direto da regra de hipertrofia só em dia de tronco ou corpo inteiro, nunca no dia de pernas.
6. Toda decisão grava `why: [{t, ev}]` com o id de uma evidência existente em `evidencias.json`.
9. Equipamento em casa (`pf.equip`), estilo (`pf.estilo`) e volta gradual (`pf.retorno`) são opcionais: perfil sem esses campos gera exatamente o plano de antes. Estilo só reordena opções; dor, local, equipamento e nível vêm antes.
7. Iniciante limitado a RPE 8; perna longe de esporte forte de pernas.

## Auditoria (qualidade do plano)
- `auditoria/referencias.json` é a régua, **separada** de `data/objetivos.json`: não ajuste a régua para o motor passar. Mudança na régua só com fonte nova verificada.
- `auditoria/personas.mjs`: perfis-gabarito. Gabarito quebrou → ou o motor piorou, ou a expectativa estava errada; decida e explique no commit. Falhas conhecidas ficam em `CONHECIDOS` (tests/auditoria.test.mjs) até o motor ser corrigido.
- `auditoria/linha-de-base.json` é uma catraca: quando o motor melhorar, suba os números; nunca afrouxe sem motivo.

## Regras de conteúdo
- Toda afirmação científica nova precisa de fonte verificada (PubMed, com DOI) em `evidencias.json`. Marque como "convenção prática" o que for costume e não evidência, e como "extrapolação" o que vier de outra população ou esporte.
- Público leigo: textos curtos, diretos, sem jargão; RPE sempre explicado.
- Visual "Pulso": fundo noturno (gradiente roxo-escuro), vermelho-pulso #ff3b5c + ciano, cartões de vidro, títulos em Space Grotesk, texto e números em Inter; tema claro equivalente. Coração e ECG são a marca (Kora = cor, coração). Animações param com prefers-reduced-motion.
- Não copiar arte, textos ou marcas de outros apps (ex.: GRIPT).

## Versões e entrega
- Versão em `package.json` + entrada no topo do `CHANGELOG.md` a cada mudança.
- Commits em português, com o que mudou e por quê.
- Link de teste para os amigos: artifact do claude.ai publicado a partir de `dist/ficha-de-treino.html` (atualizado pelo Claude no app, não pelo repositório).

## Dados de quem usa (não quebrar)
- **Armazenamento é contrato:** nunca mude `LS`/`DK` (localStorage), o caminho `data/users/<id>` nem os ids dos documentos (`perfil`, `prefs`, `s_<ts>`, `ck_<semana>`, `rascunho`…). Precisa mudar? Escreva uma migração que leia o formato antigo. `tests/armazenamento.test.mjs` protege isso.
- Amigos que abrem pelo link sem convite ficam no **modo local** (dados só naquele navegador). Para salvar na conta, o João precisa convidá-los por e-mail no menu Compartilhar do artifact; a migração local → conta é automática.
- Republicar o artifact sempre no mesmo link e sem mudar `capabilities` (omitir o campo mantém o que está salvo).

## Fora deste repositório
A ficha pessoal do João ("Ficha Força + BJJ") é outro artifact, com outro código. **Não alterar a partir deste projeto.**
