// Instala o APK de teste num emulador (ou celular ligado por USB) e joga uma partida de verdade.
// node tools/testar_apk.mjs caminho/do/app.apk     (precisa do adb)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { NIVEIS } from "../src/niveis.js";

const APK = process.argv[2];
const { appId } = JSON.parse(readFileSync("capacitor.config.json", "utf8"));
const PACOTE = appId + ".teste";
const adb = (...a) => execFileSync("adb", a, { maxBuffer: 1 << 26 });
const sh = (c) => adb("shell", c).toString().trim();
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
mkdirSync("telas", { recursive: true });
const foto = (nome) => writeFileSync(`telas/${nome}.png`, adb("exec-out", "screencap", "-p"));
const passo = (t) => console.log("✔ " + t);

async function ate(fn, oque, s = 30) {
  let erro;
  for (let i = 0; i < s * 4; i++) { try { const r = await fn(); if (r) return r; } catch (e) { erro = e; } await espera(250); }
  foto("falha");
  throw new Error(`Não aconteceu: ${oque}. ${erro?.message ?? ""}`);
}

let ws, n = 0, erros = [];
const fila = new Map();
async function ligar() {                                   // conversa com a página dentro do app
  const pid = await ate(() => sh(`pidof ${PACOTE}`), "o app abrir");
  await ate(() => sh("cat /proc/net/unix").includes(`webview_devtools_remote_${pid}`), "a página carregar");
  adb("forward", "tcp:9333", `localabstract:webview_devtools_remote_${pid}`);
  const alvo = await ate(async () => (await (await fetch("http://localhost:9333/json")).json()).find((p) => p.type === "page"), "achar a página");
  ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((ok, falha) => { ws.onopen = ok; ws.onerror = () => falha(new Error("sem conexão com a página")); });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.method === "Runtime.exceptionThrown") erros.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
    fila.get(d.id)?.(d); fila.delete(d.id);
  };
  await cdp("Runtime.enable");
}
const cdp = (method, params = {}) => new Promise((ok) => { fila.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
async function js(expression) {
  const { result } = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
  return result.result.value;
}
const tela = () => js("document.body.dataset.tela");
const janela = () => js("document.querySelector('dialog[open]')?.id || ''");
const abrir = () => sh(`am start -W -n ${PACOTE}/${appId}.MainActivity`);
async function tocar(seletor) {                            // toque de verdade, na posição do botão
  const r = await js(`(()=>{const q=document.querySelector(${JSON.stringify(seletor)}).getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2,devicePixelRatio,innerHeight]})()`);
  const alto = +sh("wm size").match(/x(\d+)/)[1], sobra = Math.max(0, alto - r[3] * r[2]);
  const topo = sobra ? +(sh("dumpsys window").match(/statusBars[^\n]*frame=\[0,0\]\[\d+,(\d+)\]/)?.[1] ?? 0) : 0;
  sh(`input tap ${Math.round(r[0] * r[2])} ${Math.round(r[1] * r[2] + topo)}`);
}
async function tocarAte(seletor, fn, oque) {                // emulador lento às vezes engole um toque: tenta até 3 vezes
  for (let i = 1; ; i++) {
    await tocar(seletor);
    try { return await ate(fn, oque, 8); } catch (e) { if (i === 3) throw e; console.log(`  toque ${i} em ${seletor} não teve efeito; janela em foco: ${sh("dumpsys window | grep mCurrentFocus")}`); }
  }
}
const voltar = () => sh("input keyevent 4");
const emSegundoPlano = () => !sh("dumpsys activity activities | grep -E 'mResumedActivity|topResumedActivity'").includes(PACOTE);

sh("cmd connectivity airplane-mode enable");
sh("settings put global hide_error_dialogs 1");            // avisos do próprio emulador ficam por cima do app
adb("install", "-r", APK);
sh("logcat -c");
const inicio = Date.now();
abrir();
await ligar();
await ate(() => js("!!document.getElementById('jogar')?.onclick"), "o jogo iniciar");
console.log("  Android", sh("getprop ro.build.version.release"), "|", await js("navigator.userAgent.match(/Chrome.[0-9]+/)[0]"), "| tela", await js("innerWidth+'x'+innerHeight+' @'+devicePixelRatio"));
// uma tela lisa vira um PNG pequeno: espera a primeira imagem aparecer e mede
await ate(() => adb("exec-out", "screencap", "-p").length > 300e3, "a tela inicial aparecer", 40);
console.log(`  tela inicial visível em ${((Date.now() - inicio) / 1000).toFixed(1)} s (o emulador é bem mais lento que um celular)`);
await espera(1500);
foto("1-inicio");
passo("abre em modo avião");

await tocarAte("#jogar", async () => (await tela()) === "jogo" && (await janela()) === "regras", "o toque em Jogar abrir o nível 1");
await espera(2500);
foto("2-regras");
voltar();
await ate(async () => (await janela()) === "" && (await tela()) === "jogo", "Voltar fechar as regras");
passo("toque em Jogar e Voltar nas regras");

const fora = await js("[...document.querySelectorAll('#jogo button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top<0)}).length");
assert.equal(fora, 0, "há botões fora da tela");
const { solucao, pistas } = NIVEIS[0];
const jogadas = solucao.map((x, j) => [j, x]).filter(([j, x]) => !(appId.endsWith("cobertura") && (x === 0 || pistas[j] !== undefined)));
await tocar(`.casa[data-j="${jogadas[0][0]}"]`);
await tocar(`.tecla[data-v="${jogadas[0][1]}"]`);
await ate(() => js(`JSON.parse(localStorage.getItem(${JSON.stringify(appId.split(".").pop() + ":v1")})).partidas.n0?.v[${jogadas[0][0]}]===${jogadas[0][1]}`), "a primeira jogada valer e ser salva");
await espera(1200);
foto("3-jogada");
passo("primeira jogada com o dedo");
for (const [j, x] of jogadas.slice(1)) {
  await js(`(()=>{const c=document.querySelector('.casa[data-j="${j}"]');if(c.getAttribute('aria-pressed')!=='true')c.click();document.querySelector('.tecla[data-v="${x}"]').click()})()`);
}
await espera(1300);
foto("4-vitoria");
await ate(async () => (await janela()) === "fim", "a vitória aparecer", 8);
foto("5-fim");
passo("nível 1 vencido");

// joga, sai do app na hora e encerra o processo, como quem fecha pela lista de recentes: nada pode se perder
await js("document.querySelector('#fim [data-fechar]').click()");
const cheias = () => js("[...document.querySelectorAll('.casa')].filter(c=>/altura|antena de|seta|redemoinho/.test(c.ariaLabel)).length");
const antesDeLimpar = await cheias();
await tocarAte("#limpar", async () => (await cheias()) === 0, "Limpar esvaziar o tabuleiro");
await tocarAte("#desfazer", async () => (await cheias()) === antesDeLimpar, "Desfazer trazer tudo de volta");
const guardado = () => js(`JSON.stringify(JSON.parse(localStorage.getItem(${JSON.stringify(appId.split(".").pop() + ":v1")})).partidas)`);
const antes = await guardado();
sh("input keyevent 3");                                    // tecla Início: ao pausar, o Android conclui a gravação
await ate(emSegundoPlano, "o app ir para o fundo");
sh(`am force-stop ${PACOTE}`);
abrir();
await ligar();
await ate(() => js("!!document.getElementById('jogar')?.onclick"), "o jogo reabrir");
assert.match(await js("document.getElementById('jogar').textContent"), /Continuar: .* 2$/);
assert.equal(await guardado(), antes, "a última jogada se perdeu");
passo("progresso guardado mesmo fechando o app logo depois de jogar");
await tocarAte("#jogar", async () => (await tela()) === "jogo", "continuar no nível 2");
await js("document.querySelector('[data-regras]').click()"); await ate(async () => (await janela()) === "regras", "abrir as regras");

voltar(); await ate(async () => (await janela()) === "", "Voltar fechar a janela");
voltar(); await ate(async () => (await tela()) === "niveis", "Voltar ir para os níveis");
await espera(400); foto("6-niveis");
voltar(); await ate(async () => (await tela()) === "inicio", "Voltar ir para o início");
voltar(); await ate(emSegundoPlano, "Voltar sair do app");
passo("botão Voltar em todas as telas");

const log = sh("logcat -d -v brief *:E");
assert.ok(!log.includes("FATAL EXCEPTION"), "o app fechou sozinho:\n" + log.slice(0, 2000));
assert.deepEqual(erros, [], "erros na página");
passo("nenhum erro no aplicativo nem na página");
ws.close();
