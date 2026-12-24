// Peças comuns aos motores visuais: canvas nítido, imagens, sorteio fixo e formas.
export const carregar = (mapa) => {
  const img = {};
  const pronto = Promise.all(Object.entries(mapa).map(([nome, src]) => new Promise((ok) => {
    const i = new Image();
    i.onload = i.onerror = () => ok();
    i.src = src;
    img[nome] = i;
  })));
  return { img, pronto };
};

export const limitar = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const suave = (x) => { x = limitar(x); return x * x * (3 - 2 * x); };
export const quique = (x) => { x = limitar(x); return x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };
export const sorteio = (semente) => () => { semente = (semente * 16807 + 11) % 2147483647; return semente / 2147483647; };

// Navegadores de antes de 2022 (Android sem atualizar) não têm roundRect.
CanvasRenderingContext2D.prototype.roundRect ??= function (x, y, w, h, r) {
  const [a, b, c, d] = Array.isArray(r) ? r : [r, r, r, r];
  this.moveTo(x + a, y);
  this.arcTo(x + w, y, x + w, y + h, b);
  this.arcTo(x + w, y + h, x, y + h, c);
  this.arcTo(x, y + h, x, y, d);
  this.arcTo(x, y, x + w, y, a);
  this.closePath();
};

export class Quadro {
  constructor(canvas, nivel, calmo) {
    this.canvas = canvas;
    this.g = canvas.getContext("2d");
    this.nivel = nivel;
    this.n = nivel.n;
    this.calmo = calmo;
    this.t = 0;
    this.e = null;           // último estado recebido de por()
    this.particulas = [];
  }
  dimensionar(w, h) {
    const d = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.round(w); this.h = Math.round(h);
    this.canvas.width = this.w * d; this.canvas.height = this.h * d;
    this.g.setTransform(d, 0, 0, d, 0, 0);
    return { w: this.w, h: this.h };
  }
  por(estado) {
    this.antes = this.e;
    this.e = { ...estado, v: [...estado.v], notas: [...estado.notas] };
  }
  quadro(t) {
    this.dt = limitar(t - this.t, 0, 0.05);
    this.t = t;
    if (!this.e || !this.w) return;
    this.g.clearRect(0, 0, this.w, this.h);
    this.desenhar();
  }
  caixa(x, y, w, h, r) { const g = this.g; g.beginPath(); g.roundRect(x, y, w, h, r); }
  sprite(im, x, y, tam, giro = 0, alfa = 1, porAltura = false) {   // x,y = centro
    if (!im?.naturalWidth) return;
    const k = tam / (porAltura ? im.naturalHeight : Math.max(im.naturalWidth, im.naturalHeight));
    const w = im.naturalWidth * k, h = im.naturalHeight * k, g = this.g;
    g.save();
    g.globalAlpha *= alfa;
    g.translate(x, y);
    if (giro) g.rotate(giro);
    g.drawImage(im, -w / 2, -h / 2, w, h);
    g.restore();
  }
  texto(s, x, y, tam, cor, contorno, larg = 4, peso = 700, fonte = this.fonte) {
    const g = this.g;
    g.font = `${peso} ${tam}px ${fonte}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    if (contorno) { g.lineJoin = "round"; g.strokeStyle = contorno; g.lineWidth = larg; g.strokeText(s, x, y); }
    g.fillStyle = cor;
    g.fillText(s, x, y);
  }
  etiqueta(s, x, y, tam, fundo, cor) {                              // pílula com texto, presa dentro do quadro
    const g = this.g;
    g.font = `700 ${tam}px ${this.fonte}`;
    const w = g.measureText(s).width + tam * 1.1, h = tam * 1.65;
    x = limitar(x, w / 2 + 2, this.w - w / 2 - 2); y = limitar(y, h / 2 + 2, this.h - h / 2 - 2);
    this.caixa(x - w / 2, y - h / 2, w, h, h / 2);
    g.fillStyle = fundo; g.fill();
    this.texto(s, x, y + 0.5, tam, cor);
  }
  cadeado(j, x, y, tam) {                                           // casa que já veio pronta
    if (!this.nivel.dadas?.includes(j)) return;
    const g = this.g;
    for (const cor of ["rgba(0,0,0,.45)", "#fff"]) {
      const f = cor === "#fff" ? 0 : tam * 0.13;
      g.strokeStyle = g.fillStyle = cor; g.lineWidth = tam * 0.17 + f * 2;
      g.beginPath(); g.arc(x, y - tam * 0.1, tam * 0.25, Math.PI, 0); g.stroke();
      this.caixa(x - tam * 0.4 - f, y - tam * 0.1 - f, tam * 0.8 + f * 2, tam * 0.6 + f * 2, tam * 0.12); g.fill();
    }
  }
  soltar(lista) { if (!this.calmo) this.particulas.push(...lista.map((q) => ({ t0: this.t, vida: 1, g: 0, ...q }))); }
  andarParticulas() {
    const g = this.g;
    this.particulas = this.particulas.filter((q) => this.t - q.t0 < q.vida);
    for (const q of this.particulas) {
      const k = (this.t - q.t0) / q.vida;
      if (k < 0) continue;
      q.vy += q.g * this.dt; q.x += q.vx * this.dt; q.y += q.vy * this.dt;
      g.globalAlpha = q.vida > 0 ? Math.min(1, (1 - k) * 2) : 1;
      g.fillStyle = q.cor;
      if (q.papel) {
        g.save(); g.translate(q.x, q.y); g.rotate(q.giro + this.t * q.gira);
        g.scale(1, Math.cos(this.t * 5 + q.giro)); g.fillRect(-q.r, -q.r * 0.6, q.r * 2, q.r * 1.2); g.restore();
      } else { g.beginPath(); g.arc(q.x, q.y, q.r * (1 - k * 0.5), 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  }
}
