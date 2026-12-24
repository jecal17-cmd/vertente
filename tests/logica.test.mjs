// Prova de que nenhum tabuleiro exige chute: toda jogada tem motivo à vista, do começo ao fim. Igual nos três jogos.
import assert from "node:assert/strict";
import { test } from "node:test";
import { comeco, maisSimples, percorrer } from "../src/deducao.js";
import * as logica from "../src/logica.js";
import { DIARIOS, NIVEIS } from "../src/niveis.js";
import { conferir, editavel, VAZIO } from "../src/regras.js";
import { planoNivel } from "../tools/plano.mjs";

const TODOS = [...NIVEIS.map((v, i) => [`nível ${i + 1}`, v]), ...DIARIOS.map((v, i) => [`desafio ${i + 1}`, v])];
let semente = 2026;
const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
// Um momento qualquer de uma partida sem erros: parte das casas certas já preenchida, em qualquer ordem.
const momento = (nivel, quanto) => comeco(nivel).map((x, j) => (x === VAZIO && editavel(nivel, j) && sorte() < quanto ? nivel.solucao[j] : x));

test("todo tabuleiro sai do começo ao fim só com jogadas que se explicam", () => {
  for (const [nome, nivel] of TODOS) {
    const r = percorrer(logica, nivel);
    assert.equal(r.falta, 0, `${nome} exigiria chute`);
    assert.ok(conferir(nivel, r.v).ok, nome);
  }
});

test("em qualquer momento da partida existe uma jogada com motivo, e ela está certa", () => {
  for (const [nome, nivel] of TODOS) for (const quanto of [0.15, 0.35, 0.6, 0.85]) {
    const v = momento(nivel, quanto);
    if (conferir(nivel, v).ok) continue;
    const o = maisSimples(logica.jogadas(nivel, v));
    assert.ok(o, `${nome} trava em ${v}`);
    for (const j of o.marcar ?? [o.casa]) assert.equal(o.valor, nivel.solucao[j], `${nome}: dica errada em ${v}`);
  }
});

test("nenhum motivo é falso: a resposta certa nunca é descartada", () => {
  for (const [nome, nivel] of TODOS) for (const quanto of [0, 0.3, 0.6]) {
    const v = momento(nivel, quanto), motivo = logica.motivos(nivel, v);
    nivel.solucao.forEach((x, j) => { if (v[j] === VAZIO && editavel(nivel, j) && !logica.dispensa(x)) assert.equal(motivo(j, x), null, `${nome}, casa ${j}`); });
  }
});

test("as casas prontas seguem o plano e a dificuldade não passa do combinado", () => {
  NIVEIS.forEach((nivel, i) => {
    const plano = planoNivel(i), extras = nivel.dadas.length - plano.dadas;
    assert.ok(extras >= 0 && extras <= 2, `nível ${i + 1}: ${nivel.dadas.length} prontas`);
    assert.ok(nivel.tecnica <= Math.min(4, plano.teto + 2), `nível ${i + 1}: técnica ${nivel.tecnica}`);
    assert.equal(percorrer(logica, nivel, nivel.tecnica).falta, 0, `nível ${i + 1}`);
  });
});
