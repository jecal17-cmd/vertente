// Dá vida à tela inicial: desenha por cima do cenário, nas coordenadas da própria imagem (900 × 1600). Igual nos três jogos.
export function criarAbertura(canvas, cena, calmo) {
  const g = canvas.getContext("2d");
  let k = 1, x0 = 0, y0 = 0, d = 1, W = 0, H = 0, parada = false;
  function medir() {
    W = innerWidth; H = innerHeight; d = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    k = Math.max(W / 900, H / 1600);              // mesma conta de "background: center 62%/cover" (estilo.css)
    x0 = (W - 900 * k) * 0.5; y0 = (H - 1600 * k) * 0.62;
    parada = false;
  }
  addEventListener("resize", medir);
  medir();
  return (t) => {
    if (parada) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(d * k, 0, 0, d * k, d * x0, d * y0);
    cena(g, calmo ? 3 : t);
    parada = calmo;                               // quem pediu menos movimento vê uma cena parada
  };
}

export function sprite(g, im, x, y, larg, giro = 0, alfa = 1) {   // x,y = centro
  if (!im?.naturalWidth) return;
  const alt = (larg * im.naturalHeight) / im.naturalWidth;
  g.save();
  g.globalAlpha = alfa;
  g.translate(x, y);
  if (giro) g.rotate(giro);
  g.drawImage(im, -larg / 2, -alt / 2, larg, alt);
  g.restore();
}

// Ponto a uma fração `s` do caminho, com o ângulo dele ali.
export function noCaminho(pontos, s) {
  const trechos = pontos.slice(1).map(([x, y], i) => Math.hypot(x - pontos[i][0], y - pontos[i][1]));
  let resto = s * trechos.reduce((a, b) => a + b, 0), i = 0;
  while (i < trechos.length - 1 && resto > trechos[i]) resto -= trechos[i++];
  const [ax, ay] = pontos[i], [bx, by] = pontos[i + 1], f = Math.min(1, resto / trechos[i]);
  return [ax + (bx - ax) * f, ay + (by - ay) * f, Math.atan2(by - ay, bx - ax)];
}
