"""Gera o ícone do app Android a partir de arte/icone.png.

Uso: python3 tools/icones_android.py   (precisa de numpy e opencv-python)
O Android corta o ícone em círculo, gota ou quadrado; por isso a arte ocupa o miolo e a borda é espelhada.
"""
import os

import cv2
import numpy as np

RES = "android/app/src/main/res"
arte = cv2.imread("arte/icone.png")
MIOLO = 86 / 108                                     # parte da arte dentro do quadro de 108 dp

def fundo(lado):
    m = round(lado * MIOLO)
    a = cv2.resize(arte, (m, m), interpolation=cv2.INTER_AREA if m < arte.shape[0] else cv2.INTER_CUBIC)
    b = lado - m
    return cv2.copyMakeBorder(a, b // 2, b - b // 2, b // 2, b - b // 2, cv2.BORDER_REFLECT_101)

def recortado(lado, redondo):                        # ícone pronto, para Android 7
    g = lado * 4
    m = np.zeros((g, g), np.uint8)
    if redondo:
        cv2.circle(m, (g // 2, g // 2), g // 2 - 4, 255, -1)
    else:
        r = g // 5
        cv2.rectangle(m, (r, 4), (g - r, g - 4), 255, -1)
        cv2.rectangle(m, (4, r), (g - 4, g - r), 255, -1)
        for x in (r, g - r):
            for y in (r, g - r):
                cv2.circle(m, (x, y), r - 4, 255, -1)
    m = cv2.resize(m, (lado, lado), interpolation=cv2.INTER_AREA)
    return np.dstack([cv2.resize(arte, (lado, lado), interpolation=cv2.INTER_AREA), m])

for nome, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    d = f"{RES}/mipmap-{nome}"
    os.makedirs(d, exist_ok=True)
    cv2.imwrite(f"{d}/ic_launcher_background.png", fundo(round(108 * k)))
    cv2.imwrite(f"{d}/ic_launcher.png", recortado(round(48 * k), False))
    cv2.imwrite(f"{d}/ic_launcher_round.png", recortado(round(48 * k), True))
print("ícones gravados em", RES)
