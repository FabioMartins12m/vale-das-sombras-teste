/* Vale das Sombras — teste multiplayer. Interface e estado da sala. */
(function () {
  'use strict';

  var JOGADORES = ['Pai', 'Natasha', 'Vitória', 'Miguel'];
  var ITENS = ['Chave antiga', 'Lanterna', 'Cristal azul', 'Pergaminho'];
  var CENAS = {
    floresta: { nome: 'Floresta dos Ecos', texto: 'Árvores antigas se perdem na neblina. Cada passo responde de longe.' },
    caverna: { nome: 'Caverna dos Cristais', texto: 'Cristais azuis pulsam nas paredes úmidas. Algo goteja no escuro.' },
    casa: { nome: 'Casa Abandonada', texto: 'Tábuas rangem. Pela janela quebrada, a luz da lua corta a poeira.' }
  };
  var MAX_ITEM = 9;
  var INTERVALO = 2000;        // consulta periódica (ms)
  var SALVO = 'vds_config_v1';

  // ---------- estado ----------
  var cfg = carregarCfg();
  var conexao = null;          // VDS_DADOS.Sala
  var timerPoll = null, timerRelogio = null;
  var falhasSeguidas = 0, ultimaSync = 0, buscando = false, emSessao = 0;
  var estado = novoEstado();

  function novoEstado() {
    var inv = {};
    JOGADORES.forEach(function (j) { inv[j] = {}; ITENS.forEach(function (i) { inv[j][i] = 0; }); });
    return { cena: 'floresta', inv: inv, ultimoDado: null, historico: [], online: null, carregado: false };
  }

  // ---------- utilidades ----------
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, texto) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto !== undefined) e.textContent = texto; // sempre texto: nunca HTML vindo do banco
    return e;
  }
  function carregarCfg() {
    var pad = window.VDS_CONFIG || {};
    var c = { url: pad.url || '', chave: pad.chave || '', sala: 'SOMBRAS2026', jogador: '', visao: 'jogador' };
    try { var s = JSON.parse(localStorage.getItem(SALVO) || '{}'); Object.assign(c, s); } catch (e) {}
    if (!c.url) c.url = pad.url || '';
    if (!c.chave) c.chave = pad.chave || '';
    return c;
  }
  function salvarCfg() {
    try { localStorage.setItem(SALVO, JSON.stringify(cfg)); } catch (e) {}
  }
  function hora(iso) {
    var d = iso ? new Date(iso) : new Date();
    if (isNaN(d)) d = new Date();
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  // D20 com o gerador criptográfico do navegador, sem viés (rejeição).
  function rolarD20() {
    var buf = new Uint32Array(1), limite = Math.floor(0x100000000 / 20) * 20;
    do { crypto.getRandomValues(buf); } while (buf[0] >= limite);
    return (buf[0] % 20) + 1;
  }
  function faixa(v) {
    if (v === 1) return { nome: 'Falha crítica', cls: 'critfalha' };
    if (v <= 9) return { nome: 'Falha', cls: 'falha' };
    if (v <= 14) return { nome: 'Sucesso parcial', cls: 'parcial' };
    if (v <= 19) return { nome: 'Sucesso', cls: 'sucesso' };
    return { nome: 'Sucesso crítico', cls: 'critsucesso' };
  }

  // ---------- validação da entrada ----------
  function normalizarSala(s) {
    return String(s || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
  }
  function validar(url, chave, sala, jogador) {
    if (!/^https:\/\/[^\s/]+/i.test(url)) return 'A Project URL deve começar com https:// (ex.: https://abcd.supabase.co).';
    if (/sb_secret_/i.test(chave)) return 'Isso é uma SECRET key. Nunca use ela aqui: apague, e gere outra no Supabase se ela vazou. Use a Publishable key (sb_publishable_...).';
    if (/^eyJ/.test(chave)) {
      try {
        var p = JSON.parse(atob(chave.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (p.role === 'service_role') return 'Isso é a chave service_role (secreta). Nunca use ela no site. Use a Publishable key.';
      } catch (e) {}
    } else if (!/^sb_publishable_/.test(chave)) {
      return 'A chave deve começar com sb_publishable_.';
    }
    if (sala.length < 4) return 'O código da sala precisa ter de 4 a 20 letras ou números.';
    if (JOGADORES.indexOf(jogador) < 0) return 'Escolha quem é você.';
    return '';
  }

  // ---------- link da sala ----------
  // Vai no "#" do endereço: o que vem depois do # não é enviado ao servidor do site.
  function linkDaSala() {
    var p = new URLSearchParams();
    p.set('sala', normalizarSala($('campoSala').value) || cfg.sala);
    var u = $('campoUrl').value.trim() || cfg.url;
    var k = $('campoChave').value.trim() || cfg.chave;
    if (u) p.set('url', u);
    if (k && /^sb_publishable_/.test(k)) p.set('chave', k);
    return location.origin + location.pathname + '#' + p.toString();
  }
  function lerLink() {
    if (!location.hash || location.hash.length < 2) return;
    var p = new URLSearchParams(location.hash.slice(1));
    if (p.get('sala')) cfg.sala = normalizarSala(p.get('sala'));
    if (p.get('url')) cfg.url = p.get('url');
    if (p.get('chave') && /^sb_publishable_/.test(p.get('chave'))) cfg.chave = p.get('chave');
    salvarCfg();
    history.replaceState(null, '', location.pathname + location.search);
  }
  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); return true; } catch (e) {}
    var t = document.createElement('textarea');
    t.value = texto; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    t.remove();
    return ok;
  }

  // ---------- status ----------
  var STATUS = {
    desconectado: 'Desconectado', conectando: 'Conectando…', conectado: 'Conectado', erro: 'Erro de conexão'
  };
  function status(tipo, detalhe) {
    document.body.dataset.status = tipo;
    ['statusEntrada', 'statusTopo'].forEach(function (id) {
      var s = $(id); if (!s) return;
      s.className = 'status ' + tipo;
      s.querySelector('.status-txt').textContent = STATUS[tipo];
    });
    var e = $('erroEntrada'), b = $('erroTopo');
    var msg = tipo === 'erro' ? (detalhe || 'Falha ao falar com o Supabase.') : '';
    e.textContent = msg; e.hidden = !msg;
    b.textContent = msg ? msg + ' Tentando de novo a cada 2 s.' : ''; b.hidden = !msg || !estado.carregado;
  }
  function aviso(texto, ruim) {
    var t = $('aviso');
    t.textContent = texto;
    t.className = 'aviso visivel' + (ruim ? ' ruim' : '');
    clearTimeout(aviso._t);
    aviso._t = setTimeout(function () { t.className = 'aviso'; }, 3200);
  }

  // ---------- aplicar eventos ----------
  function aplicar(ev, aoVivo) {
    var d = ev.dados || {}, autor = JOGADORES.indexOf(ev.autor) >= 0 ? ev.autor : null;
    if (!autor) return; // só os 4 participantes
    var linha = null;
    // Tipos aceitos pelo banco (coluna kind): scene, roll, item.
    switch (ev.tipo) {
      case 'scene':
        if (!CENAS[d.cena]) return;
        estado.cena = d.cena;
        linha = { txt: autor + ' levou o grupo para: ' + CENAS[d.cena].nome + '.', cls: 'h-cena' };
        break;
      case 'roll':
        var v = d.valor;
        if (!(Number.isInteger(v) && v >= 1 && v <= 20)) return;
        var f = faixa(v);
        estado.ultimoDado = { autor: autor, valor: v, faixa: f, id: ev.id };
        linha = { txt: autor + ' rolou D20: ' + v + ' — ' + f.nome + '.', cls: 'h-dado ' + f.cls };
        break;
      case 'item':
        if (JOGADORES.indexOf(d.jogador) < 0 || ITENS.indexOf(d.item) < 0) return;
        if (d.acao !== 'add' && d.acao !== 'del') return;
        var atual = estado.inv[d.jogador][d.item];
        if (d.acao === 'add') {
          if (atual >= MAX_ITEM) return;
          estado.inv[d.jogador][d.item] = atual + 1;
          linha = { txt: d.jogador + ' pegou: ' + d.item + '.', cls: 'h-item' };
        } else {
          if (atual <= 0) return;
          estado.inv[d.jogador][d.item] = atual - 1;
          linha = { txt: d.jogador + ' largou: ' + d.item + '.', cls: 'h-item' };
        }
        break;
      default:
        return;
    }
    if (linha) {
      linha.hora = hora(ev.criado);
      linha.novo = aoVivo;
      estado.historico.push(linha);
      if (estado.historico.length > 200) estado.historico.shift();
    }
  }

  // ---------- ciclo de sincronização ----------
  async function sincronizar() {
    if (!conexao || buscando) return;
    buscando = true;
    var sessao = emSessao;
    try {
      var novos = await conexao.buscarNovos();
      if (sessao !== emSessao) return;
      var primeira = !estado.carregado;
      var dadoAntes = estado.ultimoDado && estado.ultimoDado.id;
      var cenaAntes = estado.cena;
      novos.forEach(function (ev) { aplicar(ev, !primeira); });
      estado.carregado = true;
      falhasSeguidas = 0;
      ultimaSync = Date.now();
      if (document.body.dataset.status !== 'conectado') status('conectado');
      // Só redesenha quando chegou algo: botão recriado no meio do toque perde o toque.
      if (novos.length || primeira) desenhar({
        animarCena: !primeira && cenaAntes !== estado.cena,
        animarDado: !primeira && estado.ultimoDado && estado.ultimoDado.id !== dadoAntes
      });
      piscarSync();
    } catch (err) {
      if (sessao !== emSessao) return;
      falhasSeguidas++;
      // Uma falha isolada não assusta ninguém; duas seguidas, sim.
      if (falhasSeguidas >= 2 || !estado.carregado) status('erro', VDS_DADOS.explicarErro(err));
      if (!estado.carregado) { desconectar(true); }
    } finally {
      buscando = false;
    }
  }

  async function enviar(tipo, dados) {
    if (!conexao) return false;
    try {
      await conexao.enviar(cfg.jogador, tipo, dados);
      sincronizar();
      return true;
    } catch (err) {
      aviso('Não foi enviado: ' + VDS_DADOS.explicarErro(err), true);
      return false;
    }
  }

  async function conectar() {
    var url = $('campoUrl').value.trim().replace(/\/+$/, '');
    var chave = $('campoChave').value.trim();
    var sala = normalizarSala($('campoSala').value);
    var jogador = ($('formEntrada').querySelector('input[name=jogador]:checked') || {}).value || '';
    var problema = validar(url, chave, sala, jogador);
    if (problema) { status('erro', problema); return; }

    cfg.url = url; cfg.chave = chave; cfg.sala = sala; cfg.jogador = jogador;
    salvarCfg();
    $('campoSala').value = sala;

    desconectar(true);
    emSessao++;
    estado = novoEstado();
    status('conectando');
    $('btnConectar').disabled = true;
    try {
      conexao = new VDS_DADOS.Sala(url, chave, sala);
      await conexao.buscarNovos().then(function (evs) {
        evs.forEach(function (ev) { aplicar(ev, false); });
      });
      estado.carregado = true;
      ultimaSync = Date.now();
      status('conectado');
      mostrarJogo();
      desenhar({});
      // Presença pelo Supabase Realtime: não grava nada na tabela.
      var sessaoPres = emSessao;
      conexao.presenca(jogador, function (nomes) {
        if (sessaoPres !== emSessao) return;
        estado.online = nomes;
        desenharPresenca();
      }, function (st) {
        if (sessaoPres !== emSessao) return;
        if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { estado.online = null; desenharPresenca(); }
      });
      timerPoll = setInterval(sincronizar, INTERVALO);
      timerRelogio = setInterval(atualizarRelogio, 1000);
      sincronizar();
    } catch (err) {
      conexao = null;
      status('erro', VDS_DADOS.explicarErro(err));
    } finally {
      $('btnConectar').disabled = false;
    }
  }

  function desconectar(silencioso) {
    clearInterval(timerPoll); clearInterval(timerRelogio);
    timerPoll = timerRelogio = null;
    if (conexao) conexao.sairPresenca();
    conexao = null;
    emSessao++;
    if (!silencioso) {
      status('desconectado');
      $('telaJogo').hidden = true;
      $('telaEntrada').hidden = false;
    }
  }

  // ---------- desenho ----------
  function mostrarJogo() {
    $('telaEntrada').hidden = true;
    $('telaJogo').hidden = false;
    $('topoSala').textContent = cfg.sala;
    $('topoJogador').textContent = cfg.jogador;
    aplicarVisao();
  }
  function aplicarVisao() {
    document.body.dataset.visao = cfg.visao;
    document.querySelectorAll('.visao button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.visao === cfg.visao ? 'true' : 'false');
    });
  }

  function desenhar(op) {
    op = op || {};
    var c = CENAS[estado.cena];
    var cena = $('cena');
    if (cena.dataset.cena !== estado.cena) {
      cena.dataset.cena = estado.cena;
      if (op.animarCena) { cena.classList.remove('chegou'); void cena.offsetWidth; cena.classList.add('chegou'); }
    }
    $('cenaNome').textContent = c.nome;
    $('cenaTexto').textContent = c.texto;
    document.querySelectorAll('.btn-cena').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.cena === estado.cena ? 'true' : 'false');
    });

    // último dado
    var u = estado.ultimoDado;
    ['dadoCentral', 'dadoJogador'].forEach(function (id) {
      var box = $(id);
      box.querySelector('.dado-num').textContent = u ? u.valor : '–';
      box.querySelector('.dado-quem').textContent = u ? u.autor + ' rolou D20' : 'Ninguém rolou ainda';
      box.querySelector('.dado-faixa').textContent = u ? u.faixa.nome : '';
      box.className = 'dado-box' + (u ? ' ' + u.faixa.cls : '');
      if (op.animarDado) { box.classList.remove('rolou'); void box.offsetWidth; box.classList.add('rolou'); }
    });

    desenharHistorico($('histCentral'), 60);
    desenharHistorico($('histJogador'), 8);
    desenharInventario();
    desenharPresenca();
  }

  function desenharHistorico(lista, max) {
    lista.textContent = '';
    var itens = estado.historico.slice(-max).reverse();
    if (!itens.length) { lista.appendChild(el('li', 'vazio', 'Nada aconteceu ainda nesta sala.')); return; }
    itens.forEach(function (h, i) {
      var li = el('li', h.cls + (h.novo && i === 0 ? ' novo' : ''));
      li.appendChild(el('span', 'h-hora', h.hora));
      li.appendChild(el('span', 'h-txt', h.txt));
      lista.appendChild(li);
    });
  }

  function desenharInventario() {
    // meu inventário (jogador)
    var meu = $('invMeu');
    meu.textContent = '';
    ITENS.forEach(function (item) {
      var n = estado.inv[cfg.jogador] ? estado.inv[cfg.jogador][item] : 0;
      var li = el('li', 'inv-item' + (n ? ' tem' : ''));
      li.appendChild(el('span', 'inv-ico ico-' + icone(item)));
      li.appendChild(el('span', 'inv-nome', item));
      var menos = el('button', 'inv-btn', '−');
      menos.type = 'button'; menos.disabled = !n;
      menos.setAttribute('aria-label', 'Largar ' + item);
      menos.addEventListener('click', function () { mexerItem('item_del', item, menos); });
      var qtd = el('span', 'inv-qtd', String(n));
      var mais = el('button', 'inv-btn', '+');
      mais.type = 'button'; mais.disabled = n >= MAX_ITEM;
      mais.setAttribute('aria-label', 'Pegar ' + item);
      mais.addEventListener('click', function () { mexerItem('item_add', item, mais); });
      li.appendChild(menos); li.appendChild(qtd); li.appendChild(mais);
      meu.appendChild(li);
    });

    // todos (central)
    var todos = $('invTodos');
    todos.textContent = '';
    JOGADORES.forEach(function (j) {
      var card = el('div', 'inv-card');
      card.appendChild(el('h4', '', j));
      var ul = el('ul', '');
      var algum = false;
      ITENS.forEach(function (item) {
        var n = estado.inv[j][item];
        if (!n) return;
        algum = true;
        var li = el('li', '');
        li.appendChild(el('span', 'inv-ico ico-' + icone(item)));
        li.appendChild(el('span', '', item + (n > 1 ? ' ×' + n : '')));
        ul.appendChild(li);
      });
      if (!algum) ul.appendChild(el('li', 'vazio', 'Mochila vazia'));
      card.appendChild(ul);
      todos.appendChild(card);
    });
  }
  function icone(item) {
    return { 'Chave antiga': 'chave', 'Lanterna': 'lanterna', 'Cristal azul': 'cristal', 'Pergaminho': 'pergaminho' }[item];
  }

  function desenharPresenca() {
    var ul = $('presenca');
    ul.textContent = '';
    var nota = $('presencaNota');
    // Só mostra online/offline quando a presença do Realtime está funcionando.
    nota.hidden = !!estado.online;
    JOGADORES.forEach(function (j) {
      var on = estado.online ? estado.online.has(j) : null;
      var li = el('li', on === null ? 'off' : on ? 'on' : 'off');
      li.appendChild(el('span', 'bolinha'));
      li.appendChild(el('span', '', j + (j === cfg.jogador ? ' (você)' : '')));
      li.title = on === null ? 'Presença indisponível' : on ? 'Com o site aberto agora' : 'Fora da sala';
      ul.appendChild(li);
    });
  }


  function piscarSync() {
    var s = $('sync');
    s.classList.remove('pulso'); void s.offsetWidth; s.classList.add('pulso');
  }
  function atualizarRelogio() {
    if (!ultimaSync) return;
    var seg = Math.round((Date.now() - ultimaSync) / 1000);
    $('syncTxt').textContent = seg <= 3 ? 'sincronizado' : 'última sync há ' + seg + ' s';
    $('sync').classList.toggle('atrasado', seg > 6);
  }

  // ---------- ações ----------
  async function mexerItem(tipo, item, botao) {
    botao.disabled = true;
    await enviar('item', { acao: tipo === 'item_add' ? 'add' : 'del', jogador: cfg.jogador, item: item });
  }
  async function trocarCena(cena, botao) {
    if (cena === estado.cena) return;
    botao.classList.add('enviando');
    await enviar('scene', { cena: cena });
    botao.classList.remove('enviando');
  }
  async function rolar() {
    var b = $('btnRolar');
    b.disabled = true;
    var v = rolarD20();
    var ok = await enviar('roll', { lados: 20, valor: v });
    if (ok) aviso('Você rolou ' + v + ' — ' + faixa(v).nome);
    setTimeout(function () { b.disabled = false; }, 900);
  }

  // ---------- início ----------
  function iniciar() {
    lerLink();
    $('campoUrl').value = cfg.url;
    $('campoChave').value = cfg.chave;
    $('campoSala').value = cfg.sala;
    var grupo = $('grupoJogador');
    JOGADORES.forEach(function (j) {
      var lab = el('label', 'opc-jogador');
      var r = document.createElement('input');
      r.type = 'radio'; r.name = 'jogador'; r.value = j; r.checked = cfg.jogador === j;
      lab.appendChild(r);
      lab.appendChild(el('span', '', j));
      grupo.appendChild(lab);
    });

    $('formEntrada').addEventListener('submit', function (e) { e.preventDefault(); conectar(); });
    $('btnCopiar').addEventListener('click', async function () {
      var ok = await copiar(linkDaSala());
      aviso(ok ? 'Link da sala copiado.' : 'Não consegui copiar. Link: ' + linkDaSala(), !ok);
    });
    $('btnCopiar2').addEventListener('click', async function () {
      var ok = await copiar(linkDaSala());
      aviso(ok ? 'Link da sala copiado.' : 'Não consegui copiar.', !ok);
    });
    $('btnSair').addEventListener('click', function () { desconectar(false); });
    document.querySelectorAll('.visao button').forEach(function (b) {
      b.addEventListener('click', function () { cfg.visao = b.dataset.visao; salvarCfg(); aplicarVisao(); });
    });
    document.querySelectorAll('.btn-cena').forEach(function (b) {
      b.addEventListener('click', function () { trocarCena(b.dataset.cena, b); });
    });
    $('btnRolar').addEventListener('click', rolar);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && conexao) sincronizar(); // volta da tela apagada já atualizando
    });

    status('desconectado');
    aplicarVisao();
  }

  // Exposto só para o teste automático.
  window.VDS_APP = { faixa: faixa, rolarD20: rolarD20, estado: function () { return estado; } };

  document.addEventListener('DOMContentLoaded', iniciar);
})();
