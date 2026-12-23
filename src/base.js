// Telas, partida, salvamento, dica e desfazer. Igual nos três jogos: o que muda vem em `cfg` (ver jogo.js).
import { criarSom } from "./som.js";

const $ = (id) => document.getElementById(id);
const VAZIO = -1;

export function iniciar(cfg) {
  const { NIVEIS, DIARIOS, regras, Visual } = cfg;
  const CHAVE = cfg.id + ":v1";
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let dados = { feitos: {}, partidas: {}, som: true, ultimo: 0, viuRegras: false };
  try { dados = { ...dados, ...JSON.parse(localStorage.getItem(CHAVE) || "{}") }; } catch { /* sem armazenamento: joga sem salvar */ }
  const gravar = () => {
    const valor = JSON.stringify(dados);
    try { localStorage.setItem(CHAVE, valor); } catch { /* idem */ }
    dispatchEvent(new CustomEvent("gravou", { detail: { chave: CHAVE, valor } }));
  };
  const som = criarSom(cfg.sons, () => dados.som);

  let p = null;            // partida atual
  let visual = null, demo = null, rolando = 0, esperaFim = 0;

  // ---------- partida ----------
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const doDia = () => { const d = new Date(); return DIARIOS[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % DIARIOS.length]; };
  const capitulo = (i) => cfg.capitulos.find((c) => i >= c.de && i <= c.ate);

  function abrir(chave) {
    const diario = chave[0] === "d", i = diario ? -1 : +chave.slice(1);
    const nivel = diario ? doDia() : NIVEIS[i];
    const salvo = dados.partidas[chave];
    const n2 = nivel.n ** 2;
    p = {
      chave, i, diario, nivel, sel: -1, foco: null, dica: null, anotar: false, passado: [],
      v: salvo?.v?.length === n2 ? [...salvo.v] : Array(n2).fill(VAZIO),
      notas: salvo?.notas?.length === n2 ? [...salvo.notas] : Array(n2).fill(0),
    };
    if (!diario) dados.ultimo = i;
    gravar();
    visual = new Visual($("tela"), nivel, calmo);
    clearTimeout(esperaFim);
    montarCasas();
    montarTeclas();
    $("titulo").textContent = diario ? "Desafio do dia" : `${capitulo(i).nome} ${i - capitulo(i).de + 1}`;
    ajustar();
    atualizar();
    ir("jogo");
    if (!dados.viuRegras) { dados.viuRegras = true; gravar(); mostrarRegras(); }
  }

  const situacao = () => regras.conferir(p.nivel, p.v);

  function mudar(fn) {
    p.passado.push({ v: [...p.v], notas: [...p.notas] });
    if (p.passado.length > 200) p.passado.shift();
    fn();
    p.foco = null; p.dica = null;
    dados.partidas[p.chave] = { v: p.v, notas: p.notas };
    gravar();
    atualizar();
  }

  function colocar(valor) {
    if (p.sel < 0) return avisar("Toque numa casa primeiro.");
    if (!regras.editavel(p.nivel, p.sel)) return avisar(cfg.textos.fixa);
    const j = p.sel;
    if (p.anotar && valor !== VAZIO && cfg.anota) {
      if (p.v[j] !== VAZIO) return avisar("Apague a casa antes de anotar.");
      som.tocar("nota");
      return mudar(() => { p.notas[j] ^= 1 << valor; });
    }
    if (p.v[j] === valor) valor = VAZIO;
    mudar(() => {
      p.v[j] = valor;
      if (valor === VAZIO) { p.notas[j] = 0; return; }
      if (cfg.anota) for (const k of regras.linhaColuna(p.nivel.n, j)) p.notas[k] &= ~(1 << valor);
    });
    som.tocar(valor === VAZIO ? "apagar" : "colocar", valor);
    visual.animar(j);
    const s = situacao();
    if (s.ok) vencer();
    else if (s.completo) avisar(s.repetidas.size ? cfg.textos.repetida : "Tudo preenchido, mas há pistas que não batem.", true);
  }

  function vencer() {
    p.sel = -1;
    atualizar();
    const nova = !dados.feitos[p.chave];
    dados.feitos[p.chave] = 1;
    gravar();
    visual.vitoria();
    som.tocar("vitoria");
    avisar("Resolvido!");
    const prox = p.diario ? -1 : p.i + 1;
    const temProx = prox >= 0 && prox < NIVEIS.length;
    $("fim-texto").textContent = p.diario ? "Amanhã tem outro." : temProx && capitulo(prox) !== capitulo(p.i)
      ? `${capitulo(p.i).nome} completa. Próximo capítulo: ${capitulo(prox).nome}. ${capitulo(prox).texto}`
      : temProx ? (nova ? cfg.textos.fim : "Mais uma vez resolvido.") : "Você chegou ao último nível.";
    $("proximo").textContent = temProx ? "Próximo nível" : "Ver níveis";
    $("proximo").onclick = () => { $("fim").close(); temProx ? abrir("n" + prox) : ir("niveis"); };
    esperaFim = setTimeout(() => { if (location.hash === "#jogo") $("fim").showModal(); }, calmo ? 300 : 2600);
  }

  // ---------- dica: primeiro mostra onde olhar, depois preenche ----------
  function dica() {
    const s = p.nivel.solucao, vazia = (x) => x === VAZIO;
    if (situacao().ok) return;
    if (p.dica) {
      const j = p.dica.casa;
      p.sel = j; p.anotar = false;
      const alvo = s[j];
      p.dica = null; p.foco = null;
      if (p.v[j] !== alvo) colocar(alvo);
      return;
    }
    const errada = p.v.findIndex((x, j) => !vazia(x) && regras.editavel(p.nivel, j) && x !== s[j]);
    if (errada >= 0) {
      p.foco = { casas: [errada], pistas: [], erro: true };
      p.sel = errada;
      atualizar();
      return avisar("Esta casa está errada. Apague e reveja as pistas em volta.", true);
    }
    let d = p.nivel.dicas.find(([j]) => p.v[j] !== s[j]);
    if (!d) {
      const livres = s.map((x, j) => j).filter((j) => regras.editavel(p.nivel, j) && p.v[j] !== s[j] && !(cfg.soPositivas && s[j] === 0));
      if (!livres.length) return;
      const presos = (j) => new Set(regras.linhaColuna(p.nivel.n, j).map((k) => p.v[k]).filter((x) => !vazia(x))).size;
      d = [livres.sort((a, b) => presos(b) - presos(a))[0], []];
    }
    p.dica = { casa: d[0] };
    p.foco = { casas: [d[0]], pistas: d[1] };
    p.sel = d[0];
    atualizar();
    const nomes = d[1].map((k) => cfg.pistaTexto(p.nivel.pistas[k]));
    avisar((nomes.length === 0 ? "Dá para decidir a casa marcada pela linha e pela coluna."
      : nomes.length === 1 ? `A pista ${nomes[0]} decide a casa marcada.`
        : nomes.length <= 3 ? `Cruze as pistas ${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}: elas decidem a casa marcada.`
          : "Cruze as pistas em destaque: elas decidem a casa marcada.") + " Toque em Dica de novo para preencher.");
    som.tocar("dica");
  }

  // ---------- desenho da tela de jogo ----------
  function montarCasas() {
    const n = p.nivel.n;
    $("casas").innerHTML = "";
    p.nivel.solucao.forEach((_, j) => {
      const b = document.createElement("button");
      b.className = "casa";
      b.dataset.j = j;
      b.onclick = () => {
        p.sel = p.sel === j ? -1 : j;
        if (p.foco && !p.foco.casas.includes(j)) { p.foco = null; p.dica = null; }
        atualizar();
        if (p.sel >= 0) { visual.animar(j); som.tocar("tocar", p.v[j]); }
      };
      b.onkeydown = (e) => {
        const d = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (d === undefined || (Math.abs(d) === 1 && Math.floor((j + d) / n) !== Math.floor(j / n))) return;
        const alvo = $("casas").children[j + d];
        if (alvo) { e.preventDefault(); alvo.focus(); }
      };
      $("casas").append(b);
    });
  }

  function montarTeclas() {
    $("teclas").innerHTML = "";
    for (const t of cfg.teclas(p.nivel.n)) {
      const b = document.createElement("button");
      b.className = "tecla";
      b.innerHTML = t.html;
      b.setAttribute("aria-label", t.nome);
      b.dataset.v = t.v;
      b.onclick = () => colocar(t.v);
      $("teclas").append(b);
    }
  }

  function atualizar() {
    const s = situacao(), n = p.nivel.n;
    visual.por({ v: p.v, notas: p.notas, sel: p.sel, foco: p.foco, ...s });
    [...$("casas").children].forEach((b, j) => {
      const pista = p.nivel.pistas[j], v = p.v[j];
      b.setAttribute("aria-label", `Linha ${Math.floor(j / n) + 1}, coluna ${j % n + 1}` + (pista !== undefined ? `, pista ${cfg.pistaTexto(pista)}` : "") + (v === VAZIO ? "" : `, ${cfg.valorTexto(v)}`));
      b.setAttribute("aria-pressed", p.sel === j);
    });
    $("desfazer").classList.toggle("apagado", !p.passado.length);
    $("anotar").hidden = !cfg.anota;
    $("anotar").setAttribute("aria-pressed", p.anotar);
    $("teclas").classList.toggle("anotando", p.anotar);
    const usados = {};
    p.v.forEach((x) => { usados[x] = (usados[x] || 0) + 1; });
    [...$("teclas").children].forEach((b) => b.classList.toggle("gasta", !!cfg.anota && usados[b.dataset.v] >= n));
    const licao = !p.diario && cfg.licoes[p.i];
    avisar(s.repetidas.size ? cfg.textos.repetida : p.sel >= 0 && cfg.lerCasa ? cfg.lerCasa(p.nivel, p.v, p.sel) || licao || "" : licao || (p.v.every((x) => x === VAZIO) ? cfg.textos.comeco : ""), s.repetidas.size > 0);
  }

  let ultimoAviso = "";
  function avisar(texto, ruim) {
    if (texto !== ultimoAviso) $("aviso").textContent = ultimoAviso = texto;
    $("aviso").classList.toggle("ruim", !!ruim);
  }

  function ajustar() {
    if (!p || !visual) return;
    const caixa = $("palco").getBoundingClientRect();
    if (!caixa.width) return;
    const { w, h } = visual.medir(caixa.width, caixa.height);
    Object.assign($("quadro").style, { width: w + "px", height: h + "px" });
    [...$("casas").children].forEach((b, j) => {
      const r = visual.casa(j);
      Object.assign(b.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
    });
  }

  function laco(t) {
    if (!document.hidden) {
      if (location.hash === "#jogo" && visual) visual.quadro(t / 1000);
      if (demo && $("regras").open) demo.passo(t / 1000);
    }
    rolando = requestAnimationFrame(laco);
  }

  // ---------- regras com tabuleiro de demonstração ----------
  function mostrarRegras() {
    const d = cfg.demo;
    const vis = new Visual($("demo"), d.nivel, calmo, true);
    $("regras").showModal();
    const larg = Math.min($("demo").parentElement.clientWidth, 230);
    const { w, h } = vis.medir(larg, 260);
    Object.assign($("demo").style, { width: w + "px", height: h + "px" });
    let k = -1, troca = 0;
    demo = {
      passo(t) {
        if (t > troca) {
          k = (k + 1) % d.casas.length;
          troca = t + (d.tempo || 3.4);
          const sel = d.casas[k];
          vis.por({ v: d.v, notas: d.v.map(() => 0), sel, foco: null, ...regras.conferir(d.nivel, d.v) });
          vis.animar(sel);
          $("demo-texto").textContent = d.falas[k];
        }
        vis.quadro(t);
      },
    };
  }

  // ---------- telas ----------
  function pintarInicio() {
    const prox = NIVEIS.findIndex((_, i) => !dados.feitos["n" + i]);
    const i = prox < 0 ? 0 : prox;
    const c = capitulo(i);
    $("jogar").textContent = Object.keys(dados.feitos).length ? `Continuar: ${c.nome} ${i - c.de + 1}` : "Jogar";
    $("jogar").onclick = () => { som.acordar(); abrir("n" + i); };
    $("dia").textContent = dados.feitos["d" + hoje()] ? "Desafio do dia: resolvido" : "Desafio do dia";
    $("som").setAttribute("aria-pressed", dados.som);
    $("som").setAttribute("aria-label", dados.som ? "Som ligado" : "Som desligado");
  }

  function pintarNiveis() {
    $("lista").innerHTML = cfg.capitulos.map((c) => {
      let feitos = 0, bolas = "";
      for (let i = c.de; i <= c.ate; i++) {
        const ok = dados.feitos["n" + i], meio = !ok && dados.partidas["n" + i]?.v.some((x) => x !== VAZIO);
        feitos += ok ? 1 : 0;
        bolas += `<button class="nivel${ok ? " ok" : meio ? " meio" : ""}" data-i="${i}" aria-label="${c.nome} ${i - c.de + 1}${ok ? ", resolvido" : meio ? ", em andamento" : ""}">${i - c.de + 1}</button>`;
      }
      return `<section><header><h2>${c.nome}</h2><span>${feitos} de ${c.ate - c.de + 1}</span></header><p>${c.texto}</p><div class="bolas">${bolas}</div></section>`;
    }).join("");
    $("lista").querySelectorAll(".nivel").forEach((b) => { b.onclick = () => { som.acordar(); abrir("n" + b.dataset.i); }; });
  }

  function ir(tela) {
    if (location.hash !== "#" + tela) location.hash = tela; else mostrar();
  }
  function mostrar() {
    let tela = location.hash.slice(1);
    if (!["inicio", "niveis", "jogo"].includes(tela)) tela = "inicio";
    if (tela === "jogo" && !p) return abrir("n" + Math.min(dados.ultimo, NIVEIS.length - 1));
    document.body.dataset.tela = tela;
    for (const t of ["inicio", "niveis", "jogo"]) $(t).hidden = t !== tela;
    if (tela === "inicio") pintarInicio();
    if (tela === "niveis") pintarNiveis();
    if (tela === "jogo") requestAnimationFrame(ajustar); else { clearTimeout(esperaFim); }
    $(tela).scrollTop = 0;
  }

  // ---------- ligações ----------
  $("dia").onclick = () => { som.acordar(); abrir("d" + hoje()); };
  $("ver-niveis").onclick = () => ir("niveis");
  $("som").onclick = () => { dados.som = !dados.som; gravar(); pintarInicio(); som.acordar(); som.tocar("tocar", 3); };
  document.querySelectorAll("[data-ir]").forEach((b) => { b.onclick = () => ir(b.dataset.ir); });
  document.querySelectorAll("[data-regras]").forEach((b) => { b.onclick = mostrarRegras; });
  document.querySelectorAll("[data-fechar]").forEach((b) => { b.onclick = () => b.closest("dialog").close(); });
  $("regras").addEventListener("close", () => { demo = null; });
  $("desfazer").onclick = () => {
    const a = p.passado.pop();
    if (!a) return avisar("Nada para desfazer.");
    p.v = a.v; p.notas = a.notas; p.foco = null; p.dica = null;
    dados.partidas[p.chave] = { v: p.v, notas: p.notas };
    gravar(); atualizar(); som.tocar("apagar");
  };
  $("anotar").onclick = () => { p.anotar = !p.anotar; atualizar(); };
  $("dica").onclick = dica;
  $("limpar").onclick = () => {
    if (p.v.every((x) => x === VAZIO) && p.notas.every((x) => !x)) return;
    mudar(() => { p.v.fill(VAZIO); p.notas.fill(0); p.sel = -1; });
    avisar("Tabuleiro limpo. Desfazer traz tudo de volta.");
  };
  addEventListener("keydown", (e) => {
    if (document.body.dataset.tela !== "jogo" || document.querySelector("dialog[open]")) return;
    if (e.key === "Backspace" || e.key === "Delete") colocar(VAZIO);
    else if (e.key === "z" && (e.ctrlKey || e.metaKey)) $("desfazer").click();
    else { const v = cfg.atalho?.(e.key, p.nivel.n); if (v !== undefined) colocar(v); }
  });
  // Botão Voltar do Android (ver android.js): fecha a janela aberta ou sobe uma tela; no início, deixa o app sair.
  addEventListener("voltar", (e) => {
    const janela = document.querySelector("dialog[open]"), tela = document.body.dataset.tela;
    if (janela) janela.close();
    else if (tela === "jogo") ir("niveis");
    else if (tela === "niveis") ir("inicio");
    else return;
    e.preventDefault();
  });
  addEventListener("hashchange", mostrar);
  new ResizeObserver(ajustar).observe($("palco"));

  cfg.pronto.then(() => { mostrar(); rolando ||= requestAnimationFrame(laco); });
}
