// Teste do Capítulo 1 (Fase 1, modo local): TV do mestre e três celulares como
// abas do mesmo navegador. Confere os critérios de aceite que já dá para conferir
// sem banco. Uso: node teste/navegador.js   (fotos em teste/fotos/)
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const FOTOS = process.env.FOTOS || path.join(__dirname, 'fotos');
const SALA = 'TESTE' + Date.now().toString(36).slice(-5).toUpperCase();

function servir() {
  const tipos = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.webp': 'image/webp', '.png': 'image/png' };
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

let oks = 0, falhas = 0;
const conferir = (c, m) => { c ? oks++ : falhas++; console.log((c ? '  ok  ' : '  FALHOU  ') + m); };
const esperar = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(FOTOS, { recursive: true });
  const srv = await servir();
  const base = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  // um contexto = um navegador: as abas dividem o armazenamento (modo local)
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const erros = [];
  async function abrir(papel, vp) {
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push(papel + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_TUNNEL|net::/.test(m.text())) erros.push(papel + ': ' + m.text()); });
    if (vp) await p.setViewportSize(vp);
    await p.goto(`${base}?papel=${papel}&sala=${SALA}&modo=local`);
    return p;
  }
  const CEL = { width: 360, height: 760 };
  const tv = await abrir('pai');
  const miguel = await abrir('miguel', CEL);
  const vitoria = await abrir('vitoria', { width: 390, height: 844 });
  const natasha = await abrir('natasha', { width: 412, height: 915 });
  const eventos = () => tv.evaluate(s => JSON.parse(localStorage.getItem('vds1_eventos_' + s) || '[]'), SALA);
  const texto = p => p.evaluate(() => document.body.innerText);

  console.log('Entrada');
  const ent = await ctx.newPage();
  await ent.goto(base);
  conferir((await ent.$$('.papel')).length === 4, 'tela de entrada mostra TV do mestre e os 3 personagens');
  await ent.close();

  console.log('1. Mestre envia a Caixa azul só para o Miguel');
  await tv.click('.desafio-cartao:has(h4:text("A caixa azul")) .chip:text("Miguel")');
  await miguel.waitForSelector('#celPedido:not([hidden])', { timeout: 4000 });
  conferir(/investigue: A caixa azul/.test(await miguel.textContent('#celPedidoTxt')), 'Miguel recebe o pedido');
  await esperar(400);
  conferir(await vitoria.isHidden('#celPedido') && await natasha.isHidden('#celPedido'), 'Vitória e Natasha não recebem');
  conferir(/Enviado para Miguel/.test(await tv.textContent('.desafio-cartao')), 'TV mostra "Enviado para Miguel"');

  console.log('Miguel abre e investiga');
  await miguel.click('#celPedidoBtn');
  await miguel.waitForSelector('#desafio:not([hidden]) .cx-palco');
  await tv.waitForFunction(() => /Investigando: A caixa azul/.test(document.querySelector('.ficha[data-jogador=miguel]').textContent));
  conferir(true, 'TV: "Miguel · Investigando: A caixa azul"');
  await miguel.screenshot({ path: path.join(FOTOS, 'caixa-360.png') });

  // começa como a arte da caixa na mesa: sol, lua e estrela no alto
  const inicio = await miguel.$$eval('.cx-mini', bs => bs.map(b => b.getAttribute('aria-label').split(':')[1].split(' no')[0].trim()));
  conferir(inicio.join(',') === 'Sol,Lua,Estrela', 'a caixa começa com sol, lua e estrela no alto, como na arte da mesa (' + inicio.join(', ') + ')');
  // girar arrastando o disco grande (o da esquerda), um quarto de volta
  const antesArr = await miguel.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('vds1_caixa_'))[1]));
  const box = await miguel.$eval('.cx-grande', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width }; });
  const cx = box.x + box.w / 2, cy = box.y + box.w / 2, R = box.w / 2 * 0.7;
  await miguel.mouse.move(cx, cy - R);
  await miguel.mouse.down();
  for (let a = -90; a <= 0; a += 6) {
    const t = a * Math.PI / 180;
    await miguel.mouse.move(cx + R * Math.cos(t), cy + R * Math.sin(t));
  }
  await miguel.mouse.up();
  const depoisArr = await miguel.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('vds1_caixa_'))[1]));
  conferir(depoisArr[0] - antesArr[0] === 2 && depoisArr[1] === antesArr[1], `arrastar 90° no anel de fora gira 2 casas (${antesArr[0]} → ${depoisArr[0]})`);

  await miguel.click('.cx-mini >> nth=1');
  conferir(await miguel.getAttribute('.cx-grande', 'data-disco') === '1', 'tocar no disco pequeno do meio leva ele para o centro');
  // erro não trava
  await miguel.click('text=Tentar abrir');
  const msg1 = await miguel.textContent('.cx-msg');
  conferir(/de 3 discos|Nenhum disco/.test(msg1), 'erro diz quantos anéis estão certos: "' + msg1 + '"');
  await miguel.click('text=Tentar abrir');
  await miguel.click('text=Tentar abrir');
  conferir(await miguel.isEnabled('text=Tentar abrir'), 'pode tentar de novo quantas vezes quiser (sem bloqueio)');

  // virar a caixa
  await miguel.click('text=Virar a caixa');
  await esperar(900);
  conferir((await miguel.$$('.cx-marca-item')).length === 3, 'embaixo da caixa aparece a marca com 3 símbolos');
  await miguel.screenshot({ path: path.join(FOTOS, 'caixa-base-360.png') });
  await miguel.click('text=Voltar à tampa');
  await esperar(900);

  // dica liberada pelo mestre
  conferir(await miguel.isDisabled('.cx-dica'), 'dica ainda não disponível no começo');
  await tv.click('text=Liberar dica');
  await miguel.waitForSelector('.cx-dica.pronta', { timeout: 4000 });
  await miguel.click('.cx-dica');
  conferir(/Dica 1:/.test(await miguel.textContent('.cx-dicas')), 'mestre libera a dica e o Miguel lê a dica 1');
  await tv.click('.aba[data-aba=registro]');
  await tv.waitForFunction(() => /pediu a dica 1/.test(document.getElementById('tvPainel').textContent));
  conferir(true, 'TV registra "Miguel pediu a dica 1"');

  // A TV nunca mostra resposta nem texto de dica
  const tvTxt = await texto(tv);
  const dicas = await tv.evaluate(() => TEXTOS.caixa.dicas);
  conferir(!dicas.some(d => tvTxt.includes(d.slice(0, 30))), 'TV não mostra o texto das dicas');
  const evs = await eventos();
  conferir(!JSON.stringify(evs).match(/giro|torre|lua|olho|resposta/), 'nenhum evento leva posição de disco nem resposta');

  console.log('2. Miguel resolve (pelos botões)');
  const passos = await miguel.evaluate(() => {
    const g = JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('vds1_caixa_'))[1]);
    const alvo = CAIXA._giroResposta();
    return g.map((v, i) => { let d = ((alvo[i] - v) % 8 + 8) % 8; if (d > 4) d -= 8; return d; });
  });
  const linhas = await miguel.$$('.cx-linha');
  for (let i = 0; i < 3; i++) {
    const bt = await linhas[i].$$('.cx-girar');
    for (let k = 0; k < Math.abs(passos[i]); k++) await bt[passos[i] > 0 ? 1 : 0].click();
  }
  await miguel.click('text=Tentar abrir');
  await miguel.waitForSelector('.cx-resultado:not([hidden])', { timeout: 5000 });
  conferir(/engrenagem de latão/.test(await miguel.textContent('.cx-dentro')), 'a caixa abre e mostra o que tem dentro');
  await miguel.screenshot({ path: path.join(FOTOS, 'caixa-aberta-360.png') });
  await tv.waitForFunction(() => /Miguel resolveu: A caixa azul/.test(document.getElementById('tvPainel').textContent));
  conferir(true, 'TV recebe "Miguel resolveu: A caixa azul"');
  await miguel.click('.cx-resultado .btn');
  await miguel.click('.tab[data-aba=diario]');
  conferir((await miguel.$$('#celDiario .pista')).length === 2, 'as 2 pistas foram para o diário do Miguel');

  // recompensa uma vez só, mesmo com evento repetido
  await miguel.evaluate(s => {
    const k = 'vds1_eventos_' + s, l = JSON.parse(localStorage.getItem(k));
    l.push({ id: 'dup1', autor: 'miguel', tipo: 'desafio_concluiu', dados: { desafio: 'caixa' }, t: Date.now() });
    localStorage.setItem(k, JSON.stringify(l));
  }, SALA);
  await miguel.reload();
  await miguel.click('.tab[data-aba=mochila]');
  const eng = await miguel.$$eval('#celMochila .slot-btn', bs => bs.map(b => b.getAttribute('aria-label') + (b.querySelector('.slot-qtd') ? b.querySelector('.slot-qtd').textContent : '')));
  conferir(eng.filter(x => x.startsWith('Engrenagem')).length === 1 && !eng.some(x => /Engrenagem.*×/.test(x)), 'recompensa não duplica com conclusão repetida: ' + eng.join(', '));

  console.log('4. Depois de atualizar, a conclusão continua');
  await miguel.click('.tab[data-aba=diario]');
  conferir((await miguel.$$('#celDiario .pista')).length === 2, 'diário igual depois de atualizar');
  await miguel.click('.tab[data-aba=cena]');
  await miguel.click('.cena-area[data-area=caixa]');
  await miguel.waitForSelector('.cx-resultado:not([hidden])');
  conferir(true, 'abrir a caixa de novo mostra ela aberta');
  await miguel.click('#desafioFechar');

  console.log('3. Vitória investiga sozinha, sem travar ninguém');
  await vitoria.click('.cena-area[data-area=caixa]');
  await vitoria.waitForSelector('.cx-resultado:not([hidden])');
  conferir(/aberta por Miguel/.test(await vitoria.textContent('.cx-resultado')), 'Vitória vê "já foi aberta por Miguel"');
  await vitoria.click('#desafioFechar');
  await vitoria.click('.cena-area[data-area=foto]');
  conferir(/retrato antigo/.test(await vitoria.textContent('#folhaTexto')), 'Vitória olha o porta-retratos');
  await vitoria.click('#folhaFechar');
  await vitoria.click('.cena-area[data-area=corredor]');
  conferir(/Diga ao narrador/.test(await vitoria.textContent('#folhaTexto')), 'corredor pede ao narrador (só o mestre troca a cena)');
  await vitoria.click('#folhaFechar');

  console.log('Carta (Vitória): lente e ordem dos pedaços');
  await vitoria.click('.cena-area[data-area=carta]');
  await vitoria.waitForSelector('.ct-papeis');
  const pc = await vitoria.$eval('.ct-papeis', e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  await vitoria.mouse.move(pc[0] + pc[2] * 0.5, pc[1] + pc[3] * 0.15);
  await vitoria.mouse.down();
  await vitoria.mouse.move(pc[0] + pc[2] * 0.5, pc[1] + pc[3] * 0.5, { steps: 6 });
  await vitoria.mouse.up();
  const clip = await vitoria.$eval('.ct-viva', e => e.style.clipPath);
  conferir(/circle\(.*at .*px .*px\)/.test(clip), 'arrastar move a lente (' + clip + ')');
  conferir(/✦/.test(await vitoria.textContent('.ct-viva')) && !/✦/.test(await vitoria.textContent('.ct-fraca')), 'as estrelinhas só existem sob a lente');
  await vitoria.click('text=Conferir a ordem');
  conferir(/Nenhum pedaço|de 3 pedaços/.test(await vitoria.textContent('.cx-msg')), 'ordem errada diz quantos estão no lugar: ' + await vitoria.textContent('.cx-msg'));
  // ordena com ▲▼ até ficar 0,1,2
  for (let volta = 0; volta < 6; volta++) {
    const ordem = await vitoria.evaluate(s => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('vds1_carta_' + s + '_vitoria'))[1]), SALA);
    const pos = ordem.findIndex((v, i) => v !== i);
    if (pos < 0) break;
    const onde = ordem.indexOf(pos);
    await vitoria.click(`.ct-par >> nth=${onde} >> .ct-mover >> nth=0`);
  }
  await vitoria.click('text=Conferir a ordem');
  await vitoria.waitForSelector('.cx-resultado:not([hidden])', { timeout: 5000 });
  conferir(/Não confiem em tudo o que veem/.test(await vitoria.textContent('.cx-resultado')), 'a carta inteira aparece com o texto aprovado');
  await tv.waitForFunction(() => /Vitória resolveu: A carta/.test(document.getElementById('tvPainel').textContent + document.querySelector('.ficha[data-jogador=vitoria]').textContent));
  conferir(true, 'TV recebe "Vitória resolveu: A carta"');
  await vitoria.click('.cx-resultado .btn');
  await vitoria.click('.tab[data-aba=diario]');
  conferir(/A carta inteira/.test(await vitoria.textContent('#celDiario')), 'a carta vai para o diário da Vitória');
  await vitoria.click('.tab[data-aba=cena]');

  console.log('Relógio (Natasha): engrenagens');
  await tv.click('.aba[data-aba=desafios]');
  await tv.click('.desafio-cartao:has(h4:text("O relógio de bolso")) .chip:text("Natasha")');
  await natasha.waitForSelector('#celPedido:not([hidden])', { timeout: 4000 });
  await natasha.click('#celPedidoBtn');
  await natasha.waitForSelector('.rl-mostrador');
  await natasha.screenshot({ path: path.join(FOTOS, 'relogio-412.png') });
  // tamanho errado é recusado
  await natasha.click('.rl-peca[data-peca=media]');
  await natasha.click('.rl-eixo[data-eixo="1"]');
  conferir(/Grande demais/.test(await natasha.textContent('.cx-msg')), 'engrenagem grande demais é recusada no eixo pequeno');
  // arrastar a grande até o eixo da esquerda
  const peca = await natasha.$eval('.rl-peca[data-peca=grande]', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  const eixo = await natasha.$eval('.rl-eixo[data-eixo="0"]', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await natasha.mouse.move(peca[0], peca[1]);
  await natasha.mouse.down();
  await natasha.mouse.move(eixo[0], eixo[1], { steps: 12 });
  await natasha.mouse.up();
  conferir(await natasha.$('.rl-eixo[data-eixo="0"] .rl-no-eixo') !== null, 'arrastar encaixa a grande no eixo da esquerda');
  await natasha.click('.rl-peca[data-peca=pequena]');
  await natasha.click('.rl-eixo[data-eixo="1"]');
  await natasha.click('.rl-peca[data-peca=quebrada]');
  await natasha.click('.rl-eixo[data-eixo="2"]');
  await natasha.click('text=Dar corda');
  conferir(/trava/.test(await natasha.textContent('.cx-msg')), 'com a engrenagem quebrada o mecanismo trava (sem bloqueio)');
  await natasha.click('.rl-eixo[data-eixo="2"]');
  await natasha.click('.rl-peca[data-peca=media]');
  await natasha.click('.rl-eixo[data-eixo="2"]');
  await natasha.click('text=Dar corda');
  await natasha.waitForSelector('.cx-resultado:not([hidden])', { timeout: 6000 });
  conferir(/Os ponteiros pararam às/.test(await natasha.textContent('.cx-resultado')), 'o relógio anda e para numa hora (registro)');
  await natasha.screenshot({ path: path.join(FOTOS, 'relogio-pronto-412.png') });
  await tv.waitForFunction(() => /O relógio de bolso\s*Resolvido por Natasha/.test(document.getElementById('tvPainel').textContent));
  conferir(true, 'TV recebe: relógio "Resolvido por Natasha"');
  await natasha.click('.cx-resultado .btn');

  console.log('Pistas, itens e dado');
  await miguel.click('.tab[data-aba=diario]');
  await miguel.click('#celDiario .pista >> nth=0 >> text=Mostrar ao grupo');
  await tv.waitForFunction(() => /Engrenagem de latão/.test(document.getElementById('tvPistas').textContent));
  conferir(true, 'Miguel mostra a pista e ela aparece na TV');
  await natasha.click('.tab[data-aba=diario]');
  await natasha.waitForFunction(() => /Engrenagem de latão/.test(document.getElementById('celGrupo').textContent));
  conferir(true, 'Natasha vê a pista mostrada ao grupo');
  await miguel.click('.tab[data-aba=mochila]');
  await miguel.click('#celMochila .slot-btn[aria-label=Lanterna]');
  await miguel.click('#folhaExtra .chip:text("Natasha")');
  await natasha.click('.tab[data-aba=mochila]');
  await natasha.waitForSelector('#celMochila .slot-btn[aria-label=Lanterna]', { timeout: 4000 });
  conferir(true, 'Miguel dá a lanterna para a Natasha');
  await natasha.click('.tab[data-aba=dado]');
  await natasha.click('#btnRolar');
  await tv.waitForFunction(() => /Natasha/.test(document.querySelector('#tvDado .d-txt').textContent));
  conferir(true, 'rolagem da Natasha aparece na TV: ' + await tv.textContent('#tvDado'));

  console.log('Mestre: vida/coragem, cena, reiniciar e resolver por alguém');
  await tv.click('.ficha[data-jogador=natasha] .coragem .mini-btn[aria-label="Diminuir Coragem"]');
  await natasha.waitForFunction(() => /Coragem9/.test(document.getElementById('celBarras').textContent.replace(/\s/g, '')));
  conferir(true, 'mestre baixa a coragem da Natasha e o celular dela mostra 9');
  await tv.click('.aba[data-aba=cenas]');
  await tv.click('.cena-btn:has-text("Corredor")');
  await vitoria.click('.tab[data-aba=cena]');
  await vitoria.waitForFunction(() => document.getElementById('celCenaNome').textContent === 'Corredor');
  conferir(true, 'mestre troca a cena e o celular acompanha');
  await tv.click('.cena-btn:has-text("Sala de jantar")');

  tv.on('dialog', d => d.accept());
  await tv.click('.aba[data-aba=desafios]');
  await tv.click('text=Reiniciar desafio');
  await miguel.click('.tab[data-aba=diario]');
  await miguel.waitForFunction(() => document.querySelectorAll('#celDiario .pista').length === 0);
  conferir(true, 'reiniciar devolve as pistas (para testar de novo)');

  await natasha.click('.tab[data-aba=cena]');
  await natasha.click('.cena-area[data-area=caixa]');
  await natasha.waitForSelector('.cx-palco');
  await tv.click('.desafio-cartao .chip.pequeno:text("Natasha")');
  await tv.click('text=Resolver para Natasha');
  await natasha.waitForSelector('.cx-resultado:not([hidden])', { timeout: 6000 });
  conferir(/mestre ajudou/.test(await natasha.textContent('.cx-msg')), 'mestre resolve: os discos da Natasha giram sozinhos e a caixa abre');
  await tv.waitForFunction(() => /Resolvido por Natasha \(ajuda do mestre\)/.test(document.querySelector('.desafio-cartao').textContent));
  conferir(true, 'TV: "Resolvido por Natasha (ajuda do mestre)"');
  await natasha.click('.cx-resultado .btn');

  console.log('Telas');
  await tv.screenshot({ path: path.join(FOTOS, 'tv-1920.png') });
  for (const [nome, vp] of [['tv-1280', { width: 1280, height: 720 }], ['tv-projetor-1024', { width: 1024, height: 768 }]]) {
    await tv.setViewportSize(vp); await esperar(300);
    conferir(await tv.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nome + ': sem rolagem para o lado');
    await tv.screenshot({ path: path.join(FOTOS, nome + '.png') });
  }
  for (const [nome, p] of [['miguel', miguel], ['vitoria', vitoria], ['natasha', natasha]]) {
    await p.click('.tab[data-aba=cena]');
    conferir(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nome + ': sem rolagem da página para o lado');
    await p.screenshot({ path: path.join(FOTOS, 'cel-' + nome + '.png') });
  }
  const p360 = await ctx.newPage();
  p360.on('pageerror', e => erros.push('360: ' + e.message));
  await p360.setViewportSize({ width: 360, height: 740 });
  await p360.goto(`${base}?papel=natasha&sala=${SALA}B&modo=local`);
  for (const d of ['carta', 'relogio']) {
    await p360.evaluate(id => { CENAS.jantar.areas.find(a => a.id === 'carta').acao = 'desafio:' + id; }, d);
    await p360.click('.cena-area[data-area=carta]');
    await p360.waitForSelector(d === 'carta' ? '.ct-papeis' : '.rl-mostrador');
    conferir(await p360.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('desafio').scrollWidth <= innerWidth), d + ' cabe em 360 px sem rolar para o lado');
    await p360.screenshot({ path: path.join(FOTOS, d + '-360.png') });
    await p360.click('#desafioFechar');
  }
  const pequenos = await miguel.evaluate(() => [...document.querySelectorAll('#cel button, .cena-area')].filter(b => b.offsetParent && (b.getBoundingClientRect().height < 40 || b.getBoundingClientRect().width < 40)).map(b => b.textContent.trim() || b.getAttribute('aria-label')));
  conferir(pequenos.length === 0, 'botões do celular com pelo menos 40 px' + (pequenos.length ? ': ' + pequenos.join(', ') : ''));

  conferir(erros.length === 0, 'sem erro de script' + (erros.length ? ': ' + erros.slice(0, 4).join(' | ') : ''));
  console.log(`\n${oks} ok, ${falhas} falha(s). Fotos em ${FOTOS}`);
  await browser.close();
  srv.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
