// Terraços em relevo, cascatas e chuva. Só desenha; as regras estão em regras.js.
import { Quadro, carregar, limitar, quique, sorteio, suave } from "./quadro.js";
import { molhar, vizinhas, VAZIO } from "./regras.js";
import arvore from "../assets/arvore.webp";
import flores from "../assets/flores.webp";
import gota from "../assets/gota.webp";
import nuvem from "../assets/nuvem.webp";
import pedras from "../assets/pedras.webp";
import pico from "../assets/pico.webp";
import pinheiro from "../assets/pinheiro.webp";

export const { img, pronto } = carregar({ arvore, flores, gota, nuvem, pedras, pico, pinheiro });

const DEGRAU = 0.085;                       // quanto cada nível de altura sobe, em fração da casa
const TOPO = { 1: "#3f9a6c", 2: "#74b757", 3: "#b3c55a", 4: "#d2a767", 5: "#a9b3b8", 6: "#eef4f7" };
const LADO = { 1: "#5d4a34", 2: "#6d5236", 3: "#7d5c3a", 4: "#8a6240", 5: "#6f777c", 6: "#8b959b" };
const ENFEITE = { 1: "flores", 2: "arvore", 3: "pinheiro", 4: "pedras", 5: "pico", 6: "pico" };
const PASSO_AGUA = 0.24;                    // segundos entre uma casa e a próxima
const QUEDA = 0.38;

export class Visual extends Quadro {
  constructor(...a) {
    super(...a);
    this.fonte = '"Nunito Variable", sans-serif';
    this.alt = this.nivel.solucao.map(() => 0);
    this.nasceu = this.nivel.solucao.map(() => -9);
    this.agua = null;
    const r = sorteio(77 + this.n);
    this.capim = this.nivel.solucao.map(() => Array.from({ length: 12 }, () => [r(), r(), r()]));
  }
  medir(larg, alt) {
    const n = this.n, folga = n * DEGRAU + 0.44;       // espaço acima para os picos
    const c = Math.min((larg - 12) / n, alt / (n + folga + 0.32), 92);
    this.c = c;
    this.x0 = 6; this.y0 = folga * c;
    return this.dimensionar(n * c + 12, (n + folga + 0.32) * c);
  }
  casa(j) {
    const n = this.n, h = this.e && this.e.v[j] > 0 ? this.e.v[j] : 0;
    return { x: this.x0 + (j % n) * this.c, y: this.y0 + Math.floor(j / n) * this.c - h * DEGRAU * this.c, w: this.c, h: this.c };
  }
  topoY(j) { return this.y0 + Math.floor(j / this.n) * this.c - this.alt[j] * DEGRAU * this.c; }
  topoX(j) { return this.x0 + (j % this.n) * this.c; }

  por(e) {
    super.por(e);
    e.v.forEach((x, j) => { if (x !== (this.antes?.v[j] ?? VAZIO)) this.nasceu[j] = this.t; });
    if (this.agua && !this.agua.festa) {
      if (e.sel !== this.agua.origem || e.v[e.sel] === VAZIO) this.agua = null;
      else this.agua.ordem = molhar(this.n, e.v, e.sel);
    }
  }
  animar(j) {
    if (this.e.sel !== j || this.e.v[j] === VAZIO) { this.agua = null; return; }
    this.agua = { origem: j, t0: this.calmo ? -99 : this.t, ordem: molhar(this.n, this.e.v, j) };
  }
  vitoria() {
    const { v } = this.e, ordem = new Map();
    v.forEach((x, j) => { if (vizinhas(this.n, j).every((k) => v[k] < x)) for (const [k, d] of molhar(this.n, v, j)) ordem.set(k, Math.min(d, ordem.get(k) ?? 9)); });
    this.agua = { origem: -1, t0: this.calmo ? -99 : this.t + 0.5, ordem, festa: true };
    this.festa = this.t;
  }

  nivelAgua(j) {                            // 0 seca, 1 cheia
    const o = this.agua?.ordem.get(j);
    return o === undefined ? 0 : suave((this.t - this.agua.t0 - QUEDA - o * PASSO_AGUA) / 0.34);
  }

  desenhar() {
    const { n, c, e, t } = this;
    e.v.forEach((x, j) => {
      const alvo = x > 0 ? x : 0;
      this.alt[j] = this.calmo ? alvo : this.alt[j] + (alvo - this.alt[j]) * Math.min(1, this.dt * 11);
    });
    for (let r = 0; r < n; r++) {
      for (let k = 0; k < n; k++) this.bloco(r * n + k);
      for (let k = 0; k < n; k++) this.poca(r * n + k);
    }
    this.quedas();
    for (let j = 0; j < n * n; j++) this.rotulo(j);
    this.marcas();
    this.gotaCaindo();
    this.andarParticulas();
    if (this.festa !== undefined && t - this.festa < 6 && !this.calmo) this.chuva(t - this.festa);
  }

  bloco(j) {
    const { g, c, n, e } = this, x = this.topoX(j), y = this.topoY(j), v = e.v[j], r = c * 0.1;
    const base = this.y0 + (Math.floor(j / n) + 1) * c + (Math.floor(j / n) === n - 1 ? c * 0.24 : 0);
    g.fillStyle = v === VAZIO ? "#c9b98c" : LADO[v];
    this.caixa(x + 0.5, y + c * 0.5, c - 1, base - y - c * 0.5, [0, 0, r, r]); g.fill();
    // camadas de terra na face da frente
    g.fillStyle = "rgba(0,0,0,.13)";
    for (let k = y + c + c * 0.05; k < base - 2; k += c * DEGRAU) g.fillRect(x + 0.5, k, c - 1, Math.max(1, c * 0.018));
    g.fillStyle = v === VAZIO ? "#efe6c6" : TOPO[v];
    this.caixa(x + 0.5, y + 0.5, c - 1, c - 1, r); g.fill();
    if (v === VAZIO) {
      g.setLineDash([c * 0.07, c * 0.07]); g.strokeStyle = "rgba(120,100,55,.38)"; g.lineWidth = 1.5;
      this.caixa(x + c * 0.1, y + c * 0.1, c * 0.8, c * 0.8, r * 0.8); g.stroke(); g.setLineDash([]);
    } else {
      g.save(); this.caixa(x + 0.5, y + 0.5, c - 1, c - 1, r); g.clip();
      for (const [a, b, d] of this.capim[j]) {
        g.fillStyle = d > 0.5 ? "rgba(255,255,255,.16)" : "rgba(20,50,30,.12)";
        g.beginPath(); g.ellipse(x + a * c, y + b * c, c * (0.05 + d * 0.09), c * 0.025, -0.3, 0, 7); g.fill();
      }
      g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(x, y, c, c * 0.035);
      // sombra do vizinho mais alto à esquerda
      const esq = j % n ? this.alt[j - 1] - this.alt[j] : 0;
      if (esq > 0.05) { g.fillStyle = "rgba(25,35,45,.24)"; g.fillRect(x, y, c * 0.055 * esq, c); }
      g.restore();
    }
    if (e.repetidas.has(j)) { g.fillStyle = "rgba(214,54,40,.38)"; this.caixa(x + 0.5, y + 0.5, c - 1, c - 1, r); g.fill(); }
    if (v !== VAZIO) {
      const k = this.calmo ? 1 : quique((this.t - this.nasceu[j]) / 0.45);
      this.sprite(img[ENFEITE[v]], x + c * 0.79, y + c * 0.76, c * 0.4 * Math.max(0.01, k), 0, 1 - this.nivelAgua(j) * 0.25);
    }
  }

  poca(j) {
    const w = this.nivelAgua(j);
    if (!w) return;
    const { g, c, t } = this, x = this.topoX(j) + c / 2, y = this.topoY(j) + c / 2, R = c * 0.4 * w;
    g.beginPath();
    for (let a = 0; a <= 24; a++) {
      const q = (a / 24) * Math.PI * 2, f = R * (1 + 0.045 * Math.sin(q * 3 + t * 2 + j) + 0.03 * Math.sin(q * 5 - t * 1.6));
      const sx = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.75, sy = Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** 0.75;
      g[a ? "lineTo" : "moveTo"](x + sx * f, y + sy * f);
    }
    g.closePath();
    g.fillStyle = "rgba(22,146,184,.86)"; g.fill();
    g.save(); g.clip();
    g.lineWidth = Math.max(1, c * 0.022);
    for (let k = 0; k < 2; k++) {
      const f = this.calmo ? 0.5 + k * 0.3 : (t * 0.45 + k * 0.5 + j * 0.13) % 1;
      g.strokeStyle = `rgba(220,250,252,${0.75 * (1 - f)})`;
      g.beginPath(); g.ellipse(x, y, R * f * 1.1, R * f * 0.8, 0, 0, 7); g.stroke();
    }
    g.fillStyle = "rgba(255,255,255,.22)"; g.beginPath(); g.ellipse(x - R * 0.35, y - R * 0.55, R * 0.42, R * 0.14, -0.35, 0, 7); g.fill();
    g.restore();
  }

  quedas() {                                // um fio de água por desnível
    if (!this.agua) return;
    const { g, c, t, n, e } = this;
    for (const [a, o] of this.agua.ordem) {
      const cheio = suave((t - this.agua.t0 - QUEDA - o * PASSO_AGUA - 0.12) / 0.26);
      if (!cheio) continue;
      for (const b of vizinhas(n, a)) {
        if (e.v[b] === VAZIO || e.v[b] >= e.v[a]) continue;
        const ax = this.topoX(a) + c / 2, ay = this.topoY(a) + c / 2, bx = this.topoX(b) + c / 2, by = this.topoY(b) + c / 2;
        const px = ax + (bx - ax) * 0.3, py = ay + Math.sign(b - a) * (Math.abs(b - a) === n ? c * 0.3 : 0);
        const qx = bx - (bx - ax) * 0.3, qy = by - Math.sign(b - a) * (Math.abs(b - a) === n ? c * 0.3 : 0);
        const fx = px + (qx - px) * cheio, fy = py + (qy - py) * cheio, lado = Math.abs(b - a) === 1;
        const traco = () => { g.beginPath(); g.moveTo(px, py); g.lineTo(fx, fy); g.stroke(); };
        g.lineCap = "round";
        g.strokeStyle = "#1896ba"; g.lineWidth = c * 0.27; traco();
        g.save();
        g.lineCap = "butt";
        g.setLineDash([c * 0.2, c * 0.16]);
        for (let k = -1; k <= 1; k++) {
          g.lineDashOffset = this.calmo ? 0 : -(t * c * (1.5 + k * 0.3) + k * c * 0.13);
          g.strokeStyle = k ? "rgba(190,238,247,.6)" : "rgba(235,252,254,.8)"; g.lineWidth = c * 0.03;
          g.save(); g.translate(lado ? 0 : k * c * 0.075, lado ? k * c * 0.075 : 0); traco(); g.restore();
        }
        g.restore();
        if (cheio > 0.95) for (let k = 0; k < 3; k++) {   // espuma no pé da queda
          const f = this.calmo ? 0.3 : (t * 1.6 + k / 3) % 1;
          g.fillStyle = `rgba(255,255,255,${0.8 * (1 - f)})`;
          g.beginPath(); g.arc(qx + (lado ? 0 : (k - 1) * c * 0.09), qy + (lado ? (k - 1) * c * 0.09 : 0), c * (0.03 + f * 0.05), 0, 7); g.fill();
        }
      }
    }
  }

  rotulo(j) {
    const { c, e, g } = this, x = this.topoX(j), y = this.topoY(j), v = e.v[j], pista = this.nivel.pistas[j];
    if (v !== VAZIO) {
      const k = this.calmo ? 1 : quique((this.t - this.nasceu[j]) / 0.35);
      this.texto(v, x + c * 0.5, y + c * 0.53, c * 0.52 * Math.max(0.3, k), "#fff", e.repetidas.has(j) ? "#8f1f14" : "#173d33", c * 0.11, 900);
    } else if (e.notas[j]) {
      const m = [];
      for (let k = 1; k <= this.n; k++) if (e.notas[j] & (1 << k)) m.push(k);
      const tam = Math.max(11.5, c * 0.2), col = 3;
      m.forEach((k, i) => this.texto(k, x + c * (0.3 + 0.24 * (i % col)), y + c * (0.52 + 0.25 * Math.floor(i / col)), tam, "#6b5a2e", null, 0, 800));
    }
    if (pista !== undefined) {
      const est = e.estados[j], r = Math.max(10.5, c * 0.185), foco = e.foco?.pistas.includes(j);
      const cx = x + r + c * 0.035, cy = y + r + c * 0.035;
      g.beginPath(); g.moveTo(cx, cy - r * 1.32); g.quadraticCurveTo(cx + r * 0.75, cy - r * 0.75, cx + r * 0.94, cy - r * 0.2);
      g.arc(cx, cy, r, -0.2, Math.PI + 0.2); g.quadraticCurveTo(cx - r * 0.75, cy - r * 0.75, cx, cy - r * 1.32); g.closePath();
      g.fillStyle = est === "erro" ? "#c8371f" : est === "ok" ? "#0fa3a3" : "#0b5f78"; g.fill();
      g.strokeStyle = foco ? "#ffd23f" : "#fff"; g.lineWidth = foco ? 3.5 : 1.8; g.stroke();
      this.texto(pista, cx, cy + r * 0.06, r * (pista > 9 ? 1.05 : 1.22), "#fff", null, 0, 900);
    }
  }

  marcas() {
    for (const j of this.nivel.dadas ?? []) this.cadeado(j, this.topoX(j) + this.c * 0.17, this.topoY(j) + this.c * 0.8, this.c * 0.2);
    const { g, c, e, t } = this, contorno = (j, cor, l) => {
      g.strokeStyle = cor; g.lineWidth = l; this.caixa(this.topoX(j) + 1.5, this.topoY(j) + 1.5, c - 3, c - 3, c * 0.1); g.stroke();
    };
    for (const j of e.foco?.casas ?? []) contorno(j, e.foco.erro ? "#d63628" : `rgba(255,196,0,${this.calmo ? 1 : 0.6 + 0.4 * Math.sin(t * 5)})`, 5);
    if (e.sel >= 0) { contorno(e.sel, "rgba(16,50,60,.55)", 6); contorno(e.sel, "#fff", 3); }
    if (this.agua && !this.agua.festa) {
      const qtd = [...this.agua.ordem.keys()].filter((j) => this.nivelAgua(j) > 0.4).length, o = this.agua.origem;
      // o número só aparece onde há pista para conferir (ou numa aula sem pistas)
      if (qtd && (e.estados[o] || !Object.keys(this.nivel.pistas).length)) {
        const fim = qtd === this.agua.ordem.size, est = e.estados[o];
        this.etiqueta(qtd === 1 ? "molhou 1" : `molhou ${qtd}`, this.topoX(o) + c / 2, this.topoY(o) - c * 0.2, Math.max(13, c * 0.22),
          fim && est === "ok" ? "#0b7d5b" : fim && est === "erro" ? "#c8371f" : "#0b4f63", "#fff");
      }
    }
  }

  gotaCaindo() {
    if (!this.agua || this.agua.festa || this.calmo) return;
    const { c } = this, k = (this.t - this.agua.t0) / QUEDA, o = this.agua.origem, x = this.topoX(o) + c / 2, y = this.topoY(o) + c / 2;
    if (k < 1) this.sprite(img.gota, x, y - c * 1.5 * (1 - k * k), c * 0.42);
    else if (!this.agua.bateu) {
      this.agua.bateu = true;
      this.soltar(Array.from({ length: 10 }, (_, i) => ({ x, y, vx: Math.cos(i * 0.63) * c * 1.2, vy: -c * (1.1 + (i % 3) * 0.4), g: c * 7, r: c * 0.045, vida: 0.5, cor: "#7fdcec" })));
    }
  }

  chuva(k) {
    const { g, w, h, c } = this, forca = limitar(k * 2) * limitar((5.6 - k) * 1.5);
    g.strokeStyle = `rgba(90,190,215,${0.65 * forca})`; g.lineWidth = 2; g.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const x = ((i * 97.3) % w), y = ((i * 61.7 + this.t * h * 1.5) % (h + 30)) - 15;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + c * 0.2); g.stroke();
    }
    for (let i = 0; i < 3; i++) this.sprite(img.nuvem, w * (0.16 + i * 0.34) + Math.sin(this.t + i * 2) * 8, c * 0.3 - (1 - forca) * c, c * 1.15, 0, 0.96);
  }
}
