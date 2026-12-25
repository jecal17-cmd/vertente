// Tutorial jogável: aulas curtas em que a pessoa aprende mexendo no tabuleiro.
// Igual nos três jogos. As aulas de cada um ficam em aulas.js, com o significado de cada campo.
import { acharDica, destacar, encaixar, montarCasas, montarTeclas, pintarMotivos, rotularCasas } from "./tabuleiro.js";

const $ = (id) => document.getElementById(id);
const VAZIO = -1, FEITA = 1, PULADA = 2;

export function criarTutorial({ cfg, calmo, som, dados, gravar, ir }) {
  const { AULAS, regras, Visual } = cfg;
  let fila = [], k = 0, i = 0, saida = null;      // aulas da vez, aula, passo e o que fazer no fim
  let aula = null, passo = null, nivel = null, visual = null;
  let v = [], notas = [], fixas = [], sel = VAZIO, foco = null, dica = null, erros = 0, pronto = false, volta = null, espera = 0;

  // ---------- quando mostrar ----------
  const basicas = AULAS.filter((a) => a.antes === 0);
  // As básicas vêm antes da primeira partida; as outras, na estreia do nível em que a ideia aparece. Quem pula níveis
  // vê o que ficou para trás. `ate`: último nível da trilha que conta (-1 no desafio do dia).
  const pendentes = (ate) => AULAS.filter((a) => !dados.aulas[a.id] && (a.antes === 0 || (a.antes <= ate && !dados.feitos["n" + a.antes] && !dados.partidas["n" + a.antes])));
  const comecou = () => basicas.every((a) => dados.aulas[a.id]);

  function comecar(lista, fim) {                  // fim: { texto do último botão, aoTerminar, aoSair, pular }
    fila = lista; k = 0; saida = fim;
    ir("aula");
    abrirAula();
  }

  function abrirAula() {
    aula = fila[k];
    i = 0;
    nivel = { ...aula.nivel };
    dica = null;
    v = [...aula.v]; notas = v.map(() => 0); fixas = v.map((x) => x !== VAZIO);
    visual = new Visual($("aula-tela"), nivel, calmo);
    montarCasas($("aula-casas"), nivel, tocarCasa);
    $("aula-nome").textContent = aula.nome;
    $("aula-pular").hidden = !saida.pular;
    $("aula-barra").innerHTML = fila.map(() => "<i><b></b></i>").join("");
    abrirPasso();
    ajustar();
  }

  function abrirPasso() {
    clearTimeout(espera);
    passo = aula.passos[i];
    const [alvo] = passo.ponha ?? passo.anote ?? passo.conta ?? [VAZIO];
    if (passo.v) v = [...passo.v];
    if (passo.livre) fixas = v.map((x) => x !== VAZIO);
    nivel.pistas = passo.so ? Object.fromEntries(passo.so.map((j) => [j, aula.nivel.pistas[j]])) : aula.nivel.pistas;
    erros = 0; pronto = false; dica = null; volta = null;
    sel = alvo;
    foco = { casas: [...(alvo >= 0 ? [alvo] : []), ...(passo.casas ?? [])], pistas: passo.pistas ?? [] };
    falar(passo.fala);
    const acao = $("aula-acao");
    acao.className = "";
    if (passo.leia) continuar();
    else if (passo.toque !== undefined) acao.innerHTML = "";
    else if (passo.conta) montarTeclas(acao, passo.conta[1].map((x) => ({ v: x, nome: `${x}`, html: `${x}` })), responder);
    else montarTeclas(acao, cfg.teclas(nivel.n), responder);
    acao.classList.toggle("anotando", !!passo.anote);
    $("aula-ajuda").hidden = !passo.livre;
    [...$("aula-barra").children].forEach((b, q) => { b.firstChild.style.width = q < k ? "100%" : q > k ? "0" : (i / aula.passos.length) * 100 + "%"; });
    pintar();
    visual.animar(-1);                            // apaga a animação do passo anterior, que entregaria a resposta deste
  }

  function falar(texto, ruim) {
    $("fala-texto").textContent = texto;
    $("fala").classList.toggle("ruim", !!ruim);
  }

  function pintar() {
    visual.por({ v, notas, sel, foco: pronto ? null : foco, ...regras.conferir(nivel, v) });
    rotularCasas($("aula-casas"), cfg, nivel, v, sel);
    destacar($("aula-casas"), dica && (dica.explicada ? dica : { faixa: dica.faixa }));
    $("aula-ajuda").textContent = !dica ? "Me ajude" : !dica.explicada ? "Por quê?" : dica.marcar ? "Marcar com o ponto" : "Preencher";
    const chama = pronto ? [] : passo.marque ? passo.marque.casas.filter((j) => v[j] !== passo.marque.valor && j !== sel) : passo.toque !== undefined && (!passo.procure || erros > 1) ? [passo.toque] : [];
    [...$("aula-casas").children].forEach((b, j) => b.classList.toggle("chama", chama.includes(j)));
    const certa = passo.ponha?.[1] ?? passo.conta?.[2] ?? (passo.marque && sel >= 0 ? passo.marque.valor : undefined);
    [...$("aula-acao").querySelectorAll(".tecla")].forEach((b) => b.classList.toggle("chama", !pronto && certa !== undefined && +b.dataset.v === certa && (erros > 1 || !!passo.marque)));
  }

  // ---------- o que a pessoa faz ----------
  function desfazerErro() {                       // tira do tabuleiro a tentativa errada ou o exemplo
    clearTimeout(espera);
    if (volta) { [v, sel] = volta; volta = null; }
  }

  function errar(texto, exemplo, de = sel) {     // de: casa que mostra a consequência do engano (-1: nenhuma)
    erros++;
    falar(texto, true);
    som.tocar("apagar");
    if (!exemplo) return pintar();
    volta = [v, sel];
    v = exemplo;
    if (de >= 0) sel = de;
    pintar();
    visual.animar(de);
    espera = setTimeout(() => { desfazerErro(); pintar(); }, calmo ? 2600 : 3400);
  }

  function tocarCasa(j) {
    desfazerErro();
    if (passo.toque !== undefined && !pronto) {
      if (j !== passo.toque) return passo.procure ? errar(passo.errado) : pintar();
      sel = j;
      pintar();
      visual.animar(j);
      som.tocar("tocar", v[j]);
      return acertar(passo.procure ? 0 : passo.tempo ?? 1500);
    }
    if (pronto || passo.livre || passo.marque) {
      sel = sel === j && !passo.marque ? VAZIO : j;
      if (foco && !foco.casas.includes(j)) { foco = null; dica = null; }
    }
    pintar();
    if (sel >= 0) { visual.animar(sel); som.tocar("tocar", v[sel]); }
  }

  function responder(x) {
    if (pronto) return;
    desfazerErro();
    if (passo.livre) return jogar(x);
    if (passo.conta) {
      if (x !== passo.conta[2]) { errar(passo.errado); return visual.animar(sel); }
      visual.animar(sel);
      som.tocar("dica");
      return acertar(calmo ? 0 : 900);
    }
    if (passo.anote) {
      const [j, quais] = passo.anote;
      if (!quais.includes(x)) return errar(passo.errado);
      notas[j] ^= 1 << x;
      som.tocar("nota");
      falar(passo.fala);
      pintar();
      if (quais.every((y) => notas[j] & (1 << y))) acertar(0);
      return;
    }
    if (passo.marque) {
      if (sel < 0) return falar("Primeiro toque numa das casas marcadas.", true);
      if (x !== passo.marque.valor || !passo.marque.casas.includes(sel)) return errar(passo.errado);
      por(sel, x);
      sel = VAZIO;
      pintar();
      if (passo.marque.casas.every((j) => v[j] === x)) acertar(0); else falar(passo.fala);
      return;
    }
    const [j, certo] = passo.ponha;
    if (x !== certo) {
      const e = passo.erros?.[x], exemplo = e?.exemplo ? [...e.exemplo] : v.map((y, q) => (q === j ? x : y));
      const repete = regras.conferir(nivel, v.map((y, q) => (q === j ? x : y))).repetidas.size;
      return errar(e?.texto ?? e ?? (repete ? cfg.textos.repetida : passo.errado), exemplo, !e && repete ? -1 : passo.anima > -1 ? passo.anima : j);
    }
    por(j, x);
    acertar(passo.depois ? 700 : 0);
    animar(passo.anima ?? j);
  }

  function animar(j) {                            // mostra o resultado a partir de `j` (-1: nada a mostrar ainda)
    sel = j;
    pintar();
    if (j >= 0) visual.animar(j);
  }

  function por(j, x) {
    v[j] = x;
    if (x === VAZIO) notas[j] = 0;
    else if (cfg.anota) for (const q of regras.linhaColuna(nivel.n, j)) notas[q] &= ~(1 << x);
    som.tocar(x === VAZIO ? "apagar" : "colocar", x);
  }

  function jogar(x) {                             // tabuleiro livre: vale como no jogo
    if (sel < 0) return falar("Toque numa casa primeiro.", true);
    if (!regras.editavel(nivel, sel) || fixas[sel]) return falar(cfg.textos.fixa, true);
    por(sel, v[sel] === x ? VAZIO : x);
    foco = null; dica = null;
    pintar();
    visual.animar(sel);
    const s = regras.conferir(nivel, v);
    if (s.ok) { sel = VAZIO; pintar(); visual.vitoria(); som.tocar("vitoria"); return acertar(0); }
    if (s.repetidas.size) falar(cfg.textos.repetida, true);
    else if (s.completo) falar("Tudo preenchido, mas há pistas que não batem.", true);
    else falar(cfg.lerCasa(nivel, v, sel) || passo.fala);
  }

  function ajudar() {                             // como no jogo: onde olhar, por quê, preencher
    if (pronto) return;
    if (dica?.explicada) {
      const d = dica;
      dica = null;
      if (!d.marcar) { sel = d.casa; return jogar(d.valor); }
      for (const j of d.marcar) por(j, d.valor);
      foco = null; sel = VAZIO;
      falar(passo.fala);
      return pintar();
    }
    if (dica) {
      dica.explicada = true;
      foco = dica.foco; sel = dica.casa;
      pintar();
      falar("");
      pintarMotivos($("fala-texto"), cfg, nivel, dica);
      return ajustar();
    }
    const d = acharDica(cfg, nivel, v);
    if (!d) return;
    if (d.errada !== undefined) { sel = d.errada; foco = { casas: [sel], pistas: [], erro: true }; falar(d.texto, true); return pintar(); }
    dica = d;
    foco = d.faixa ? { casas: [], pistas: [] } : d.foco;
    sel = d.faixa ? VAZIO : d.casa;
    falar(d.onde);
    som.tocar("dica");
    pintar();
  }

  // ---------- andamento ----------
  function acertar(ms) {
    pronto = true;
    $("aula-ajuda").hidden = true;
    pintar();
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (passo.depois) { for (const [j, x] of Object.entries(passo.depois)) v[j] = x; animar(sel); }
      if (passo.mostra !== undefined && !calmo) espera = setTimeout(() => { visual.festa = undefined; animar(passo.mostra); }, 2200);
      falar(passo.certo ?? "Isso.");
      continuar();
    }, calmo ? 0 : ms);
  }

  function continuar() {
    const ultimo = i === aula.passos.length - 1, fim = ultimo && k === fila.length - 1;
    const b = document.createElement("button");
    b.className = "botao forte";
    b.id = "aula-seguir";
    b.textContent = fim ? saida.texto : "Continuar";
    b.onclick = seguir;
    const acao = $("aula-acao");
    acao.innerHTML = "";
    acao.className = "so-botao";
    acao.append(b);
    b.focus({ preventScroll: true });
    if (ultimo) $("aula-barra").children[k].firstChild.style.width = "100%";
  }

  function seguir() {
    desfazerErro();
    som.acordar();
    if (++i < aula.passos.length) return abrirPasso();
    dados.aulas[aula.id] = FEITA;
    gravar();
    if (++k < fila.length) return abrirAula();
    encerrar(saida.aoTerminar);
  }
  function pular() {
    for (const a of fila.slice(k)) dados.aulas[a.id] = dados.aulas[a.id] || PULADA;
    gravar();
    encerrar(saida.aoTerminar);
  }
  function encerrar(fn) { clearTimeout(espera); aula = null; visual = null; fn(); }

  function ajustar() { if (aula) encaixar($("aula-palco"), $("aula-quadro"), $("aula-casas"), visual); }

  $("aula-pular").onclick = pular;
  $("aula-ajuda").onclick = ajudar;
  $("aula-voltar").onclick = () => sair();
  const sair = () => encerrar(saida?.aoSair ?? (() => ir("inicio")));
  new ResizeObserver(ajustar).observe($("aula-palco"));

  return {
    basicas, pendentes, comecou, comecar, sair, ajustar, FEITA,
    ativo: () => !!aula,
    quadro: (t) => { if (visual) visual.quadro(t); },
    tecla: (x) => { if (aula && !passo.leia && !passo.conta && passo.toque === undefined) responder(x); },
  };
}
