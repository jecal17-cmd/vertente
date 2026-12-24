// Telas, partida, salvamento, dica e desfazer. Igual nos três jogos: o que muda vem em `cfg` (ver jogo.js).
import { criarAbertura } from "./abertura.js";
import { comeco } from "./deducao.js";
import { criarSom } from "./som.js";
import { acharDica, destacar, encaixar, montarCasas, montarTeclas, pintarMotivos, rotularCasas } from "./tabuleiro.js";
import { criarTutorial } from "./tutorial.js";

const $ = (id) => document.getElementById(id);
const VAZIO = -1;

export function iniciar(cfg) {
  const { NIVEIS, DIARIOS, regras, Visual } = cfg;
  const CHAVE = cfg.id + ":v1";
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let dados = { feitos: {}, partidas: {}, som: true, ultimo: 0 };
  try { dados = { ...dados, ...JSON.parse(localStorage.getItem(CHAVE) || "{}") }; } catch { /* sem armazenamento: joga sem salvar */ }
  // Quem já resolveu algum nível numa versão sem tutorial não é obrigado a passar por ele (2 = dispensada).
  dados.aulas ??= Object.keys(dados.feitos).length ? Object.fromEntries(cfg.AULAS.filter((a) => a.antes === 0).map((a) => [a.id, 2])) : {};
  const gravar = () => {
    const valor = JSON.stringify(dados);
    try { localStorage.setItem(CHAVE, valor); } catch { /* idem */ }
    dispatchEvent(new CustomEvent("gravou", { detail: { chave: CHAVE, valor } }));
  };
  const som = criarSom(cfg.sons, () => dados.som);

  let p = null;            // partida atual
  let visual = null, demo = null, rolando = 0, esperaFim = 0, esperaAjuda = 0;

  // ---------- partida ----------
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const doDia = () => { const d = new Date(); return DIARIOS[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % DIARIOS.length]; };
  const capitulo = (i) => cfg.capitulos.find((c) => i >= c.de && i <= c.ate);

  function abrir(chave) {
    const diario = chave[0] === "d", i = diario ? -1 : +chave.slice(1);
    const nivel = diario ? doDia() : NIVEIS[i];
    const aulas = tutorial.pendentes(i);
    if (aulas.length) {
      const destino = diario ? "Jogar o desafio" : i ? `Jogar ${capitulo(i).nome} ${i - capitulo(i).de + 1}` : "Jogar o nível 1";
      return tutorial.comecar(aulas, { texto: destino, pular: true, aoTerminar: () => abrir(chave) });
    }
    const salvo = dados.partidas[chave];
    const n2 = nivel.n ** 2;
    p = {
      chave, i, diario, nivel, sel: -1, foco: null, dica: null, anotar: false, passado: [],
      v: comeco(nivel).map((x, j) => (salvo?.v?.length === n2 && regras.editavel(nivel, j) ? salvo.v[j] : x)),
      notas: salvo?.notas?.length === n2 ? [...salvo.notas] : Array(n2).fill(0),
    };
    if (!diario) dados.ultimo = i;
    gravar();
    visual = new Visual($("tela"), nivel, calmo);
    clearTimeout(esperaFim);
    montarCasas($("casas"), nivel, tocarCasa);
    montarTeclas($("teclas"), cfg.teclas(nivel.n), colocar);
    if (i === 0 && intocado()) p.foco = acharDica(cfg, nivel, p.v).foco;   // o primeiro nível já diz por onde começar
    $("titulo").textContent = diario ? "Desafio do dia" : `${capitulo(i).nome} ${i - capitulo(i).de + 1}`;
    ajustar();
    atualizar();
    ir("jogo");
    oferecerAjuda();
  }

  // Nos três primeiros níveis, quem fica um tempo sem jogar vê o botão Dica chamar.
  function oferecerAjuda() {
    clearTimeout(esperaAjuda);
    $("dica").classList.remove("chama");
    if (p.diario || p.i > 2) return;
    esperaAjuda = setTimeout(() => { if (location.hash === "#jogo" && !situacao().ok) $("dica").classList.add("chama"); }, 25000);
  }

  const intocado = () => comeco(p.nivel).every((x, j) => x === p.v[j]);
  const situacao = () => regras.conferir(p.nivel, p.v);

  function mudar(fn) {
    p.passado.push({ v: [...p.v], notas: [...p.notas] });
    if (p.passado.length > 200) p.passado.shift();
    fn();
    p.foco = null; p.dica = null;
    dados.partidas[p.chave] = { v: p.v, notas: p.notas };
    gravar();
    atualizar();
    oferecerAjuda();
  }

  function colocar(valor) {
    if (p.sel < 0) return avisar("Toque numa casa primeiro.");
    if (!regras.editavel(p.nivel, p.sel)) return avisar(p.nivel.dadas.includes(p.sel) ? "Esta casa já veio pronta." : cfg.textos.fixa);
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

  // ---------- dica: mostra onde olhar, depois explica o porquê e só então preenche ----------
  function dica() {
    if (situacao().ok) return;
    oferecerAjuda();
    if (p.dica) return explicar();
    const d = acharDica(cfg, p.nivel, p.v);
    if (!d) return;
    som.tocar("dica");
    if (d.errada !== undefined) {
      p.foco = { casas: [d.errada], pistas: [], erro: true };
      p.sel = d.errada;
      atualizar();
      return avisar(d.texto, true);
    }
    p.dica = d;
    p.foco = d.foco;
    if (d.faixa) p.foco = { casas: [], pistas: [] };        // a casa certa só aparece na explicação
    p.sel = d.faixa ? -1 : d.casa;
    atualizar();
    visual.animar(-1);
    avisar(d.onde);
  }
  function explicar() {
    const d = p.dica;
    p.foco = d.foco; p.sel = d.casa;
    atualizar();
    visual.animar(-1);
    pintarMotivos($("motivos"), cfg, p.nivel, d);
    $("preencher").textContent = d.marcar ? "Marcar com o ponto" : "Preencher";
    explicando(true);
    $("preencher").focus({ preventScroll: true });
  }
  function explicando(sim) {
    $("explica").hidden = !sim;
    $("jogo").classList.toggle("explicando", sim);
    destacar($("casas"), p.dica && (sim ? p.dica : { faixa: p.dica.faixa }));
    ajustar();
  }
  function preencher() {
    const d = p.dica;
    p.anotar = false;
    if (d.marcar) { mudar(() => { for (const j of d.marcar) p.v[j] = d.valor; }); som.tocar("colocar", d.valor); return; }
    p.sel = d.casa;
    colocar(d.valor);
  }

  // ---------- desenho da tela de jogo ----------
  function tocarCasa(j) {
    p.sel = p.sel === j ? -1 : j;
    if (p.dica ? p.dica.casa !== j : p.foco && !p.foco.casas.includes(j)) { p.foco = null; p.dica = null; }
    atualizar();
    if (p.sel >= 0) { visual.animar(j); som.tocar("tocar", p.v[j]); }
  }

  function atualizar() {
    const s = situacao(), n = p.nivel.n;
    visual.por({ v: p.v, notas: p.notas, sel: p.sel, foco: p.foco, ...s });
    rotularCasas($("casas"), cfg, p.nivel, p.v, p.sel);
    $("desfazer").classList.toggle("apagado", !p.passado.length);
    $("anotar").hidden = !cfg.anota;
    $("anotar").setAttribute("aria-pressed", p.anotar);
    $("teclas").classList.toggle("anotando", p.anotar);
    $("dica").lastChild.textContent = p.dica ? "Por quê?" : "Dica";
    explicando(false);
    const usados = {};
    p.v.forEach((x) => { usados[x] = (usados[x] || 0) + 1; });
    [...$("teclas").children].forEach((b) => b.classList.toggle("gasta", !!cfg.anota && usados[b.dataset.v] >= n));
    const licao = !p.diario && cfg.licoes[p.i];
    const cumpridas = cfg.anota && !s.completo && !intocado() && Object.values(s.estados).every((e) => e === "ok");
    avisar(s.repetidas.size ? cfg.textos.repetida : (p.sel >= 0 && cfg.lerCasa(p.nivel, p.v, p.sel))
      || (cumpridas ? "Todas as pistas batem. Agora só falta não repetir: compare linha e coluna." : licao || (intocado() ? cfg.textos.comeco : "")), s.repetidas.size > 0);
  }

  let ultimoAviso = "";
  function avisar(texto, ruim) {
    if (texto !== ultimoAviso) $("aviso").textContent = ultimoAviso = texto;
    $("aviso").classList.toggle("ruim", !!ruim);
  }

  function ajustar() { if (p) encaixar($("palco"), $("quadro"), $("casas"), visual); }

  function laco(t) {
    if (!document.hidden) {
      const tela = document.body.dataset.tela;
      if (tela === "jogo" && visual) visual.quadro(t / 1000);
      if (tela === "aula") tutorial.quadro(t / 1000);
      if (tela === "inicio") abertura(t / 1000);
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
    const novo = !tutorial.comecou();
    $("jogar").innerHTML = novo ? "Começar<small>O jogo ensina enquanto você joga</small>" : Object.keys(dados.feitos).length ? `Continuar: ${c.nome} ${i - c.de + 1}` : "Jogar";
    $("aprender-abrir").classList.toggle("novidade", !novo && tutorial.basicas.some((a) => dados.aulas[a.id] !== tutorial.FEITA));
    $("jogar").onclick = () => { som.acordar(); abrir("n" + i); };
    $("dia").textContent = dados.feitos["d" + hoje()] ? "Desafio do dia: resolvido" : "Desafio do dia";
    $("som").setAttribute("aria-pressed", dados.som);
    $("som").setAttribute("aria-label", dados.som ? "Som ligado" : "Som desligado");
  }

  function pintarNiveis() {
    $("lista").innerHTML = cfg.capitulos.map((c) => {
      let feitos = 0, bolas = "";
      for (let i = c.de; i <= c.ate; i++) {
        const ok = dados.feitos["n" + i], meio = !ok && dados.partidas["n" + i]?.v.some((x, j) => x !== VAZIO && regras.editavel(NIVEIS[i], j));
        feitos += ok ? 1 : 0;
        bolas += `<button class="nivel${ok ? " ok" : meio ? " meio" : ""}" data-i="${i}" aria-label="${c.nome} ${i - c.de + 1}${ok ? ", resolvido" : meio ? ", em andamento" : ""}">${i - c.de + 1}</button>`;
      }
      return `<section><header><h2>${c.nome}</h2><span>${feitos} de ${c.ate - c.de + 1}</span></header><p>${c.texto}</p><div class="bolas">${bolas}</div></section>`;
    }).join("");
    $("lista").querySelectorAll(".nivel").forEach((b) => { b.onclick = () => { som.acordar(); abrir("n" + b.dataset.i); }; });
  }

  // Lista de aulas: as básicas primeiro, depois as que o jogo traz mais adiante.
  function pintarAprender() {
    const item = (a) => {
      const feita = dados.aulas[a.id] === tutorial.FEITA, c = a.antes ? capitulo(a.antes) : null;
      return `<button class="aula${feita ? " ok" : ""}" data-id="${a.id}"><b>${feita ? "✓" : cfg.AULAS.indexOf(a) + 1}</b><span><strong>${a.nome}</strong>${a.resumo}${c ? `<em>${c.nome} ${a.antes - c.de + 1}</em>` : ""}</span></button>`;
    };
    const depois = cfg.AULAS.filter((a) => a.antes);
    $("aulas").innerHTML = `<section><h2>O básico</h2>${tutorial.basicas.map(item).join("")}</section>`
      + (depois.length ? `<section><h2>Mais adiante</h2>${depois.map(item).join("")}</section>` : "");
    $("aulas").querySelectorAll(".aula").forEach((b) => {
      b.onclick = () => {
        som.acordar();
        const a = cfg.AULAS.find((x) => x.id === b.dataset.id), voltar = () => ir("aprender");
        // tocar numa aula básica segue até a última; as outras são avulsas
        const lista = a.antes ? [a] : tutorial.basicas.slice(tutorial.basicas.indexOf(a));
        tutorial.comecar(lista, { texto: "Concluir", pular: false, aoTerminar: voltar, aoSair: voltar });
      };
    });
  }

  const TELAS = ["inicio", "niveis", "jogo", "aula", "aprender"];
  function ir(tela) {
    if (location.hash !== "#" + tela) location.hash = tela; else mostrar();
  }
  function mostrar() {
    let tela = location.hash.slice(1);
    if (!TELAS.includes(tela) || (tela === "aula" && !tutorial.ativo())) tela = "inicio";
    if (tela === "jogo" && !p) return abrir("n" + Math.min(dados.ultimo, NIVEIS.length - 1));
    document.body.dataset.tela = tela;
    for (const t of TELAS) $(t).hidden = t !== tela;
    if (tela === "inicio") pintarInicio();
    if (tela === "niveis") pintarNiveis();
    if (tela === "aprender") pintarAprender();
    if (tela === "aula") requestAnimationFrame(tutorial.ajustar);
    if (tela === "jogo") requestAnimationFrame(ajustar); else { clearTimeout(esperaFim); clearTimeout(esperaAjuda); }
    $(tela).scrollTop = 0;
  }

  // ---------- ligações ----------
  const tutorial = criarTutorial({ cfg, calmo, som, dados, gravar, ir });
  const abertura = criarAbertura($("vida"), cfg.cena, calmo);
  $("dia").onclick = () => { som.acordar(); abrir("d" + hoje()); };
  $("ver-niveis").onclick = () => ir("niveis");
  $("som").onclick = () => { dados.som = !dados.som; gravar(); pintarInicio(); som.acordar(); som.tocar("tocar", 3); };
  document.querySelectorAll("[data-ir]").forEach((b) => { b.onclick = () => { b.closest("dialog")?.close(); ir(b.dataset.ir); }; });
  document.querySelectorAll("[data-regras]").forEach((b) => { b.onclick = mostrarRegras; });
  document.querySelectorAll("[data-fechar]").forEach((b) => { b.onclick = () => b.closest("dialog").close(); });
  $("regras").addEventListener("close", () => { demo = null; });
  $("desfazer").onclick = () => {
    const a = p.passado.pop();
    if (!a) return avisar("Nada para desfazer.");
    p.v = a.v; p.notas = a.notas; p.foco = null; p.dica = null;
    dados.partidas[p.chave] = { v: p.v, notas: p.notas };
    gravar(); atualizar(); oferecerAjuda(); som.tocar("apagar");
  };
  $("anotar").onclick = () => { p.anotar = !p.anotar; atualizar(); };
  $("dica").onclick = dica;
  $("preencher").onclick = preencher;
  $("fechar-dica").onclick = () => { p.dica = null; p.foco = null; atualizar(); };
  $("limpar").onclick = () => {
    if (intocado() && p.notas.every((x) => !x)) return;
    mudar(() => { p.v = comeco(p.nivel); p.notas.fill(0); p.sel = -1; });
    avisar("Tabuleiro limpo. Desfazer traz tudo de volta.");
  };
  addEventListener("keydown", (e) => {
    if (document.body.dataset.tela === "aula") { const v = cfg.atalho?.(e.key, 9); if (v !== undefined) tutorial.tecla(v); return; }
    if (document.body.dataset.tela !== "jogo" || document.querySelector("dialog[open]")) return;
    if (e.key === "Backspace" || e.key === "Delete") colocar(VAZIO);
    else if (e.key === "z" && (e.ctrlKey || e.metaKey)) $("desfazer").click();
    else { const v = cfg.atalho?.(e.key, p.nivel.n); if (v !== undefined) colocar(v); }
  });
  // Botão Voltar do Android (ver android.js): fecha a janela aberta ou sobe uma tela; no início, deixa o app sair.
  addEventListener("voltar", (e) => {
    const janela = document.querySelector("dialog[open]"), tela = document.body.dataset.tela;
    if (janela) janela.close();
    else if (tela === "jogo" && p.dica) $("fechar-dica").click();
    else if (tela === "jogo") ir("niveis");
    else if (tela === "aula") tutorial.sair();
    else if (tela === "niveis" || tela === "aprender") ir("inicio");
    else return;
    e.preventDefault();
  });
  addEventListener("hashchange", mostrar);
  new ResizeObserver(ajustar).observe($("palco"));

  cfg.pronto.then(() => { mostrar(); rolando ||= requestAnimationFrame(laco); });
}
