// Liga as peças da Vertente: níveis, regras, visual, textos e sons.
import { AULAS } from "./aulas.js";
import { iniciar } from "./base.js";
import { cena } from "./cena.js";
import { NIVEIS, DIARIOS } from "./niveis.js";
import * as regras from "./regras.js";
import { Visual, pronto } from "./visual.js";

const fontes = Promise.all(["900 30px 'Nunito Variable'", "400 30px 'Young Serif'"].map((f) => document.fonts.load(f))).catch(() => {});

iniciar({
  id: "vertente",
  NIVEIS, DIARIOS, AULAS, regras, Visual, cena,
  pronto: Promise.all([pronto, fontes]),
  anota: true,
  capitulos: [
    { nome: "Nascente", de: 0, ate: 7, texto: "Terrenos de 4 por 4. Uma pista por vez basta." },
    { nome: "Encosta", de: 8, ate: 15, texto: "O terreno cresce para 5 por 5 e as cadeias ficam longas." },
    { nome: "Serra", de: 16, ate: 23, texto: "Nenhuma pista resolve sozinha: é preciso cruzar duas." },
    { nome: "Cordilheira", de: 24, ate: 31, texto: "Seis alturas e pouca pista. Para quem quer sofrer." },
  ],
  licoes: {
    0: "Comece pela pista 1: a água não sai dali, então todas as vizinhas são mais altas.",
    1: "Pista alta pede casa alta: a água precisa de uma descida longa para molhar tudo.",
    2: "Preencha uma casa e toque nela: a água mostra quantas molham.",
    3: "Use Anotar para guardar as alturas possíveis de cada casa.",
    8: "Agora são 5 alturas. As pistas 1 e as mais altas continuam sendo a porta de entrada.",
    16: "Daqui em diante uma pista só não basta. Procure duas que dividem as mesmas casas.",
  },
  textos: {
    comeco: "Toque numa casa e escolha a altura.",
    repetida: "Altura repetida na linha ou na coluna.",
    fixa: "Esta casa não muda.",
    fim: "O terreno está certo e a água correu como devia.",
  },
  teclas: (n) => Array.from({ length: n }, (_, i) => ({ v: i + 1, nome: `Altura ${i + 1}`, html: String(i + 1) })),
  atalho: (tecla, n) => (+tecla >= 1 && +tecla <= n ? +tecla : undefined),
  pistaTexto: (p) => String(p),
  valorTexto: (v) => `altura ${v}`,
  lerCasa(nivel, v, j) {
    const p = nivel.pistas[j];
    if (p === undefined) return "";
    if (p === 1) return "Pista 1: a água fica parada aqui. Todas as vizinhas são mais altas.";
    return `Pista ${p}: a água que cai aqui molha ${p} casas, contando esta.`;
  },
  sons: {
    colocar: (v) => [[170 + v * 45, 0, 0.12, 0.16, "triangle"], [880, 0.36, 0.09, 0.12, "sine", 1500], [1250, 0.46, 0.08, 0.07, "sine", 1900]],
    apagar: () => [[260, 0, 0.12, 0.1, "triangle", 150]],
    tocar: (v) => (v > 0 ? [[820, 0.34, 0.09, 0.1, "sine", 1450]] : [[340, 0, 0.05, 0.05, "triangle"]]),
    nota: () => [[620, 0, 0.05, 0.06, "triangle"]],
    dica: () => [[660, 0, 0.14, 0.09], [990, 0.1, 0.2, 0.08]],
    vitoria: () => [523, 659, 784, 1047, 1319].map((f, i) => [f, i * 0.12, 0.55, 0.11, "triangle"]),
  },
  demo: {
    nivel: { n: 3, pistas: { 0: 6, 4: 1, 7: 4 }, solucao: [3, 2, 1, 2, 1, 3, 1, 3, 2].map(() => 0) },
    v: [3, 2, 1, 2, 1, 3, 1, 3, 2],
    casas: [0, 4, 7, 1],
    tempo: 3.6,
    falas: [
      "Do 3, a água desce por todos os lados mais baixos.",
      "No 1, ela não tem para onde ir: molha só 1.",
      "Outro 3, outro caminho: conte as casas molhadas.",
      "Do 2, só as vizinhas de altura 1 molham.",
    ],
  },
});
