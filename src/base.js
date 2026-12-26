// Telas, partida, salvamento, dica e desfazer. Igual nos três jogos: o que muda vem em `cfg` (ver jogo.js).
import { criarAbertura } from "./abertura.js";
import { BLOCO, criarAcervo } from "./acervo.js";
import { comeco } from "./deducao.js";
import { amostra, lista } from "./jogos.js";
import { criarSom } from "./som.js";
import { acharDica, destacar, encaixar, montarCasas, montarTeclas, pintarMotivos, rotularCasas } from "./tabuleiro.js";
import { criarTutorial } from "./tutorial.js";
import { criarVinheta } from "./vinheta.js";

const $ = (id) => document.getElementById(id);
const VAZIO = -1;

export function iniciar(cfg) {
  const { DIARIOS, regras, Visual } = cfg, acervo = criarAcervo(cfg);
  const CHAVE = cfg.id + ":v1";
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let dados = { feitos: {}, partidas: {}, ultimo: 0 };
  try { dados = { ...dados, ...JSON.parse(localStorage.getItem(CHAVE) || "{}") }; } catch { /* sem armazenamento: joga sem salvar */ }
  // Quem já resolveu algum nível numa versão sem tutorial não é obrigado a passar por ele (2 = dispensada).
  dados.aulas ??= Object.keys(dados.feitos).length ? Object.fromEntries(cfg.AULAS.filter((a) => a.antes === 0).map((a) => [a.id, 2])) : {};
  // Até a 0.4 havia só ligar e desligar (som); quem estava no mudo continua no mudo.
  dados.vSom ??= dados.som === false ? 0 : 1;
  dados.vMus ??= dados.som === false ? 0 : 1;
  delete dados.som;
  const gravar = () => {
    const valor = JSON.stringify(dados);
    try { localStorage.setItem(CHAVE, valor); } catch { /* idem */ }
    dispatchEvent(new CustomEvent("gravou", { detail: { chave: CHAVE, valor } }));
  };
  const som = criarSom(cfg.sons, dados);

  let p = null;            // partida atual
  let visual = null, demo = null, rolando = 0, esperaFim = 0, esperaAjuda = 0;

  // ---------- partida ----------
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const doDia = () => { const d = new Date(); return DIARIOS[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % DIARIOS.length]; };
  const capitulo = (i) => cfg.capitulos[acervo.onde(i).c];

  // ---------- o que vem depois ----------
  const feito = (i) => !!dados.feitos["n" + i];
  const quantosFeitos = (c) => { let q = 0; for (let k = acervo.quantos(c) - 1; k >= 0; k--) if (feito(acervo.indice(c, k))) q++; return q; };
  // Primeiro por resolver no capítulo, da posição `de` em diante; se não houver, volta ao começo. -1: tudo resolvido.
  function porResolver(c, de = 0, total = acervo.quantos(c)) {
    for (let q = 0; q < total; q++) { const i = acervo.indice(c, (de + q) % total); if (!feito(i)) return i; }
    return -1;
  }
  // A trilha leva de um capítulo ao outro; quem passa dela e escolhe continuar no capítulo fica nele até o fim.
  function seguinte(i) {
    const { c, k } = acervo.onde(i), ultimo = cfg.capitulos.length - 1;
    if (k < acervo.trilha(c)) {
      for (let q = c; q <= ultimo; q++) { const s = porResolver(q, q === c ? k + 1 : 0, acervo.trilha(q)); if (s >= 0) return s; }
    }
    for (let q = 0; q <= ultimo; q++) { const s = porResolver((c + q) % (ultimo + 1), q ? 0 : k + 1); if (s >= 0) return s; }
    return -1;
  }
  const continuar = () => { const u = acervo.existe(dados.ultimo) ? dados.ultimo : 0; return feito(u) ? seguinte(u) : u; };

  function abrir(chave) {
    const diario = chave[0] === "d", i = diario ? -1 : +chave.slice(1);
    const nivel = diario ? doDia() : acervo.nivel(i);
    const aulas = tutorial.pendentes(diario ? -1 : Math.min(i, capitulo(i).ate));   // depois da trilha valem as aulas do capítulo todo
    if (aulas.length) {
      const destino = diario ? "Jogar o desafio" : i ? `Jogar ${acervo.nome(i)}` : "Jogar o nível 1";
      return tutorial.comecar(aulas, { texto: destino, pular: true, aoTerminar: () => abrir(chave) });
    }
    // nível resolvido não guarda a partida: reabre com a solução
    const salvo = dados.partidas[chave] ?? (dados.feitos[chave] ? { v: nivel.solucao.map((x) => (cfg.logica.dispensa(x) ? VAZIO : x)) } : undefined);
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
    $("titulo").textContent = diario ? "Desafio do dia" : acervo.nome(i);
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
    delete dados.partidas[p.chave];
    gravar();
    visual.vitoria();
    som.tocar("vitoria");
    avisar("Resolvido!");
    const prox = p.diario ? -1 : seguinte(p.i), c = p.diario ? -1 : acervo.onde(p.i).c;
    const sobe = prox >= 0 && capitulo(prox) !== capitulo(p.i), fica = sobe ? porResolver(c, acervo.trilha(c)) : -1;
    const conta = p.diario ? "" : `${capitulo(p.i).nome}: ${quantosFeitos(c)} de ${acervo.quantos(c)}.`;
    $("fim-texto").textContent = p.diario ? "Amanhã tem outro." : prox < 0 ? "Você resolveu todos os enigmas do jogo!"
      : sobe ? `${conta} Próxima dificuldade: ${capitulo(prox).nome}. ${capitulo(prox).texto}` : `${nova ? cfg.textos.fim : "Mais uma vez resolvido."} ${conta}`;
    const botao = (id, i, texto) => { $(id).textContent = texto; $(id).onclick = () => { $("fim").close(); i >= 0 ? abrir("n" + i) : ir("niveis"); }; };
    botao("proximo", prox, prox < 0 ? "Ver níveis" : sobe ? `Ir para ${acervo.nome(prox)}` : "Próximo nível");
    botao("ficar", fica, fica < 0 ? "" : `Ficar: ${acervo.nome(fica)}`);
    $("ficar").hidden = fica < 0;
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
      || (cumpridas ? "Todas as pistas batem. Agora só falta não repetir: compare linha e coluna." : licao || (intocado() ? cfg.textos.comeco + ["", " A que tem cadeado já vem pronta.", " As que têm cadeado já vêm prontas."][Math.min(2, p.nivel.dadas.length)] : "")), s.repetidas.size > 0);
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
      if (tela === "inicio" && !vinheta.ativa()) abertura(t / 1000);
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
    const i = continuar();
    const novo = !tutorial.comecou();
    $("jogar").innerHTML = i < 0 ? "Rever os níveis" : novo ? "Começar<small>O jogo ensina enquanto você joga</small>" : Object.keys(dados.feitos).length ? `Continuar: ${acervo.nome(i)}` : "Jogar";
    $("aprender-abrir").classList.toggle("novidade", !novo && tutorial.basicas.some((a) => dados.aulas[a.id] !== tutorial.FEITA));
    $("jogar").onclick = () => { som.acordar(); i < 0 ? ir("niveis") : abrir("n" + i); };
    $("dia").textContent = dados.feitos["d" + hoje()] ? "Desafio do dia: resolvido" : "Desafio do dia";
  }

  // ---------- ajustes ----------
  function pintarAjustes() {
    for (const k of ["vSom", "vMus"]) {
      const id = k.toLowerCase(), v = Math.round(dados[k] * 100);
      $(id).value = v;
      $(id + "-n").textContent = v ? v + "%" : "Desligado";
    }
  }
  function mudarVolume(k) {
    dados[k] = +$(k.toLowerCase()).value / 100;
    pintarAjustes();
    som.ajustar();
  }

  // Botões de `total` posições do capítulo `c`, a partir de `de`.
  function bolas(c, de, total) {
    let html = "";
    for (let k = de; k < Math.min(de + total, acervo.quantos(c)); k++) {
      const i = acervo.indice(c, k), ok = feito(i), salva = !ok && dados.partidas["n" + i], fixo = salva && acervo.nivel(i);
      const meio = salva && salva.v.some((x, j) => x !== VAZIO && regras.editavel(fixo, j));
      html += `<button class="nivel${ok ? " ok" : meio ? " meio" : ""}" data-i="${i}" aria-label="${acervo.nome(i)}${ok ? ", resolvido" : meio ? ", em andamento" : ""}">${k + 1}</button>`;
    }
    return html;
  }
  const ligarBolas = (el) => el.querySelectorAll(".nivel").forEach((b) => { b.onclick = () => { som.acordar(); abrir("n" + b.dataset.i); }; });
  // Posição em que a pessoa está no capítulo: o último aberto ou, se já resolvido, o próximo.
  function posicao(c) {
    const u = acervo.existe(dados.ultimo) ? acervo.onde(dados.ultimo) : { c: -1 };
    const i = u.c !== c ? porResolver(c) : feito(dados.ultimo) ? porResolver(c, u.k + 1) : dados.ultimo;
    return i < 0 ? 0 : acervo.onde(i).k;
  }

  const JANELA = 8;                                         // quantos aparecem em cada capítulo, sem abrir a lista inteira
  function pintarNiveis() {
    $("lista").innerHTML = cfg.capitulos.map((cap, c) => {
      const feitos = quantosFeitos(c), total = acervo.quantos(c);
      return `<section><header><h2>${cap.nome}</h2><span>${feitos} de ${total}</span></header><div class="barra"><i style="width:${feitos && Math.max(2, (100 * feitos) / total)}%"></i></div><p>${cap.texto}</p>`
        + `<div class="bolas">${bolas(c, Math.floor(posicao(c) / JANELA) * JANELA, JANELA)}</div><button class="botao todos" data-c="${c}">Ver todos os ${total}</button></section>`;
    }).join("");
    ligarBolas($("lista"));
    $("lista").querySelectorAll(".todos").forEach((b) => { b.onclick = () => { aberto = null; abrirBloco(+b.dataset.c); }; });
  }

  // Todos os enigmas de um capítulo, em blocos de 50.
  let aberto = null;                                        // { c, b }: capítulo e bloco à mostra
  function abrirBloco(c, k = posicao(c)) {
    aberto = { c, b: Math.floor(k / BLOCO) };
    ir("enigmas");
  }
  function pintarEnigmas() {
    aberto ??= { c: acervo.onde(Math.max(0, continuar())).c, b: 0 };
    const { c, b } = aberto, total = acervo.quantos(c), blocos = Math.ceil(total / BLOCO);
    $("enigmas-nome").textContent = cfg.capitulos[c].nome;
    $("bloco").innerHTML = Array.from({ length: blocos }, (_, q) => {
      const de = q * BLOCO, ate = Math.min(de + BLOCO, total);
      let ok = 0;
      for (let k = de; k < ate; k++) if (feito(acervo.indice(c, k))) ok++;
      return `<option value="${q}">${de + 1} a ${ate}${ok ? (ok === ate - de ? " ✓" : ` (${ok} de ${ate - de})`) : ""}</option>`;
    }).join("");
    $("bloco").value = b;
    $("bloco-antes").disabled = b === 0;
    $("bloco-depois").disabled = b === blocos - 1;
    $("grade").innerHTML = bolas(c, b * BLOCO, BLOCO);
    ligarBolas($("grade"));
  }
  const mudarBloco = (b) => { aberto.b = b; pintarEnigmas(); $("enigmas").scrollTop = 0; };
  // Ao sair da partida: quem veio da lista completa volta para o bloco em que estava.
  function sairDoJogo() {
    const { c, k } = p && !p.diario ? acervo.onde(p.i) : { c: 0, k: 0 };
    if (k >= acervo.trilha(c)) abrirBloco(c, k); else ir("niveis");
  }

  // Lista de aulas: as básicas primeiro, depois as que o jogo traz mais adiante.
  function pintarAprender() {
    const item = (a) => {
      const feita = dados.aulas[a.id] === tutorial.FEITA, quando = a.antes ? acervo.nome(a.antes) : "";
      return `<button class="aula${feita ? " ok" : ""}" data-id="${a.id}"><b>${feita ? "✓" : cfg.AULAS.indexOf(a) + 1}</b><span><strong>${a.nome}</strong>${a.resumo}${quando && `<em>${quando}</em>`}</span></button>`;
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

  const TELAS = ["inicio", "niveis", "enigmas", "jogo", "aula", "aprender", "ajustes", "jogos"];
  function ir(tela) {
    if (location.hash !== "#" + tela) location.hash = tela; else mostrar();
  }
  function mostrar() {
    let tela = location.hash.slice(1);
    if (!TELAS.includes(tela) || (tela === "aula" && !tutorial.ativo())) tela = "inicio";
    if (tela === "jogo" && !p) return abrir("n" + (acervo.existe(dados.ultimo) ? dados.ultimo : 0));
    document.body.dataset.tela = tela;
    for (const t of TELAS) $(t).hidden = t !== tela;
    if (tela === "inicio") pintarInicio();
    if (tela === "niveis") pintarNiveis();
    if (tela === "enigmas") pintarEnigmas();
    if (tela === "aprender") pintarAprender();
    if (tela === "ajustes") pintarAjustes();
    if (tela === "aula") requestAnimationFrame(tutorial.ajustar);
    if (tela === "jogo") requestAnimationFrame(ajustar); else { clearTimeout(esperaFim); clearTimeout(esperaAjuda); }
    $(tela).scrollTop = 0;
  }

  // ---------- ligações ----------
  const tutorial = criarTutorial({ cfg, calmo, som, dados, gravar, ir });
  const abertura = criarAbertura($("vida"), cfg.cena, calmo);
  $("dia").onclick = () => { som.acordar(); abrir("d" + hoje()); };
  $("ver-niveis").onclick = () => ir("niveis");
  $("jogo-voltar").onclick = sairDoJogo;
  $("bloco").onchange = () => mudarBloco(+$("bloco").value);
  $("bloco-antes").onclick = () => mudarBloco(aberto.b - 1);
  $("bloco-depois").onclick = () => mudarBloco(aberto.b + 1);
  for (const k of ["vSom", "vMus"]) {
    const barra = $(k.toLowerCase());
    barra.oninput = () => mudarVolume(k);
    barra.onchange = () => { gravar(); if (k === "vSom") som.tocar("tocar", 3); };
  }
  document.querySelector(".amostra").innerHTML = amostra(cfg.id);
  $("vitrine-jogos").innerHTML = lista(cfg.id);
  addEventListener("pointerup", som.acordar);              // o navegador só libera som depois de um toque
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
    if (vinheta.naTela()) vinheta.pular();
    else if (janela) janela.close();
    else if (tela === "jogo" && p.dica) $("fechar-dica").click();
    else if (tela === "jogo") sairDoJogo();
    else if (tela === "enigmas") ir("niveis");
    else if (tela === "aula") tutorial.sair();
    else if (["niveis", "aprender", "ajustes", "jogos"].includes(tela)) ir("inicio");
    else return;
    e.preventDefault();
  });
  addEventListener("hashchange", mostrar);
  new ResizeObserver(ajustar).observe($("palco"));

  const curta = dados.vinheta === hoje();
  dados.vinheta = hoje();
  gravar();
  som.acordar();
  const vinheta = criarVinheta({ el: $("vinheta"), curta, calmo, som, aoTerminar: som.liberarMusica });
  if (!vinheta.ativa()) som.liberarMusica();

  cfg.pronto.then(() => { mostrar(); rolando ||= requestAnimationFrame(laco); });
}
