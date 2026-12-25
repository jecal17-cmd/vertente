// Deixa todo tabuleiro solucionável só com lógica visível (src/logica.js) e na medida pedida em plano.mjs.
// Para cada nível, sorteia várias combinações de casas prontas e pistas, descarta as que travam e fica com a mais
// próxima do plano. A solução nunca muda, então o progresso salvo vale. Roda depois de gerar_niveis.py:
//   node tools/ajustar.mjs      ajusta o que ainda não foi ajustado, usando todos os núcleos do computador
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { falta, percorrer } from "../src/deducao.js";
import * as logica from "../src/logica.js";
import { DIARIOS, NIVEIS } from "../src/niveis.js";
import { planoDiario, planoNivel, pistaDe, podeDar, simpatia, TENTATIVAS } from "./plano.mjs";

// `firme`: não afrouxa o plano; devolve null se o sorteio não servir (usado por gerar_enigmas.mjs).
export function ajustar(original, plano, semente, { tentativas = TENTATIVAS(original.n), firme = false } = {}) {
  let r = semente * 7919 + 17;
  const sorte = () => (r = (r * 16807) % 2147483647) / 2147483647, embaralha = (l) => l.map((x) => [sorte(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const { n, solucao } = original, casas = solucao.map((_, j) => j);
  let melhor = null;

  for (let t = 0; t < tentativas; t++) {
    // sem saída na medida pedida: mais uma casa pronta, depois um raciocínio a mais, depois os dois
    const etapa = firme ? 0 : melhor?.etapa ?? Math.floor((t / tentativas) * 4), teto = Math.min(4, plano.teto + [0, 0, 1, 2][etapa]), prontas = plano.dadas + [0, 1, 1, 2][etapa];
    const nivel = { n, pistas: { ...original.pistas }, solucao, dadas: [] };
    const resolve = (pistas = nivel.pistas, ate = teto) => percorrer(logica, { ...nivel, pistas }, ate);
    const falha = (pistas = nivel.pistas, ate = teto) => falta(logica, { ...nivel, pistas }, ate);
    const semPista = () => casas.filter((j) => nivel.pistas[j] === undefined && pistaDe(nivel, j) !== undefined);
    // casas prontas: espalhadas (uma por linha e coluna enquanto der) e com valores variados
    const variedade = new Set(casas.filter((j) => podeDar(nivel, j)).map((j) => solucao[j])).size;
    for (const rodada of [1, 2]) for (const j of embaralha(casas)) {
      if (nivel.dadas.filter((d) => solucao[d] === solucao[j]).length > Math.floor(nivel.dadas.length / variedade)) continue;
      const vizinhas = nivel.dadas.filter((d) => Math.floor(d / n) === Math.floor(j / n) || d % n === j % n).length;
      if (nivel.dadas.length < prontas && !nivel.dadas.includes(j) && podeDar(nivel, j) && vizinhas < rodada) nivel.dadas.push(j);
    }
    // se nem com todas as pistas possíveis sai, não adianta procurar
    if (firme && falha(Object.fromEntries(casas.map((j) => [j, pistaDe(nivel, j)]).filter(([, p]) => p !== undefined)))) continue;
    // pistas: entra a que mais destrava, entre algumas sorteadas
    let resta = falha();
    while (resta) {
      const lista = embaralha(semPista()).slice(0, 7).map((j) => { const f = falha({ ...nivel.pistas, [j]: pistaDe(nivel, j) }); return { j, f, nota: f * 10 - simpatia(pistaDe(nivel, j)) }; }).sort((a, b) => a.nota - b.nota);
      if (!lista.length) break;
      nivel.pistas[lista[0].j] = pistaDe(nivel, lista[0].j);
      resta = lista[0].f;
    }
    if (resta) continue;
    // tira o que sobrou, começando pelas mais indigestas
    for (const j of embaralha(Object.keys(nivel.pistas).map(Number)).sort((a, b) => simpatia(nivel.pistas[a]) - simpatia(nivel.pistas[b]))) {
      const { [j]: _, ...resto } = nivel.pistas;
      if (!falha(resto)) nivel.pistas = resto;
    }
    // folga: enquanto só houver um lugar para olhar, entra uma pista fácil de ler
    const apertos = (q) => q.larguras.slice(0, -2).filter((k) => k < plano.largura).length;
    let agora = resolve();
    for (let q = 0; q < plano.folga && apertos(agora) > plano.aperto; q++) {
      const m = semPista().map((j) => { const p = resolve({ ...nivel.pistas, [j]: pistaDe(nivel, j) }); return { j, p, nota: apertos(p) * 10 - simpatia(pistaDe(nivel, j)) }; }).filter((m) => !m.p.falta).sort((a, b) => a.nota - b.nota || a.j - b.j)[0];
      if (!m) break;
      nivel.pistas[m.j] = pistaDe(nivel, m.j);
      agora = m.p;
    }
    if (agora.falta) continue;
    // nota: o quanto se afasta do plano
    const comPista = agora.passos.filter((p) => p.tecnica > 1).length / agora.passos.length, treina = !plano.treina || falha(nivel.pistas, plano.treina - 1) > 0;
    const alta = Object.values(nivel.pistas).reduce((s, p) => s + Math.max(0, -simpatia(p) - plano.alta), 0);
    const nota = Math.max(0, plano.comPista - comPista) * 30 + Math.max(0, apertos(agora) - plano.aperto) * 1.5 + (treina ? 0 : 5) + Math.max(0, Object.keys(nivel.pistas).length - plano.pistas) * 0.8 + alta * 0.5 + etapa * 3;
    if (!melhor || nota < melhor.nota) melhor = { nota, nivel, agora, comPista, treina, etapa };
    if (nota === 0) break;
  }
  if (!melhor && firme) return null;
  if (!melhor) throw new Error("nenhuma combinação saiu só com lógica visível");
  const { nivel, agora } = melhor;
  return { nota: melhor.nota, n, pistas: nivel.pistas, solucao, dadas: nivel.dadas.sort((a, b) => a - b), tecnica: Math.max(...agora.passos.map((p) => p.tecnica)), passos: agora.passos.length,
    aperto: agora.larguras.slice(0, -2).filter((k) => k === 1).length, relato: `nota ${melhor.nota.toFixed(1)}, ${Math.round(melhor.comPista * 100)}% das jogadas usam pista${plano.treina && !melhor.treina ? ", não treina" : ""}` };
}

const linhas = (lista) => lista.map((v) => "  " + JSON.stringify(v)).join(",\n");
export const gravar = (niveis, diarios) => writeFileSync(new URL("../src/niveis.js", import.meta.url), `// Gerado por tools/gerar_niveis.py e tools/ajustar.mjs. Não edite à mão.\nexport const NIVEIS = [\n${linhas(niveis)}\n];\nexport const DIARIOS = [\n${linhas(diarios)}\n];\n`);

if (process.argv[1]?.endsWith("ajustar.mjs")) {
  const [, , parte, partes, saida] = process.argv;
  if (parte === undefined) {                                // reparte o trabalho e junta no fim; o resultado não depende da divisão
    const q = Math.max(1, cpus().length), pasta = mkdtempSync(join(tmpdir(), "ajustar-")), arquivos = Array.from({ length: q }, (_, k) => join(pasta, `${k}.json`));
    await Promise.all(arquivos.map((arq, k) => new Promise((ok, falha) => spawn(process.execPath, [fileURLToPath(import.meta.url), k, q, arq], { stdio: "inherit" }).on("exit", (c) => (c ? falha(new Error("uma das partes falhou")) : ok())))));
    const prontos = arquivos.flatMap((arq) => JSON.parse(readFileSync(arq, "utf8"))).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    gravar(prontos.slice(0, NIVEIS.length), prontos.slice(NIVEIS.length));
  } else {
    const todos = [...NIVEIS.map((x, i) => [x, planoNivel(i), i + 1]), ...DIARIOS.map((x, i) => [x, planoDiario(x), 1001 + i])], prontos = [];
    todos.forEach(([x, plano, id], k) => {
      if (k % +partes !== +parte) return;
      const { relato, nota, ...limpo } = x.tecnica ? x : ajustar(x, plano, id);
      if (relato) console.log(`${id > 1000 ? "desafio " + (id - 1000) : "nível " + id}: ${limpo.dadas.length} prontas, ${Object.keys(x.pistas).length} → ${Object.keys(limpo.pistas).length} pistas, técnica ${limpo.tecnica}, aperto ${limpo.aperto}, ${relato}`);
      prontos.push([k, limpo]);
    });
    writeFileSync(saida, JSON.stringify(prontos));
  }
}
