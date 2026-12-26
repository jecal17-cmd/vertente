# Vertente

A água que escorre revela as alturas do terreno.

Protótipo jogável de um quebra-cabeça de lógica da Bentevi Apps. Regra fixa, dedução pura, sem chute: todo tabuleiro tem uma única solução.

![Tela inicial, tutorial e partida](docs/telas/telas.png)

![Animação do jogo](docs/telas/animacao.gif)

## Como se joga

1. Cada linha e cada coluna tem as alturas de 1 a N, sem repetir.
2. Quando a água cai numa casa, ela escorre para toda vizinha (acima, abaixo, esquerda, direita) mais baixa, e dali continua descendo.
3. A pista diz quantas casas ficam molhadas, contando a primeira.

O protótipo tem 4000 enigmas, mil em cada uma das 4 dificuldades (4×4, 5×5, 5×5 difícil e 6×6), e 60 desafios do dia. Os 8 primeiros de cada dificuldade formam a trilha que ensina; depois dela, a pessoa escolhe subir ou ficar. Nenhum enigma exige chute. A dica mostra onde olhar, explica por que cada opção cai e só então preenche. Há também desfazer, anotações, som e salvamento automático no aparelho.

Na primeira partida, o jogo ensina jogando: 5 aulas básicas e 2 mais adiante (anotar e cruzar duas pistas). Dá para pular, e o botão **Como jogar** reabre qualquer aula.

O jogo abre com a vinheta da Bentevi Apps, a mesma dos outros apps da casa: inteira na primeira abertura do dia, curta nas outras; um toque pula. A música é própria (viola dedilhada e flauta) e traz o som do lugar: riacho e pássaros, com um bem-te-vi ao longe. Os volumes ficam em **Ajustes**, e **Mais jogos** mostra os outros jogos da casa.

## Jogar agora

**No Android:** baixe [vertente.apk](https://github.com/jecal17-cmd/vertente/raw/apk/vertente.apk) pelo celular e abra. Detalhes em [docs/android.md](docs/android.md).

**No computador:** baixe `dist/index.html` e abra com dois cliques. É um arquivo só, com imagens e fontes dentro, e funciona sem internet.

## Mexer no código

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:8000 e remonta a cada mudança; recarregue a página
npm run build    # gera dist/index.html
npm test         # confere regras, solução única, tutorial e que nenhum nível exige chute
```

## Onde fica cada coisa

```
index.html             estrutura das telas
src/
  android.js           extras do app Android
  jogo.js              ponto de partida: capítulos, lições, teclas, sons, demonstração
  textos.js            nome, chamada e regras exibidas
  aulas.js             tutorial: tabuleiros e falas de cada aula
  cena.js              o que se mexe na tela inicial
  tema.css             cores e fontes
  regras.js            as regras do jogo, sem nada de tela
  visual.js            desenho e animação do tabuleiro (canvas)
  niveis.js            trilha e desafios do dia, gerados; não edite à mão
  enigmas.js           os outros enigmas de cada dificuldade, gerados; não edite à mão
  acervo.js            endereço de cada enigma e leitura do formato compacto
  base.js              telas, partida, desfazer, salvamento
  tutorial.js          conduz as aulas
  logica.js            por que cada opção não serve: a dica e a prova de que não há chute
  deducao.js           parte comum da lógica
  tabuleiro.js         casas, teclas e escolha da dica, usados pela partida e pelo tutorial
  abertura.js          liga a cena ao cenário da tela inicial
  vinheta.js           abertura Bentevi Apps (vinheta-motor.js é o motor de todos os apps da casa)
  jogos.js             painel "Mais jogos"
  som.js               toques, música com som ambiente e volumes
  marca.css            cores e letra da marca Bentevi
  quadro.js estilo.css
tools/
  montar.mjs           junta tudo em dist/index.html (ou em www/, para o app)
  gerar_niveis.py      gera e gradua os níveis
    gerar_6x6.c        gera os tabuleiros 6×6 (opcional, precisa de gcc)
    niveis6x6.json     os 6×6 já prontos
  plano.mjs            medida de cada nível: casas prontas, raciocínio permitido, folga
  ajustar.mjs          escolhe as pistas que seguem o plano sem exigir chute
  gerar_enigmas.mjs    completa cada dificuldade até mil enigmas
  trilha.py            compõe a música e o som ambiente
  recortar.py          recorta a folha de sprites
  icones_android.py    ícone do app
  testar_apk.mjs       instala o APK por cima do anterior, faz o tutorial e joga uma partida
android/               projeto do app Android
tests/                 testes automáticos
arte/                  imagens originais do Gemini
docs/                  produto, regras e níveis, arte, próximos passos
```

## Mudanças comuns

| Quero mudar | Onde |
|---|---|
| Cores e fontes | src/tema.css |
| Textos das regras e nome | src/textos.js |
| Aulas do tutorial | src/aulas.js (o começo do arquivo explica cada campo) |
| Lições e nomes dos capítulos | src/jogo.js |
| Altura visual de cada degrau | `DEGRAU` em src/visual.js |
| Velocidade da água | `PASSO_AGUA` em src/visual.js |
| Cor de cada altura | `TOPO` e `LADO` em src/visual.js |

## Documentação

- [Produto](docs/produto.md): para quem é, mercado, dinheiro, métricas e riscos
- [Regras e níveis](docs/regras-e-niveis.md): regra formal, raciocínios e como a dificuldade é medida
- [App Android](docs/android.md): instalar, gerar APK novo e publicar na Play
- [Arte](docs/arte.md): pedidos feitos ao Gemini e recorte
- [Próximos passos](docs/proximos-passos.md)
- [CLAUDE.md](CLAUDE.md): contexto para continuar o projeto no Claude Code

O código está visível, mas sem licença aberta: todos os direitos reservados. As fontes são livres (SIL Open Font License).
