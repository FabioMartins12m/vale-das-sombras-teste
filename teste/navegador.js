// Teste no navegador com um Supabase FALSO (em memória), que imita a API REST
// (PostgREST) da tabela rpg_events. Prova a lógica do site entre aparelhos;
// não prova o banco de verdade nem as políticas RLS reais.
//
// Uso: node teste/navegador.js            (id numérico)
//      ID=uuid node teste/navegador.js    (id em uuid)
const { chromium, devices } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RAIZ = path.join(__dirname, '..');
const FOTOS = process.env.FOTOS || path.join(__dirname, 'fotos');
const URL_SB = 'https://teste.supabase.co';
const CHAVE = 'sb_publishable_TESTE123';
const ID_UUID = process.env.ID === 'uuid';

// ---------- banco falso ----------
const banco = { linhas: [], prox: 1, fora: false };
function filtrar(params) {
  let r = banco.linhas.slice();
  for (const [k, v] of params) {
    if (['select', 'order', 'limit'].includes(k)) continue;
    const [op, ...resto] = v.split('.');
    const val = resto.join('.');
    if (op === 'eq') r = r.filter(l => String(l[k]) === val);
    else if (op === 'gt') r = r.filter(l => l[k] > Number(val));
    else throw new Error('filtro não suportado ' + k + '=' + v);
  }
  const ord = params.get('order');
  if (ord) {
    const [col, dir] = ord.split('.');
    r.sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (dir === 'desc' ? -1 : 1));
  }
  if (params.get('limit')) r = r.slice(0, Number(params.get('limit')));
  return r;
}
async function rotaSupabase(route) {
  const req = route.request();
  const u = new URL(req.url());
  if (banco.fora) return route.abort('connectionrefused');
  const chave = req.headers()['apikey'];
  if (chave !== CHAVE) {
    return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Invalid API key' }) });
  }
  if (!u.pathname.endsWith('/rest/v1/rpg_events')) {
    return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST205', message: 'Could not find the table' }) });
  }
  if (req.method() === 'GET') {
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(filtrar(u.searchParams)) });
  }
  if (req.method() === 'POST') {
    let corpo = JSON.parse(req.postData());
    if (!Array.isArray(corpo)) corpo = [corpo];
    for (const l of corpo) {
      const ok = ['room', 'actor', 'kind', 'payload'];
      for (const k of Object.keys(l)) if (!ok.includes(k)) {
        return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST204', message: `Could not find the '${k}' column of 'rpg_events' in the schema cache` }) });
      }
      // mesmas regras (check) do supabase.sql
      if (!['scene', 'roll', 'item'].includes(l.kind) || !(l.room.length >= 4 && l.room.length <= 20) || !(l.actor.length >= 1 && l.actor.length <= 40)) {
        return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: '23514', message: 'new row violates check constraint' }) });
      }
      banco.linhas.push({ id: ID_UUID ? crypto.randomUUID() : banco.prox++, created_at: new Date(Date.now() + banco.linhas.length).toISOString(), ...l });
    }
    return route.fulfill({ status: 201, body: '' });
  }
  return route.fulfill({ status: 405, body: '' });
}

// ---------- servidor do site ----------
function servir() {
  const tipos = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript' };
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0].split('#')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(RAIZ, p);
      if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    }).listen(0, () => res(s));
  });
}

let falhas = 0, oks = 0;
function conferir(cond, msg) {
  if (cond) { oks++; console.log('  ok  ' + msg); } else { falhas++; console.log('  FALHOU  ' + msg); }
}

async function aparelho(browser, site, opts, erros) {
  const ctx = await browser.newContext(opts);
  await ctx.route(URL_SB + '/**', rotaSupabase);
  const page = await ctx.newPage();
  page.on('pageerror', e => erros.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_CONNECTION_REFUSED|WebSocket connection to 'wss:\/\/teste/.test(m.text())) erros.push(m.text()); });
  await page.goto(site);
  return page;
}
async function entrar(page, jogador, sala, chave = CHAVE) {
  await page.fill('#campoUrl', URL_SB);
  await page.fill('#campoChave', chave);
  await page.fill('#campoSala', sala);
  await page.check(`input[name=jogador][value="${jogador}"]`, { force: true });
  await page.click('#btnConectar');
}
const esperar = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(FOTOS, { recursive: true });
  const srv = await servir();
  const site = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  const erros = [];
  console.log('id do banco: ' + (ID_UUID ? 'uuid' : 'número'));

  // Tablet (central) e celular (jogador)
  const tablet = await aparelho(browser, site, { viewport: { width: 1280, height: 800 } }, erros);
  const cel = await aparelho(browser, site, { ...devices['Pixel 7'] }, erros);

  console.log('Entrada e erros');
  await entrar(cel, 'Miguel', 'SOMBRAS2026', 'sb_secret_abc');
  conferir(await cel.isVisible('#erroEntrada') && /SECRET/.test(await cel.textContent('#erroEntrada')), 'secret key é recusada antes de enviar');
  await entrar(cel, 'Miguel', 'SOMBRAS2026', 'sb_publishable_ERRADA');
  await cel.waitForSelector('#statusEntrada.erro');
  conferir(/Chave recusada/.test(await cel.textContent('#erroEntrada')), 'chave errada mostra "Erro de conexão" e o motivo');
  conferir((await cel.textContent('#statusEntrada')).includes('Erro de conexão'), 'status diz Erro de conexão');

  console.log('Conectar dois aparelhos');
  await entrar(tablet, 'Pai', 'SOMBRAS2026');
  await tablet.waitForSelector('#telaJogo:not([hidden])');
  await tablet.click('.visao button[data-visao=central]');
  await entrar(cel, 'Miguel', 'SOMBRAS2026');
  await cel.waitForSelector('#telaJogo:not([hidden])');
  conferir((await cel.textContent('#statusTopo')).includes('Conectado'), 'celular conectado');

  console.log('Cenário');
  conferir((await tablet.textContent('#cenaNome')) === 'Floresta dos Ecos', 'começa na Floresta');
  const t0 = Date.now();
  await cel.click('.btn-cena[data-cena=caverna]');
  await tablet.waitForFunction(() => document.getElementById('cenaNome').textContent === 'Caverna dos Cristais', null, { timeout: 5000 });
  conferir(true, `tablet recebeu a Caverna sozinho em ${((Date.now() - t0) / 1000).toFixed(1)} s`);

  console.log('Dado');
  await cel.click('#btnRolar');
  await tablet.waitForFunction(() => /Miguel rolou D20: \d+ — /.test(document.getElementById('histCentral').textContent), null, { timeout: 5000 });
  const linha = await tablet.$eval('#histCentral li .h-txt', e => e.textContent);
  conferir(/^Miguel rolou D20: \d+ — (Falha crítica|Falha|Sucesso parcial|Sucesso|Sucesso crítico)\.$/.test(linha), 'histórico do tablet: "' + linha + '"');
  const num = await tablet.textContent('#dadoCentral .dado-num');
  conferir(linha.includes(': ' + num + ' '), 'último dado do tablet bate com o histórico (' + num + ')');
  const faixas = await cel.evaluate(() => [1, 2, 9, 10, 14, 15, 19, 20].map(v => VDS_APP.faixa(v).nome));
  conferir(JSON.stringify(faixas) === JSON.stringify(['Falha crítica', 'Falha', 'Falha', 'Sucesso parcial', 'Sucesso parcial', 'Sucesso', 'Sucesso', 'Sucesso crítico']), 'faixas do D20 nos limites');
  const dist = await cel.evaluate(() => { const c = Array(21).fill(0); for (let i = 0; i < 40000; i++) c[VDS_APP.rolarD20()]++; return c.slice(1); });
  conferir(Math.min(...dist) > 1700 && Math.max(...dist) < 2300 && dist.length === 20, 'D20 cobre 1..20 sem viés (40 mil rolagens, ' + Math.min(...dist) + '–' + Math.max(...dist) + ')');

  console.log('Inventário');
  const linhaInv = n => `#invMeu li:nth-child(${n})`;
  await cel.click(`${linhaInv(2)} button[aria-label="Pegar Lanterna"]`);
  await cel.waitForFunction(() => document.querySelector('#invMeu li:nth-child(2) .inv-qtd').textContent === '1');
  await cel.click(`${linhaInv(2)} button[aria-label="Pegar Lanterna"]`);
  await cel.waitForFunction(() => document.querySelector('#invMeu li:nth-child(2) .inv-qtd').textContent === '2');
  await cel.click(`${linhaInv(3)} button[aria-label="Pegar Cristal azul"]`);
  await cel.waitForFunction(() => document.querySelector('#invMeu li:nth-child(3) .inv-qtd').textContent === '1');
  await cel.click(`${linhaInv(2)} button[aria-label="Largar Lanterna"]`);
  await cel.waitForFunction(() => document.querySelector('#invMeu li:nth-child(2) .inv-qtd').textContent === '1');
  await tablet.waitForFunction(() => /Lanterna/.test(document.getElementById('invTodos').textContent) && !/Lanterna ×2/.test(document.getElementById('invTodos').textContent), null, { timeout: 5000 });
  const cardMiguel = await tablet.$$eval('.inv-card', cs => cs.map(c => c.textContent).find(t => t.startsWith('Miguel')));
  conferir(cardMiguel === 'MiguelLanternaCristal azul', 'tablet mostra a mochila do Miguel: ' + cardMiguel);

  console.log('Atualizar a página');
  await cel.reload();
  conferir((await cel.inputValue('#campoUrl')) === URL_SB && (await cel.inputValue('#campoChave')) === CHAVE, 'URL e chave lembradas no aparelho');
  conferir(await cel.isChecked('input[name=jogador][value=Miguel]'), 'jogador lembrado');
  await cel.click('#btnConectar');
  await cel.waitForSelector('#telaJogo:not([hidden])');
  const qtds = await cel.$$eval('#invMeu .inv-qtd', es => es.map(e => e.textContent).join(','));
  conferir(qtds === '0,1,1,0', 'inventário igual depois de atualizar (' + qtds + ')');
  conferir((await cel.textContent('#cenaNome')) === 'Caverna dos Cristais', 'cenário igual depois de atualizar');

  console.log('Salas separadas');
  const outro = await aparelho(browser, site, { ...devices['iPhone 13'] }, erros);
  await entrar(outro, 'Vitória', 'OUTRASALA');
  await outro.waitForSelector('#telaJogo:not([hidden])');
  conferir((await outro.textContent('#cenaNome')) === 'Floresta dos Ecos', 'outra sala não herdou a Caverna');
  conferir(!/Miguel/.test(await outro.textContent('#histJogador')), 'outra sala não vê o histórico do Miguel');
  await outro.click('.btn-cena[data-cena=casa]');
  await outro.click('#btnRolar');
  await outro.waitForFunction(() => document.getElementById('cenaNome').textContent === 'Casa Abandonada');
  await esperar(4500);
  conferir((await tablet.textContent('#cenaNome')) === 'Caverna dos Cristais', 'tablet continua na Caverna');
  conferir(!/Vitória/.test(await tablet.textContent('#histCentral')), 'tablet não vê eventos da outra sala');

  console.log('Presença (sem Realtime no banco falso)');
  conferir((await tablet.$$('#presenca li.on')).length === 0, 'sem Realtime, ninguém aparece como online por engano');
  console.log('Sala curta');
  const curto = await aparelho(browser, site, { viewport: { width: 800, height: 600 } }, erros);
  await entrar(curto, 'Pai', 'ABC');
  conferir(/4 a 20/.test(await curto.textContent('#erroEntrada')), 'sala com menos de 4 letras é recusada antes do banco');

  console.log('Queda de conexão');
  banco.fora = true;
  await tablet.waitForSelector('#statusTopo.erro', { timeout: 8000 });
  conferir(await tablet.isVisible('#erroTopo'), 'faixa de erro aparece: ' + (await tablet.textContent('#erroTopo')));
  await cel.click('.btn-cena[data-cena=floresta]');
  await cel.waitForSelector('#aviso.visivel.ruim');
  conferir(/Não foi enviado/.test(await cel.textContent('#aviso')), 'ação sem conexão avisa que não foi enviada');
  await tablet.screenshot({ path: path.join(FOTOS, 'erro-tablet.png') });
  banco.fora = false;
  await tablet.waitForSelector('#statusTopo.conectado', { timeout: 8000 });
  conferir(await tablet.isHidden('#erroTopo'), 'volta sozinho quando a conexão volta');

  console.log('Link da sala');
  const link = await cel.evaluate(() => {
    const p = new URLSearchParams(); p.set('sala', 'SOMBRAS2026'); p.set('url', 'https://teste.supabase.co'); p.set('chave', 'sb_publishable_TESTE123');
    return location.origin + location.pathname + '#' + p;
  });
  const novo = await aparelho(browser, link, { ...devices['Galaxy S9+'] }, erros);
  conferir((await novo.inputValue('#campoUrl')) === URL_SB && (await novo.inputValue('#campoSala')) === 'SOMBRAS2026', 'link preenche URL e sala noutro aparelho');
  conferir(!(await novo.evaluate(() => location.hash)), 'a chave sai da barra de endereço depois de lida');

  console.log('Telas');
  for (const [nome, pg] of [['tablet-central', tablet], ['celular-jogador', cel]]) {
    await pg.screenshot({ path: path.join(FOTOS, nome + '.png'), fullPage: true });
  }
  await novo.screenshot({ path: path.join(FOTOS, 'celular-entrada.png') });
  for (const [nome, vp, visao] of [['projetor-central', { width: 1024, height: 768 }, 'central'], ['celular-central', { width: 390, height: 844 }, 'central'], ['tablet-retrato-central', { width: 800, height: 1280 }, 'central']]) {
    await tablet.setViewportSize(vp);
    await tablet.click(`.visao button[data-visao=${visao}]`);
    await esperar(300);
    const larg = await tablet.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    conferir(larg <= 0, nome + ': sem rolagem para o lado');
    await tablet.screenshot({ path: path.join(FOTOS, nome + '.png'), fullPage: true });
  }
  const largCel = await cel.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  conferir(largCel <= 0, 'celular jogador: sem rolagem para o lado');

  conferir(erros.length === 0, 'sem erro de script' + (erros.length ? ': ' + erros.join(' | ') : ''));
  console.log(`\n${oks} ok, ${falhas} falha(s). Fotos em ${FOTOS}`);
  await browser.close();
  srv.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
