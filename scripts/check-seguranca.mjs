#!/usr/bin/env node
// Trava de seguranca do Familia em Foco: roda no build da Vercel antes de
// publicar. Se voltar PIN padrao, senha/PIN em texto puro, RLS aberta,
// payload Pix ou chave embutida, o build FALHA e nada sobe.
// Rodar local: node scripts/check-seguranca.mjs
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = (p) => fs.readFileSync(path.join(raiz, p), 'utf8');
let falhas = 0;
const regra = (nome, ok) => { if (!ok) falhas++; console.log(`${ok ? 'OK  ' : 'FALHOU'} ${nome}`); };

const app = ler('app.html');
const readme = ler('README.md');
const sql = (ler('supabase/COPIAR_NO_SUPABASE.sql') + '\n' + ler('supabase/schema.sql')).replace(/--.*$/gm, '');

regra('RLS family_sync sem permissao aberta (USING true)', !/USING\s*\(\s*true\s*\)/i.test(sql));
regra('RLS family_sync amarrada ao e-mail do JWT', /auth\.jwt\(\)\s*->>\s*'email'/.test(sql));
regra('README sem PIN padrao publicado', !/PIN[^<\n]{0,40}1234/.test(readme));
regra('app sem PIN padrao', !/PIN[^<\n]{0,40}1234/.test(app));
regra('senha de conta nunca gravada em texto puro', !/\.password\s*=(?!=)/.test(app) && !/password:\s*password\b/.test(app));
regra('PIN nunca gravado em texto puro', !/state\.adminPin\s*=(?!=)/.test(app));
regra('hash PBKDF2 presente (senha e PIN)', app.includes('pbkdf2-sha256') && app.includes('ffHashSecret'));
regra('sem payload Pix no HTML publicado', !/000201|br\.gov\.bcb\.pix/i.test(app));
regra('sem chave Supabase/JWT embutida no app', !/eyJ[A-Za-z0-9_-]{30,}/.test(app));
regra('sem imagem base64 gigante inline', !/data:image\/png;base64,[A-Za-z0-9+/=]{500,}/.test(app));
regra('backup nao exporta hash do PIN', app.includes("'adminPinHash'"));

console.log(falhas ? `\n${falhas} trava(s) de seguranca violada(s)` : '\nSeguranca OK');
process.exit(falhas ? 1 : 0);
