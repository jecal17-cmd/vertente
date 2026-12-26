// Instala o APK de teste num emulador (ou celular ligado por USB) e joga uma partida de verdade.
// node tools/testar_apk.mjs novo.apk [anterior.apk]     (precisa do adb)
// Com o APK anterior, primeiro joga nele e instala o novo por cima, para provar que o progresso continua.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { AULAS } from "../src/aulas.js";
import { ler } from "../src/acervo.js";
import { ENIGMAS } from "../src/enigmas.js";
import { NIVEIS } from "../src/niveis.js";

const [APK, ANTERIOR] = process.argv.slice(2);
const { appId } = JSON.parse(readFileSync("capacitor.config.json", "utf8"));
const PACOTE = appId + ".teste";
// Emulador recém-ligado às vezes deixa um comando sem resposta: desiste depois de um tempo e tenta mais uma vez.
function adb(...a) {
  for (let i = 1; ; i++) {
    try { return execFileSync("adb", a, { maxBuffer: 1 << 26, timeout: a[0] === "install" ? 150e3 : 40e3 }); } catch (e) {
      if (e.code !== "ETIMEDOUT" || i === 2) throw e;
      console.log(`  sem resposta, tentando de novo: adb ${a.join(" ")}`);
    }
  }
}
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
const cdp = (method, params = {}) => new Promise((ok, falha) => {
  const id = ++n, limite = setTimeout(() => { fila.delete(id); falha(new Error("a página não respondeu: " + (params.expression ?? method))); }, 20e3);
  fila.set(id, (r) => { clearTimeout(limite); ok(r); });
  ws.send(JSON.stringify({ id, method, params }));
});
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

const guardado = () => js(`JSON.parse(localStorage.getItem(${JSON.stringify(appId.split(".").pop() + ":v1")}))`);
const carregar = () => ate(() => js("!!document.getElementById('jogar')?.onclick && !document.getElementById('vinheta')"), "a vinheta acabar e o jogo iniciar");
const { solucao, dadas } = NIVEIS[0];
// as casas que hoje já vêm prontas ficam por último: na versão anterior talvez precisem ser preenchidas, na nova o toque não muda nada
const jogadas = solucao.map((x, j) => [j, x]).filter(([, x]) => !(appId.endsWith("cobertura") && x === 0)).sort((a, b) => dadas.includes(a[0]) - dadas.includes(b[0]));
const jogar = ([j, x]) => js(`(()=>{const c=document.querySelector('#casas .casa[data-j="${j}"]');if(c.getAttribute('aria-pressed')!=='true')c.click();document.querySelector('#teclas .tecla[data-v="${x}"]').click()})()`);
async function fechar() {                                  // sai pela tecla Início e encerra o processo, como quem fecha pela lista de recentes
  sh("input keyevent 3");                                  // ao pausar, o Android conclui a gravação
  await ate(emSegundoPlano, "o app ir para o fundo");
  ws?.close();
  sh(`am force-stop ${PACOTE}`);
}

sh("cmd connectivity airplane-mode enable");
sh("settings put global hide_error_dialogs 1");            // avisos do próprio emulador ficam por cima do app
sh("logcat -c");
process.on("uncaughtException", (e) => { try { foto("falha"); } catch { /* sem tela */ } console.error(e); process.exit(1); });

if (ANTERIOR && existsSync(ANTERIOR)) {
  adb("install", "-r", ANTERIOR);
  const versao = () => sh(`dumpsys package ${PACOTE} | grep -E "versionCode|versionName"`).replace(/\s+/g, " ").replace(/ minSdk\S*| targetSdk\S*/g, "").trim();
  const velha = versao();
  abrir(); await ligar(); await carregar();
  await js("document.getElementById('jogar').click()");
  await espera(1200);
  await js("document.querySelector('dialog[open] [data-fechar]')?.click(); if (document.body.dataset.tela === 'aula') document.getElementById('aula-pular').click()");
  await ate(async () => (await tela()) === "jogo", "a versão anterior abrir o nível 1");
  for (const q of jogadas) await jogar(q);
  await ate(async () => (await guardado()).feitos.n0 === 1, "vencer o nível 1 na versão anterior");
  const antes = await guardado();
  await fechar();
  adb("install", "-r", APK);                               // falha aqui se a assinatura ou o código da versão não servirem para atualizar
  abrir(); await ligar(); await carregar();
  await espera(1500); foto("0-atualizado");
  assert.match(await js("document.getElementById('jogar').textContent"), /Continuar: .* 2$/, "o progresso não veio da versão anterior");
  assert.deepEqual((await guardado()).partidas.n0, antes.partidas.n0);
  await js("document.getElementById('jogar').click()");
  await ate(async () => (await tela()) === "jogo", "quem já jogava seguir direto para o nível 2");
  await fechar();
  console.log(`  de ${velha}\n  para ${versao()}`);
  passo("instala por cima da versão anterior e mantém o progresso");
  sh(`pm clear ${PACOTE}`);                                // daqui em diante, como numa instalação nova
} else adb("install", "-r", APK);

const inicio = Date.now();
abrir();
await ligar();
await carregar();
console.log("  Android", sh("getprop ro.build.version.release"), "|", await js("navigator.userAgent.match(/Chrome.[0-9]+/)[0]"), "| tela", await js("innerWidth+'x'+innerHeight+' @'+devicePixelRatio"));
// uma tela lisa vira um PNG pequeno: espera a primeira imagem aparecer e mede
await ate(() => adb("exec-out", "screencap", "-p").length > 300e3, "a tela inicial aparecer", 40);
console.log(`  tela inicial visível em ${((Date.now() - inicio) / 1000).toFixed(1)} s (o emulador é bem mais lento que um celular)`);
await espera(1500);
foto("1-inicio");
passo("abre em modo avião");

// vinheta: finge que é a primeira abertura do dia, confere que ela toca e pula com o botão Voltar
// (duas vezes: a foto demora no emulador, e a vinheta poderia acabar antes do Voltar)
const vinhetaInteira = async () => {
  await js(`(()=>{const k=${JSON.stringify(appId.split(".").pop() + ":v1")},d=JSON.parse(localStorage.getItem(k));delete d.vinheta;localStorage.setItem(k,JSON.stringify(d));location.reload()})()`);
  await ate(() => js("Number(document.querySelectorAll('#vinheta .vn-palco img').length) > 0 && !!document.getElementById('jogar').onclick"), "a vinheta aparecer");
};
await vinhetaInteira(); await espera(700); foto("0-vinheta");
await ate(() => js("!document.getElementById('vinheta')"), "a vinheta terminar sozinha");
await vinhetaInteira(); voltar(); await ate(() => js("!document.getElementById('vinheta')"), "Voltar pular a vinheta", 3);
assert.ok(!emSegundoPlano(), "o Voltar da vinheta não pode sair do app");
await espera(4000); console.log("  música e ambiente:", (await js("document.body.dataset.musica")) ?? "sem saída de áudio neste emulador");
await tocarAte(".assina", async () => (await tela()) === "jogos", "abrir Mais jogos");
await espera(500); foto("0-mais-jogos");
voltar(); await ate(async () => (await tela()) === "inicio", "Voltar sair de Mais jogos");
passo("vinheta Bentevi Apps e Mais jogos");

// tutorial: o primeiro toque é de verdade; o resto vai pelo roteiro das aulas
await tocarAte("#jogar", async () => (await tela()) === "aula", "o toque em Começar abrir o tutorial");
await espera(1200); foto("2-tutorial");
voltar(); await ate(async () => (await tela()) === "inicio", "Voltar sair do tutorial");
await tocarAte("#jogar", async () => (await tela()) === "aula", "voltar ao tutorial");
const naAula = (j) => js(`document.querySelector('#aula-casas .casa[data-j="${j}"]').click()`);
const tecla = (x) => js(`document.querySelector('#aula-acao .tecla[data-v="${x}"]').click()`);
for (const aula of AULAS.filter((a) => a.antes === 0)) for (const [i, p] of aula.passos.entries()) {
  await ate(async () => (await js("document.getElementById('fala-texto').textContent")) === p.fala, `a aula ${aula.id} chegar ao passo ${i + 1}`);
  if (p.toque !== undefined) { if (aula === AULAS[0] && !i) await tocar(`#aula-casas .casa[data-j="${p.toque}"]`); else await naAula(p.toque); }
  if (p.conta) await tecla(p.conta[2]);
  if (p.ponha) await tecla(p.ponha[1]);
  if (p.anote) for (const x of p.anote[1]) await tecla(x);
  if (p.marque) for (const j of p.marque.casas) { await naAula(j); await tecla(p.marque.valor); }
  if (p.livre) for (let q = 0; q < 150 && !(await js("!!document.getElementById('aula-seguir')")) && (await js("!document.getElementById('aula-ajuda').hidden")); q++) await js("document.getElementById('aula-ajuda').click()");
  await ate(() => js("!!document.getElementById('aula-seguir')"), `o passo ${i + 1} de ${aula.id} terminar`);
  if (p.certo) assert.equal(await js("document.getElementById('fala-texto').textContent"), p.certo);
  if (p.livre) { await espera(900); foto(`2-aula-${aula.id}`); }
  await js("document.getElementById('aula-seguir').click()");
}
await ate(async () => (await tela()) === "jogo" && (await js("document.getElementById('titulo').textContent")).endsWith(" 1"), "o tutorial entregar o nível 1");
passo("tutorial inteiro, com Voltar no meio");
await js("document.querySelector('#jogo [data-regras]').click()");
await ate(async () => (await janela()) === "regras", "abrir as regras");
await espera(1500); foto("2-regras");
voltar();
await ate(async () => (await janela()) === "" && (await tela()) === "jogo", "Voltar fechar as regras");
passo("regras em resumo");

const fora = await js("[...document.querySelectorAll('#jogo button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top<0)}).length");
assert.equal(fora, 0, "há botões fora da tela");
await tocar(`#casas .casa[data-j="${jogadas[0][0]}"]`);
await tocar(`#teclas .tecla[data-v="${jogadas[0][1]}"]`);
await ate(async () => (await guardado()).partidas.n0?.v[jogadas[0][0]] === jogadas[0][1], "a primeira jogada valer e ser salva");
await espera(1200);
foto("3-jogada");
passo("primeira jogada com o dedo");
for (const q of jogadas.slice(1)) if (!dadas.includes(q[0])) await jogar(q);
await espera(1300);
foto("4-vitoria");
await ate(async () => (await janela()) === "fim", "a vitória aparecer", 8);
foto("5-fim");
passo("nível 1 vencido");

// joga, sai do app na hora e encerra o processo, como quem fecha pela lista de recentes: nada pode se perder
await js("document.querySelector('#fim [data-fechar]').click()");
const cheias = () => js("[...document.querySelectorAll('#casas .casa')].filter(c=>/altura|antena de|seta|redemoinho/.test(c.ariaLabel)).length");
const antesDeLimpar = await cheias();
await tocarAte("#limpar", async () => (await cheias()) === dadas.length, "Limpar deixar só as casas prontas");
await tocarAte("#desfazer", async () => (await cheias()) === antesDeLimpar, "Desfazer trazer tudo de volta");
const antes = await guardado();
await fechar();
abrir();
await ligar();
await carregar();
assert.match(await js("document.getElementById('jogar').textContent"), /Continuar: .* 2$/);
assert.deepEqual(await guardado(), antes, "a última jogada se perdeu");
passo("progresso guardado mesmo fechando o app logo depois de jogar");
await tocarAte("#jogar", async () => (await tela()) === "jogo", "continuar no nível 2");
// dica: diz onde olhar, explica o porquê e só então preenche
const explica = () => js("!document.getElementById('explica').hidden"), prontas = () => js("[...document.querySelectorAll('#casas .casa')].filter(c=>/altura|antena de|marcada|seta|redemoinho/.test(c.ariaLabel)).length");
const haviam = await prontas();
await tocar("#dica"); await ate(() => js("document.getElementById('dica').textContent.trim()==='Por quê?'"), "a dica dizer onde olhar");
await tocarAte("#dica", explica, "a dica explicar o porquê");
await espera(500); foto("6-dica");
voltar(); await ate(async () => !(await explica()) && (await tela()) === "jogo", "Voltar fechar a explicação sem sair do nível");
await js("document.getElementById('dica').click()"); await js("document.getElementById('dica').click()");
await tocarAte("#preencher", async () => (await prontas()) > haviam, "a dica preencher a casa");
passo("dica que explica");
await js("document.querySelector('#jogo [data-regras]').click()"); await ate(async () => (await janela()) === "regras", "abrir as regras");

voltar(); await ate(async () => (await janela()) === "", "Voltar fechar a janela");
voltar(); await ate(async () => (await tela()) === "niveis", "Voltar ir para os níveis");
await espera(400); foto("7-niveis");
// lista completa de um capítulo: abre o enigma 1000, resolve e volta para o mesmo bloco
await tocarAte("#lista .todos", async () => (await tela()) === "enigmas", "abrir a lista completa");
await js("(()=>{const s=document.getElementById('bloco');s.value=s.options.length-1;s.dispatchEvent(new Event('change'))})()");
await ate(() => js("[...document.querySelectorAll('#grade .nivel')].pop().textContent === '1000'"), "o último bloco aparecer");
await espera(400); foto("8-enigmas");
await js("[...document.querySelectorAll('#grade .nivel')].pop().click()");
await espera(600);
if ((await tela()) === "aula") await js("document.getElementById('aula-pular').click()");
await ate(async () => (await tela()) === "jogo" && (await js("document.getElementById('titulo').textContent")).endsWith(" 1000"), "abrir o enigma 1000");
const { n: lado, casas: letras } = ENIGMAS[0], ultimo = ler(lado, letras.slice(-lado * lado));
for (const [j, x] of ultimo.solucao.entries()) if (!ultimo.dadas.includes(j) && !(appId.endsWith("cobertura") && x === 0)) await jogar([j, x]);
await ate(async () => (await janela()) === "fim", "o enigma 1000 ser resolvido", 8);
assert.equal((await guardado()).feitos.n1999, 1);
foto("9-enigma-1000");
voltar(); await ate(async () => (await janela()) === "", "Voltar fechar o aviso de fim");
voltar(); await ate(async () => (await tela()) === "enigmas" && (await js("document.getElementById('bloco').value")) === "19", "Voltar para o bloco de onde saiu");
voltar(); await ate(async () => (await tela()) === "niveis", "Voltar para os níveis");
passo("lista completa e enigma 1000");
voltar(); await ate(async () => (await tela()) === "inicio", "Voltar ir para o início");
voltar(); await ate(emSegundoPlano, "Voltar sair do app");
passo("botão Voltar em todas as telas");

const log = sh("logcat -d -v brief *:E");
assert.ok(!log.includes("FATAL EXCEPTION"), "o app fechou sozinho:\n" + log.slice(0, 2000));
assert.deepEqual(erros, [], "erros na página");
passo("nenhum erro no aplicativo nem na página");
ws.close();
