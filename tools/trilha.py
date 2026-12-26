"""Música e som ambiente de cada jogo, num loop só. Igual nos três jogos.

Os instrumentos são os das trilhas da Quitanda Zen e da Rota das Feiras (feira-viva/docs/arte/musica/trilhas_mercados.py),
para os jogos da Bentevi Apps soarem como família. Aqui tudo é mais lento e sem percussão: quem joga está pensando.
Por baixo da música fica o lugar: riacho e pássaros (Vertente), noite na cidade (Cobertura), rio batendo no casco (Correnteza).
O loop fecha sem emenda: caudas, reverberação e ruído dão a volta para o começo.

Uso:  python3 tools/trilha.py vertente assets/musica.ogg      (precisa de numpy e ffmpeg)
"""
import os, subprocess, sys, wave
import numpy as np

SR = 44100
_t = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------- instrumentos ----------
def corda(m, d=2.2, brilho=.75, dec=1.3):
    """Corda dedilhada (viola, harpa, cavaquinho): parciais que somem mais rápido quanto mais agudas."""
    t = _t(d); f = hz(m); s = np.zeros_like(t)
    for h in range(1, 9):
        if f * h > 9000: break
        s += (brilho ** (h - 1)) / h * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (1.2 + .9 * h) / dec)
    return s * np.minimum(1, t / .003) * np.clip((d - t) / .1, 0, 1) * .5

def sopro(m, d, ar=.12):
    """Flauta: seno com vibrato e um pouco de sopro."""
    t = _t(d); f = hz(m); vib = 1 + .005 * np.sin(2 * np.pi * 4.6 * t) * np.minimum(1, t / .6)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    s = np.sin(ph) + .15 * np.sin(2 * ph) + .04 * np.sin(3 * ph)
    s += .04 * np.random.default_rng(int(m * 7)).standard_normal(len(t)) * np.exp(-t / .1)
    return s * np.minimum(1, t / ar) * np.clip((d - t) / .25, 0, 1) * .3

def piano(m, d=2.6):
    """Piano elétrico: seno modulado, com um sininho no ataque."""
    t = _t(d); f = hz(m)
    s = np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t / .35) * np.sin(2 * np.pi * f * t)) + .12 * np.sin(2 * np.pi * f * 6.01 * t) * np.exp(-t / .06)
    return s * np.minimum(1, t / .004) * np.exp(-t / 1.1) * np.clip((d - t) / .15, 0, 1) * .3

def sino(m, d=2.4):
    t = _t(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t) + .2 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.minimum(1, t / .003) * np.exp(-t / .8) * np.clip((d - t) / .1, 0, 1) * .3

def madeira(m, d=1.0):
    """Marimba: fundamental redonda e o 4º parcial curto."""
    t = _t(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / .38) + .3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / .05)) * np.minimum(1, t / .002) * np.clip((d - t) / .05, 0, 1) * .42

def baixo(m, d=2.0):
    t = _t(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / .015) * np.exp(-t / 1.0) * np.clip((d - t) / .15, 0, 1) * .4

def colchao(ms, d):
    t = _t(d); s = sum(np.sin(2 * np.pi * hz(m) * t) + np.sin(2 * np.pi * hz(m) * 1.003 * t) + .25 * np.sin(4 * np.pi * hz(m) * t) for m in ms)
    return s * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .8 * .028

# ---------- lugares (ruído periódico: já nasce sem emenda) ----------
def ruido(n, faixa, semente):
    """Ruído rosado só entre faixa[0] e faixa[1] Hz, que dá a volta perfeita em n amostras."""
    rng = np.random.default_rng(semente); f = np.fft.rfftfreq(n, 1 / SR); k = len(f)
    ganho = np.where(f > 0, 1 / np.sqrt(np.maximum(f, 20)), 0) / (1 + (faixa[0] / np.maximum(f, 1)) ** 6) / (1 + (f / faixa[1]) ** 6)
    x = np.fft.irfft(ganho * (rng.standard_normal(k) + 1j * rng.standard_normal(k)), n)
    return x / np.sqrt((x ** 2).mean())

def onda(n, ciclos, fase=0.0):
    """Vai e vem de 0 a 1 que completa um número inteiro de ciclos no loop."""
    return .5 - .5 * np.cos(2 * np.pi * (ciclos * np.arange(n) / n + fase))

def somar(mix, sig, t, g=1.0):
    n = len(mix); i = int(round(t * SR)) % n
    for a in range(0, len(sig), n):
        trecho = sig[a:a + n] * g; j = min(n - i, len(trecho)); mix[i:i + j] += trecho[:j]; mix[:len(trecho) - j] += trecho[j:]

def bolha(f, d=.07):
    t = _t(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * t / d)) / SR) * np.sin(np.pi * t / d) ** 2

def trinado(notas, passo=.11):
    """Passarinho: assobios curtos que deslizam de uma frequência a outra."""
    s = np.zeros(int((len(notas) * passo + .2) * SR))
    for k, (a, b) in enumerate(notas):
        t = _t(passo * .85); f = a + (b - a) * t / t[-1]; i = int(k * passo * SR)
        s[i:i + len(t)] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / t[-1]) ** .7
    return s

def bemtevi():
    """O canto gravado da vinheta, bem ao longe."""
    arq = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "canto.mp3")
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", arq, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(b, np.int16) / 32768
    return x / np.abs(x).max()

def riacho(n, L):
    rng = np.random.default_rng(41); s = np.zeros(n)
    s += ruido(n, (350, 2600), 1) * (.55 + .3 * onda(n, 5) + .15 * onda(n, 13, .3)) * .017
    s += ruido(n, (1800, 7000), 2) * (.3 + .7 * onda(n, 9, .6)) * .006
    for _ in range(int(L * 5)): somar(s, bolha(rng.uniform(420, 1300), rng.uniform(.04, .1)), rng.uniform(0, L), rng.uniform(.002, .009))
    aves = [[(3300, 3900), (3900, 3300), (3300, 3900), (3700, 2900)], [(2500, 2900), (2900, 2700), (2700, 3300)], [(4200, 4600), (4600, 4100)] * 3]
    for k, t in enumerate(np.arange(3, L - 4, 7.3)): somar(s, trinado(aves[k % 3], [.13, .17, .07][k % 3]), t + rng.uniform(0, 3), rng.uniform(.006, .013))
    somar(s, bemtevi(), L * .47, .035)
    return s

def noite(n, L):
    rng = np.random.default_rng(42); s = np.zeros(n)
    s += ruido(n, (60, 420), 3) * (.6 + .4 * onda(n, 3)) * .016                         # a cidade, longe
    for k in range(5): s += ruido(n, (250, 900), 10 + k) * np.roll(onda(n, 1) ** 14, int(n * (k + rng.random() * .6) / 5)) * .013   # um carro que passa
    t = np.arange(n) / SR
    for f, ritmo, g in ((4180, 2.6, .0040), (4630, 3.1, .0026)):                        # grilos
        voltas = round(ritmo * L) / L; fase = (t * voltas) % 1
        s += np.sin(2 * np.pi * round(f * L) / L * t) * np.where(fase < .42, np.sin(np.pi * fase / .42) * (np.sin(2 * np.pi * fase / .42 * 3.5) ** 2), 0) * (.4 + .6 * onda(n, 4, f % 1)) * g
    return s

def rio(n, L):
    rng = np.random.default_rng(43); s = np.zeros(n)
    s += ruido(n, (120, 900), 4) * (.35 + .65 * onda(n, 11)) * .017                      # a correnteza
    s += ruido(n, (900, 5200), 5) * onda(n, 11, .12) ** 3 * .013                         # a marola que chega
    for _ in range(int(L * 1.6)): somar(s, bolha(rng.uniform(220, 620), rng.uniform(.06, .14)), rng.uniform(0, L), rng.uniform(.006, .016))   # água no casco
    for t in np.arange(9, L - 5, 17.5): somar(s, trinado([(1750, 1500), (1700, 1450), (1650, 1400)], .24), t + rng.uniform(0, 4), .008)        # gaivota
    return s

# ---------- composições ----------
MAIOR, MENOR = [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]
def grau(raiz, esc, g): o, k = divmod(g, 7); return raiz + 12 * o + esc[k]

def melodia(prog, ritmos, semente, faixa):
    """Motivo de 4 compassos com variação (A A' B A''): soa composto, não aleatório. Devolve (compasso, tempo, duração, grau)."""
    rng = np.random.default_rng(semente)
    def frase(p4, r4, ini):
        g = ini; ev = []
        for b, (cg, rit) in enumerate(zip(p4, r4)):
            tons = [x for x in (cg + k for k in (0, 2, 4, 7, 9, 11)) if faixa[0] <= x <= faixa[1]] or [faixa[0]]
            for k, (st, du) in enumerate(rit):
                g = min(tons, key=lambda x: abs(x - g) + rng.random() * .5) if k == 0 else int(np.clip(g + rng.choice([-2, -1, -1, 1, 1, 2]), *faixa))
                ev.append((b, st, du, g))
        return ev
    A, B = frase(prog[:4], ritmos[:4], faixa[0] + 3), frase(prog[8:12], ritmos[8:12], faixa[1] - 3)
    ev = A + [(b + 4, s, d, g) for b, s, d, g in A if b < 3] + [(7, s, d, g) for _, s, d, g in frase(prog[7:8], ritmos[7:8], A[-1][3])]
    ev += [(b + 8, s, d, g) for b, s, d, g in B] + [(b + 12, s, d, g) for b, s, d, g in A if b < 3] + [(15, 0, 4, 7)]
    return ev

def vertente(add, B):                     # viola dedilhada e flauta, em ré
    prog, raiz = [0, 4, 5, 3, 0, 4, 3, 4, 5, 3, 0, 4, 0, 5, 3, 0], 62
    for b, c in enumerate(prog):
        ac = [grau(raiz - 12, MAIOR, c + k) for k in (0, 2, 4, 7, 9)]
        for k, i in enumerate([0, 2, 3, 4, 3, 2, 3, 1]): add(corda(ac[i]), b * 4 + k * .5, .36 if k else .5)
        add(colchao(ac[:3], 4.6 * B), b * 4 - .3)
    rit = [[(0, 1.5), (1.5, .5), (2, 2)], [(0, 3)], [(1, 1), (2, 2)], [(0, 4)]] * 4
    for b, s, d, g in melodia(prog, rit, 308, (7, 14)): add(sopro(grau(raiz, MAIOR, g), d * B * .96), b * 4 + s, .62)

def cobertura(add, B):                    # piano elétrico, baixo e sino, em lá menor com sétimas
    prog, raiz = [0, 3, 5, 4, 0, 3, 1, 4, 5, 2, 3, 0, 3, 5, 4, 0], 57
    for b, c in enumerate(prog):
        ac = [grau(raiz, MENOR, c + k) for k in (0, 2, 4, 6)]
        while ac[0] > 60: ac = [m - 12 for m in ac]
        for st, g in ((0, .34), (1.5, .24), (3, .2)): [add(piano(m), b * 4 + st + .012 * k, g) for k, m in enumerate(ac[1:] + [ac[0]])]
        add(baixo(ac[0] - 12), b * 4, .55); add(baixo(ac[2] - 12, 1.2), b * 4 + 2.5, .35)
        add(colchao([ac[0], ac[2]], 4.6 * B), b * 4 - .3, .8)
    rit = [[(.5, 1), (1.5, 2.5)], [(1, 3)], [(.5, .5), (1, 1), (2, 2)], [(0, 4)]] * 4
    for b, s, d, g in melodia(prog, rit, 57, (7, 14)): add(sino(grau(raiz, MENOR, g), max(1.8, d * B)), b * 4 + s, .5)

def correnteza(add, B):                   # marimba e cavaquinho num balanço de três, em sol
    prog, raiz = [0, 0, 3, 3, 1, 4, 0, 4, 5, 5, 3, 3, 1, 4, 0, 0], 67
    for b, c in enumerate(prog):
        ac = [grau(raiz - 12, MAIOR, c + k) for k in (0, 2, 4, 7)]
        add(baixo(ac[0] - 12), b * 3, .5)
        for k, i in enumerate([0, 1, 2, 3, 2, 1]): add(madeira(ac[i]), b * 3 + k * .5, [.42, .24, .3, .34, .26, .22][k])
        for st in (1, 2): [add(corda(m + 12, 1.2, .8, .7), b * 3 + st + .015 * k, .15) for k, m in enumerate(ac[:3])]
        add(colchao(ac[:3], 3.6 * B), b * 3 - .3, .8)
    rit = [[(0, 2), (2, 1)], [(0, 3)], [(0, 1), (1, 2)], [(0, 3)]] * 4
    for b, s, d, g in melodia(prog, rit, 202, (4, 12)): add(sopro(grau(raiz, MAIOR, g), d * B * .95), b * 3 + s, .5)

JOGOS = {"vertente": (vertente, riacho, 68, 4), "cobertura": (cobertura, noite, 66, 4), "correnteza": (correnteza, rio, 76, 3)}

def render(jogo):
    compor, lugar, bpm, tempos = JOGOS[jogo]; B = 60 / bpm; voltas = 2 if tempos == 3 else 1
    n = int(round(16 * tempos * B * SR)); mix = np.zeros(n)
    compor(lambda sig, t, g=1.0: somar(mix, sig, t * B, g), B)
    # reverberação circular, também sem emenda
    ir_t = np.arange(int(2.2 * SR)) / SR; ir = np.random.default_rng(5).standard_normal(len(ir_t)) * np.exp(-ir_t / .55); ir[0] = 0
    molhado = np.fft.irfft(np.fft.rfft(mix) * np.fft.rfft(ir, n), n)
    mix = mix + molhado / np.abs(molhado).max() * np.abs(mix).max() * .3
    mix *= 10 ** (-24.5 / 20) / np.sqrt((mix ** 2).mean())
    mix = np.tile(mix, voltas)
    s = mix + 1.6 * lugar(len(mix), len(mix) / SR)
    return s * min(1, .85 / np.abs(s).max())

if __name__ == "__main__":
    jogo, saida = sys.argv[1:3]; x = render(jogo); tmp = saida + ".wav"
    with wave.open(tmp, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-c:a", "libopus", "-b:a", "40k", saida], check=True); os.remove(tmp)
    print(jogo, f"{len(x) / SR:.1f} s", os.path.getsize(saida) // 1024, "KB")
