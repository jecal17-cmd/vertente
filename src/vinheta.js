// Abertura com a vinheta Bentevi Apps. Igual nos três jogos e com as mesmas regras dos outros apps da casa:
// inteira na primeira abertura do dia, 1,5 s nas outras; um toque ou o botão Voltar pula; ?intro=0 não mostra.
import { motor } from "./vinheta-motor.js";

export function criarVinheta({ el, curta, calmo, som, aoTerminar }) {
  let ativa = true, quadro = 0;
  const esperas = [];
  function fim() {
    if (!ativa) return;
    ativa = false;
    esperas.forEach(clearTimeout);
    cancelAnimationFrame(quadro);
    el.classList.add("saindo");
    document.body.classList.remove("abrindo");
    setTimeout(() => el.remove(), 520);
    aoTerminar();
  }
  const depois = (s, fn) => esperas.push(setTimeout(fn, s * 1000));

  if (new URLSearchParams(location.search).get("intro") === "0") { ativa = false; el.remove(); document.body.classList.remove("abrindo"); }
  else {
    el.onclick = fim;
    motor.montar(el.querySelector(".vn-palco"), el.querySelector(".vn-dentro"));
    if (curta || calmo) motor.quadro(motor.FINAL);
    else {
      const t0 = performance.now(), passo = (t) => { if (!ativa) return; motor.quadro((t - t0) / 1000); quadro = requestAnimationFrame(passo); };
      quadro = requestAnimationFrame(passo);
    }
    if (curta) depois(1.5, fim);
    else {
      const canto = calmo ? 0.3 : motor.CANTO;
      depois(canto, som.cantar);
      depois(canto + (calmo ? 2 : 3.3), fim);
    }
  }
  // naTela vai até o fim do esmaecer: quem aperta Voltar no último instante pula a vinheta, não sai do jogo
  return { ativa: () => ativa, naTela: () => el.isConnected, pular: fim };
}
