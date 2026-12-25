import assert from "node:assert/strict";
import { test } from "node:test";
import { ler } from "../src/acervo.js";
import { ENIGMAS } from "../src/enigmas.js";
import { DIARIOS, NIVEIS } from "../src/niveis.js";
import { conferir, estadoPista, linhaColuna, molhar, vizinhas, VAZIO } from "../src/regras.js";

const VALORES = (n) => Array.from({ length: n }, (_, i) => i + 1);

// Parte das casas prontas. Conta soluções (para em 2) tentando valor por valor, a casa com menos opções primeiro.
function contar(nivel) {
  const { n, pistas } = nivel, v = nivel.solucao.map((x, j) => (nivel.dadas.includes(j) ? x : VAZIO)), ps = Object.entries(pistas).map(([j, p]) => [+j, p]);
  let achou = 0;
  const livre = (j) => { const u = new Set(linhaColuna(n, j).map((k) => v[k])); return VALORES(n).filter((x) => !u.has(x)); };
  (function rec(falta) {
    if (achou > 1) return;
    if (!falta) { achou++; return; }
    let casa = -1, ops = null;
    for (let j = 0; j < n * n; j++) if (v[j] === VAZIO) { const o = livre(j); if (!ops || o.length < ops.length || (o.length === ops.length && pistas[j] !== undefined && pistas[casa] === undefined)) { casa = j; ops = o; } }
    for (const x of ops) {
      v[casa] = x;
      if (ps.every(([j, p]) => estadoPista(n, v, j, p) !== "erro" && cabe(n, v, j, p))) rec(falta - 1);
      v[casa] = VAZIO;
    }
  })(v.filter((x) => x === VAZIO).length);
  return achou;
}

// corte: mesmo no melhor caso, dá para molhar o que a pista pede?
function cabe(n, v, j, pista) {
  const teto = new Map([[j, v[j] === VAZIO ? n : v[j]]]), fila = [j];
  while (fila.length) {
    const a = fila.shift(), h = teto.get(a);
    for (const b of vizinhas(n, a)) {
      const m = v[b] === VAZIO ? h - 1 : v[b] < h ? v[b] : 0;
      if (m > (teto.get(b) ?? 0)) { teto.set(b, m); fila.push(b); }
    }
  }
  return teto.size >= pista;
}

test("a água só desce, e desce em cadeia", () => {
  //  3 2 1
  //  2 1 3
  //  1 3 2
  const v = [3, 2, 1, 2, 1, 3, 1, 3, 2];
  assert.equal(molhar(3, v, 0).size, 6);
  assert.equal(molhar(3, v, 4).size, 1);
  assert.equal(molhar(3, v, 7).size, 4);
});

test("repetição na linha é apontada nas duas casas", () => {
  const v = Array(9).fill(VAZIO); v[0] = 2; v[2] = 2;
  assert.deepEqual([...conferir({ n: 3, pistas: {} }, v).repetidas], [0, 2]);
});

// Enigmas depois da trilha: um a cada 25 (todos, com TUDO=1). As outras provas deles estão em enigmas.test.mjs.
const ENIGMA = ENIGMAS.flatMap(({ n, casas }, c) => casas.match(new RegExp(`.{${n * n}}`, "g")).map((t, q) => [`capítulo ${c + 1}, enigma ${q + 9}`, t, n])).filter((_, q) => process.env.TUDO || q % 25 === 7).map(([nome, t, n]) => [nome, ler(n, t)]);
const TODOS = [...NIVEIS.map((v, i) => [`nível ${i + 1}`, v]), ...DIARIOS.map((v, i) => [`diário ${i + 1}`, v]), ...ENIGMA];

test("toda solução gravada passa nas regras", () => {
  for (const [nome, nivel] of TODOS) assert.ok(conferir(nivel, nivel.solucao).ok, nome);
});

test("cada nível tem uma única solução (busca independente do gerador)", () => {
  for (const [nome, nivel] of TODOS) assert.equal(contar(nivel), 1, nome);
});

test("nenhum nível se repete", () => {
  assert.equal(new Set(TODOS.map(([, v]) => JSON.stringify([v.pistas, v.solucao]))).size, TODOS.length);
});
