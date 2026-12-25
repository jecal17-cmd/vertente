// Endereço de cada nível. Igual nos três jogos.
// Cada capítulo tem uma trilha (os níveis de niveis.js, na ordem em que o jogo ensina) e, depois dela, os enigmas
// de enigmas.js, até completar 1000. O progresso é salvo pelo índice:
//   0, 1, 2…            níveis da trilha, na ordem antiga
//   1000 × (c + 1) + k  enigma de posição k (a partir de 0) no capítulo c
// O índice de um enigma já entregue não pode mudar: é por ele que o jogo sabe o que a pessoa resolveu.
import { valorDaPista } from "./regras.js";

export const POR_CAPITULO = 1000, BLOCO = 50;

// Num enigma, cada casa é uma letra: o valor da solução × 4, + 1 se tem pista, + 2 se já vem pronta.
// O valor da pista sai da solução.
const ZERO = 48;
export function ler(n, texto) {
  const cod = Array.from(texto, (l) => l.charCodeAt(0) - ZERO), solucao = cod.map((x) => x >> 2), pistas = {}, dadas = [];
  cod.forEach((x, j) => { if (x & 1) pistas[j] = valorDaPista(n, solucao, j); if (x & 2) dadas.push(j); });
  return { n, pistas, solucao, dadas };
}
export const escrever = ({ pistas, solucao, dadas }) => solucao.map((x, j) => String.fromCharCode(ZERO + x * 4 + (pistas[j] === undefined ? 0 : 1) + (dadas.includes(j) ? 2 : 0))).join("");

export function criarAcervo({ NIVEIS, ENIGMAS, capitulos }) {
  const trilha = (c) => capitulos[c].ate - capitulos[c].de + 1;
  const quantos = (c) => trilha(c) + (ENIGMAS[c] ? ENIGMAS[c].casas.length / ENIGMAS[c].n ** 2 : 0);
  const onde = (i) => {                                     // índice → capítulo e posição nele
    if (i >= POR_CAPITULO) return { c: Math.floor(i / POR_CAPITULO) - 1, k: i % POR_CAPITULO };
    const c = capitulos.findIndex((x) => i >= x.de && i <= x.ate);
    return { c, k: c < 0 ? -1 : i - capitulos[c].de };
  };
  const indice = (c, k) => (k < trilha(c) ? capitulos[c].de + k : POR_CAPITULO * (c + 1) + k);
  const existe = (i) => { const { c, k } = onde(i); return Number.isInteger(i) && c >= 0 && c < capitulos.length && k >= 0 && k < quantos(c) && indice(c, k) === i; };
  const nivel = (i) => {
    const { c, k } = onde(i);
    if (k < trilha(c)) return NIVEIS[i];
    const { n, casas } = ENIGMAS[c], q = (k - trilha(c)) * n * n;
    return ler(n, casas.slice(q, q + n * n));
  };
  const nome = (i) => { const { c, k } = onde(i); return `${capitulos[c].nome} ${k + 1}`; };
  return { trilha, quantos, onde, indice, existe, nivel, nome };
}
