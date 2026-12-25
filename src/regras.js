// Regras puras da Vertente: sem tela, sem estado. Usadas pelo jogo e pelos testes.
export const VAZIO = -1;

// Guarda o resultado de uma função de (n, j): a vizinhança de cada casa é pedida milhares de vezes por dica.
const guardar = (f) => { const g = []; return (n, j) => (g[n * 64 + j] ??= f(n, j)); };

export const vizinhas = guardar((n, j) => {
  const r = Math.floor(j / n), c = j % n, s = [];
  if (r > 0) s.push(j - n);
  if (c < n - 1) s.push(j + 1);
  if (r < n - 1) s.push(j + n);
  if (c > 0) s.push(j - 1);
  return s;
});

export const linhaColuna = guardar((n, j) => {
  const r = Math.floor(j / n), c = j % n, s = [];
  for (let k = 0; k < n; k++) {
    if (k !== c) s.push(r * n + k);
    if (k !== r) s.push(k * n + c);
  }
  return s;
});

// Casas que molham quando a água cai em `j`: Map casa -> ordem de chegada.
export function molhar(n, v, j) {
  const ordem = new Map();
  if (v[j] === VAZIO) return ordem;
  ordem.set(j, 0);
  const fila = [j];
  while (fila.length) {
    const a = fila.shift();
    for (const b of vizinhas(n, a)) {
      if (v[b] !== VAZIO && v[b] < v[a] && !ordem.has(b)) { ordem.set(b, ordem.get(a) + 1); fila.push(b); }
    }
  }
  return ordem;
}

// Número que uma pista mostra nesta casa.
export const valorDaPista = (n, solucao, j) => molhar(n, solucao, j).size;

// "aberta" enquanto alguma vizinha vazia ainda pode mudar a conta.
export function estadoPista(n, v, j, pista) {
  if (v[j] === VAZIO) return "aberta";
  const m = molhar(n, v, j);
  if (m.size > pista) return "erro";
  for (const a of m.keys()) if (v[a] > 1 && vizinhas(n, a).some((b) => v[b] === VAZIO)) return "aberta";
  return m.size === pista ? "ok" : "erro";
}

export function conferir({ n, pistas }, v) {
  const repetidas = new Set();
  v.forEach((x, j) => { if (x !== VAZIO) for (const k of linhaColuna(n, j)) if (v[k] === x) repetidas.add(j); });
  const estados = {};
  for (const [j, p] of Object.entries(pistas)) estados[j] = estadoPista(n, v, +j, p);
  const completo = v.every((x) => x !== VAZIO);
  return { repetidas, estados, completo, ok: completo && !repetidas.size && Object.values(estados).every((e) => e === "ok") };
}

// Casa que já vem pronta no começo do nível não muda.
export const editavel = ({ dadas }, j) => !dadas?.includes(j);
