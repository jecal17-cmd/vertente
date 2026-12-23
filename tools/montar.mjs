// Junta tudo num único dist/index.html, que abre com dois cliques e funciona sem internet.
// node tools/montar.mjs          monta uma vez
// node tools/montar.mjs --ver    monta, serve em http://localhost:8000 e remonta a cada mudança
import { build, context } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { TEXTOS } from "../src/textos.js";

const opcoes = {
  entryPoints: { app: "src/jogo.js", estilo: "src/tudo.css" },
  bundle: true, write: false, outdir: "dist", charset: "utf8", format: "iife", target: "es2022",
  loader: { ".webp": "dataurl", ".jpg": "dataurl", ".png": "dataurl", ".woff2": "dataurl" },
};

async function gravar(saida) {
  const js = saida.outputFiles.find((f) => f.path.endsWith("app.js")).text;
  const css = saida.outputFiles.find((f) => f.path.endsWith("estilo.css")).text;
  const icone = "data:image/png;base64," + (await readFile("assets/icone-192.png")).toString("base64");
  let html = await readFile("index.html", "utf8");
  const trocas = { ...TEXTOS, ICONE: icone, REGRAS: TEXTOS.REGRAS.map((r) => `<li>${r}</li>`).join("") };
  html = html.replace(/\{\{(\w+)\}\}/g, (_, k) => trocas[k]);
  html = html.replace('<link rel="stylesheet" href="app.css">', () => `<style>\n${css}</style>`);
  html = html.replace('<script src="app.js"></script>', () => `<script>\n${js.replaceAll("</script", "<\\/script")}</script>`);
  await mkdir("dist", { recursive: true });
  await writeFile("dist/index.html", html);
  console.log("dist/index.html", Math.round(html.length / 1024) + " KB");
}

if (process.argv.includes("--ver")) {
  const ctx = await context({ ...opcoes, plugins: [{ name: "gravar", setup: (b) => b.onEnd((r) => { if (!r.errors.length) return gravar(r); }) }] });
  await ctx.watch();
  createServer(async (_, r) => { r.setHeader("content-type", "text/html; charset=utf-8"); r.end(await readFile("dist/index.html")); })
    .listen(8000, () => console.log("Abra http://localhost:8000"));
} else await gravar(await build(opcoes));
