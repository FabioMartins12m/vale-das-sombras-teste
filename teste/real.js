// Teste contra o Supabase DE VERDADE (o do js/config.js), com tablet e celular
// simulados no mesmo computador. Grava alguns eventos nas salas TESTECLAUDE1 e
// TESTECLAUDE2 (não mexe na SOMBRAS2026).
//
// Uso: node teste/real.js [endereço do site]
//   sem endereço, abre os arquivos desta pasta num servidor local.
const { chromium, devices } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const FOTOS = process.env.FOTOS || path.join(__dirname, 'fotos');
const SALA = 'TESTECLAUDE1', OUTRA = 'TESTECLAUDE2';

function servir() {
  const tipos = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript' };
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(RAIZ, p);
      if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    }).listen(0, () => res(s));
  });
}

let falhas = 0, oks = 0;
const conferir = (c, m) => { c ? oks++ : falhas++; console.log((c ? '  ok  ' : '  FALHOU  ') + m); };

(async () => {
  fs.mkdirSync(FOTOS, { recursive: true });
  let srv = null, site = process.argv[2];
  if (!site) { srv = await servir(); site = `http://localhost:${srv.address().port}/`; }
  console.log('site: ' + site);
  const browser = await chromium.launch();
  const erros = [];
  async function aparelho(opts) {
    const ctx = await browser.newContext(opts);
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push(e.message));
    p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
    await p.goto(site);
    return p;
  }
  async function entrar(p, jogador, sala) {
    await p.fill('#campoSala', sala);
    await p.check(`input[name=jogador][value="${jogador}"]`, { force: true });
    await p.click('#btnConectar');
    await p.waitForSelector('#telaJogo:not([hidden])', { timeout: 15000 });
  }

  const tablet = await aparelho({ viewport: { width: 1280, height: 800 } });
  const cel = await aparelho({ ...devices['Pixel 7'] });
  conferir((await cel.inputValue('#campoUrl')).startsWith('https://') && (await cel.inputValue('#campoChave')).startsWith('sb_publishable_'), 'URL e chave já vêm preenchidas');

  await entrar(tablet, 'Pai', SALA);
  await tablet.click('.visao button[data-visao=central]');
  await entrar(cel, 'Miguel', SALA);
  conferir((await tablet.textContent('#statusTopo')).includes('Conectado'), 'tablet conectado ao Supabase real');

  // presença (Realtime)
  await tablet.waitForFunction(() => [...document.querySelectorAll('#presenca li.on')].map(l => l.textContent).join() .includes('Miguel'), null, { timeout: 15000 }).catch(() => {});
  const pres = await tablet.$$eval('#presenca li.on', ls => ls.map(l => l.textContent));
  conferir(pres.some(t => t.startsWith('Pai')) && pres.some(t => t.startsWith('Miguel')), 'presença pelo Realtime: ' + (pres.join(', ') || 'ninguém'));

  // cenário: troca para um diferente do atual
  const atual = await tablet.getAttribute('#cena', 'data-cena');
  const alvo = atual === 'caverna' ? 'casa' : 'caverna';
  const nomeAlvo = alvo === 'caverna' ? 'Caverna dos Cristais' : 'Casa Abandonada';
  let t0 = Date.now();
  await cel.click(`.btn-cena[data-cena=${alvo}]`);
  await tablet.waitForFunction(n => document.getElementById('cenaNome').textContent === n, nomeAlvo, { timeout: 8000 });
  conferir(true, `tablet recebeu "${nomeAlvo}" em ${((Date.now() - t0) / 1000).toFixed(1)} s`);

  // dado
  const antes = await tablet.$$eval('#histCentral li', l => l.length);
  await cel.click('#btnRolar');
  await tablet.waitForFunction(n => document.querySelectorAll('#histCentral li').length > n && /Miguel rolou D20/.test(document.querySelector('#histCentral li').textContent), antes, { timeout: 8000 });
  const linha = await tablet.$eval('#histCentral li .h-txt', e => e.textContent);
  conferir(/^Miguel rolou D20: \d+ — .+\.$/.test(linha), 'histórico no tablet: "' + linha + '"');

  // mochila
  const qtd = () => cel.$eval('#invMeu li:nth-child(4) .inv-qtd', e => Number(e.textContent));
  const q0 = await qtd();
  await cel.click('#invMeu li:nth-child(4) button[aria-label="Pegar Pergaminho"]');
  await cel.waitForFunction(q => Number(document.querySelector('#invMeu li:nth-child(4) .inv-qtd').textContent) === q + 1, q0, { timeout: 8000 });
  await cel.reload();
  await cel.click('#btnConectar');
  await cel.waitForSelector('#telaJogo:not([hidden])', { timeout: 15000 });
  conferir((await qtd()) === q0 + 1, `pergaminho continua (${q0 + 1}) depois de atualizar a página`);
  await cel.click('#invMeu li:nth-child(4) button[aria-label="Largar Pergaminho"]');
  await cel.waitForFunction(q => Number(document.querySelector('#invMeu li:nth-child(4) .inv-qtd').textContent) === q, q0, { timeout: 8000 });
  conferir(true, 'largar também sincroniza');

  // outra sala
  const outro = await aparelho({ ...devices['iPhone 13'] });
  await entrar(outro, 'Vitória', OUTRA);
  conferir(!/Miguel/.test(await outro.textContent('#histJogador')), 'a outra sala não vê o histórico do Miguel');
  await outro.click('#btnRolar');
  await new Promise(r => setTimeout(r, 4000));
  conferir(!/Vitória/.test(await tablet.textContent('#histCentral')), 'o tablet não vê a rolagem da outra sala');
  const presT = await tablet.$$eval('#presenca li.on', ls => ls.map(l => l.textContent));
  conferir(!presT.some(t => t.startsWith('Vitória')), 'Vitória (outra sala) não aparece na presença do tablet');

  await tablet.screenshot({ path: path.join(FOTOS, 'real-tablet.png') });
  await cel.screenshot({ path: path.join(FOTOS, 'real-celular.png'), fullPage: true });
  conferir(erros.length === 0, 'sem erro de script' + (erros.length ? ': ' + erros.slice(0, 3).join(' | ') : ''));
  console.log(`\n${oks} ok, ${falhas} falha(s).`);
  await browser.close();
  if (srv) srv.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
