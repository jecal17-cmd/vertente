# Vertente: regras e níveis

## Regra

1. Cada linha e cada coluna tem as alturas de 1 a N, sem repetir.
2. Quando a água cai numa casa, ela escorre para toda vizinha (acima, abaixo, esquerda, direita) mais baixa, e dali continua descendo.
3. A pista diz quantas casas ficam molhadas, contando a primeira.

## Raciocínios que o jogo ensina

| Nome | Ideia |
|---|---|
| Poço | Pista 1: todas as vizinhas são mais altas que ela. |
| Mirante | Pista alta exige casa alta, porque a água precisa de degraus para descer. |
| Cadeia | Se a água de A passa por B, tudo que B molha está dentro do que A molha. |
| Cruzamento | Duas pistas que dividem casas limitam uma à outra. É o que o capítulo Serra cobra. |

## Como a dificuldade é medida

O gerador resolve cada tabuleiro como uma pessoa resolveria: tenta avançar com uma pista por vez, somada às linhas e colunas. Só quando isso não rende nada ele cruza duas, e depois três. O maior número de pistas cruzadas de uma vez é o **grau** do nível; a quantidade de avanços é o número de **passos**. Dentro do capítulo, os níveis vão do menor para o maior número de passos.

| Capítulo | Níveis | Tabuleiro | Grau |
|---|---|---|---|
| Nascente | 1 a 8 | 4×4 | 1 |
| Encosta | 9 a 16 | 5×5 | 1 |
| Serra | 17 a 24 | 5×5 | 2 |
| Cordilheira | 25 a 32 | 6×6 | não medido |

## Começo suave

O gerador enxerga de uma vez todas as consequências de uma pista. Gente não: um nível de grau 1 com poucas pistas obrigava a imaginar o tabuleiro inteiro. No nível 6, por exemplo, eram duas pistas para 16 casas; agora são quatro.

Por isso, `tools/suavizar.mjs` passa pelos capítulos de uma pista por vez (Nascente e Encosta, níveis 1 a 16) com um segundo resolvedor, `tools/gente.mjs`, que olha uma pista por vez, só a casa dela e as vizinhas. Enquanto ele trava, entra mais uma pista. Os quatro primeiros níveis ganham ainda uma pista de folga. A solução não muda, e as dicas passam a seguir a ordem desse raciocínio. `npm test` confere que todos esses níveis saem assim.

## Tutorial

As aulas ficam em `src/aulas.js`. Cada uma ensina uma dedução num tabuleiro pequeno, na ordem em que o jogo precisa dela. `npm test` confere, contra todos os tabuleiros possíveis, que cada resposta pedida é a única que serve com o que está à vista, e que as aulas de cruzamento precisam mesmo das duas pistas.

Limite da medida nos outros capítulos: o programa enxerga todas as consequências de uma pista de uma vez, e gente não. Dois níveis de mesmo grau podem parecer bem diferentes para quem joga.

## Garantia de solução única

O gerador compara o tabuleiro com todos os possíveis no 4×4 e no 5×5. No 6×6, em que são 812 milhões, `tools/gerar_6x6.c` prova a unicidade por busca com corte. Depois, `npm test` confere tudo de novo com outro algoritmo, escrito à parte.

## Gerar níveis novos

```bash
pip install numpy
python3 tools/gerar_niveis.py src/niveis.js tools/niveis6x6.json
node tools/suavizar.mjs
npm test
```

Para outra leva, troque a semente em `random.Random(2026)`. Para mudar a quantidade ou o grau, altere as linhas `c1`, `c2`, `c3` no fim do arquivo.

Tabuleiros 6×6 novos (opcional):

```bash
gcc -O3 -march=native -o g6 tools/gerar_6x6.c
./g6 8 123 20000 > tools/niveis6x6.json    # quantidade, semente, limite de busca
```
