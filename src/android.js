// Ponto de partida do app Android: o mesmo jogo, mais o botão Voltar e a gravação no aparelho.
import { App } from "@capacitor/app";
import { Preferences } from "@capacitor/preferences";

// O localStorage do Android leva alguns segundos para chegar ao disco: fechar o app logo depois de jogar
// perderia a última jogada. Por isso tudo vai também para o armazenamento nativo, que vale mais na volta.
addEventListener("gravou", ({ detail }) => { Preferences.set({ key: detail.chave, value: detail.valor }); });

App.addListener("backButton", () => {
  if (dispatchEvent(new CustomEvent("voltar", { cancelable: true }))) App.minimizeApp();
});

(async () => {
  try {
    for (const key of (await Preferences.keys()).keys) localStorage.setItem(key, (await Preferences.get({ key })).value);
  } catch { /* primeira vez, ou sem acesso: começa com o que houver */ }
  await import("./jogo.js");
})();
