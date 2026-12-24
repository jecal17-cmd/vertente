// Peças de tela usadas pela partida e pelo tutorial: casas, teclas, encaixe do desenho e escolha da dica. Igual nos três jogos.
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
    b.setAttribute("aria-label", `Linha ${Math.floor(j / n) + 1}, coluna ${j % n + 1}` + (pista !== undefined ? `, pista ${cfg.pistaTexto(pista)}` : "") + (v[j] === VAZIO ? "" : `, ${cfg.valorTexto(v[j])}`));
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

// Próxima dica: { errada } aponta um erro; { casa, pistas } diz o que já dá para decidir e por quê.
export function acharDica(cfg, nivel, v) {
  const s = nivel.solucao, { regras } = cfg;
  const errada = v.findIndex((x, j) => x !== VAZIO && regras.editavel(nivel, j) && x !== s[j]);
  if (errada >= 0) return { errada };
  const d = (nivel.dicas ?? []).find(([j]) => v[j] !== s[j]);
  if (d) return { casa: d[0], pistas: d[1] };
  const livres = s.map((_, j) => j).filter((j) => regras.editavel(nivel, j) && v[j] !== s[j] && !(cfg.soPositivas && s[j] === 0));
  if (!livres.length) return null;
  const presos = (j) => new Set(regras.linhaColuna(nivel.n, j).map((k) => v[k]).filter((x) => x !== VAZIO)).size;
  return { casa: livres.sort((a, b) => presos(b) - presos(a))[0], pistas: [] };
}

export function textoDica(cfg, nivel, pistas) {
  const nomes = pistas.map((k) => cfg.pistaTexto(nivel.pistas[k]));
  return nomes.length === 0 ? "Dá para decidir a casa marcada pela linha e pela coluna."
    : nomes.length === 1 ? `A pista ${nomes[0]} decide a casa marcada.`
      : nomes.length <= 3 ? `Cruze as pistas ${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}: elas decidem a casa marcada.`
        : "Cruze as pistas em destaque: elas decidem a casa marcada.";
}
