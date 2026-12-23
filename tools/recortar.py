"""Recorta a folha de sprites do Gemini (fundo rosa ou verde) em PNGs/WebPs transparentes.

Uso: python3 tools/recortar.py arte/folha.jpg assets nome1,nome2,... [altura_max]
A folha é uma grade 4x2; os nomes seguem a ordem de leitura.
"""
import sys
import cv2
import numpy as np

def chave(img):
    borda = np.concatenate([img[:12].reshape(-1, 3), img[-12:].reshape(-1, 3)])
    b, g, r = np.median(borda, 0)
    return "verde" if g > r and g > b else "rosa"

def alfa(img, cor):
    f = img.astype(np.float32)
    b, g, r = f[..., 0], f[..., 1], f[..., 2]
    # "excesso" = quanto o pixel puxa para a cor do fundo
    ex = g - np.maximum(r, b) if cor == "verde" else np.minimum(r, b) - g
    a = np.clip(1 - (ex - 26) / 90, 0, 1)
    # tira o reflexo do fundo que sobra na borda
    if cor == "verde":
        f[..., 1] = np.where(ex > 0, np.maximum(r, b), g)
    else:
        corte = np.maximum(ex, 0)
        f[..., 0] = b - corte
        f[..., 2] = r - corte
    return np.dstack([np.clip(f, 0, 255), a * 255]).astype(np.uint8)

def main():
    folha, saida, nomes = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
    hmax = int(sys.argv[4]) if len(sys.argv) > 4 else 320
    img = cv2.imread(folha)
    rgba = alfa(img, chave(img))
    H, W = rgba.shape[:2]
    # junta cada componente ao quadrante onde está o seu centro
    m = (rgba[..., 3] > 60).astype(np.uint8)
    n, lab, st, ce = cv2.connectedComponentsWithStats(m, connectivity=8)
    for i, nome in enumerate(nomes):
        if nome == "-":
            continue
        c, l = i % 4, i // 4
        ids = [k for k in range(1, n) if st[k, 4] > 40 and int(ce[k][0] // (W / 4)) == c and int(ce[k][1] // (H / 2)) == l]
        sel = cv2.dilate(np.isin(lab, ids).astype(np.uint8), np.ones((5, 5), np.uint8))
        ys, xs = np.where(sel)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        rec = rgba[y0:y1, x0:x1].copy()
        rec[..., 3] = rec[..., 3] * sel[y0:y1, x0:x1]
        k = hmax / max(rec.shape[:2])
        if k < 1:
            p = rec.astype(np.float32)
            al = p[..., 3:] / 255
            p[..., :3] *= al
            p = cv2.resize(p, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
            al = np.maximum(p[..., 3:] / 255, 1e-3)
            p[..., :3] /= al
            rec = np.clip(p, 0, 255).astype(np.uint8)
        cv2.imwrite(f"{saida}/{nome}.webp", rec, [cv2.IMWRITE_WEBP_QUALITY, 90])
        print(nome, rec.shape[1], "x", rec.shape[0])

main()
