// Parte comum da lógica visível: junta os motivos de cada jogo em jogadas que se explicam. Igual nos três jogos.
// Uma jogada só existe se todas as outras opções caem por um motivo que está à vista no tabuleiro.
import { linhaColuna, VAZIO } from "./regras.js";

const unicos = (l) => [...new Set(l.filter((k) => k !== undefined))];

// Jogos em que cada linha e coluna tem um valor de cada (Vertente e Correnteza).
// motivo(j, x) devolve por que x não serve em j ({ repete } | { pista, dupla }, sempre com texto) ou null.
export function jogadasLatinas(n, v, valores, motivo) {
  const guarda = new Map(), por = (j, x) => { const c = j * 8 + x; if (!guarda.has(c)) guarda.set(c, motivo(j, x)); return guarda.get(c); };
  const saida = [];
  v.forEach((atual, j) => {
    if (atual !== VAZIO) return;
    const sobra = valores.filter((x) => !por(j, x));
    if (sobra.length !== 1) return;
    const fora = valores.filter((x) => x !== sobra[0]).map((valor) => ({ valor, ...por(j, valor) })), pistas = unicos(fora.map((m) => m.pista));
    saida.push({ tecnica: !pistas.length ? 1 : pistas.length === 1 && !fora.some((m) => m.dupla) ? 2 : 4, peso: fora.filter((m) => !m.repete).length, casa: j, valor: sobra[0], pistas, fora });
  });
  for (let k = 0; k < 2 * n; k++) {
    const linha = k < n, casas = faixa(n, linha, linha ? k : k - n);
    for (const x of valores) {
      if (casas.some((j) => v[j] === x)) continue;
      const vazias = casas.filter((j) => v[j] === VAZIO), cabe = vazias.filter((j) => !por(j, x));
      if (cabe.length !== 1 || vazias.length === 1) continue;
      const outras = vazias.filter((j) => j !== cabe[0]).map((casa) => { const m = por(casa, x); return { casa, ...m, texto: m.repete ? (linha ? "a coluna já tem" : "a linha já tem") : m.texto }; });
      const pistas = unicos(outras.map((m) => m.pista));
      saida.push({ tecnica: pistas.length <= 1 && !outras.some((m) => m.dupla) ? 3 : 4, peso: outras.length + pistas.length, casa: cabe[0], valor: x, pistas, faixa: { linha, numero: linha ? k + 1 : k - n + 1, casas }, outras });
    }
  }
  return saida;
}

export const faixa = (n, linha, i) => Array.from({ length: n }, (_, q) => (linha ? i * n + q : q * n + i));
export const repetida = (n, v, j, x) => linhaColuna(n, j).find((k) => v[k] === x);

// A mais simples das jogadas disponíveis. Técnicas de 1 a 4 bastam para todos os níveis; a 5, na Cobertura, só aparece em dica.
export const maisSimples = (lista, ate = 5) => lista.filter((o) => o.tecnica <= ate).sort((a, b) => a.tecnica - b.tecnica || a.peso - b.peso || a.casa - b.casa)[0] ?? null;

export const comeco = (nivel) => nivel.solucao.map((x, j) => (nivel.dadas?.includes(j) ? x : VAZIO));

// Resolve o nível só com jogadas que se explicam. `falta`: casas que ficaram sem motivo à vista.
// `larguras`: em cada momento, quantas casas já davam para decidir (1 é aperto: só há um lugar para olhar).
// `dispensa(x)`: valores da solução que a pessoa não precisa preencher (na Cobertura, casa sem antena).
export function percorrer({ jogadas, dispensa }, nivel, ate = 4, inicio = comeco(nivel)) {
  const v = [...inicio], passos = [], larguras = [];
  for (;;) {
    const lista = jogadas(nivel, v).filter((o) => o.tecnica <= ate), o = maisSimples(lista, ate);
    if (!o) break;
    larguras.push(new Set(lista.map((q) => q.casa)).size);
    for (const j of o.marcar ?? [o.casa]) v[j] = o.valor;
    passos.push(o);
  }
  return { v, passos, larguras, falta: nivel.solucao.filter((x, j) => v[j] !== x && !dispensa(x)).length };
}

// Só diz se resolve: faz de uma vez todas as jogadas disponíveis. Bem mais rápido, para os sorteios de tools/ajustar.mjs.
export function falta({ jogadas, dispensa }, nivel, ate = 4) {
  const v = comeco(nivel);
  for (;;) {
    const lista = jogadas(nivel, v).filter((o) => o.tecnica <= ate);
    if (!lista.length) return nivel.solucao.filter((x, j) => v[j] !== x && !dispensa(x)).length;
    for (const o of lista) for (const j of o.marcar ?? [o.casa]) v[j] = o.valor;
  }
}
