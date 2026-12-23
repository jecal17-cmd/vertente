"""Gera e gradua os níveis da Vertente. Uso: python3 tools/gerar_niveis.py src/niveis.js [niveis6x6.json]"""
import itertools
import json
import random
import sys

import numpy as np

def latinos(N):
    perms = np.array(list(itertools.permutations(range(N))), np.int8)
    ok = (perms[:, None, :] != perms[None, :, :]).all(2)
    saida = []
    def rec(idx, livre):
        if len(idx) == N:
            saida.append(idx)
            return
        for p in np.flatnonzero(livre):
            rec(idx + [p], livre & ok[p])
    rec([], np.ones(len(perms), bool))
    return perms[np.array(saida)].reshape(len(saida), N * N)

def tabela(N):
    """Todas as alturas possíveis e, para cada casa, quantas casas a água molha."""
    L = latinos(N) + 1
    M = len(L)
    molhadas = np.zeros((M, N * N), np.int64)
    viz = [[(r + a) * N + c + b for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= r + a < N and 0 <= c + b < N]
           for r in range(N) for c in range(N)]
    for h in range(1, N + 1):              # do mais baixo ao mais alto
        for j in range(N * N):
            m = L[:, j] == h
            v = np.full(m.sum(), 1 << j, np.int64)
            for k in viz[j]:
                v |= np.where(L[m, k] < h, molhadas[m, k], 0)
            molhadas[m, j] = v
    W = np.zeros((M, N * N), np.uint8)
    for j in range(N * N):
        W += ((molhadas >> j) & 1).astype(np.uint8)
    return (1 << (L - 1)).astype(np.uint8), L, W

DICA_VALE = lambda v: True

# ---------------------------------------------------------------- comum
def uniao(B, sel):
    return np.bitwise_or.reduce(B[sel], axis=0)

def pistas_minimas(W, i, proibidas, rng):
    """Escolhe pistas ao acaso até a solução ser única e depois tira as que sobram."""
    casas = [j for j in range(W.shape[1]) if W[i, j] not in proibidas]
    rng.shuffle(casas)
    igual = {j: W[:, j] == W[i, j] for j in casas}
    m, ks = np.ones(len(W), bool), []
    for j in casas:
        m2 = m & igual[j]
        if m2.sum() < m.sum():
            ks.append(j)
            m = m2
        if m.sum() == 1:
            break
    if m.sum() > 1:
        return None
    for j in list(ks):
        m = np.ones(len(W), bool)
        for k in ks:
            if k != j:
                m &= igual[k]
        if m.sum() == 1:
            ks.remove(j)
    return ks

def graduar(B, W, i, ks, kmax=3):
    """Resolve como gente: primeiro uma pista por vez, depois duas, depois três.

    Devolve (grau, passos, dicas). grau = maior número de pistas cruzadas ao mesmo tempo.
    dicas = [casa, pistas usadas] na ordem em que cada casa fica decidida.
    """
    dom, alvo = uniao(B, slice(None)), B[i]
    igual = {j: W[:, j] == W[i, j] for j in ks}
    vivo = np.ones(len(B), bool)
    usou = [set() for _ in range(B.shape[1])]
    grau, passos, dicas = 1, 0, []
    while (dom != alvo).any():
        achou = False
        for k in range(1, kmax + 1):
            idx = np.flatnonzero(vivo)
            for combo in itertools.combinations(sorted(ks), k):
                s = idx
                for j in combo:
                    s = s[igual[j][s]]
                novo = uniao(B, s) & dom
                mudou = np.flatnonzero(novo != dom)
                if len(mudou):
                    for c in mudou:
                        usou[c].update(combo)
                        if novo[c] == alvo[c]:
                            dicas.append([int(c), sorted(int(x) for x in usou[c])])
                    dom = novo
                    vivo &= ((B & dom) == B).all(1)
                    grau, passos, achou = max(grau, k), passos + 1, True
                    break
            if achou:
                break
        if not achou:
            return None
    return grau, passos, dicas

def solucoes(W, i, ks):
    m = np.ones(len(W), bool)
    for j in ks:
        m &= W[:, j] == W[i, j]
    return int(m.sum())

def lote(tab, n, quer, grau, extra, rng, filtro=None, proibidas=()):
    """Gera `quer` níveis de um grau, com `extra` pistas de folga, do mais curto ao mais longo."""
    B, S, W = tab
    saida, vistos = [], set()
    while len(saida) < quer:
        i = rng.randrange(len(B))
        ks = pistas_minimas(W, i, proibidas, rng)
        if ks is None:
            continue
        sobra = [j for j in range(n * n) if j not in ks and W[i, j] not in proibidas]
        rng.shuffle(sobra)
        ks = sorted(ks + sobra[:extra])
        if filtro and not filtro([int(W[i, j]) for j in ks]):
            continue
        g = graduar(B, W, i, ks)
        if g is None or g[0] != grau or i in vistos:
            continue
        assert solucoes(W, i, ks) == 1
        vistos.add(i)
        saida.append(dict(n=n, grau=grau, passos=g[1], pistas={str(j): int(W[i, j]) for j in ks},
                          solucao=[int(x) for x in S[i]], dicas=[d for d in g[2] if DICA_VALE(S[i, d[0]])]))
    saida.sort(key=lambda v: v["passos"])
    return saida

def escolher(lista, q):
    """Pega q níveis espalhados do mais fácil ao mais difícil."""
    return [lista[round(k * (len(lista) - 1) / (q - 1))] for k in range(q)]

def salvar(caps, dia, destino):
    niveis = [v for c in caps for v in c]
    with open(destino, "w") as f:
        f.write("// Gerado por tools/gerar_niveis.py. Não edite à mão.\n")
        f.write("export const NIVEIS = [\n" + ",\n".join("  " + json.dumps(v, separators=(",", ":")) for v in niveis) + "\n];\n")
        f.write("export const DIARIOS = [\n" + ",\n".join("  " + json.dumps(v, separators=(",", ":")) for v in dia) + "\n];\n")
    print(destino, len(niveis), "níveis +", len(dia), "diários; graus", [v["grau"] for v in niveis], "passos", [v["passos"] for v in niveis])

if __name__ == "__main__":
    rng = random.Random(2026)
    t4, t5 = tabela(4), tabela(5)
    c1 = [lote(t4, 4, 1, 1, 2, rng, lambda p: p.count(1) >= 2)[0], lote(t4, 4, 1, 1, 2, rng, lambda p: max(p) >= 8)[0]]
    c1 += escolher(lote(t4, 4, 20, 1, 1, rng), 3) + escolher(lote(t4, 4, 20, 1, 0, rng), 3)
    c2 = escolher(lote(t5, 5, 24, 1, 1, rng), 8)
    c3 = escolher(lote(t5, 5, 40, 2, 0, rng), 8)
    c4 = sorted(json.load(open(sys.argv[2])), key=lambda v: -len(v["pistas"])) if len(sys.argv) > 2 else []
    dia = lote(t5, 5, 60, 2, 0, rng)
    rng.shuffle(dia)
    salvar([c1, c2, c3, c4], dia, sys.argv[1])
