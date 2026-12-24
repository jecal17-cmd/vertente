import assert from "node:assert/strict";
import { test } from "node:test";
import { AULAS } from "../src/aulas.js";
import { NIVEIS } from "../src/niveis.js";
import { maisSimples } from "../src/deducao.js";
import * as logica from "../src/logica.js";
import { conferir, linhaColuna, molhar } from "../src/regras.js";

const VALORES = (n) => Array.from({ length: n }, (_, i) => i + 1);
const contarPasso = (nivel, v, j) => molhar(nivel.n, v, j).size;

// Todos os tabuleiros cheios que obedecem às regras e às pistas do nível.
const guardadas = new Map();
function todas(nivel) {
  const chave = JSON.stringify([nivel.n, nivel.pistas]);
  if (guardadas.has(chave)) return guardadas.get(chave);
  const { n } = nivel, v = Array(n * n).fill(-1), saida = [];
  (function rec(j) {
    if (j === n * n) { saida.push([...v]); return; }
    const usados = new Set(linhaColuna(n, j).map((k) => v[k]));
    for (const x of VALORES(n)) if (!usados.has(x)) {
      v[j] = x;
      if (!Object.values(conferir(nivel, v).estados).includes("erro")) rec(j + 1);
      v[j] = -1;
    }
  })(0);
  guardadas.set(chave, saida);
  return saida;
}

const sujeito = (v, s) => v.every((x, j) => x === -1 || s[j] === x);
const opcoes = (nivel, v, j) => new Set(todas(nivel).filter((s) => sujeito(v, s)).map((s) => s[j]));

// Refaz cada aula como o jogo faz e devolve o tabuleiro antes de cada passo.
function* passos(aula) {
  let v = [...aula.v];
  for (const p of aula.passos) {
    if (p.v) v = [...p.v];
    yield [p, [...v], `${aula.id}: ${p.fala}`];
    if (p.ponha) v[p.ponha[0]] = p.ponha[1];
    if (p.marque) for (const j of p.marque.casas) v[j] = p.marque.valor;
    for (const [j, x] of Object.entries(p.depois ?? {})) v[j] = x;
    if (p.livre) v = [...aula.nivel.solucao];
  }
}

test("cada aula começa num tabuleiro possível e com solução certa", () => {
  for (const aula of AULAS) {
    assert.ok(conferir(aula.nivel, aula.nivel.solucao).ok, aula.id);
    for (const [, v, nome] of passos(aula)) assert.ok(sujeito(v, aula.nivel.solucao), nome);
  }
});

test("tudo que o tutorial pede sai por dedução", () => {
  for (const aula of AULAS) for (const [p, v, nome] of passos(aula)) {
    if (p.ponha) {
      // vale o que está à vista: só as pistas mostradas naquele passo
      const visiveis = { ...aula.nivel, pistas: p.so ? Object.fromEntries(p.so.map((j) => [j, aula.nivel.pistas[j]])) : aula.nivel.pistas };
      assert.deepEqual([...opcoes(visiveis, v, p.ponha[0])], [p.ponha[1]], nome);
      for (const e of Object.keys(p.erros ?? {})) assert.notEqual(+e, p.ponha[1], nome);
    }
    if (p.livre) assert.equal(todas(aula.nivel).filter((s) => sujeito(v, s)).length, 1, nome);
    if (p.cruza) for (const k of p.pistas) assert.ok(opcoes({ ...aula.nivel, pistas: { [k]: aula.nivel.pistas[k] } }, v, p.ponha[0]).size > 1, nome + " devia precisar das duas pistas");
    if (p.anote) {
      const [casa, quais] = p.anote, visiveis = { ...aula.nivel, pistas: Object.fromEntries(p.so.map((j) => [j, aula.nivel.pistas[j]])) };
      assert.deepEqual([...opcoes(visiveis, v, casa)].sort(), quais, nome);
    }
    if (p.conta) assert.equal(contarPasso(aula.nivel, v, p.conta[0]), p.conta[2], nome);
    for (const j of p.pistas ?? []) assert.ok(aula.nivel.pistas[j] !== undefined, nome);
    assert.ok(p.fala.length <= 125 && (p.certo ?? "").length <= 125, nome + " é longa demais para a tela de 360 px");
  }
});

test("as aulas têm nomes próprios e entram antes de níveis que existem", () => {
  assert.equal(new Set(AULAS.map((a) => a.id)).size, AULAS.length);
  for (const a of AULAS) assert.ok(a.antes >= 0 && a.antes < NIVEIS.length, a.id);
});

test("a ajuda do tutorial consegue explicar cada aula até o fim", () => {
  for (const aula of AULAS) for (const [p, inicio, nome] of passos(aula)) if (p.livre) {
    const v = [...inicio];
    for (let o; (o = maisSimples(logica.jogadas(aula.nivel, v))); ) for (const j of o.marcar ?? [o.casa]) v[j] = o.valor;
    aula.nivel.solucao.forEach((x, j) => assert.ok(v[j] === x || logica.dispensa(x), nome));
  }
});
