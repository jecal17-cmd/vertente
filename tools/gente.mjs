// Resolve como uma pessoa começando: olha uma pista por vez, só a casa dela e as vizinhas, e depois a linha e a coluna.
// Se este resolvedor chega ao fim, ninguém precisa imaginar o tabuleiro inteiro para avançar.
import { conferir, linhaColuna, molhar, vizinhas } from "../src/regras.js";

export const CAPITULOS_SUAVES = 15;                         // último nível de "uma pista por vez" (Nascente e Encosta)
export const FOLGA = [1, 1, 1, 1];                          // pistas a mais nos primeiros níveis
export const pistaDe = ({ n, solucao }, j) => molhar(n, solucao, j).size;
export const simpatia = (p) => (p === 1 ? 9 : -p);          // pista 1 é a mais fácil de ler; as altas exigem mais conta

const menor = (s) => Math.min(...s), maior = (s) => Math.max(...s);

// Menos e mais casas que a água pode molhar a partir de `a`, pelo que ainda cabe em cada casa.
function limites(n, cand, a) {
  const certo = new Set([a]), fila = [a];
  while (fila.length) {
    const x = fila.pop();
    for (const b of vizinhas(n, x)) if (!certo.has(b) && maior(cand[b]) < menor(cand[x])) { certo.add(b); fila.push(b); }
  }
  const teto = new Map([[a, maior(cand[a])]]), f2 = [a];
  while (f2.length) {
    const x = f2.shift(), h = teto.get(x);
    for (const b of vizinhas(n, x)) {
      const m = maior([0, ...[...cand[b]].filter((c) => c < h)]);
      if (m > (teto.get(b) ?? 0)) { teto.set(b, m); f2.push(b); }
    }
  }
  return [certo.size, teto.size];
}

export function resolver({ n, pistas }) {
  const n2 = n * n, cand = Array.from({ length: n2 }, () => new Set(Array.from({ length: n }, (_, i) => i + 1)));
  const usou = cand.map(() => new Set()), dicas = [], feitas = new Set();
  let passos = 0;
  const ps = Object.entries(pistas).map(([j, p]) => [+j, p]).sort((x, y) => simpatia(y[1]) - simpatia(x[1]));

  function linhas() {                                       // linha e coluna: o que sobra na casa, ou o único lugar de uma altura
    let mudou = true;
    while (mudou) {
      mudou = false;
      for (let j = 0; j < n2; j++) {
        const viz = linhaColuna(n, j);
        if (cand[j].size > 1) for (const x of cand[j]) {
          const [lin, col] = [viz.filter((k) => Math.floor(k / n) === Math.floor(j / n)), viz.filter((k) => k % n === j % n)];
          if (!lin.some((k) => cand[k].has(x)) || !col.some((k) => cand[k].has(x))) { cand[j] = new Set([x]); mudou = true; break; }
        }
        if (cand[j].size === 1) {
          const [x] = cand[j];
          if (!feitas.has(j)) { feitas.add(j); dicas.push([j, [...usou[j]].sort((a, b) => a - b)]); }
          for (const k of viz) if (cand[k].delete(x)) mudou = true;
        }
      }
    }
  }
  function aplicar(a, p) {
    const casas = [a, ...vizinhas(n, a)], fica = casas.map(() => new Set()), t = cand.map((s) => s);
    (function rec(i) {
      if (i === casas.length) {
        const [min, max] = limites(n, t, a);
        if (min <= p && p <= max) casas.forEach((j, k) => fica[k].add([...t[j]][0]));
        return;
      }
      const j = casas[i], mesmas = linhaColuna(n, j);
      for (const x of cand[j]) {
        if (casas.slice(0, i).some((k) => mesmas.includes(k) && t[k].has(x))) continue;
        t[j] = new Set([x]);
        rec(i + 1);
        t[j] = cand[j];
      }
    })(0);
    let mudou = false;
    casas.forEach((j, k) => { if (fica[k].size < cand[j].size) { cand[j] = fica[k]; usou[j].add(a); mudou = true; } });
    return mudou;
  }

  linhas();
  for (let i = 0; i < ps.length; i++) if (aplicar(...ps[i])) { passos++; linhas(); i = -1; }
  const falta = cand.reduce((s, c) => s + c.size - 1, 0);
  if (!falta && !conferir({ n, pistas }, cand.map((c) => [...c][0])).ok) throw new Error("chegou a uma solução errada");
  return { falta, passos, dicas };
}
