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

## Nenhum nível exige chute

A garantia do jogo: **em qualquer momento da partida existe pelo menos uma casa que se decide pelo que está à vista**. Não é preciso supor um valor para ver no que dá, nem guardar possibilidades de cabeça.

Isso é verificado por `src/logica.js`, que só aceita uma jogada quando todas as outras opções caem por um motivo que cabe numa frase. São quatro raciocínios, do mais simples ao mais trabalhoso:

| Técnica | Raciocínio | Motivo |
|---|---|---|
| 1 | Linha e coluna | A altura é a única que ainda não apareceu na linha nem na coluna da casa. |
| 2 | Seguir uma pista | As outras alturas molhariam casas de mais ou de menos. |
| 3 | Só cabe aqui | Nas outras casas da linha ou da coluna, essa altura não serve. |
| 4 | Juntar pistas | Uma pista elimina umas alturas, outra elimina o resto. |

O mesmo arquivo escreve as dicas do jogo. Por isso a dica explica o porquê em qualquer ponto da partida, e não só na ordem em que o programa resolveria.

`npm test` confere, em todos os níveis e desafios do dia, que:

- o tabuleiro sai do começo ao fim só com essas jogadas;
- em momentos sorteados da partida sempre há uma jogada com motivo, e ela está certa;
- nenhum motivo descarta a resposta certa.

Antes da versão 0.3.0 não era assim. O gerador media a dificuldade enxergando de uma vez todas as consequências de uma pista, coisa que gente não faz. Pela régua nova, só 6 dos 32 níveis e nenhum desafio do dia passavam. No nível 6 havia duas pistas, 10 e 6, para 16 casas.

## Como a dificuldade cresce

`tools/plano.mjs` define a medida de cada nível, e `tools/ajustar.mjs` procura as pistas e as casas prontas que chegam mais perto dela:

- **Casas prontas:** mais no começo do capítulo, menos no fim. Aparecem com um cadeado.
- **Teto:** o raciocínio mais difícil que o nível pode pedir.
- **Treino:** o raciocínio que o nível precisa pedir ao menos uma vez.
- **Aperto:** em quantos momentos pode haver um lugar só para olhar.
- **Peso das pistas:** parte das jogadas tem de depender de pista, para o jogo não virar só "não repita".

A solução de cada nível nunca muda, então quem tem partida salva continua de onde parou. Os campos `tecnica`, `passos` e `aperto` de cada nível guardam o que saiu.

## Mil enigmas por dificuldade

Cada capítulo é uma dificuldade e tem mil enigmas:

- **1 a 8, a trilha** (`src/niveis.js`): ensinam um raciocínio de cada vez, seguindo o plano acima.
- **9 a 1000** (`src/enigmas.js`): gerados por `tools/gerar_enigmas.mjs`, na medida dos últimos níveis da trilha.

O gerador sorteia uma solução, escolhe casas prontas e pistas, e só aceita o que sai inteiro com lógica visível e fica perto do plano (`LIMITE`, em `tools/plano.mjs`). Depois põe em ordem pelo esforço: a soma dos raciocínios pedidos, com peso maior para os difíceis e para os momentos com um lugar só para olhar. Cada bloco de 50 começa mais leve e termina mais difícil, e cada bloco começa um pouco acima do anterior.

O 4×4 só tem 576 soluções possíveis. Por isso, no primeiro capítulo, a mesma solução aparece até três vezes, sempre com outras pistas e a mais de 100 enigmas de distância. Fora do 4×4, nenhuma solução se repete no jogo inteiro.

Quando termina a trilha de um capítulo, a pessoa escolhe: subir de dificuldade ou ficar. Se fica, o jogo segue naquele capítulo até o 1000.

`npm test` resolve todos os enigmas do começo ao fim só com jogadas que se explicam. Numa amostra, confere ainda a solução única por outro algoritmo e momentos sorteados da partida. Com `TUDO=1 npm test`, essas provas valem para todos.

O progresso é salvo pelo número do enigma. Por isso o arquivo entregue não pode mudar de ordem: para aumentar, só acrescentando no fim.

## Tutorial

As aulas ficam em `src/aulas.js`. Cada uma ensina uma dedução num tabuleiro pequeno, na ordem em que o jogo precisa dela. `npm test` confere, contra todos os tabuleiros possíveis, que cada resposta pedida é a única que serve com o que está à vista, e que as aulas de cruzamento precisam mesmo das duas pistas.

## Garantia de solução única

O gerador compara o tabuleiro com todos os possíveis no 4×4 e no 5×5. No 6×6, em que são 812 milhões, `tools/gerar_6x6.c` prova a unicidade por busca com corte. Depois, `npm test` confere tudo de novo com outro algoritmo, escrito à parte.

## Gerar níveis novos

```bash
pip install numpy
python3 tools/gerar_niveis.py src/niveis.js tools/niveis6x6.json
node tools/ajustar.mjs
node tools/gerar_enigmas.mjs    # só antes de entregar: troca todos os enigmas de lugar
npm test
```

Para outra leva, troque a semente em `random.Random(2026)`. Para mudar a medida dos níveis, altere `tools/plano.mjs`. Para mudar a quantidade, altere as linhas `c1`, `c2`, `c3` no fim do arquivo.

Tabuleiros 6×6 novos (opcional):

```bash
gcc -O3 -march=native -o g6 tools/gerar_6x6.c
./g6 8 123 20000 > tools/niveis6x6.json    # quantidade, semente, limite de busca
```
