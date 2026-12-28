# Vertente na Google Play

Criado no Play Console em 27/12/2026: jogo, grátis, pt-BR, pacote `com.bentevi.vertente`. Primeira faixa: teste fechado.

## Arquivos

| Arquivo | Onde vai |
|---|---|
| `titulo.txt`, `descricao-curta.txt`, `descricao-completa.txt` | Página de detalhes do app |
| `icone-512.png` | Ícone do app |
| `destaque-1024x500.png` | Recurso gráfico |
| `capturas/1.png` a `5.png` | Capturas de tela do telefone, nesta ordem (1080 × 1920) |
| `novidades.txt` | Notas da versão |

As capturas são telas reais do jogo, com título por cima.

## Respostas de Conteúdo do app (versão sem anúncios)

| Item | Resposta |
|---|---|
| Política de privacidade | https://github.com/jecal17-cmd/vertente/blob/main/PRIVACIDADE.md |
| Acesso ao app | Tudo disponível, sem login |
| Anúncios | **Não** |
| ID de publicidade | Não usa |
| Segurança dos dados | Não coleta nem compartilha dados |
| Público-alvo | 13 a 15, 16 a 17 e 18 ou mais |
| Classificação | Jogo; "não" para violência, medo, sexo, linguagem, drogas, apostas, interação entre pessoas, localização e compras |
| Notícias, saúde, finanças, governo | Não |
| Categoria e contato | Quebra-cabeça; jecal17@gmail.com |
| Comerciante (UE) | Sim, herda o status da conta |
| Recursos gerados com IA | Todos rotulados (ícone, destaque e capturas): a arte veio do Gemini |

## Teste fechado (faixa Alpha)

- Testadores: lista de e-mails **Testadores Iniciais**; feedback em jecal17@gmail.com
- Países: todos (178)
- [Painel do app](https://play.google.com/console/u/0/developers/7783785564022970789/app/4974241416665784301/app-dashboard)
- Falta enviar o AAB (`vertente-play-N.aab`, no pacote da execução do fluxo App Android) e mandar para revisão

## Quando entrarem os anúncios

Decisão do Jean (27/12/2026): anúncio só para dica extra e banner pequeno, nunca no meio da partida. Na mesma versão, mude:

1. **Anúncios** para Sim e **ID de publicidade** para Sim (publicidade)
2. **Segurança dos dados**, com o que o SDK do AdMob coleta (modelo em `feira-viva/docs/loja-play/quitanda-zen/LEIAME.md`)
3. `PRIVACIDADE.md`, itens 1 e 6, antes do envio
4. Mensagem de consentimento (GDPR) no AdMob
