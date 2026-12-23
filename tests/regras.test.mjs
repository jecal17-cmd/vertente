import assert from "node:assert/strict";
import { test } from "node:test";
import { DIARIOS, NIVEIS } from "../src/niveis.js";
import { conferir, estadoPista, linhaColuna, molhar, vizinhas, VAZIO } from "../src/regras.js";

const VALORES = (n) => Array.from({ length: n }, (_, i) => i + 1);

// Conta soluções (para em 2) tentando valor por valor, a casa com menos opções primeiro.
function contar(nivel) {
  const { n, pistas } = nivel, v = Array(n * n).fill(VAZIO), ps = Object.entries(pistas).map(([j, p]) => [+j, p]);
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
  })(n * n);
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

const TODOS = [...NIVEIS.map((v, i) => [`nível ${i + 1}`, v]), ...DIARIOS.map((v, i) => [`diário ${i + 1}`, v])];

test("toda solução gravada passa nas regras", () => {
  for (const [nome, nivel] of TODOS) assert.ok(conferir(nivel, nivel.solucao).ok, nome);
});

test("cada nível tem uma única solução (busca independente do gerador)", () => {
  for (const [nome, nivel] of TODOS) assert.equal(contar(nivel), 1, nome);
});

test("as dicas apontam casas e pistas que existem", () => {
  for (const [nome, nivel] of TODOS) for (const [casa, pistas] of nivel.dicas) {
    assert.ok(casa >= 0 && casa < nivel.n ** 2, nome);
    for (const p of pistas) assert.ok(nivel.pistas[p] !== undefined, nome);
  }
});

test("nenhum nível se repete", () => {
  assert.equal(new Set(TODOS.map(([, v]) => JSON.stringify([v.pistas, v.solucao]))).size, TODOS.length);
});
