// Aulas do tutorial: tabuleiros e falas. Não importa nada, para os testes lerem direto.
//
// Cada aula: id, nome, resumo, `antes` (0 = básica, antes da primeira partida; N = aparece antes do nível N + 1),
// `nivel` (n, pistas, solucao), `v` (como o tabuleiro começa, -1 é vazio) e `passos`. Tipos de passo:
//   toque: casa                    a pessoa toca na casa marcada (com `procure`, ela precisa achar a casa sozinha)
//   ponha: [casa, valor]           escolhe o valor da casa; `erros` explica cada engano, com um `exemplo` de tabuleiro se ajudar
//   conta: [casa, opções, certa]   prevê um número
//   anote: [casa, valores]         escreve anotações
//   marque: { casas, valor }       marca várias casas com o mesmo valor
//   leia: true                     só lê; `casas` e `pistas` ficam em destaque
//   livre: true                    termina o tabuleiro sozinha, com o botão "Me ajude"
// Em qualquer passo: `fala`, `certo` (o que dizer depois), `errado`, `pistas` em destaque, `so` (pistas visíveis),
// `v` (troca o tabuleiro), `casas` (outras casas em destaque), `depois` (casas que aparecem após o acerto),
// `anima` (casa animada após o acerto, -1 para nenhuma; o normal é a casa preenchida), `mostra` (casa animada
// depois da festa de um tabuleiro livre) e `cruza` (nenhuma pista sozinha decide: os testes conferem).
export const AULAS = [
  {
    id: "agua", antes: 0, nome: "A água desce", resumo: "Para onde ela corre quando cai",
    nivel: { n: 3, pistas: {}, solucao: [3, 2, 1, 2, 1, 3, 1, 3, 2] },
    v: [3, 2, 1, 2, 1, 3, 1, 3, 2],
    passos: [
      { fala: "Cada número é a altura do terreno. Toque no 3 marcado para a água cair ali.", toque: 0, tempo: 1900,
        certo: "Ela escorre para as vizinhas mais baixas e continua descendo. Molhou 6 casas." },
      { fala: "Agora solte a água no 1 do meio.", toque: 4, tempo: 1300,
        certo: "Nenhuma vizinha é mais baixa que 1. A água para ali: molhou só 1." },
      { fala: "Tente prever: caindo neste 3, quantas casas molham? Conte com ele.", conta: [7, [2, 3, 4, 5], 4],
        errado: "Quase. Comece no 3 e siga só para vizinhas mais baixas.", certo: "Isso: o 3, o 2 ao lado e os dois 1." },
    ],
  },
  {
    id: "linhas", antes: 0, nome: "Sem repetir", resumo: "Uma altura de cada por linha e coluna",
    nivel: { n: 3, pistas: {}, solucao: [3, 2, 1, 2, 1, 3, 1, 3, 2] },
    v: [3, 2, -1, -1, 1, -1, -1, -1, -1],
    passos: [
      { fala: "Cada linha tem as alturas 1, 2 e 3, sem repetir. Qual falta aqui?", ponha: [2, 1], casas: [0, 1], anima: -1, certo: "Certo: 3, 2 e 1." },
      { fala: "Nas colunas vale a mesma regra. E aqui?", ponha: [7, 3], casas: [1, 4], anima: -1, certo: "A coluna já tinha 2 e 1. Faltava o 3." },
      { fala: "À linha faltam 2 e 3. À coluna faltam 1 e 2. Qual serve para as duas?", ponha: [3, 2], casas: [4, 0], anima: -1, certo: "É assim que se decide uma casa sem pista: cruzando linha e coluna." },
    ],
  },
  {
    id: "poco", antes: 0, nome: "Pista 1", resumo: "O lugar de onde a água não sai",
    nivel: { n: 3, pistas: { 1: 1 }, solucao: [2, 1, 3, 1, 3, 2, 3, 2, 1] },
    v: Array(9).fill(-1),
    passos: [
      { fala: "A gota azul é a pista: quantas casas molham se a água cair ali. Aqui, só 1. Que altura é?", ponha: [1, 1], pistas: [1],
        erros: {
          2: { texto: "Com 2, o 1 da linha ficaria ao lado e molharia também.", exemplo: [1, 2, 3, -1, -1, -1, -1, -1, -1] },
          3: { texto: "Com 3, a água desceria para as vizinhas.", exemplo: [1, 3, 2, -1, -1, -1, -1, -1, -1] },
        },
        certo: "Pista 1 é um poço: todas as vizinhas são mais altas." },
    ],
  },
  {
    id: "alta", antes: 0, nome: "Pista alta", resumo: "Descidas longas começam no topo",
    nivel: { n: 3, pistas: { 0: 6 }, solucao: [3, 2, 1, 2, 1, 3, 1, 3, 2] },
    v: Array(9).fill(-1),
    passos: [
      { fala: "Pista 6: a água que cai aqui molha 6 casas. De que altura ela parte?", ponha: [0, 3], pistas: [0], anima: -1,
        erros: {
          1: "Do 1 a água não desce para lugar nenhum.",
          2: { texto: "Do 2 ela só desce para o 1 e para. É pouco para chegar a 6.", exemplo: [2, 1, 3, 1, 3, 2, 3, 2, 1] },
        },
        certo: "Pista alta pede casa alta." },
      { fala: "E ao lado? A água precisa continuar descendo.", ponha: [1, 2], pistas: [0], anima: 0,
        erros: { 1: { texto: "Com 1 aqui, a descida acaba cedo e não chega a 6.", exemplo: [3, 1, 2, 2, 3, 1, 1, 2, 3] } },
        certo: "3, depois 2, depois 1: um degrau de cada vez." },
      { fala: "Termine o terreno. O resto sai pela linha, pela coluna e pela pista.", livre: true, mostra: 0, certo: "Seis casas molhadas, como a pista pedia." },
    ],
  },
  {
    id: "vez", antes: 0, nome: "Sua vez", resumo: "Um terreno pequeno, sem ajuda",
    nivel: { n: 3, pistas: { 0: 4, 1: 1 }, solucao: [3, 1, 2, 2, 3, 1, 1, 2, 3] },
    v: Array(9).fill(-1),
    passos: [
      { fala: "Agora é com você. Duas pistas bastam. Comece pela mais fácil.", livre: true, certo: "Você já sabe jogar. Os próximos terrenos são maiores." },
    ],
  },
  {
    id: "anotar", antes: 3, nome: "Anotar", resumo: "Guarde as dúvidas em vez de decorar",
    nivel: { n: 4, pistas: { 5: 1, 7: 1 }, solucao: [1, 2, 3, 4, 3, 1, 4, 2, 2, 4, 1, 3, 4, 3, 2, 1] },
    v: [-1, 2, -1, -1, -1, -1, -1, -1, -1, -1, -1, 3, -1, -1, -1, -1],
    passos: [
      { fala: "Pista 1, com um 3 logo abaixo: aqui cabe 1 ou 2. Anote os dois.", anote: [7, [1, 2]], so: [7], pistas: [7],
        errado: "Ela precisa ser mais baixa que o 3 de baixo.", certo: "Anotação é só um lembrete. Não conta como resposta." },
      { fala: "Outra pista 1, agora com um 2 em cima. Que altura é?", ponha: [5, 1], pistas: [5], errado: "Ela precisa ser mais baixa que o 2 de cima.",
        certo: "Viu? O 1 sumiu da anotação ao lado, porque já está nesta linha." },
      { fala: "Então aqui só sobrou…", ponha: [7, 2], pistas: [7], errado: "Olhe a anotação que ficou.", certo: "No jogo, use o botão Anotar para escrever assim." },
    ],
  },
  {
    id: "cruzar", antes: 16, nome: "Cruzar duas pistas", resumo: "Quando uma sozinha não decide",
    nivel: { n: 4, pistas: { 0: 2, 5: 3 }, solucao: [2, 1, 4, 3, 3, 2, 1, 4, 1, 4, 3, 2, 4, 3, 2, 1] },
    v: [2, 1, -1, 3, -1, 2, -1, -1, -1, -1, -1, 2, -1, 3, -1, -1],
    passos: [
      { fala: "A pista 3 molha a si mesma e o 1 de cima. Falta uma: o 1 desta linha está colado nela, de um lado ou do outro.", leia: true, casas: [4, 6], pistas: [5] },
      { fala: "A pista 2 já está completa. Um 1 à esquerda molharia também. Então, o que vai aqui?", ponha: [6, 1], pistas: [0, 5], cruza: true, anima: 5,
        errado: "O 1 desta linha não pode ficar à esquerda. Onde ele fica?", certo: "Uma pista disse onde podia ser. A outra, onde não. Juntas, resolvem." },
    ],
  },
];
