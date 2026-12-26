# Vertente: arte

Estilo: guache pintado à mão, luz do alto à esquerda.

As imagens foram geradas no Gemini em 23/12/2026, na conta do autor. Os originais estão em `arte/`; as versões usadas pelo jogo, em `assets/`.

## Pedidos

**Folha de sprites** (`arte/folha.jpg`): grade de 4 colunas por 2 linhas sobre fundo liso rosa puro, para recorte. Objetos, na ordem: pinheiro, árvore, pedras, pico nevado, nuvem, casinha, gota de água, flores. Instruções que funcionaram: "bem espaçados, sem encostar um no outro nem nas bordas", "sem texto, sem números, sem linhas de grade", "sem sombra no fundo" e proibir a cor do fundo nos objetos.

**Cenário** (`arte/cenario.jpg`): retrato 9:16, vale com terraços e um riacho turquesa descendo em cascatas até um lago, com o terço de cima quase vazio para o título.

**Ícone** (`arte/icone.png`): três quadrados lado a lado num pedido só, um para cada jogo.

## Recortar de novo

```bash
pip install numpy opencv-python
python3 tools/recortar.py arte/folha.jpg assets pinheiro,arvore,pedras,pico,nuvem,casa,gota,flores
```

O script descobre a cor do fundo, tira o reflexo dela das bordas e salva cada peça em WebP transparente. Os nomes seguem a ordem de leitura; use `-` para pular uma peça.

## Fontes

Em `assets/fontes/`, todas sob a SIL Open Font License: Young Serif (títulos) e Nunito.

## Marca Bentevi Apps

`assets/bentevi/` traz os recortes da vinheta (de `feira-viva/docs/arte/vinheta/recortes/`, a 75%) e o pássaro da assinatura. `assets/canto.mp3` é a gravação real do bem-te-vi usada em todos os apps. `assets/fontes/bentevi.woff2` é a Baloo 2 ExtraBold (SIL Open Font License) só com as letras do logotipo. `assets/jogos/` são os ícones do painel "Mais jogos".

## Música

`assets/musica.ogg` sai de `tools/trilha.py`: viola dedilhada e flauta, com riacho e pássaros, com um bem-te-vi ao longe por baixo. Os instrumentos são os do sintetizador das trilhas da Quitanda e da Rota, para os jogos soarem como família. É composição própria, sem amostras de terceiros além do canto do bem-te-vi.

## Antes de publicar na loja

Confira os termos de uso comercial das imagens do Gemini e a declaração de conteúdo gerado por IA pedida pela Play Store na época.
