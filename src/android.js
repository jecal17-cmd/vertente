// Ponto de partida do app Android: o mesmo jogo, mais o botão Voltar do aparelho.
import { App } from "@capacitor/app";
import "./jogo.js";

App.addListener("backButton", () => {
  if (dispatchEvent(new CustomEvent("voltar", { cancelable: true }))) App.minimizeApp();
});
