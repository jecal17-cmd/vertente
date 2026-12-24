// O que se mexe na tela inicial da Vertente: nuvens, o rio, a cachoeira e o lago. Coordenadas do cenário (900 × 1600).
import { noCaminho, sprite } from "./abertura.js";
import { img } from "./visual.js";

const RIO = [[588, 925], [545, 965], [512, 1012], [500, 1052], [438, 1085], [360, 1102], [306, 1130], [330, 1160]];
const NUVENS = [[415, 200, 6, 0.8], [505, 130, 3.5, 0.6], [470, 240, 9, 0.8]];

export function cena(g, t) {
  g.lineCap = "round";
  NUVENS.forEach(([y, larg, vel, alfa], i) => sprite(g, img.nuvem, ((i * 410 + 120 + t * vel) % 1300) - 200, y + Math.sin(t * 0.4 + i * 2) * 5, larg, 0, alfa));

  // brilhos que descem o rio
  for (let i = 0; i < 15; i++) {
    const s = (i / 15 + t * 0.045) % 1, [x, y, a] = noCaminho(RIO, s), lado = Math.sin(i * 2.4) * (8 + s * 14);
    g.strokeStyle = `rgba(255,255,255,${0.85 * Math.sin(Math.PI * s)})`; g.lineWidth = 3 + s * 2;
    const px = x - Math.sin(a) * lado, py = y + Math.cos(a) * lado * 0.6, c = 7 + s * 9;
    g.beginPath(); g.moveTo(px - Math.cos(a) * c, py - Math.sin(a) * c); g.lineTo(px + Math.cos(a) * c, py + Math.sin(a) * c); g.stroke();
  }
  // cachoeira
  for (let i = 0; i < 16; i++) {
    const s = (t * 0.75 + i * 0.37) % 1, x = 302 + ((i * 53) % 112), y = 1182 + s * 84;
    g.strokeStyle = `rgba(255,255,255,${0.75 * Math.sin(Math.PI * s)})`; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 20); g.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const s = (t * 0.6 + i / 9) % 1, x = 296 + ((i * 67) % 130);
    g.fillStyle = `rgba(255,255,255,${0.6 * (1 - s)})`;
    g.beginPath(); g.arc(x, 1272 - s * 26, 5 + s * 9, 0, 7); g.fill();
  }
  // de tempos em tempos uma gota cai no lago e abre ondas
  [[560, 1372, 0], [330, 1392, 2.3], [700, 1345, 4.1]].forEach(([x, y, fase]) => {
    const c = (t + fase) % 6;
    if (c < 0.8) sprite(g, img.gota, x, y - 330 * (1 - (c / 0.8) ** 2), 46, 0, Math.min(1, c * 4));
    for (let k = 0; k < 3; k++) {
      const s = (c - 0.8 - k * 0.35) / 2.2;
      if (s < 0 || s > 1) continue;
      g.strokeStyle = `rgba(255,255,255,${0.8 * (1 - s)})`; g.lineWidth = 4 * (1 - s) + 1;
      g.beginPath(); g.ellipse(x, y, 12 + s * 105, 4 + s * 30, 0, 0, 7); g.stroke();
    }
  });
}
