// Medida de cada nível: a ajuda diminui e o raciocínio cresce, um passo por vez.
//   dadas     casas prontas no começo
//   teto      raciocínio mais difícil permitido: 1 linha e coluna, 2 seguir uma pista, 3 só cabe aqui,
//             4 juntar pistas
//   treina    raciocínio que o nível precisa exigir (0: nenhum em especial)
//   comPista  parte mínima das jogadas que depende de pista, para não virar só "não repita"
//   largura, aperto, folga    em até `aperto` momentos pode haver menos de `largura` casas decidíveis; para isso
//                             entram até `folga` pistas a mais
//   pistas, alta              acima disso, há pistas demais ou pistas altas demais
import { valorDaPista } from "../src/regras.js";

export const pistaDe = ({ n, solucao }, j) => valorDaPista(n, solucao, j);
export const simpatia = (p) => (p === 1 ? 9 : -p);          // pista 1 é a mais fácil de ler; as altas exigem mais conta
export const podeDar = () => true;

const DADAS = [2, 2, 1, 1, 1, 0, 0, 0,  4, 4, 3, 3, 2, 2, 1, 1,  3, 2, 2, 1, 1, 1, 0, 0,  6, 6, 6, 5, 5, 4, 4, 3];
const TETO = [2, 2, 2, 2, 2, 3, 3, 3,  2, 2, 3, 3, 3, 3, 3, 3,  4, 4, 4, 4, 4, 4, 4, 4,  3, 3, 4, 4, 4, 4, 4, 4];
const base = (n) => ({ pistas: { 4: 7, 5: 10, 6: 14 }[n], alta: { 4: 5, 5: 7, 6: 9 }[n] });
export const TENTATIVAS = (n) => ({ 4: 200, 5: 60, 6: 24 })[n];
export const planoNivel = (i) => ({
  ...base(i < 8 ? 4 : i < 24 ? 5 : 6), dadas: DADAS[i], teto: TETO[i], treina: TETO[i] > 2 ? TETO[i] : 0, comPista: 0.42,
  largura: 2, aperto: [0, 0, 1, 1, 2, 3, 4, 5][i % 8], folga: 2,
});
export const planoDiario = ({ n }) => ({ ...base(n), dadas: n === 6 ? 5 : 2, teto: 4, treina: 4, comPista: 0.42, largura: 2, aperto: 3, folga: 2 });

// Para tools/gerar_enigmas.mjs: nota máxima de um enigma (0 é o plano à risca) e como sortear uma solução.
export const LIMITE = 1;
export const novaSolucao = (n, { latino }) => latino().map((x) => x + 1);
