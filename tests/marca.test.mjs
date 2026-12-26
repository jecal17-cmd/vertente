// Vinheta, assinatura, música e painel "Mais jogos". Igual nos três jogos.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const ler = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const existe = (f) => existsSync(new URL("../" + f, import.meta.url));
const html = ler("index.html"), base = ler("src/base.js"), jogos = ler("src/jogos.js"), id = JSON.parse(ler("package.json")).name;

test("a abertura tem a vinheta com as peças que o motor procura", () => {
  for (const s of ['id="vinheta"', "vn-palco", "vn-dentro", 'class="wm"', 'class="wsub">apps<', 'class="abrindo"']) assert.ok(html.includes(s), s);
  for (const n of ["galho", "pousado", "cantando", "corpo", "asacima", "asabaixo", "pouso", "assinatura"]) assert.ok(existe(`assets/bentevi/${n}.webp`), n);
});

test("todo jogo do painel tem imagem e texto, e o próprio jogo está na lista (para sair dela)", () => {
  const ids = [...jogos.matchAll(/\{ id: "([\w-]+)"/g)].map((m) => m[1]);
  assert.ok(ids.includes(id));
  assert.equal(new Set(ids).size, ids.length);
  for (const j of ids) assert.ok(existe(`assets/jogos/${j}.webp`), j);
  assert.equal([...jogos.matchAll(/texto: "[^"]{20,90}"/g)].length, ids.length, "texto de 20 a 90 letras em cada cartão");
});

test("a música existe, cabe no app e os volumes antigos são convertidos", () => {
  const { size } = statSync(new URL("../assets/musica.ogg", import.meta.url));
  assert.ok(size > 100e3 && size < 600e3, `${size} bytes`);
  assert.match(base, /dados\.vSom \?\?= dados\.som === false \? 0 : 1/);
});

test("toda tela com data-ir existe", () => {
  for (const [, t] of html.matchAll(/data-ir="([\w-]+)"/g)) assert.ok(html.includes(`<main id="${t}"`), t);
});
