# Vertente: contexto do projeto

Quebra-cabeça de lógica para celular, da Bentevi Apps. A água que escorre revela as alturas do terreno. Estado: jogável no navegador e em APK de teste; app criado no Play Console em 27/12/2026, a caminho do teste fechado (textos, imagens e respostas em `docs/loja-play/`).

Ao terminar uma mudança, explique em português simples o que mudou e diga o comando exato para testar.

## Regra do jogo (não mude sem combinar)

1. Cada linha e cada coluna tem as alturas de 1 a N, sem repetir.
2. Quando a água cai numa casa, ela escorre para toda vizinha (acima, abaixo, esquerda, direita) mais baixa, e dali continua descendo.
3. A pista diz quantas casas ficam molhadas, contando a primeira.

## Princípios

- Regra fixa. O que evolui de um nível para o outro é o raciocínio exigido, não a regra.
- Nenhum nível exige chute: em qualquer momento há uma casa que se decide pelo que está à vista, com um motivo que cabe numa frase (`src/logica.js`). Todo tabuleiro tem solução única. Nunca publique nível que falhe em `npm test`.
- Sem pegadinha, sem cronômetro, sem anúncio no meio da partida.
- A pessoa aprende jogando, não lendo. Cada aula ensina uma dedução, e o que ela pede sempre sai por lógica (os testes conferem).
- A animação ensina a regra: ela sempre mostra o resultado verdadeiro do que está no tabuleiro.

## Como o código se divide

- `src/regras.js`: funções puras. Não pode importar nada de tela. O jogo e os testes usam as mesmas.
- `src/visual.js`: classe `Visual`, só desenha. Recebe o estado por `por()`, o toque por `animar(j)` e o fim por `vitoria()`. bloco() desenha o terraço, poca() a água parada, quedas() as cascatas, chuva() a festa do fim.
- `src/aulas.js`: tabuleiros e falas do tutorial deste jogo. Os campos estão explicados no começo do arquivo. Falas com até 125 letras, para caber em 360 px.
- `src/tutorial.js`: conduz as aulas. As básicas (`antes: 0`) aparecem antes da primeira partida; as outras, na estreia do nível em que a ideia surge. O que foi feito (1) ou pulado (2) fica em `aulas`, no salvamento.
- `src/logica.js`: diz por que cada opção não serve e lista as jogadas que já se explicam. É a dica do jogo e também a prova, nos testes, de que não há chute. Se criar um motivo novo, ele precisa ser verdadeiro sempre e fácil de ver no tabuleiro. `src/deducao.js` é a parte comum.
- `src/tabuleiro.js`: casas, teclas, encaixe e escolha da dica, usados pela partida e pelo tutorial.
- `src/cena.js`: o que se mexe na tela inicial, nas coordenadas do cenário (900 × 1600). `src/abertura.js` cuida da escala.
- `src/base.js`: tudo que é igual nos três jogos (Vertente, Cobertura e Correnteza). O que varia entra pelo objeto `cfg` montado em `src/jogo.js`.
- `base.js`, `acervo.js`, `deducao.js`, `tutorial.js`, `tabuleiro.js`, `abertura.js`, `quadro.js`, `som.js`, `vinheta.js`, `vinheta-motor.js`, `jogos.js`, `estilo.css`, `marca.css`, `tudo.css`, `android.js`, `index.html`, `tools/montar.mjs`, `tools/ajustar.mjs`, `tools/gerar_enigmas.mjs`, `tools/trilha.py`, `tools/testar_apk.mjs`, `tests/logica.test.mjs`, `tests/enigmas.test.mjs` e `tests/marca.test.mjs` são cópias idênticas nos três repositórios. Ao corrigir um, avise que os outros dois precisam da mesma correção.
- `src/vinheta.js`: abertura com a vinheta Bentevi Apps, com as regras dos outros apps: inteira na primeira abertura do dia (`dados.vinheta`), 1,5 s nas outras, toque ou Voltar pula, `?intro=0` não mostra. `src/vinheta-motor.js` é cópia de `feira-viva/docs/arte/vinheta/vinheta-motor.js`: não mude aqui.
- `src/jogos.js`: painel "Mais jogos". O mesmo conteúdo está na Quitanda Zen e na Rota (feira-viva), no Bentevi e no Lume. Ao mudar a situação de um jogo, mude em todos. **O Ler Brincando não recebe o painel**, por causa do público infantil.
- `src/som.js`: toques sintetizados, música em loop (`assets/musica.ogg`, feita por `python3 tools/trilha.py vertente assets/musica.ogg`) e o canto da vinheta. Volumes `vSom` e `vMus` em `dados`, de 0 a 1.
- `src/marca.css`: a marca Bentevi (guia em `feira-viva/docs/marca/`). O logotipo fica sempre sobre creme, sem trocar as cores. É "Bentevi Apps", nunca "Bentevi Games".
- `src/android.js`: só entra no app Android. Trata o botão Voltar e repete cada gravação no armazenamento nativo, porque o localStorage do Android demora a ir para o disco.
- `src/niveis.js` é gerado e guarda a trilha (os 8 primeiros de cada capítulo) e os desafios do dia. Para mudar níveis, altere `tools/gerar_niveis.py` e rode `python3 tools/gerar_niveis.py src/niveis.js tools/niveis6x6.json && node tools/ajustar.mjs` (precisa de Python com numpy). O segundo comando escolhe as pistas e as casas prontas de cada nível seguindo `tools/plano.mjs`.
- `src/enigmas.js` é gerado por `node tools/gerar_enigmas.mjs`: completa cada capítulo até 1000, com a mesma régua de `tools/plano.mjs`. `src/acervo.js` traduz índice em capítulo e posição (trilha: 0 a 31; enigmas: 1000 × (capítulo + 1) + posição, contando de 0) e lê o formato compacto, uma letra por casa.
- O progresso é salvo pelo índice. **Não rode `gerar_enigmas.mjs` de novo depois de entregar**: os enigmas mudariam de lugar. Para aumentar, acrescente no fim.
- Nível resolvido não guarda a partida (só `feitos`); reabre com a solução. Assim o salvamento não cresce com milhares de partidas.
- `TUDO=1 npm test` faz em todos os enigmas as provas que `npm test` faz numa amostra.

Não troque a solução de um nível já entregue: quem tem partida salva nele ficaria com um tabuleiro impossível. Acrescentar pista pode.

Formato de um nível: `n` (tamanho), `pistas` (casa: valor), `solucao`, `dadas` (casas que já vêm prontas), `tecnica` (raciocínio mais difícil, de 1 a 4), `passos`, `aperto` (momentos com um lugar só para olhar). As casas são numeradas de 0, da esquerda para a direita e de cima para baixo.

## Convenções

- Nomes, comentários e textos em português. JavaScript puro, sem framework.
- Cores e fontes do jogo só em `src/tema.css`; as da marca, em `src/marca.css`; textos de tela só em `src/textos.js`, `src/jogo.js` e `src/aulas.js`; os motivos das dicas, em `src/logica.js` e `src/tabuleiro.js`.
- Respeite `calmo` (pessoa que pediu menos movimento): tudo precisa ser legível parado.
- Alvos de toque com 44 px ou mais. A tela precisa caber em 360 × 640.
- O código precisa rodar no Chrome 80 (Android antigo). Evite `gap` em flex e funções de JavaScript mais novas que isso; o esbuild só converte a sintaxe.
- Salvamento em localStorage na chave `vertente:v1`. Se mudar o formato, converta o que já existe.

## Antes de dizer que terminou

1. `npm test`
2. `npm run build` (o `dist/index.html` vai no commit, porque é o que se abre com dois cliques)
3. Abra e jogue um nível de cada capítulo, em tela de celular. Se mexeu no tutorial, faça as aulas inteiras, errando de propósito. Se mexeu na dica, resolva um nível só com ela, lendo cada motivo.
4. Depois do envio, confira se o fluxo **App Android** passou: é ele que gera o APK (ver `docs/android.md`)
