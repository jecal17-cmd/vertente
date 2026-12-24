// Peças de tela usadas pela partida e pelo tutorial: casas, teclas, encaixe do desenho e escolha da dica. Igual nos três jogos.
import { maisSimples } from "./deducao.js";

const VAZIO = -1;

export function montarCasas(el, nivel, aoTocar) {
  const n = nivel.n;
  el.innerHTML = "";
  nivel.solucao.forEach((_, j) => {
    const b = document.createElement("button");
    b.className = "casa";
    b.dataset.j = j;
    b.onclick = () => aoTocar(j);
    b.onkeydown = (e) => {
      const d = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d === undefined || (Math.abs(d) === 1 && Math.floor((j + d) / n) !== Math.floor(j / n))) return;
      const alvo = el.children[j + d];
      if (alvo) { e.preventDefault(); alvo.focus(); }
    };
    el.append(b);
  });
}

export function montarTeclas(el, teclas, aoTocar) {
  el.innerHTML = "";
  for (const t of teclas) {
    const b = document.createElement("button");
    b.className = "tecla";
    b.innerHTML = t.html;
    b.setAttribute("aria-label", t.nome);
    b.dataset.v = t.v;
    b.onclick = () => aoTocar(t.v);
    el.append(b);
  }
}

export function rotularCasas(el, cfg, nivel, v, sel) {
  const n = nivel.n;
  [...el.children].forEach((b, j) => {
    const pista = nivel.pistas[j];
    b.setAttribute("aria-label", `Linha ${Math.floor(j / n) + 1}, coluna ${j % n + 1}` + (pista !== undefined ? `, pista ${cfg.pistaTexto(pista)}` : "") + (v[j] === VAZIO ? "" : `, ${cfg.valorTexto(v[j])}`) + (nivel.dadas?.includes(j) ? ", já veio pronta" : ""));
    b.setAttribute("aria-pressed", sel === j);
  });
}

// Mede o espaço, ajusta o desenho e põe cada botão em cima da sua casa.
export function encaixar(palco, quadro, casas, visual) {
  const caixa = palco.getBoundingClientRect();
  if (!caixa.width || !visual) return;
  const { w, h } = visual.medir(caixa.width, caixa.height);
  Object.assign(quadro.style, { width: w + "px", height: h + "px" });
  [...casas.children].forEach((b, j) => {
    const r = visual.casa(j);
    Object.assign(b.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
  });
}

// Dica: { errada, texto } aponta um erro; senão, a jogada mais simples que já se explica, com os motivos em palavras.
//   casa, valor, marcar     o que preencher (marcar: várias casas com o ponto, na Cobertura)
//   onde                    para onde olhar, sem entregar a resposta
//   titulo, itens, fim      o raciocínio: por que cada opção cai e o que sobra. Item: { pecas | letra, texto }
//   foco, faixa, letras     o que destacar no tabuleiro
export function acharDica(cfg, nivel, v) {
  const { regras, logica } = cfg, s = nivel.solucao;
  const errada = v.findIndex((x, j) => x !== VAZIO && regras.editavel(nivel, j) && x !== s[j]);
  if (errada >= 0) {
    const certas = v.map((x, j) => (x === s[j] ? x : VAZIO)), m = v[errada] === 0 && cfg.soPositivas ? null : logica.motivos(nivel, certas)(errada, v[errada]);
    return { errada, texto: m ? `Esta casa está errada: ${m.texto}.` : "Esta casa está errada. Ainda não dava para saber: apague e volte a ela mais tarde." };
  }
  const o = maisSimples(logica.jogadas(nivel, v));
  if (!o) return null;
  const nomes = o.pistas.map((k) => cfg.pistaTexto(nivel.pistas[k])), pistas = !nomes.length ? "" : (nomes.length === 1 ? cfg.palavras.pista : cfg.palavras.pistas) + " " + juntar(nomes);
  const letras = {}, itens = [], porTexto = new Map();
  const agrupar = (m, peca) => {                            // motivos iguais ficam no mesmo item; peças e casas, separados
    const chave = (peca === undefined ? "casa " : "peça ") + m.texto;
    if (!porTexto.has(chave)) { porTexto.set(chave, { pecas: [], letra: "", texto: m.texto }); itens.push(porTexto.get(chave)); }
    const item = porTexto.get(chave);
    if (peca !== undefined) item.pecas.push(peca);
    else { if (!item.letra) item.letra = "ABCDEF"[Object.keys(letras).length && new Set(Object.values(letras)).size]; letras[m.casa] = item.letra; }
  };
  const base = { casa: o.casa, valor: o.valor, marcar: o.marcar, itens, letras, foco: { casas: [o.casa], pistas: o.pistas } };
  if (!o.faixa && o.marcar) {                               // Cobertura: casa em que nenhuma potência serve
    o.fora.forEach((m) => agrupar(m, m.valor));
    return { ...base, onde: "Olhe a casa marcada: cabe uma antena ali?", titulo: "Aqui não cabe antena", fim: "Nenhuma potência serve: marque com o ponto." };
  }
  if (!o.faixa) {
    const repetidas = o.fora.filter((m) => m.repete).map((m) => m.valor);
    if (repetidas.length) itens.push({ pecas: repetidas, letra: "", texto: repetidas.length > 1 ? "já estão na linha ou na coluna" : "já está na linha ou na coluna" });
    o.fora.filter((m) => !m.repete).forEach((m) => agrupar(m, m.valor));
    return { ...base, onde: pistas ? `Olhe a casa marcada e ${pistas}.` : "Olhe a casa marcada: a linha e a coluna já dizem o que falta.", titulo: pistas ? "Uma opção de cada vez" : "Cruze linha e coluna", fim: "Só sobra", sobra: o.valor };
  }
  const nome = `${o.faixa.linha ? "linha" : "coluna"} ${o.faixa.numero}`, faixa = o.faixa.casas, obvias = o.outras.filter((m) => m.obvio);
  o.outras.filter((m) => !m.obvio).forEach((m) => agrupar(m));
  if (obvias.length) itens.push({ pecas: [], letra: "", texto: `${itens.length ? "Nas demais" : "Nas outras casas"} há ${juntar([...new Set(obvias.map((m) => m.curto))])}.` });
  (o.fora ?? []).forEach((m) => agrupar(m, m.valor));
  const onde = `Na ${nome} falta ${cfg.palavras.peca(o.valor)}. Em que casa cabe?`;
  if (o.marcar) return { ...base, faixa, onde: `Na ${nome} falta a antena. Em que casa ela cabe?`, titulo: "Já se sabe a casa", fim: `A antena da ${nome} fica na casa marcada. A potência fica para depois, mas a ${o.faixa.linha ? "coluna" : "linha"} dela está fechada: marque com o ponto.` };
  return { ...base, faixa, onde, titulo: "Só cabe numa casa", fim: "Só resta a casa marcada:", sobra: o.valor };
}
const juntar = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1]);

// Escreve o raciocínio da dica em `el`, com as peças do jogo no lugar de palavras.
export function pintarMotivos(el, cfg, nivel, d) {
  const peca = (x) => { const t = cfg.teclas(nivel.n).find((q) => q.v === x); return `<span class="peca" role="img" aria-label="${t.nome}">${t.html}</span>`; };
  el.innerHTML = `<h2>${d.titulo}</h2><ul>${d.itens.map((i) => `<li>${i.pecas.map(peca).join("")}${i.letra ? `<b class="letra">${i.letra}</b>` : ""}<span>${i.texto}</span></li>`).join("")}</ul><p>${d.fim}${d.sobra !== undefined ? " " + peca(d.sobra) : ""}</p>`;
}

// Destaques da dica por cima das casas: a linha ou coluna em questão e a letra de cada motivo.
export function destacar(casas, d) {
  [...casas.children].forEach((b, j) => {
    b.classList.toggle("faixa", !!d?.faixa?.includes(j));
    if (d?.letras?.[j]) b.dataset.letra = d.letras[j]; else delete b.dataset.letra;
  });
}
