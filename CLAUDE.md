# Vertente: contexto do projeto

Quebra-cabeça de lógica para celular, da Bentevi Apps. A água que escorre revela as alturas do terreno. Estado: protótipo jogável no navegador e em APK de teste, ainda fora da Play Store.

Ao terminar uma mudança, explique em português simples o que mudou e diga o comando exato para testar.

## Regra do jogo (não mude sem combinar)

1. Cada linha e cada coluna tem as alturas de 1 a N, sem repetir.
2. Quando a água cai numa casa, ela escorre para toda vizinha (acima, abaixo, esquerda, direita) mais baixa, e dali continua descendo.
3. A pista diz quantas casas ficam molhadas, contando a primeira.

## Princípios

- Regra fixa. O que evolui de um nível para o outro é o raciocínio exigido, não a regra.
- Todo tabuleiro tem solução única e sai por dedução. Nunca publique nível que falhe em `npm test`.
- Sem pegadinha, sem cronômetro, sem anúncio no meio da partida.
- A animação ensina a regra: ela sempre mostra o resultado verdadeiro do que está no tabuleiro.

## Como o código se divide

- `src/regras.js`: funções puras. Não pode importar nada de tela. O jogo e os testes usam as mesmas.
- `src/visual.js`: classe `Visual`, só desenha. Recebe o estado por `por()`, o toque por `animar(j)` e o fim por `vitoria()`. bloco() desenha o terraço, poca() a água parada, quedas() as cascatas, chuva() a festa do fim.
- `src/base.js`: tudo que é igual nos três jogos (Vertente, Cobertura e Correnteza). O que varia entra pelo objeto `cfg` montado em `src/jogo.js`.
- `base.js`, `quadro.js`, `som.js`, `estilo.css`, `android.js`, `index.html`, `tools/montar.mjs` e `tools/testar_apk.mjs` são cópias idênticas nos três repositórios. Ao corrigir um, avise que os outros dois precisam da mesma correção.
- `src/android.js`: só entra no app Android. Trata o botão Voltar e repete cada gravação no armazenamento nativo, porque o localStorage do Android demora a ir para o disco.
- `src/niveis.js` é gerado. Para mudar níveis, altere `tools/gerar_niveis.py` e rode `python3 tools/gerar_niveis.py src/niveis.js tools/niveis6x6.json` (precisa de Python com numpy).

Formato de um nível: `n` (tamanho), `pistas` (casa: valor), `solucao`, `dicas` (casa e as pistas que a decidem, na ordem), `grau` (quantas pistas se cruza de uma vez), `passos`. As casas são numeradas de 0, da esquerda para a direita e de cima para baixo.

## Convenções

- Nomes, comentários e textos em português. JavaScript puro, sem framework.
- Cores e fontes só em `src/tema.css`; textos de tela só em `src/textos.js` e `src/jogo.js`.
- Respeite `calmo` (pessoa que pediu menos movimento): tudo precisa ser legível parado.
- Alvos de toque com 44 px ou mais. A tela precisa caber em 360 × 640.
- O código precisa rodar no Chrome 80 (Android antigo). Evite `gap` em flex e funções de JavaScript mais novas que isso; o esbuild só converte a sintaxe.
- Salvamento em localStorage na chave `vertente:v1`. Se mudar o formato, converta o que já existe.

## Antes de dizer que terminou

1. `npm test`
2. `npm run build` (o `dist/index.html` vai no commit, porque é o que se abre com dois cliques)
3. Abra e jogue um nível de cada capítulo, em tela de celular.
4. Depois do envio, confira se o fluxo **App Android** passou: é ele que gera o APK (ver `docs/android.md`)
