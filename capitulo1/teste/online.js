// Teste do MODO ONLINE com quatro aparelhos separados (cada um num contexto próprio
// do navegador, sem armazenamento em comum) e um Supabase SIMULADO em memória.
//   node teste/online.js              banco já migrado (aceita challenge, progress...)
//   MIGRADO=0 node teste/online.js    banco de antes da migração (só scene, roll, item)
//   REAL=1 node teste/online.js       contra o Supabase DE VERDADE (js/config.js), numa sala de teste
// Prova a conversa entre os aparelhos; não prova o banco real (ver teste/real.js).
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const FOTOS = process.env.FOTOS || path.join(__dirname, 'fotos');
const MIGRADO = process.env.MIGRADO !== '0';
const REAL = process.env.REAL === '1';
const FALSO = 'https://teste.supabase.co';
const KINDS = MIGRADO ? ['scene', 'roll', 'item', 'status', 'clue', 'challenge', 'progress'] : ['scene', 'roll', 'item'];
const banco = { linhas: [], prox: 1 };

async function rota(route) {
  const req = route.request(), u = new URL(req.url());
  if (!u.pathname.endsWith('/rest/v1/rpg_events')) return route.fulfill({ status: 404, body: '{}' });
  if (req.method() === 'GET') {
    let r = banco.linhas.slice();
    const room = u.searchParams.get('room'), gt = u.searchParams.get('id');
    if (room) r = r.filter(l => 'eq.' + l.room === room);
    if (gt) r = r.filter(l => l.id > Number(gt.replace('gt.', '')));
    r.sort((a, b) => a.id - b.id);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r.slice(0, Number(u.searchParams.get('limit') || 1000))) });
  }
  if (req.method() === 'POST') {
    let c = JSON.parse(req.postData()); if (!Array.isArray(c)) c = [c];
    for (const l of c) {
      if (!KINDS.includes(l.kind) || l.room.length < 4 || l.room.length > 20) {
        return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: '23514', message: 'new row for relation "rpg_events" violates check constraint "rpg_events_kind_check"' }) });
      }
      banco.linhas.push({ id: banco.prox++, created_at: new Date().toISOString(), ...l });
    }
    return route.fulfill({ status: 201, body: '' });
  }
  return route.fulfill({ status: 405, body: '' });
}

function servir() {
  const tipos = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.webp': 'image/webp' };
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(RAIZ, p);
      if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    }).listen(0, () => res(s));
  });
}

let oks = 0, falhas = 0;
const conferir = (c, m) => { c ? oks++ : falhas++; console.log((c ? '  ok  ' : '  FALHOU  ') + m); };

(async () => {
  fs.mkdirSync(FOTOS, { recursive: true });
  const srv = await servir();
  const base = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  const erros = [];
  const SALA = (REAL ? 'TREAL' : 'ONLINE') + Date.now().toString(36).slice(-5).toUpperCase();
  console.log((REAL ? 'Supabase REAL' : 'banco simulado ' + (MIGRADO ? 'MIGRADO' : 'sem migração')) + ', sala ' + SALA);
  // linhas gravadas nesta sala (no simulado, da memória; no real, lidas pela API pública)
  async function linhasDaSala() {
    if (!REAL) return banco.linhas;
    const cfgTxt = fs.readFileSync(path.join(RAIZ, 'js', 'config.js'), 'utf8');
    const url = /url: '([^']+)'/.exec(cfgTxt)[1], chave = /chave: '([^']+)'/.exec(cfgTxt)[1];
    const r = await fetch(url + '/rest/v1/rpg_events?select=*&room=eq.' + SALA, { headers: { apikey: chave } });
    return r.json();
  }

  async function aparelho(papel, vp, sala) {
    const ctx = await browser.newContext({ viewport: vp });
    if (!REAL) {
      await ctx.route(FALSO + '/**', rota);
      // aponta o site para o Supabase simulado (o js/config.js de verdade aponta para o real)
      await ctx.addInitScript(f => {
        let c; Object.defineProperty(window, 'VDS_CONFIG', { configurable: true, get: () => c, set: v => { c = { url: f, chave: v.chave }; } });
      }, FALSO);
    }
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push(papel + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !(!REAL && /WebSocket/.test(m.text())) && !/fonts\.g|net::|Failed to load resource/.test(m.text())) erros.push(papel + ': ' + m.text()); });
    await p.goto(`${base}?papel=${papel}&sala=${sala || SALA}&modo=online`);
    return p;
  }
  const tv = await aparelho('pai', { width: 1920, height: 1080 });
  const miguel = await aparelho('miguel', { width: 360, height: 760 });
  const vitoria = await aparelho('vitoria', { width: 390, height: 844 });
  const natasha = await aparelho('natasha', { width: 412, height: 915 });

  await tv.waitForSelector('#tvConexao.conectado', { timeout: 8000 });
  await miguel.waitForSelector('#celConexao.conectado', { timeout: 8000 });
  conferir(true, 'TV e celulares conectados ao Supabase ' + (REAL ? '(REAL)' : '(simulado)'));
  if (REAL) {
    await tv.waitForFunction(() => document.querySelectorAll('.ficha-presenca.on').length === 3, null, { timeout: 15000 }).catch(() => {});
    conferir((await tv.$$('.ficha-presenca.on')).length === 3, 'a TV vê os três celulares na sala (presença real)');
  }

  console.log('Cena e dado (tipos que o banco já aceita)');
  await tv.click('.aba[data-aba=cenas]');
  let t0 = Date.now();
  await tv.click('.cena-btn:has-text("A carta")');
  await vitoria.waitForFunction(() => document.getElementById('celCenaNome').textContent === 'A carta', null, { timeout: 6000 });
  conferir(true, `cena chega no celular da Vitória em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await miguel.click('.tab[data-aba=dado]');
  await miguel.click('#btnRolar');
  await tv.waitForFunction(() => /Miguel/.test(document.querySelector('#tvDado .d-txt').textContent), null, { timeout: 6000 });
  conferir(true, 'dado do Miguel aparece na TV: ' + await tv.textContent('#tvDado'));
  await miguel.click('.tab[data-aba=cena]');

  console.log('Desafio enviado pelo mestre');
  await tv.click('.aba[data-aba=desafios]');
  await tv.click('.desafio-cartao:has(h4:text("A caixa azul")) .chip:text("Miguel")');
  if (!MIGRADO) {
    await tv.waitForSelector('#aviso.visivel.ruim', { timeout: 6000 });
    const av = await tv.textContent('#aviso');
    conferir(/migração/.test(av), 'sem migração, a TV avisa claramente: "' + av + '"');
    await new Promise(r => setTimeout(r, 2500));
    conferir(await miguel.isHidden('#celPedido'), 'e o Miguel não recebe nada (nada quebra)');
  } else {
    t0 = Date.now();
    await miguel.waitForSelector('#celPedido:not([hidden])', { timeout: 6000 });
    conferir(true, `o pedido chega só no celular do Miguel em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    conferir(await vitoria.isHidden('#celPedido') && await natasha.isHidden('#celPedido'), 'Vitória e Natasha não recebem');
    await miguel.click('#celPedidoBtn');
    await tv.waitForFunction(() => /Investigando: A caixa azul/.test(document.querySelector('.ficha[data-jogador=miguel]').textContent), null, { timeout: 6000 });
    conferir(true, 'TV mostra "Miguel · Investigando: A caixa azul"');
    // resolve pelos botões
    const passos = await miguel.evaluate(() => {
      const g = JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('vds1_caixa_'))[1]);
      const alvo = CAIXA._giroResposta();
      return g.map((v, i) => { let d = ((alvo[i] - v) % 8 + 8) % 8; if (d > 4) d -= 8; return d; });
    });
    const linhas = await miguel.$$('.cx-linha');
    for (let i = 0; i < 3; i++) { const bt = await linhas[i].$$('.cx-girar'); for (let k = 0; k < Math.abs(passos[i]); k++) await bt[passos[i] > 0 ? 1 : 0].click(); }
    await miguel.click('text=Tentar abrir');
    await miguel.waitForSelector('.cx-resultado:not([hidden])', { timeout: 6000 });
    await tv.waitForFunction(() => /A caixa azul\s*Resolvido por Miguel/.test(document.getElementById('tvPainel').textContent), null, { timeout: 6000 });
    conferir(true, 'TV (outro aparelho) recebe a conclusão do Miguel');
    const evs = JSON.stringify(await linhasDaSala());
    conferir(!/giro|torre|olho|"lua"|resposta|Dica \d:/.test(evs), 'nada de posição, resposta ou texto de dica foi para o banco (' + evs.length + ' bytes conferidos)');
    await miguel.click('.cx-resultado .btn');

    console.log('Mestre resolve o relógio pela Natasha; Vitória joga a carta');
    await natasha.click('.cena-area[data-area=relogio]');
    await natasha.waitForSelector('.rl-mostrador');
    await tv.click('.desafio-cartao:has(h4:text("O relógio de bolso")) .chip.pequeno:text("Natasha")');
    tv.once('dialog', d => d.accept());
    await tv.click('.desafio-cartao:has(h4:text("O relógio de bolso")) >> text=Resolver para Natasha');
    await natasha.waitForSelector('.cx-resultado:not([hidden])', { timeout: 8000 });
    conferir(/ponteiros pararam/.test(await natasha.textContent('.cx-resultado')), 'no celular da Natasha o relógio monta sozinho e anda');
    await natasha.click('.cx-resultado .btn');

    await vitoria.click('.cena-area[data-area=carta]');
    await vitoria.waitForSelector('.ct-papeis');
    for (let volta = 0; volta < 6; volta++) {
      const ordem = await vitoria.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('vds1_carta_'))[1]));
      const pos = ordem.findIndex((v, i) => v !== i); if (pos < 0) break;
      await vitoria.click(`.ct-par >> nth=${ordem.indexOf(pos)} >> .ct-mover >> nth=0`);
    }
    await vitoria.click('text=Conferir a ordem');
    await vitoria.waitForSelector('.cx-resultado:not([hidden])', { timeout: 6000 });
    await vitoria.click('.cx-resultado .btn');
    await vitoria.click('.tab[data-aba=diario]');
    await vitoria.click('#celDiario .pista >> nth=0 >> text=Mostrar ao grupo');
    await tv.waitForFunction(() => /A carta inteira/.test(document.getElementById('tvPistas').textContent), null, { timeout: 6000 });
    conferir(true, 'Vitória mostra a carta ao grupo e ela aparece na TV');
    await miguel.click('.tab[data-aba=diario]');
    await miguel.waitForFunction(() => /A carta inteira/.test(document.getElementById('celGrupo').textContent), null, { timeout: 6000 });
    conferir(true, 'e no celular do Miguel, em "Mostradas ao grupo"');

    console.log('Vida e coragem, item, reconexão');
    await tv.click('.ficha[data-jogador=miguel] .vida .mini-btn[aria-label="Diminuir Vida"]');
    await miguel.waitForFunction(() => /Vida9/.test(document.getElementById('celBarras').textContent.replace(/\s/g, '')), null, { timeout: 6000 });
    conferir(true, 'mestre tira 1 de vida do Miguel e o celular dele mostra 9');
    await miguel.click('.tab[data-aba=mochila]');
    await miguel.click('#celMochila .slot-btn[aria-label="Engrenagem de latão"]');
    await miguel.click('#folhaExtra .chip:text("Natasha")');
    await natasha.click('.tab[data-aba=mochila]');
    await natasha.waitForSelector('#celMochila .slot-btn[aria-label="Engrenagem de latão"]', { timeout: 6000 });
    conferir(true, 'Miguel dá a engrenagem para a Natasha (outro aparelho)');
    await miguel.reload();
    await miguel.waitForSelector('#celConexao.conectado', { timeout: 8000 });
    await miguel.click('.tab[data-aba=diario]');
    await miguel.waitForFunction(() => document.querySelectorAll('#celDiario .pista').length === 2, null, { timeout: 6000 });
    conferir(true, 'depois de atualizar, o diário do Miguel continua com as 2 pistas da caixa');
    await miguel.click('.tab[data-aba=cena]');

    console.log('Outra sala');
    const outro = await aparelho('miguel', { width: 390, height: 844 }, SALA + 'X');
    await outro.waitForSelector('#celConexao.conectado', { timeout: 8000 });
    await outro.click('.tab[data-aba=diario]');
    conferir((await outro.$$('#celDiario .pista')).length === 0, 'Miguel noutra sala não vê nada desta');

    console.log('Convite');
    await tv.click('#tvConvidar');
    conferir(await tv.$('.qr svg') !== null && /\?sala=.*&modo=online/.test(await tv.textContent('.convite-link')), 'a TV mostra o QR code e o link da sala');
    await tv.screenshot({ path: path.join(FOTOS, 'online-convite.png') });
    await tv.click('#folhaFechar');
  }
  await tv.screenshot({ path: path.join(FOTOS, 'online-tv.png') });
  conferir(erros.length === 0, 'sem erro de script' + (erros.length ? ': ' + erros.slice(0, 3).join(' | ') : ''));
  console.log(`\n${oks} ok, ${falhas} falha(s).`);
  await browser.close();
  srv.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
