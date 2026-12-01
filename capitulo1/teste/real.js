// Teste contra o Supabase DE VERDADE (o de js/config.js), TV e celular em
// aparelhos separados (contextos do navegador sem armazenamento em comum).
// Grava eventos numa sala de teste TCAP1xxxx (nunca na sala da família).
// Uso: node teste/real.js [endereço do site]
//   Antes da migração: cena, dado e presença funcionam; desafio mostra o aviso da migração.
//   Depois da migração: o desafio chega no celular e a conclusão volta para a TV.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');
const FOTOS = process.env.FOTOS || path.join(__dirname, 'fotos');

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
  let srv = null, site = process.argv[2];
  if (!site) { srv = await servir(); site = `http://localhost:${srv.address().port}/index.html`; }
  const SALA = 'TCAP1' + Date.now().toString(36).slice(-5).toUpperCase();
  console.log('site ' + site + ', sala ' + SALA);
  const browser = await chromium.launch();
  const erros = [];
  async function aparelho(papel, vp) {
    const ctx = await browser.newContext({ viewport: vp });
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push(papel + ': ' + e.message));
    await p.goto(`${site}?papel=${papel}&sala=${SALA}&modo=online`);
    return p;
  }
  const tv = await aparelho('pai', { width: 1920, height: 1080 });
  const miguel = await aparelho('miguel', { width: 390, height: 844 });
  await tv.waitForSelector('#tvConexao.conectado', { timeout: 15000 });
  await miguel.waitForSelector('#celConexao.conectado', { timeout: 15000 });
  conferir(true, 'TV e celular conectados ao Supabase real');
  await tv.waitForFunction(() => /Com o celular na sala/.test(document.querySelector('.ficha[data-jogador=miguel]').textContent), null, { timeout: 15000 }).catch(() => {});
  conferir(/Com o celular na sala/.test(await tv.textContent('.ficha[data-jogador=miguel]')), 'presença pelo Realtime: a TV vê o celular do Miguel na sala');

  await tv.click('.aba[data-aba=cenas]');
  let t0 = Date.now();
  await tv.click('.cena-btn:has-text("Corredor")');
  await miguel.waitForFunction(() => document.getElementById('celCenaNome').textContent === 'Corredor', null, { timeout: 8000 });
  conferir(true, `cena chega no celular em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await miguel.click('.tab[data-aba=dado]');
  t0 = Date.now();
  await miguel.click('#btnRolar');
  await tv.waitForFunction(() => /Miguel/.test(document.querySelector('#tvDado .d-txt').textContent), null, { timeout: 8000 });
  conferir(true, `dado chega na TV em ${((Date.now() - t0) / 1000).toFixed(1)} s: ` + await tv.textContent('#tvDado'));

  await tv.click('.aba[data-aba=desafios]');
  await tv.click('.desafio-cartao:has(h4:text("A caixa azul")) .chip:text("Miguel")');
  const chegou = await miguel.waitForSelector('#celPedido:not([hidden])', { timeout: 6000 }).then(() => true, () => false);
  if (chegou) {
    conferir(true, 'banco JÁ MIGRADO: o desafio chegou no celular do Miguel');
  } else {
    const av = await tv.textContent('#aviso');
    conferir(/migração/.test(av), 'banco SEM migração: a TV avisa "' + av + '"');
  }
  await tv.screenshot({ path: path.join(FOTOS, 'real-tv.png') });
  conferir(erros.length === 0, 'sem erro de script' + (erros.length ? ': ' + erros.join(' | ') : ''));
  console.log(`\n${oks} ok, ${falhas} falha(s).`);
  await browser.close();
  if (srv) srv.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
