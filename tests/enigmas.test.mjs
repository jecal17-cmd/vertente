// Os mil enigmas de cada capítulo: todos saem só com lógica visível, sem repetição, do mais leve ao mais difícil.
// Igual nos três jogos. TUDO=1 npm test estende a todos os enigmas as provas que normalmente rodam numa amostra.
import assert from "node:assert/strict";
import { test } from "node:test";
import { criarAcervo, escrever, ler, POR_CAPITULO } from "../src/acervo.js";
import { comeco, maisSimples, percorrer } from "../src/deducao.js";
import { ENIGMAS } from "../src/enigmas.js";
import * as logica from "../src/logica.js";
import { DIARIOS, NIVEIS } from "../src/niveis.js";
import { conferir, editavel, VAZIO } from "../src/regras.js";
import { planoNivel } from "../tools/plano.mjs";

const capitulos = ENIGMAS.map((_, c) => ({ nome: `capítulo ${c + 1}`, de: c * 8, ate: c * 8 + 7 }));
const acervo = criarAcervo({ NIVEIS, ENIGMAS, capitulos });
const TODOS = capitulos.flatMap((_, c) => Array.from({ length: acervo.quantos(c) - 8 }, (_, q) => { const i = acervo.indice(c, q + 8); return { c, k: q + 8, nome: acervo.nome(i), nivel: acervo.nivel(i) }; }));
const passo = process.env.TUDO ? 1 : 12, AMOSTRA = TODOS.filter((_, q) => q % passo === 5 % passo);
let semente = 2027;
const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const provas = TODOS.map((x) => percorrer(logica, x.nivel));

test("cada capítulo tem 1000 enigmas, contando a trilha", () => {
  assert.equal(NIVEIS.length, ENIGMAS.length * 8);
  capitulos.forEach((_, c) => assert.equal(acervo.quantos(c), POR_CAPITULO));
});

test("os índices vão e voltam, e os da trilha não mudaram", () => {
  capitulos.forEach((cap, c) => {
    for (let k = 0; k < acervo.quantos(c); k++) { const i = acervo.indice(c, k); assert.deepEqual(acervo.onde(i), { c, k }); assert.ok(acervo.existe(i)); }
    assert.equal(acervo.indice(c, 3), cap.de + 3);
    assert.equal(acervo.nivel(cap.de + 3), NIVEIS[cap.de + 3]);
  });
  for (const i of [-1, 1.5, NIVEIS.length, 1000, 1007, 1000 * (ENIGMAS.length + 1) + 8, undefined]) assert.ok(!acervo.existe(i), String(i));
});

test("a escrita compacta guarda o nível inteiro", () => {
  for (const { n, pistas, solucao, dadas } of [...NIVEIS, ...DIARIOS]) assert.deepEqual(ler(n, escrever({ pistas, solucao, dadas })), { n, pistas, solucao, dadas });
});

test("todo enigma sai do começo ao fim só com jogadas que se explicam", () => {
  TODOS.forEach(({ nome, nivel }, q) => {
    assert.equal(provas[q].falta, 0, `${nome} exigiria chute`);
    assert.ok(conferir(nivel, provas[q].v).ok, nome);
  });
});

test("o raciocínio pedido não passa do que o capítulo ensina", () => {
  const teto = capitulos.map((_, c) => Math.max(...Array.from({ length: 8 }, (_, k) => planoNivel(c * 8 + k).teto)));
  TODOS.forEach(({ c, nome }, q) => assert.ok(Math.max(...provas[q].passos.map((o) => o.tecnica)) <= teto[c], nome));
});

test("nenhum enigma se repete", () => {
  const textos = [...TODOS.map((x) => x.nivel), ...NIVEIS, ...DIARIOS].map((x) => escrever({ ...x, dadas: [] }));
  assert.equal(new Set(textos).size, textos.length);
  // a mesma solução com outras pistas só aparece no 4×4, e sempre longe da anterior
  const visto = new Map([...NIVEIS, ...DIARIOS].filter((x) => x.n > 4).map((x) => [x.solucao.join(""), -1]));
  for (const { k, nivel, nome } of TODOS) {
    const s = nivel.solucao.join(""), antes = visto.get(s);
    if (antes !== undefined) assert.ok(nivel.n === 4 && k - antes > 100, `${nome} repete uma solução`);
    visto.set(s, k);
  }
});

test("a dificuldade sobe dentro do capítulo", () => {
  const peso = [0, 1, 3, 4, 6];
  capitulos.forEach((_, c) => {
    const partes = [0, 1, 2, 3].map((parte) => { const l = TODOS.map((x, q) => [x, provas[q]]).filter(([x]) => x.c === c && Math.floor((x.k * 4) / POR_CAPITULO) === parte); return l.reduce((s, [, r]) => s + r.passos.reduce((t, o) => t + peso[o.tecnica], 0), 0) / l.length; });
    for (let i = 1; i < 4; i++) assert.ok(partes[i] > partes[i - 1], `capítulo ${c + 1}: ${partes.map((x) => x.toFixed(1))}`);
  });
});

test("em qualquer momento existe uma jogada com motivo, e nenhum motivo descarta a resposta certa", () => {
  for (const { nome, nivel } of AMOSTRA) for (const quanto of [0.2, 0.5, 0.8]) {
    const v = comeco(nivel).map((x, j) => (x === VAZIO && editavel(nivel, j) && sorte() < quanto ? nivel.solucao[j] : x));
    if (conferir(nivel, v).ok) continue;
    const o = maisSimples(logica.jogadas(nivel, v)), motivo = logica.motivos(nivel, v);
    assert.ok(o, `${nome} trava em ${v}`);
    for (const j of o.marcar ?? [o.casa]) assert.equal(o.valor, nivel.solucao[j], `${nome}: dica errada em ${v}`);
    nivel.solucao.forEach((x, j) => { if (v[j] === VAZIO && editavel(nivel, j) && !logica.dispensa(x)) assert.equal(motivo(j, x), null, `${nome}, casa ${j}`); });
  }
});
