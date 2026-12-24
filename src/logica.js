// Lógica que dá para ver no tabuleiro: diz por que cada opção não serve e quais jogadas já se explicam.
// Nunca supõe um valor para testar o que acontece depois. O jogo usa para as dicas; os testes, para provar
// que nenhum nível exige chute. Sem tela.
import { jogadasLatinas, repetida } from "./deducao.js";
import { VAZIO, vizinhas } from "./regras.js";

const casas = (k) => (k === 1 ? "1 casa" : `${k} casas`);
const quantos = (m) => { let q = 0; for (; m; m &= m - 1) q++; return q; };
const maior = (m) => 31 - Math.clz32(m);                    // conjuntos de alturas são bits: altura x é o bit x

// Por que a altura `x` não pode ficar em `j`? Devolve { texto, repete?, pista?, dupla? } ou null.
function criarMotivo(nivel, v) {
  const { n } = nivel, lista = Object.entries(nivel.pistas).map(([k, p]) => [+k, p]), pistaDe = new Map(lista);
  const lin = (j) => Math.floor(j / n), col = (j) => j % n, todas = (2 << n) - 2;
  const w = [...v], naLinha = Array(n).fill(0), naColuna = Array(n).fill(0);
  const por = (j, x) => { w[j] = x; naLinha[lin(j)] |= 1 << x; naColuna[col(j)] |= 1 << x; };
  const tirar = (j) => { const b = ~(1 << w[j]); naLinha[lin(j)] &= b; naColuna[col(j)] &= b; w[j] = VAZIO; };
  v.forEach((x, j) => { if (x !== VAZIO) por(j, x); });
  // alturas que ainda não apareceram na linha nem na coluna da casa
  const cabem = (j) => todas & ~(naLinha[lin(j)] | naColuna[col(j)]);

  // Menos e mais casas que a água molha a partir de `a` (já preenchida), pelo que está à vista.
  function minimo(a) {
    const certas = new Set([a]), fila = [a];
    while (fila.length) {
      const x = fila.pop();
      for (const b of vizinhas(n, x)) {
        if (certas.has(b)) continue;
        if (w[b] !== VAZIO ? w[b] < w[x] : !(cabem(b) >> w[x])) { certas.add(b); if (w[b] !== VAZIO) fila.push(b); }
      }
    }
    // duas vizinhas vazias na mesma linha teriam de ser mais altas, mas faltam alturas maiores: alguma delas molha
    let sobraLinha = 0, sobraColuna = 0;
    for (const b of vizinhas(n, a)) if (w[b] === VAZIO && !certas.has(b)) { if (lin(b) === lin(a)) sobraLinha++; else sobraColuna++; }
    const maiores = todas & ~((2 << w[a]) - 1);
    return certas.size + Math.max(0, sobraLinha - quantos(maiores & ~naLinha[lin(a)])) + Math.max(0, sobraColuna - quantos(maiores & ~naColuna[col(a)]));
  }
  function maximo(a) {
    const teto = new Map([[a, w[a]]]), fila = [a];
    for (let i = 0; i < fila.length; i++) {
      const h = teto.get(fila[i]);
      for (const b of vizinhas(n, fila[i])) {
        const m = w[b] !== VAZIO ? (w[b] < h ? w[b] : 0) : Math.max(0, maior(cabem(b) & ((1 << h) - 1)));
        if (m > (teto.get(b) ?? 0)) { teto.set(b, m); fila.push(b); }
      }
    }
    if (w[a] !== 2) return teto.size;
    const baixas = vizinhas(n, a).filter((b) => teto.has(b));   // do 2 a água só desce para um 1 na linha e um 1 na coluna
    return 1 + (baixas.some((b) => lin(b) === lin(a)) ? 1 : 0) + (baixas.some((b) => lin(b) !== lin(a)) ? 1 : 0);
  }
  function choca(a, p) {
    const min = minimo(a);
    if (min > p) return { min };
    const max = maximo(a);
    return max < p ? { max } : null;
  }
  function comEla(j, x) {                                   // com `x` em `j`, alguma pista já não fecha a conta?
    const p = pistaDe.get(j), c = p !== undefined && choca(j, p);
    if (c) return { pista: j, texto: c.min ? `molharia pelo menos ${casas(c.min)}, e a pista é ${p}` : `molharia no máximo ${casas(c.max)}, e a pista é ${p}` };
    for (const [a, q] of lista) {
      if (a === j || w[a] === VAZIO) continue;
      const d = choca(a, q);
      if (d) return { pista: a, texto: d.min ? `a água da pista ${q} molharia pelo menos ${casas(d.min)}` : `a água da pista ${q} molharia no máximo ${casas(d.max)}` };
    }
    for (const a of vizinhas(n, j)) {                       // pista vizinha ainda sem altura: sobra alguma que sirva?
      const q = pistaDe.get(a);
      if (q === undefined || w[a] !== VAZIO) continue;
      const alturas = cabem(a);
      if (q !== 1 && quantos(alturas) > 2) continue;
      let serve = false;
      for (let h = 1; h <= n && !serve; h++) if (alturas >> h & 1) { por(a, h); serve = !choca(a, q); tirar(a); }
      if (!serve) return { pista: a, dupla: q !== 1, texto: q === 1 ? "a casa da pista 1, ao lado, tem de ser mais baixa que todas as vizinhas" : `a casa da pista ${q}, ao lado, ficaria sem altura que sirva` };
    }
    return null;
  }
  return (j, x) => {
    const k = repetida(n, v, j, x);
    if (k !== undefined) return { repete: true, texto: lin(j) === lin(k) ? "já está na linha" : "já está na coluna" };
    por(j, x);
    const m = comEla(j, x);
    tirar(j);
    return m;
  };
}

export function jogadas(nivel, v) {
  return jogadasLatinas(nivel.n, v, Array.from({ length: nivel.n }, (_, i) => i + 1), criarMotivo(nivel, v));
}
export const motivos = criarMotivo;
export const dispensa = () => false;
