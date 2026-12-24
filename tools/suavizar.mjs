// Suaviza o começo do jogo: acrescenta pistas aos primeiros capítulos até que cada passo saia olhando
// só para uma pista e o que está em volta dela. A solução do nível não muda, então o progresso salvo vale.
// node tools/suavizar.mjs            regrava src/niveis.js (rodar de novo não muda mais nada)
import { writeFileSync } from "node:fs";
import { DIARIOS, NIVEIS } from "../src/niveis.js";
import { CAPITULOS_SUAVES, FOLGA, pistaDe, resolver, simpatia } from "./gente.mjs";

function suavizar(nivel, folga) {
  const { n, solucao } = nivel, pistas = { ...nivel.pistas }, novas = [];
  const cabem = () => solucao.map((_, j) => j).filter((j) => pistas[j] === undefined && pistaDe(nivel, j) !== undefined);
  const por = (j) => { pistas[j] = pistaDe(nivel, j); novas.push(j); };
  const falta = (extra = {}) => resolver({ n, pistas: { ...pistas, ...extra } }).falta;
  while (falta()) {
    const notas = cabem().map((j) => [falta({ [j]: pistaDe(nivel, j) }), -simpatia(pistaDe(nivel, j)), j]);
    por(notas.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])[0][2]);
  }
  for (const j of [...novas]) {                             // tira as que acabaram sobrando
    const p = pistas[j];
    delete pistas[j];
    if (falta()) pistas[j] = p;
  }
  // folga: as pistas mais fáceis de ler, para sempre haver mais de um lugar por onde começar
  for (let k = 0; k < folga; k++) {
    const melhor = cabem().sort((a, b) => simpatia(pistaDe(nivel, b)) - simpatia(pistaDe(nivel, a)) || a - b)[0];
    if (melhor !== undefined) por(melhor);
  }
  const r = resolver({ n, pistas });
  return { ...nivel, passos: r.passos, pistas, dicas: r.dicas, suave: 1 };
}

const niveis = NIVEIS.map((v, i) => (i <= CAPITULOS_SUAVES && !v.suave ? suavizar(v, FOLGA[i] ?? 0) : v));
const linhas = (lista) => lista.map((v) => "  " + JSON.stringify(v)).join(",\n");
writeFileSync(new URL("../src/niveis.js", import.meta.url), `// Gerado por tools/gerar_niveis.py e tools/suavizar.mjs. Não edite à mão.\nexport const NIVEIS = [\n${linhas(niveis)}\n];\nexport const DIARIOS = [\n${linhas(DIARIOS)}\n];\n`);
niveis.slice(0, CAPITULOS_SUAVES + 1).forEach((v, i) => console.log(`nível ${i + 1}: ${Object.keys(NIVEIS[i].pistas).length} → ${Object.keys(v.pistas).length} pistas, ${v.passos} passos`));
