#!/usr/bin/env node
// Gera o CSS do app compilado (substitui o runtime do Tailwind no celular:
// 407KB de JS gerando estilo no aparelho -> ~76KB de CSS, ~12KB comprimido).
// Roda no buildCommand da Vercel ANTES do vite build; se falhar, o build falha
// (nunca sobe app sem estilo em silencio). Tambem versiona o ?v= pelo hash do
// CSS no app.html, pra o cache immutable de /vendor nunca servir CSS velho.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'public/vendor/app-tailwind.css');
const bin = path.join(raiz, 'node_modules/.bin/tailwindcss');
if (!fs.existsSync(bin)) { console.error('[gerar-css] tailwindcss nao instalado (node_modules ausente)'); process.exit(1); }

const r = spawnSync(bin, ['-c', 'tailwind.app.config.cjs', '-i', 'scripts/app-tailwind.input.css', '-o', 'public/vendor/app-tailwind.css', '--minify'],
  { cwd: raiz, stdio: 'inherit', timeout: 5 * 60 * 1000 });
if (r.status !== 0) { console.error('[gerar-css] falhou, build abortado'); process.exit(r.status ?? 1); }

const css = fs.readFileSync(saida);
if (css.length < 10000) { console.error('[gerar-css] CSS suspeito de vazio:', css.length); process.exit(1); }
const hash = crypto.createHash('sha256').update(css).digest('hex').slice(0, 8);
const appPath = path.join(raiz, 'app.html');
const app = fs.readFileSync(appPath, 'utf8');
const novo = app.replace(/\/vendor\/app-tailwind\.css\?v=[^"']+/, `/vendor/app-tailwind.css?v=${hash}`);
if (novo === app && !app.includes(`app-tailwind.css?v=${hash}`)) {
  console.error('[gerar-css] link do CSS nao achado no app.html'); process.exit(1);
}
if (novo !== app) fs.writeFileSync(appPath, novo);
console.log(`[gerar-css] app-tailwind.css ${css.length} bytes, v=${hash}`);
