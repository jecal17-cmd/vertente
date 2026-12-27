// Painel "Mais jogos da Bentevi Apps". Igual nos três jogos. É o mesmo painel da Quitanda Zen (const JOGOS, no index.html dela):
// ao mudar um texto ou uma situação, mude também lá, na Rota das Feiras, no Bentevi e no Lume. Conferido em 27/12/2026.
import quitanda from "../assets/jogos/quitanda-zen.webp";
import vertente from "../assets/jogos/vertente.webp";
import cobertura from "../assets/jogos/cobertura.webp";
import correnteza from "../assets/jogos/correnteza.webp";
import bentevi from "../assets/jogos/bentevi.webp";
import lume from "../assets/jogos/lume.webp";
import lerBrincando from "../assets/jogos/ler-brincando.webp";

const SITUACAO = { play: "Na Google Play", teste: "Em teste", breve: "Em breve", dev: "Em desenvolvimento" };
const JOGOS = [
  { id: "quitanda-zen", nome: "Quitanda Zen", img: quitanda, st: "play", loja: "https://play.google.com/store/apps/details?id=com.feiraviva.quitanda", texto: "Junte frutas, queijos e temperos numa viagem calma pelas feiras do Brasil." },
  { id: "vertente", nome: "Vertente", img: vertente, st: "teste", texto: "Lógica com água: erga o relevo e deixe a água contar se você acertou." },
  { id: "cobertura", nome: "Cobertura", img: cobertura, st: "teste", texto: "Lógica com antenas: ache cada uma pelo sinal que chega aos prédios." },
  { id: "correnteza", nome: "Correnteza", img: correnteza, st: "teste", texto: "Lógica com setas: descubra a corrente e leve o barquinho até a saída." },
  { id: "bentevi", nome: "Bentevi", img: bentevi, st: "breve", texto: "Mistério com o bem-te-vi: pistas, segredos e enigmas para desvendar." },
  { id: "lume", nome: "Lume: o Canto Perdido", img: lume, st: "dev", texto: "Aventura de exploração num mundo grande, cheio de caminhos escondidos." },
  { id: "ler-brincando", nome: "Ler Brincando", img: lerBrincando, st: "teste", texto: "Para crianças que estão aprendendo a ler: letras, sílabas e palavras." },
];

const outros = (id) => JOGOS.filter((j) => j.id !== id);
export const amostra = (id) => outros(id).slice(0, 4).map((j) => `<img src="${j.img}" alt="">`).join("");
export const lista = (id) => outros(id).map((j) => `<article><img src="${j.img}" alt=""><div><h2>${j.nome}</h2><em class="st-${j.st}">${SITUACAO[j.st]}</em><p>${j.texto}</p>`
  + `${j.loja ? `<a class="botao forte" href="${j.loja}" target="_blank" rel="noopener">Ver na Google Play</a>` : ""}</div></article>`).join("");
