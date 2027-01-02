// Testes minimos do Familia em Foco (lote 24/12/2026).
// Sem dependencia nova: runner nativo do Node (`npm test`).
// O app e um HTML unico; em vez de refatorar, extraimos os trechos reais
// de app.html e rodamos num contexto com stubs minimos de navegador.
// Se um trecho mudar de lugar/nome, o teste falha alto (nao passa em silencio).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = (p) => fs.readFileSync(path.join(raiz, p), 'utf8');
const app = ler('app.html');

function trecho(inicio, fim) {
  const i = app.indexOf(inicio);
  assert.notEqual(i, -1, `trecho nao achado em app.html: ${inicio}`);
  const j = app.indexOf(fim, i);
  assert.notEqual(j, -1, `fim do trecho nao achado: ${fim}`);
  return app.slice(i, j);
}

/* ---------- (a) hash/verificacao de PIN e senha ---------- */
function carregarHash() {
  const codigo = trecho('function ffHex(', '// Migra o que ja estava salvo');
  const ctx = { window: {}, crypto: globalThis.crypto, TextEncoder, console };
  ctx.window = ctx; // ffHashSecret usa window.crypto
  vm.createContext(ctx);
  vm.runInContext(codigo + '\nthis.__hash = ffHashSecret; this.__verify = ffVerifySecret;', ctx);
  return ctx;
}

test('hash: PIN/senha certos passam, errados falham, guardado nao e texto puro', async () => {
  const { __hash, __verify } = carregarHash();
  const guardado = await __hash('4821');
  assert.equal(guardado.algo, 'pbkdf2-sha256');
  assert.notEqual(guardado.hash, '4821');
  assert.ok(!JSON.stringify(guardado).includes('"4821"'));
  assert.equal(await __verify('4821', guardado), true);
  assert.equal(await __verify('0000', guardado), false);
  assert.equal(await __verify('', guardado), false);
  const outro = await __hash('4821');
  assert.notEqual(outro.salt, guardado.salt, 'salt muda a cada hash');
  assert.notEqual(outro.hash, guardado.hash);
});

/* ---------- (b)+(c) backup ida-e-volta, import invalido, escape ---------- */
function carregarBackup(estadoInicial) {
  // Bloco real: esc/cleanStr/sanitize + pausa + backup seguro (export/import).
  const codigo = trecho('function esc(s){', '/* ---- Compartilhar compras');
  const toasts = [];
  let blobExportado = null;
  const ctx = {
    console, Blob, JSON, Date, Object, Array, String, Number, Boolean, RegExp, Error,
    setTimeout, clearTimeout,
    state: estadoInicial,
    document: {
      readyState: 'loading',
      addEventListener() {},
      getElementById() { return null; },
      createElement() { return { click() {}, remove() {}, setAttribute() {} }; },
      body: { appendChild() {} },
    },
    localStorage: { _d: {}, setItem(k, v) { this._d[k] = v; }, getItem(k) { return this._d[k] ?? null; } },
    MutationObserver: class { observe() {} },
    FileReader: class {
      readAsText(file) { this.result = file._texto; this.onload(); }
    },
    URL: {
      createObjectURL(blob) { blobExportado = blob; return 'blob:teste'; },
      revokeObjectURL() {},
    },
    showToast(msg) { toasts.push(msg); },
    appAlert(msg) { toasts.push(msg); },
    saveState() { ctx._salvou = (ctx._salvou || 0) + 1; },
    renderAll() {},
    closeAccountManagerModal() {},
    closeGoogleAccountModal() {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(codigo, ctx);
  return { ctx, toasts, blob: () => blobExportado };
}

const estadoBase = () => ({
  familyName: 'Família Teste <script>alert(1)</script>',
  members: [{ id: 'm1', name: 'Ana' }, { id: 'm2', name: 'Beto' }],
  goals: [{ id: 'g1', title: 'Ler juntos' }],
  habits: [], studies: [],
  adminPinHash: { algo: 'pbkdf2-sha256', salt: 'aa', hash: 'bb' },
  pinVersion: 3, plan: 'x', isProActive: true,
  googleAuth: { isLoggedIn: true, email: 'a@b.c' },
  currentAccountEmail: 'a@b.c',
});

test('escape: texto do usuario nao entra cru na tela', () => {
  const { ctx } = carregarBackup(estadoBase());
  assert.equal(ctx.window.escapeHtml('<script>alert("x")</script>'),
    '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.equal(ctx.window.escapeHtml("a & b 'c'"), 'a &amp; b &#39;c&#39;');
  assert.equal(ctx.window.escapeHtml(null), '');
});

test('backup: export nao vaza PIN/plano/conta e import restaura ida-e-volta', async () => {
  const { ctx, blob } = carregarBackup(estadoBase());
  ctx.window.exportBackupJson();
  const texto = await blob().text();
  const exportado = JSON.parse(texto);
  for (const k of ['adminPin', 'adminPinHash', 'pinVersion', 'plan', 'isProActive', 'googleAuth', 'currentAccountEmail']) {
    assert.equal(k in exportado, false, `backup vazou ${k}`);
  }
  assert.equal(exportado.__familiaBackup.app, 'familia-em-foco');
  assert.equal(exportado.members.length, 2);

  // Aparelho novo: estado vazio com PIN proprio; importar mantem o PIN local.
  const novo = carregarBackup({ familyName: '', members: [], adminPinHash: { algo: 'pbkdf2-sha256', salt: 'cc', hash: 'dd' }, pinVersion: 3 });
  novo.ctx.window.importBackupJson({ target: { files: [{ size: texto.length, _texto: texto }], value: 'x' } });
  novo.ctx.window.confirmImportBackup();
  assert.equal(novo.ctx.state.members.length, 2);
  assert.equal(novo.ctx.state.goals[0].title, 'Ler juntos');
  assert.equal(novo.ctx.state.adminPinHash.hash, 'dd', 'PIN do aparelho nao e sobrescrito pelo backup');
  assert.ok(!novo.ctx.state.familyName.includes('<script>'), 'nome importado vem sanitizado');
});

test('backup: import invalido/vazio nao apaga o estado', () => {
  for (const lixo of ['', '   ', '{quebrado', '{}', '[]', '"texto"', '{"members":"nao-array"}', '{"outraCoisa":[1]}']) {
    const { ctx, toasts } = carregarBackup(estadoBase());
    const antes = JSON.stringify(ctx.state);
    ctx.window.importBackupJson({ target: { files: [{ size: lixo.length, _texto: lixo }], value: 'x' } });
    ctx.window.confirmImportBackup(); // sem pendente valido, nao pode mexer
    assert.equal(JSON.stringify(ctx.state), antes, `import de ${JSON.stringify(lixo)} alterou o estado`);
    assert.ok(toasts.some((t) => /inválido/.test(t)), `sem aviso de invalido para ${JSON.stringify(lixo)}`);
  }
});

/* ---------- (d) guarda de regressao: PIN padrao / RLS aberta / sync falso ---------- */
test('regressao: nenhum PIN padrao nem USING(true) no repo publicado', () => {
  const readme = ler('README.md');
  const sql = (ler('supabase/COPIAR_NO_SUPABASE.sql') + '\n' + ler('supabase/schema.sql'))
    .replace(/--.*$/gm, '');
  assert.ok(!/PIN[^<\n]{0,40}1234/.test(readme), 'README voltou a publicar PIN padrao');
  assert.ok(!/PIN[^<\n]{0,40}1234/.test(app), 'app voltou a ter PIN padrao');
  assert.ok(!/USING\s*\(\s*true\s*\)/i.test(sql), 'RLS aberta (USING true) voltou');
  assert.ok(/auth\.jwt\(\)\s*->>\s*'email'/.test(sql), 'RLS por e-mail do JWT sumiu');
});

test('regressao: textos nao prometem sincronizacao que nao existe', () => {
  for (const frase of [
    'Backup & Sincronização Ativa', 'Última sincronização', 'Salvo na Nuvem',
    'sincronização contínua', 'sincronização automática entre',
    'sincronizados com a nuvem', 'Tudo sincronizado', 'Nuvem integrada com banco Supabase',
  ]) {
    assert.ok(!app.includes(frase), `texto contraditorio voltou: ${frase}`);
  }
  assert.ok(app.includes('Nuvem pausada — backup manual'));
});

/* ---------- (e) teto de peso do /app ---------- */
test('peso: app.html e vendor dentro do teto', () => {
  const KB = 1024;
  const appKB = Buffer.byteLength(app) / KB;
  assert.ok(appKB <= 780, `app.html ${appKB.toFixed(1)}KB estourou o teto de 780KB`);
  const vendor = fs.readdirSync(path.join(raiz, 'public/vendor'))
    .reduce((s, f) => s + fs.statSync(path.join(raiz, 'public/vendor', f)).size, 0) / KB;
  assert.ok(vendor <= 160, `public/vendor ${vendor.toFixed(1)}KB estourou o teto de 160KB`);
  // Duplicados pesados fora do deploy: PNG identico ao webp e video sem referencia.
  for (const dup of ['public/capa_aplicativo.png', 'public/og-image.png', 'public/videos/familia_em_foco_momentos.mp4']) {
    assert.ok(!fs.existsSync(path.join(raiz, dup)), `${dup} voltou pro deploy (duplicado/sem uso)`);
  }
});


/* ---------- matriz 24/12: banner mobile + headers ---------- */
test('regressao: banner de instalacao nao vaza botao no celular e headers de seguranca existem', () => {
  assert.ok(app.includes('min-w-0 flex-1'), 'coluna do banner sem flex-1 (texto empurra o botao)');
  assert.ok(/Instalar App<\/span>/.test(app) && app.includes('shrink-0 whitespace-nowrap'),
    'botao do banner sem whitespace-nowrap (texto quebra/vaza)');
  const vercel = JSON.parse(ler('vercel.json'));
  const geral = vercel.headers.find((h) => h.source === '/(.*)');
  assert.ok(geral, 'vercel.json sem headers gerais de seguranca');
  const chaves = Object.fromEntries(geral.headers.map((h) => [h.key, h.value]));
  assert.equal(chaves['X-Content-Type-Options'], 'nosniff');
  assert.equal(chaves['X-Frame-Options'], 'SAMEORIGIN');
  assert.ok(chaves['Referrer-Policy'], 'sem Referrer-Policy');
  assert.ok(chaves['Permissions-Policy']?.includes('camera='), 'sem Permissions-Policy');
  assert.ok(chaves['Content-Security-Policy-Report-Only']?.includes("object-src 'none'"),
    'CSP report-only sumiu (enforce so depois de console limpo)');
});

/* ---------- placeholder: sem nomes/rotina reais no /app publico ---------- */
test('regressao: app publico usa placeholders, sem nomes de menores/familia nem seed pessoal', () => {
  const nomes = ['Ben' + 'jamin', 'Ir' + 'is', 'Th' + 'eo', 'Mar' + 'ina', 'Sa' + 'ul', 'Ju' + 'an', 'Guil' + 'herme'];
  for (const nome of nomes) {
    assert.ok(!new RegExp(`\\b${nome}\\b`, 'i').test(app), `nome real voltou ao app.html: ${nome}`);
  }
  for (const trecho of ['memberId: \'da' + 'vi\'', 'Carregar meus projetos atuais', 'Estudar ADS + inglês', 'kcal:3000']) {
    assert.ok(!app.includes(trecho), `seed/rotina pessoal voltou: ${trecho}`);
  }
  assert.ok(app.includes('Diário do Bebê'));
  assert.ok(app.includes('Carregar exemplos de projetos'));
});

/* ---------- bugs S23+ 24/12: cartao Instalar + rotulo generico ---------- */
test('regressao S23: cartao Instalar nao encolhe botao nem sobrepoe o X', () => {
  assert.ok(app.includes('#deviceBanner{flex-wrap:wrap'), 'banner sem flex-wrap (cartao nao quebra no celular)');
  assert.ok(app.includes('.device-banner-main{flex:1 1 220px;min-width:0}'), 'coluna de texto sem min-width:0');
  assert.ok(/\.device-banner-cta\{[^}]*min-height:44px/.test(app), 'CTA do banner sem alvo >=44px');
  assert.ok(/\.device-banner-close\{[^}]*width:44px;height:44px/.test(app), 'X do banner sem alvo 44x44');
  assert.ok(app.includes('@media(max-width:560px)') && app.includes('.device-banner-side{flex:1 1 100%'),
    'celular: acoes nao descem pra segunda linha');
  assert.ok(app.includes('class="device-banner-cta px-3.5'), 'botao Instalar sem classe propria');
});

test('regressao S23: rotulo do diario generico e dist fora do git', () => {
  assert.ok(app.includes('Diário do Bebê'), 'rotulo generico sumiu do app');
  assert.ok(!/Diário do Theo/.test(app), 'nome real voltou pro rotulo do app');
  assert.ok(ler('.gitignore').includes('\ndist/'), 'dist/ fora do .gitignore (build velho com nomes reais volta)');
  // .gitignore nao destrackeia: dist ja commitado continua no git e suja a
  // worktree a cada build. Guarda real: nenhum arquivo de dist trackeado.
  if (fs.existsSync(path.join(raiz, '.git'))) {
    const trackeados = execFileSync('git', ['ls-files', 'dist'], { cwd: raiz, encoding: 'utf8' }).trim();
    assert.equal(trackeados, '', `dist trackeado no git (build velho volta): ${trackeados.split('\n').length} arquivo(s)`);
  }
});

/* ---------- equilibrio 24/12: virada de dia + teto diario de XP ---------- */
test('equilibrio: seed renova na virada, teto 30/atributo e 90/dia, manual intacta', () => {
  const codigo = trecho('function today(){var d=new Date();', 'function level(xp)')
    + trecho('function addXp(attr,n)', 'function fmtWhen');
  const ctx = {
    console, Date, Math, String, Object,
    ATTRS: { forca: 1, inteligencia: 1, fe: 1, familia: 1, dinheiro: 1, disciplina: 1 },
    S: {
      xp: { forca: 0, inteligencia: 0, fe: 0, familia: 0, dinheiro: 0, disciplina: 0 },
      tasks: [
        // seed antiga (sem flag) feita ontem: adota e renova, XP fica
        { id: 'seed1', title: '💪 Movimento do dia', attr: 'forca', done: true, xpGiven: true },
        // manual feita: nunca tocada pela virada
        { id: 'man1', title: 'Comprar presente', attr: 'familia', done: true, xpGiven: true },
      ],
    },
    save() {}, render() {},
  };
  vm.createContext(ctx);
  vm.runInContext(codigo + '\nthis.__roll = rolloverDay; this.__add = addXp; this.__today = today;', ctx);
  assert.equal(ctx.__roll(), true, 'virada nao detectou seed antiga');
  const seed = ctx.S.tasks.find((t) => t.id === 'seed1');
  assert.equal(seed.recurring, true);
  assert.equal(seed.done, false, 'seed nao voltou desmarcada no dia novo');
  assert.equal(seed.xpGiven, false, 'seed nao pode pontuar de novo');
  assert.equal(seed.seedDate, ctx.__today());
  const manual = ctx.S.tasks.find((t) => t.id === 'man1');
  assert.equal(manual.done, true, 'virada mexeu em tarefa manual');
  assert.equal(ctx.__roll(), false, 'segunda chamada no mesmo dia nao muda nada');
  // Farm de Fe: 160 registros num dia = 30 XP (era 1600, nv5 numa tarde)
  let ganho = 0;
  for (let i = 0; i < 160; i++) ganho += ctx.__add('fe', 10);
  assert.equal(ganho, 30, `farm Fe rendeu ${ganho}, teto e 30/dia`);
  // Teto total: mesmo espalhando atributos, para em 90/dia
  for (const attr of ['forca', 'inteligencia', 'familia', 'dinheiro', 'disciplina']) {
    for (let i = 0; i < 10; i++) ctx.__add(attr, 10);
  }
  const total = Object.values(ctx.S.xp).reduce((a, b) => a + b, 0);
  assert.equal(total, 90, `total do dia ${total}, teto e 90`);
  assert.ok(app.includes('if (t && !t.verified)'), 'verifyTask sem guarda de clique duplo');
});

/* ---------- som de toque v2.8.6 ---------- */
test('som de toque: toggle header, chave fora do save, sem PIN/campos', () => {
  assert.ok(app.includes('id="btnSomToque"'), 'toggle som sumiu do header');
  assert.ok(app.includes("localStorage.getItem('familiaSomToque')"), 'chave propria sumiu');
  assert.ok(app.includes("closest('#adminPinModal')"), 'exclusao PIN sumiu');
  assert.ok(app.includes("closest('input, textarea, select"), 'exclusao campos sumiu');
  assert.ok(app.includes('data-sem-som'), 'toggle sem data-sem-som (som duplicado)');
  assert.ok(app.includes('660'), 'frequencia suave sumiu');
  assert.ok(app.includes('Versão 2.8.6') || app.includes('v2.8.6'), 'versao nao subiu');
  // logica pura: padrao ligado, off persiste
  const codigo = trecho('function somToqueLigado()', 'function atualizarBtnSomToque()');
  const store = {};
  const ctx = { localStorage: { getItem: (k) => store[k] ?? null } };
  vm.createContext(ctx);
  vm.runInContext(codigo + '\nthis.__ligado = somToqueLigado;', ctx);
  assert.equal(ctx.__ligado(), true, 'padrao devia ser ligado');
  store.familiaSomToque = 'off';
  assert.equal(ctx.__ligado(), false, 'off nao respeitado');
});

/* ---------- habitos estilo Loop + ciclo (v2.9.0) ---------- */
function carregarHabitosCiclo() {
  const codigo = trecho('/*HABITOS_LOOP_PURE_START*/', '/*HABITOS_LOOP_PURE_END*/');
  const ctx = { console, Date, Math, String, Object, Array, Number, JSON };
  vm.createContext(ctx);
  vm.runInContext(codigo + '\nthis.__H = FamiliaHabitos;', ctx);
  return ctx.__H;
}

test('habitos: agenda diaria/semanal/mensal sabe o dia devido', () => {
  const H = carregarHabitosCiclo();
  // 2026-12-26 e sabado; 2026-12-28 segunda
  assert.equal(H.dueOn({ kind: 'daily' }, '2026-12-26'), true);
  assert.equal(H.dueOn({ kind: 'weekdays', days: [1, 3, 5] }, '2026-12-28'), true);
  assert.equal(H.dueOn({ kind: 'weekdays', days: [1, 3, 5] }, '2026-12-26'), false);
  assert.equal(H.dueOn({ kind: 'monthlyDays', monthDays: [1, 15] }, '2027-01-15'), true);
  assert.equal(H.dueOn({ kind: 'monthlyDays', monthDays: [1, 15] }, '2027-01-16'), false);
  // Nx/semana: devido enquanto nao bateu a meta da semana (seg-dom)
  const h3 = { schedule: { kind: 'weeklyCount', count: 3 }, history: { '2026-12-21': 1, '2026-12-23': 1 } };
  assert.equal(H.dueHabit(h3, '2026-12-26'), true, '2/3 na semana ainda deve');
  h3.history['2026-12-25'] = 1;
  assert.equal(H.dueHabit(h3, '2026-12-26'), false, '3/3 na semana nao deve mais');
  // mensal Nx: meta do mes
  const hm = { schedule: { kind: 'monthlyCount', count: 2 }, history: { '2026-12-02': 1 } };
  assert.equal(H.dueHabit(hm, '2026-12-26'), true);
  hm.history['2026-12-20'] = 1;
  assert.equal(H.dueHabit(hm, '2026-12-26'), false);
  assert.equal(H.dueHabit({ schedule: { kind: 'daily' }, archived: true, history: {} }, '2026-12-26'), false, 'arquivado nao deve');
});

test('habitos: forca sobe com repeticao e nao zera por uma falta', () => {
  const H = carregarHabitosCiclo();
  const hist = {};
  for (let d = 1; d <= 20; d++) hist['2026-12-' + String(d).padStart(2, '0')] = 1;
  const forte = H.strength({ schedule: { kind: 'daily' }, history: hist, createdAt: '2026-12-01' }, '2026-12-20');
  assert.ok(forte >= 70, `20 dias seguidos devia ser forte, veio ${forte}`);
  const aposFalta = H.strength({ schedule: { kind: 'daily' }, history: hist, createdAt: '2026-12-01' }, '2026-12-22');
  assert.ok(aposFalta > 50, `uma falta zerou/derrubou demais: ${aposFalta}`);
  assert.ok(aposFalta < forte, 'falta devia enfraquecer um pouco');
  // dia fora da agenda nao pune
  const seg = { schedule: { kind: 'weekdays', days: [1] }, history: { '2026-12-21': 1 }, createdAt: '2026-12-21' };
  assert.equal(H.strength(seg, '2026-12-27'), H.strength(seg, '2026-12-21'), 'dia fora da agenda puniu');
});

test('habitos: mensuravel so completa na meta e migracao preserva legado', () => {
  const H = carregarHabitosCiclo();
  const agua = { measure: { unit: 'copos', target: 8 }, history: { '2026-12-26': 5 } };
  assert.equal(H.doneOn(agua, '2026-12-26'), false);
  agua.history['2026-12-26'] = 8;
  assert.equal(H.doneOn(agua, '2026-12-26'), true);
  const legado = H.migrate({ id: 'x', title: 'Ler', frequency: 'weekly_3x', streak: 4, completedToday: true }, '2026-12-26');
  assert.equal(legado.schedule.kind, 'weeklyCount');
  assert.equal(legado.schedule.count, 3);
  assert.equal(legado.history['2026-12-26'], 1, 'completedToday legado perdido');
  assert.equal(legado.archived, false);
  const legado2 = H.migrate({ id: 'y', title: 'Treino', frequency: 'weekdays', streak: 2 }, '2026-12-26');
  assert.deepEqual([...legado2.schedule.days], [1, 2, 3, 4, 5]);
});

test('ciclo: estimativa com virada de mes/ano e media do historico', () => {
  const H = carregarHabitosCiclo();
  const e = H.cycleEstimate({ starts: ['2026-12-10'], cycleLen: 28, periodLen: 5 });
  assert.equal(e.nextStart, '2027-01-07');
  assert.equal(e.ovulation, '2026-12-24', 'ovulacao ~14 dias antes da proxima');
  assert.equal(e.fertileStart, '2026-12-19');
  assert.equal(e.fertileEnd, '2026-12-25');
  assert.equal(e.periodEnd, '2027-01-11');
  // historico manda na media: ciclos de 30 e 32 -> media 31
  const e2 = H.cycleEstimate({ starts: ['2026-10-01', '2026-10-31', '2026-12-02'], cycleLen: 28, periodLen: 4 });
  assert.equal(e2.avgLen, 31);
  assert.equal(e2.nextStart, '2027-01-02');
  // irregular: variacao grande sinaliza incerteza
  const e3 = H.cycleEstimate({ starts: ['2026-09-01', '2026-09-25', '2026-11-05'], cycleLen: 28, periodLen: 5 });
  assert.equal(e3.irregular, true);
  assert.equal(H.cycleEstimate({ starts: [], cycleLen: 28, periodLen: 5 }), null);
});

test('ciclo/habitos: avisos honestos e dado local fora de compartilhamento', () => {
  assert.ok(/não é método contraceptivo/i.test(app), 'aviso contraceptivo sumiu');
  assert.ok(/não é diagnóstico/i.test(app), 'aviso diagnostico sumiu');
  assert.ok(app.includes('familia_ciclo_v1'), 'ciclo sem chave local propria');
  assert.ok(!/allowed\.ciclo|perms\[.ciclo.\]|'ciclo',/.test(app), 'ciclo entrou no compartilhamento');
  assert.ok(app.includes('v2.9.0'), 'versao nao subiu pra 2.9.0');
  assert.ok(app.includes('min-height:44px'), 'alvo 44px do bloco hoje sumiu');
});

/* ---------- correcao 26/12/2026 (grupo E) ---------- */
test('correcao E: aba Apoio Financeiro oculta, sem PRO, versao unica, CSP ativa', () => {
  // Ocultacao reversivel: conteudo segue no codigo, nav/tab fora da tela e
  // navigate('developer') cai no dashboard (ultima aba salva nao abre vazio).
  assert.ok(app.includes('#nav-developer,#tab-developer'), 'CSS que oculta aba Pix sumiu');
  assert.ok(app.includes("if (tabId === 'developer') tabId = 'dashboard'"), 'redirect da aba oculta sumiu');
  assert.ok(app.includes('id="tab-developer"'), 'conteudo da aba foi apagado (era so ocultar)');
  assert.ok(!app.includes('Família em Foco PRO'), 'relatorio ainda diz PRO');
  assert.ok(!app.includes('Versão 2.8.6'), 'badge de versao velho voltou');
  assert.ok(app.includes('Versão 2.9.0') && app.includes('Família em Foco v2.9.0'), 'versao visivel nao e 2.9.0');
  const home = ler('index.html');
  assert.ok(!home.includes('na memória, O APK'), 'typo FAQ voltou');
  assert.ok(home.includes('na memória. O APK'), 'FAQ corrigido sumiu');
  const vercel = JSON.parse(ler('vercel.json'));
  const hs = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));
  assert.equal(hs['Content-Security-Policy'], "object-src 'none'; base-uri 'self'; frame-ancestors 'self'");
  assert.equal(hs['Access-Control-Allow-Origin'], 'https://familia.davirian.live');
  assert.ok(hs['Content-Security-Policy-Report-Only'], 'report-only de monitoramento sumiu');
  const bla = ler('scripts/bla-beacon.mjs');
  assert.ok(bla.includes('dist/index.html,dist/privacidade.html,dist/termos.html'), 'BLA voltou pras paginas estaticas');
});

test('habitos: forca Nx/semana nao pune dia de descanso, pune meta perdida no fim do periodo', () => {
  const H = carregarHabitosCiclo();
  // 3x/semana cumprido seg/qua/sex (21/23/25 dez 2026): ter/qui/sab/dom sao descanso
  const ok = { schedule: { kind: 'weeklyCount', count: 3 }, createdAt: '2026-12-21',
    history: { '2026-12-21': 1, '2026-12-23': 1, '2026-12-25': 1 } };
  assert.equal(H.strength(ok, '2026-12-27'), 32, 'descanso puniu forca de habito Nx/semana');
  // 1/3 na semana: sem punicao enquanto a semana nao fecha; fecha e enfraquece uma vez
  const falhou = { schedule: { kind: 'weeklyCount', count: 3 }, createdAt: '2026-12-21',
    history: { '2026-12-21': 1 } };
  assert.equal(H.strength(falhou, '2026-12-27'), 12, 'puniu antes de a semana fechar');
  assert.ok(H.strength(falhou, '2026-12-28') < 12, 'meta semanal perdida nao enfraqueceu');
});

test('habitos: limite de 100 ativos, 9o abre formulario, arquivado nao conta', () => {
  const codigo = trecho('function openAdvancedHabitModal()', 'function closeAdvancedHabitModal()');
  const abrir = (habits) => {
    let abriu = false; let toast = '';
    const ctx = { state: { habits }, showToast: (m) => { toast = m; },
      document: { getElementById: () => ({ value: '', classList: { add: () => { abriu = true; } } }) } };
    vm.createContext(ctx);
    vm.runInContext(codigo + '\nopenAdvancedHabitModal()', ctx);
    return { abriu, toast };
  };
  const ativos = (n) => Array.from({ length: n }, (_, i) => ({ id: i }));
  assert.equal(abrir(ativos(8)).abriu, true, '9o habito bloqueado (limite velho de 8)');
  assert.equal(abrir(ativos(99)).abriu, true, '100o habito bloqueado');
  const cheio = abrir(ativos(100));
  assert.equal(cheio.abriu, false, '101o habito passou do limite');
  assert.ok(cheio.toast.includes('100'), 'sem aviso honesto no limite');
  assert.equal(abrir([...ativos(99), { id: 'x', archived: true }]).abriu, true, 'arquivado contou no limite');
});

test('pwa: botao Instalar some quando app ja instalado (standalone/appinstalled)', () => {
  const codigo = trecho('let deferredPwaPrompt', 'function dismissDeviceBanner()');
  const montar = (standalone) => {
    const els = {};
    const handlers = {};
    const store = new Map();
    const ctx = {
      console,
      navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile', standalone: false },
      document: {
        referrer: '',
        getElementById: (id) => (els[id] ||= {
          style: {}, innerText: '', innerHTML: '', className: '', src: '',
          classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
        }),
      },
      localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
      addEventListener: (ev, fn) => { (handlers[ev] ||= []).push(fn); },
      matchMedia: (q) => ({ matches: standalone && /standalone|minimal-ui|fullscreen/.test(q) }),
      innerWidth: 390,
      location: { href: 'https://familia.davirian.live/app' },
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(codigo, ctx);
    return { ctx, els, handlers, store };
  };
  // Dentro do app instalado (print do Davi 28/12): sem botao de instalar
  const dentro = montar(true);
  dentro.ctx.updateDeviceUI();
  assert.equal(dentro.els.headerDeviceBtn.style.display, 'none', 'botao Instalar visivel dentro do app instalado');
  assert.equal(dentro.els.heroDeviceBtn.style.display, 'none', 'hero Instalar visivel dentro do app instalado');
  // No navegador, sem instalar: botao aparece
  const navegador = montar(false);
  navegador.ctx.updateDeviceUI();
  assert.notEqual(navegador.els.headerDeviceBtn.style.display, 'none', 'botao Instalar sumiu no navegador');
  // Instalou agora (appinstalled): some na hora e fica marcado
  assert.ok(navegador.handlers.appinstalled?.length, 'sem listener appinstalled');
  navegador.handlers.appinstalled.forEach((fn) => fn());
  assert.equal(navegador.els.headerDeviceBtn.style.display, 'none', 'botao nao sumiu apos appinstalled');
  assert.equal(navegador.store.get('pwa_installed'), 'true', 'instalacao nao ficou marcada');
});

/* ---------- data local: depois das 21h em Salvador nao e amanha ---------- */
test('data local: hoje usa o dia do aparelho, nao o dia UTC', () => {
  const codigo = trecho('function localTodayISO(', 'function ffHex(');
  const ctx = { Date, String };
  vm.createContext(ctx);
  vm.runInContext(codigo + '\nthis.__hoje = localTodayISO;', ctx);
  // 23:30 no aparelho ainda e dia 1, mesmo que em UTC ja seja dia 2.
  assert.equal(ctx.__hoje(new Date(2027, 0, 1, 23, 30)), '2027-01-01');
  assert.equal(ctx.__hoje(new Date(2027, 11, 31, 0, 5)), '2027-12-31');
  // Nenhum campo de data do app principal volta a nascer em UTC.
  assert.ok(!app.includes("new Date().toISOString().split('T')[0]"),
    'data de hoje voltou a usar toISOString (UTC)');
  // Modulos (comida/agua/peso/pedometro/resumo) idem: so o DTSTAMP do .ics
  // pode seguir em UTC.
  assert.equal(app.split('toISOString().slice(0,10)').length - 1, 1,
    'algum hoje() voltou a usar toISOString (UTC)');
});
