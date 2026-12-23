// Sons sintetizados na hora (sem arquivos de áudio). Cada som é uma lista de notas [freq, início, duração, volume, tipo, freqFinal].
export function criarSom(sons, ligado) {
  let ctx = null;
  const acordar = () => {
    try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch { ctx = null; }
  };
  return {
    acordar,
    tocar(nome, valor) {
      if (!ligado() || !sons[nome]) return;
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
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + dur + 0.02);
      }
    },
  };
}
