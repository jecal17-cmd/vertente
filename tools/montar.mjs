// Junta tudo num único dist/index.html, que abre com dois cliques e funciona sem internet.
// node tools/montar.mjs          monta uma vez
// node tools/montar.mjs --ver    monta, serve em http://localhost:8000 e remonta a cada mudança
// node tools/montar.mjs --app    monta www/index.html, que o Capacitor leva para o app Android
import { build, context } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { TEXTOS } from "../src/textos.js";

const APP = process.argv.includes("--app"), SAIDA = APP ? "www" : "dist";
const opcoes = {
  entryPoints: { app: APP ? "src/android.js" : "src/jogo.js", estilo: "src/tudo.css" },
  bundle: true, write: false, outdir: "dist", charset: "utf8", format: "iife", target: "chrome80",
  loader: { ".webp": "dataurl", ".jpg": "dataurl", ".png": "dataurl", ".woff2": "dataurl", ".ogg": "dataurl", ".mp3": "dataurl" },
};

async function gravar(saida) {
  const js = saida.outputFiles.find((f) => f.path.endsWith("app.js")).text;
  const css = saida.outputFiles.find((f) => f.path.endsWith("estilo.css")).text;
  const icone = "data:image/png;base64," + (await readFile("assets/icone-192.png")).toString("base64");
  const passaro = "data:image/webp;base64," + (await readFile("assets/bentevi/assinatura.webp")).toString("base64");
  const { name, version: VERSAO } = JSON.parse(await readFile("package.json", "utf8"));
  const PRIVACIDADE = `https://github.com/jecal17-cmd/${name}/blob/main/PRIVACIDADE.md`;
  let html = await readFile("index.html", "utf8");
  const trocas = { ...TEXTOS, ICONE: icone, PASSARO: passaro, VERSAO, PRIVACIDADE, REGRAS: TEXTOS.REGRAS.map((r) => `<li>${r}</li>`).join("") };
  html = html.replace(/\{\{(\w+)\}\}/g, (_, k) => trocas[k]);
  html = html.replace('<link rel="stylesheet" href="app.css">', () => `<style>\n${css}</style>`);
  html = html.replace('<script src="app.js"></script>', () => `<script>\n${js.replaceAll("</script", "<\\/script")}</script>`);
  await mkdir(SAIDA, { recursive: true });
  await writeFile(SAIDA + "/index.html", html);
  console.log(SAIDA + "/index.html", Math.round(html.length / 1024) + " KB");
}

if (process.argv.includes("--ver")) {
  const ctx = await context({ ...opcoes, plugins: [{ name: "gravar", setup: (b) => b.onEnd((r) => { if (!r.errors.length) return gravar(r); }) }] });
  await ctx.watch();
  createServer(async (_, r) => { r.setHeader("content-type", "text/html; charset=utf-8"); r.end(await readFile("dist/index.html")); })
    .listen(8000, () => console.log("Abra http://localhost:8000"));
} else await gravar(await build(opcoes));
