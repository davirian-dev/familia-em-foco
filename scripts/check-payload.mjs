#!/usr/bin/env node
// Orcamento de payload do Familia em Foco (lote 3 performance, 23/12/2026).
// O app ja foi HTML de 3,2MB ao vivo (BLA) + 407KB de runtime do Tailwind
// gerando CSS no celular fraco. Este check trava a regressao: se estourar o
// teto, sai com erro e diz o que estourou. Rodar: node scripts/check-payload.mjs
// Com --live confere tambem producao (tamanho comprimido + cache headers).
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KB = 1024;
let falhas = 0;
const check = (nome, valor, teto, unidade = 'KB') => {
  const ok = valor <= teto;
  if (!ok) falhas++;
  console.log(`${ok ? 'OK  ' : 'ESTOUROU'} ${nome}: ${valor.toFixed(1)}${unidade} (teto ${teto}${unidade})`);
};
const regra = (nome, ok, detalhe = '') => {
  if (!ok) falhas++;
  console.log(`${ok ? 'OK  ' : 'FALHOU'} ${nome}${detalhe ? ' — ' + detalhe : ''}`);
};

const app = fs.readFileSync(path.join(raiz, 'app.html'), 'utf8');
const head = app.slice(0, app.indexOf('</head>'));
check('app.html fonte', Buffer.byteLength(app) / KB, 780);
check('head do app (antes do body/skeleton)', Buffer.byteLength(head) / KB, 14);
regra('zero <script> no head', !/<script/.test(head));
regra('sem runtime do Tailwind', !app.includes('tailwindcss.min.js') && !fs.existsSync(path.join(raiz, 'public/vendor/tailwindcss.min.js')));
regra('CSS compilado linkado e versionado', /\/vendor\/app-tailwind\.css\?v=[0-9a-f]{8}/.test(app));
const cssPath = path.join(raiz, 'public/vendor/app-tailwind.css');
check('app-tailwind.css compilado', fs.existsSync(cssPath) ? fs.statSync(cssPath).size / KB : 9999, 90);
regra('GSAP fora do caminho critico (so idle)', !/<script[^>]+gsap/.test(app));
const vendor = fs.readdirSync(path.join(raiz, 'public/vendor'))
  .reduce((s, f) => s + fs.statSync(path.join(raiz, 'public/vendor', f)).size, 0);
check('public/vendor total', vendor / KB, 160);
check('index.html (landing) fonte', fs.statSync(path.join(raiz, 'index.html')).size / KB, 30);
regra('skeleton no head + div no body', head.includes('ff-skeleton-css') && app.includes('id="ff-skeleton"'));

if (process.argv.includes('--live')) {
  const base = 'https://familia.davirian.live';
  // https.get sem descomprimir: conta byte de fio (fetch descomprime e mente o tamanho)
  const { get } = await import('node:https');
  const pegar = (p) => new Promise((resolve, reject) => {
    get(base + p, { headers: { 'accept-encoding': 'br,gzip' } }, (r) => {
      let bytes = 0;
      r.on('data', (c) => { bytes += c.length; });
      r.on('end', () => resolve({ status: r.statusCode, bytes, cache: r.headers['cache-control'] || '', enc: r.headers['content-encoding'] || '' }));
    }).on('error', reject);
  });
  const appLive = await pegar('/app');
  console.log(`live /app ${appLive.status} enc=${appLive.enc} cache=${appLive.cache}`);
  check('live /app comprimido', appLive.bytes / KB, 520);
  const cssLive = await pegar('/vendor/app-tailwind.css');
  console.log(`live css ${cssLive.status} enc=${cssLive.enc} cache=${cssLive.cache}`);
  check('live app-tailwind.css comprimido', cssLive.bytes / KB, 20);
  regra('live /vendor cache immutable', /immutable/.test(cssLive.cache), cssLive.cache);
  const sw = await pegar('/sw.js');
  regra('live sw.js revalida sempre', /must-revalidate|max-age=0/.test(sw.cache), sw.cache);
}

console.log(falhas ? `\n${falhas} estouro(s) de orcamento` : '\nOrcamento OK');
process.exit(falhas ? 1 : 0);
