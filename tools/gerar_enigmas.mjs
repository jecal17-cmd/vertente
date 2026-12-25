// Completa cada capítulo até 1000 com enigmas novos, em src/enigmas.js. Igual nos três jogos.
//   node tools/gerar_enigmas.mjs             usa todos os núcleos; de 5 a 30 minutos, conforme o jogo
//   node tools/gerar_enigmas.mjs --ordenar   só refaz a ordem dos que já existem
// Cada candidato é uma solução sorteada, com pistas e casas prontas escolhidas por ajustar.mjs na medida dos últimos
// níveis da trilha. Só entra o que sai inteiro com lógica visível e fica perto do plano (LIMITE, em plano.mjs).
// O resultado é sempre o mesmo, seja qual for o número de núcleos. Atenção: rodar de novo depois de mudar algo aqui
// troca os enigmas de lugar, e quem já resolveu alguns perderia a conta. Depois de publicar, só acrescente.
import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { BLOCO, escrever, ler, POR_CAPITULO } from "../src/acervo.js";
import { percorrer } from "../src/deducao.js";
import * as logica from "../src/logica.js";
import { DIARIOS, NIVEIS } from "../src/niveis.js";
import { ajustar } from "./ajustar.mjs";
import { LIMITE, novaSolucao, planoNivel } from "./plano.mjs";

const TRILHA = 8, LOTE = 40;                                // níveis da trilha por capítulo; candidatos por pedido
const sorteio = (semente) => {
  let r = (semente * 7919 + 17) % 2147483647;
  const sorte = () => (r = (r * 16807) % 2147483647) / 2147483647;
  sorte();
  return { sorte, embaralha: (l) => l.map((x) => [sorte(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) };
};
// Quadrado com valores de 0 a n - 1, sem repetir na linha nem na coluna.
function latino(n, embaralha) {
  const v = Array(n * n).fill(-1);
  (function por(j) {
    if (j === n * n) return true;
    const usados = new Set(v.filter((x, k) => x >= 0 && (Math.floor(k / n) === Math.floor(j / n) || k % n === j % n)));
    for (const x of embaralha([...Array(n).keys()])) if (!usados.has(x)) { v[j] = x; if (por(j + 1)) return true; }
    v[j] = -1;
    return false;
  })(0);
  return v;
}
const PESO = [0, 1, 3, 4, 6];                               // quanto cansa cada raciocínio; ter um lugar só para olhar pesa mais
function esforco(nivel) {
  const r = percorrer(logica, nivel);
  if (r.falta) throw new Error("enigma sem saída");
  return r.passos.reduce((s, p, i) => s + PESO[p.tecnica] * (r.larguras[i] === 1 && i < r.passos.length - 2 ? 1.6 : 1), 0);
}

// Mudar só as casas prontas não faz um enigma novo.
const semDadas = (nivel) => escrever({ ...nivel, dadas: [] });

function candidato(c, q) {
  const n = NIVEIS[c * TRILHA + TRILHA - 1].n, s = sorteio((c + 1) * 1e6 + q), solucao = novaSolucao(n, { ...s, latino: () => latino(n, s.embaralha) });
  const x = ajustar({ n, pistas: {}, solucao }, planoNivel(c * TRILHA + 3 + (q % 5)), (c + 1) * 1e6 + q, { tentativas: 1, firme: true });
  return x && x.nota <= LIMITE ? { texto: escrever(x), solucao: solucao.join(""), esforco: esforco(x) } : null;
}

// Ordem: cada bloco de 50 começa leve e termina mais difícil, e cada bloco começa um pouco acima do anterior.
// Soluções iguais (inevitáveis no 4×4, que só tem 576) ficam longe uma da outra.
function ordenar(lista) {
  const fila = [...lista].sort((a, b) => a.esforco - b.esforco || (a.texto < b.texto ? -1 : 1)), saida = [];
  const blocos = POR_CAPITULO / BLOCO, altura = (k) => 0.7 * Math.floor(k / BLOCO) / (blocos - 1) + 0.3 * (k % BLOCO) / (BLOCO - 1);
  const ordem = lista.map((_, q) => q + TRILHA).sort((a, b) => altura(a) - altura(b) || a - b);
  const perto = (k, x) => { for (let d = -120; d <= 120; d++) if (d && saida[k + d]?.solucao === x.solucao) return true; return false; };
  for (const k of ordem) saida[k] = fila.splice(Math.max(0, fila.findIndex((x) => !perto(k, x))), 1)[0];
  // os últimos a entrar podem não ter tido escolha: trocam de lugar com outro de dificuldade parecida
  for (const k of ordem) if (perto(k, saida[k])) for (const m of [...ordem].sort((a, b) => Math.abs(altura(a) - altura(k)) - Math.abs(altura(b) - altura(k)))) {
    [saida[k], saida[m]] = [saida[m], saida[k]];
    if (m !== k && !perto(k, saida[k]) && !perto(m, saida[m])) break;
    [saida[k], saida[m]] = [saida[m], saida[k]];
  }
  return saida.slice(TRILHA);
}

if (!isMainThread) parentPort.on("message", ({ c, lote }) => parentPort.postMessage({ lote, bons: Array.from({ length: LOTE }, (_, q) => candidato(c, lote * LOTE + q)).filter(Boolean) }));
else if (process.argv.includes("--ordenar")) {
  const { ENIGMAS } = await import("../src/enigmas.js");
  gravar(ENIGMAS.map(({ n, casas }) => ({ n, lista: ordenar(casas.match(new RegExp(`.{${n * n}}`, "g")).map((texto) => { const x = ler(n, texto); return { texto, solucao: x.solucao.join(""), esforco: esforco(x) }; })) })));
} else {
  const obreiros = Array.from({ length: cpus().length }, () => new Worker(new URL(import.meta.url))), capitulos = [];
  // no jogo inteiro: nenhum enigma igual e, fora do 4×4, nenhuma solução repetida
  const iguais = new Set([...NIVEIS, ...DIARIOS].map(semDadas)), vezes = new Map([...NIVEIS, ...DIARIOS].filter((x) => x.n > 4).map((x) => [x.solucao.join(""), 1]));
  for (let c = 0; c < NIVEIS.length / TRILHA; c++) {
    const n = NIVEIS[c * TRILHA + TRILHA - 1].n, falta = POR_CAPITULO - TRILHA, inicio = Date.now();
    const aceitos = [], prontos = new Map();
    let proximo = 0, lido = 0;
    await Promise.all(obreiros.map((o) => new Promise((ok, erro) => {
      const pedir = () => (aceitos.length < falta ? o.postMessage({ c, lote: proximo++ }) : ok());
      o.removeAllListeners("message"); o.removeAllListeners("error");
      o.on("error", erro);
      o.on("message", ({ lote, bons }) => {
        prontos.set(lote, bons);
        for (; prontos.has(lido); prontos.delete(lido++)) for (const x of prontos.get(lido)) {
          const ja = vezes.get(x.solucao) ?? 0;
          if (aceitos.length >= falta || iguais.has(semDadas(ler(n, x.texto))) || ja >= (n > 4 ? 1 : 3)) continue;
          iguais.add(semDadas(ler(n, x.texto))); vezes.set(x.solucao, ja + 1); aceitos.push(x);
        }
        if (lido % 25 === 0) console.log(`capítulo ${c + 1}: ${aceitos.length} de ${falta}`);
        pedir();
      });
      pedir();
    })));
    capitulos.push({ n, lista: ordenar(aceitos) });
    console.log(`capítulo ${c + 1}: ${lido * LOTE} candidatos, ${aceitos.length} aceitos, ${new Set(aceitos.map((x) => x.solucao)).size} soluções diferentes, ${Math.round((Date.now() - inicio) / 1000)} s`);
  }
  for (const o of obreiros) o.terminate();
  gravar(capitulos);
}

function gravar(capitulos) {
  const linhas = (l) => Array.from({ length: Math.ceil(l.length / BLOCO) }, (_, b) => `    "${l.slice(b * BLOCO, (b + 1) * BLOCO).map((x) => x.texto).join("")}",`).join("\n");
  writeFileSync(new URL("../src/enigmas.js", import.meta.url), `// Gerado por tools/gerar_enigmas.mjs. Não edite à mão. O formato está explicado em acervo.js.\nexport const ENIGMAS = [\n${capitulos.map(({ n, lista }) => `  { n: ${n}, casas: [\n${linhas(lista)}\n  ].join("") },`).join("\n")}\n];\n`);
}
