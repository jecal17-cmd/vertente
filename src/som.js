// Som do jogo. Os toques são sintetizados na hora: cada um é uma lista de notas [freq, início, duração, volume, tipo, freqFinal].
// A música com o som ambiente (assets/musica.ogg, feita por tools/trilha.py) e o canto da vinheta são arquivos embutidos.
// Volumes de 0 a 1 em `dados`: vSom (toques e canto) e vMus (música e ambiente), as mesmas barras da Quitanda Zen.
import canto from "../assets/canto.mp3";
import musica from "../assets/musica.ogg";

const TETO_MUSICA = 0.55;                                  // o mesmo das trilhas da Quitanda e da Rota
// atob em vez de fetch: funciona também ao abrir o arquivo direto do disco
const bytes = (url) => Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0)).buffer;

export function criarSom(sons, dados) {
  let ctx = null, saida = null, faixa = null, volume = null, liberada = false, carga = null;
  const abrir = (url) => new Promise((ok, erro) => ctx.decodeAudioData(bytes(url), ok, erro));

  function acordar() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        saida = ctx.createGain();
        saida.connect(ctx.destination);
        ctx.onstatechange = tocarMusica;
      }
      if (!document.hidden && ctx.state !== "running") ctx.resume();
      saida.gain.value = dados.vSom;
      tocarMusica();
    } catch { ctx = null; }
  }

  // Entra devagar quando a vinheta acaba e o aparelho já permite som (no navegador, depois do primeiro toque).
  function tocarMusica() {
    if (!ctx || !liberada || ctx.state !== "running" || !dados.vMus) return;
    if (faixa) return ajustar();
    carga ??= abrir(musica).then((b) => {
      faixa = ctx.createBufferSource(); volume = ctx.createGain();
      faixa.buffer = b; faixa.loop = true;
      volume.gain.setValueAtTime(0, ctx.currentTime);
      volume.gain.linearRampToValueAtTime(TETO_MUSICA * dados.vMus, ctx.currentTime + 2.5);
      faixa.connect(volume); volume.connect(ctx.destination);
      faixa.start();
      document.body.dataset.musica = "tocando";               // para os testes
    }).catch(() => { /* aparelho que não abre o arquivo: o jogo segue sem música */ });
  }
  function ajustar() {
    if (saida) saida.gain.value = dados.vSom;
    if (volume) { volume.gain.cancelScheduledValues(0); volume.gain.value = TETO_MUSICA * dados.vMus; }
  }
  document.addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

  return {
    acordar,
    ajustar() { acordar(); ajustar(); },
    liberarMusica() { liberada = true; acordar(); },
    cantar() {
      if (!dados.vSom || ctx?.state !== "running") return;
      abrir(canto).then((b) => { const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0.6; s.buffer = b; s.connect(g); g.connect(saida); s.start(); }).catch(() => {});
    },
    tocar(nome, valor) {
      if (!dados.vSom || !sons[nome]) return;
      acordar();
      if (!ctx) return;
      for (const [f, ini, dur, vol, tipo = "sine", fim = f] of sons[nome](valor)) {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + ini;
        o.type = tipo;
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, fim), t + dur);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(saida);
        o.start(t);
        o.stop(t + dur + 0.02);
      }
    },
  };
}
