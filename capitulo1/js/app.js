/* Vale das Sombras — Capítulo 1. Telas: entrada, TV do mestre e celular de cada personagem. */
(function () {
  'use strict';
  var JOG = ESTADO.JOGADORES;
  var params = new URLSearchParams(location.search);
  var EDITAR = params.get('editar') === '1';
  var CFG_CHAVE = 'vds1_config';

  var cfg = { sala: 'AUGUSTO1', papel: '', calmo: false, modo: window.VDS_CONFIG ? 'online' : 'local' };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(CFG_CHAVE) || '{}')); } catch (e) {}
  function salvarCfg() { try { localStorage.setItem(CFG_CHAVE, JSON.stringify(cfg)); } catch (e) {} }

  var rede = null, st = ESTADO.novo(), vistos = null, cenaDesenhada = null;
  var presenca = null; // quem está com a página aberta (modo online); null = não se sabe
  var desafioAberto = null; // { id, jogo, reinicio }
  var abaJog = 'cena', abaMestre = 'desafios', alvoResolver = {};

  // ---------- utilidades ----------
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined && txt !== null) e.textContent = txt;
    return e;
  }
  function botao(cls, txt, fn, rotulo) {
    var b = el('button', cls, txt);
    b.type = 'button';
    if (rotulo) b.setAttribute('aria-label', rotulo);
    if (fn) b.addEventListener('click', fn);
    return b;
  }
  function nome(id) { return (TEXTOS.personagens[id] || { nome: id }).nome; }
  function nomeDesafio(id) { return (DESAFIOS[id] || { nome: id }).nome; }
  function aviso(txt, tipo) {
    var t = $('aviso');
    t.textContent = txt;
    t.className = 'aviso visivel ' + (tipo || '');
    clearTimeout(aviso._t);
    aviso._t = setTimeout(function () { t.className = 'aviso'; }, 3600);
  }
  function enviar(tipo, dados) {
    return rede.enviar(cfg.papel, tipo, dados).catch(function (e) { aviso('Não foi enviado: ' + e.message, 'ruim'); });
  }
  function hora(t) { return new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function rolarD20() {
    var b = new Uint32Array(1), lim = Math.floor(0x100000000 / 20) * 20;
    do { crypto.getRandomValues(b); } while (b[0] >= lim);
    return (b[0] % 20) + 1;
  }

  // Texto do registro, seguro para a TV (nunca tem resposta de enigma).
  function textoRegistro(r) {
    var q = nome(r.autor), d = r.dados;
    switch (r.tipo) {
      case 'cena': return 'O grupo está em: ' + TEXTOS.cenas[d.cena].nome;
      case 'enviou': return TEXTOS.tv.enviado(nome(d.para), nomeDesafio(d.desafio));
      case 'abriu': return TEXTOS.tv.investigando(q, nomeDesafio(d.desafio));
      case 'dica': return TEXTOS.tv.pediuDica(q, d.n);
      case 'dicaMestre': return 'O mestre liberou uma dica para ' + nome(d.para);
      case 'concluiu': return TEXTOS.tv.concluiu(nome(d.quem), nomeDesafio(d.desafio)) + (d.viaMestre ? ' (com ajuda do mestre)' : '');
      case 'reiniciou': return 'O mestre reiniciou: ' + nomeDesafio(d.desafio);
      case 'compartilhou': return q + ' mostrou ao grupo: ' + TEXTOS.pistas[d.pista].titulo;
      case 'deu': return q + ' deu ' + TEXTOS.itens[d.item].nome + ' para ' + nome(d.para);
      case 'dado': return q + ' rolou D20: ' + d.valor + ' — ' + ESTADO.faixaD20(d.valor).nome;
    }
    return '';
  }

  // ---------- entrada ----------
  function telaEntrada() {
    $('entrada').hidden = false;
    $('sala').value = cfg.sala;
    var g = $('papeis');
    g.textContent = '';
    [['pai', 'TV do mestre', 'Cena grande, fichas e painel']].concat(JOG.map(function (j) { return [j, nome(j), 'Celular']; }))
      .forEach(function (p) {
        var b = botao('papel', null, function () { entrar(p[0]); });
        b.appendChild(ARTE.img('retrato_' + p[0], 'papel-retrato'));
        var t = el('span', 'papel-txt');
        t.appendChild(el('strong', '', p[1]));
        t.appendChild(el('small', '', p[2]));
        b.appendChild(t);
        g.appendChild(b);
      });
    document.querySelectorAll('input[name=modo]').forEach(function (r) {
      r.checked = r.value === cfg.modo;
      r.addEventListener('change', function () { cfg.modo = r.value; salvarCfg(); mostrarModo(); });
    });
    mostrarModo();
    $('btnQuatro').onclick = function () {
      var sala = salaDigitada();
      ['pai'].concat(JOG).forEach(function (p, i) {
        window.open(location.pathname + '?papel=' + p + '&sala=' + encodeURIComponent(sala) + '&modo=' + cfg.modo, 'vds_' + p,
          p === 'pai' ? 'width=1280,height=760' : 'width=400,height=800,left=' + (60 + i * 60));
      });
    };
  }
  function mostrarModo() {
    $('notaLocal').hidden = cfg.modo !== 'local';
    $('notaOnline').hidden = cfg.modo !== 'online';
  }
  function salaDigitada() {
    var s = String($('sala').value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
    return s.length >= 4 ? s : 'AUGUSTO1';
  }
  function linkConvite() {
    return location.origin + location.pathname + '?sala=' + encodeURIComponent(cfg.sala) + '&modo=online';
  }

  function entrar(papel, salaUrl) {
    cfg.papel = papel;
    cfg.sala = salaUrl || salaDigitada();
    salvarCfg();
    $('entrada').hidden = true;
    document.body.dataset.papel = papel === 'pai' ? 'mestre' : 'jogador';
    if (papel === 'pai') { $('tv').hidden = false; montarTV(); }
    else { $('cel').hidden = false; montarCel(); }
    $('tvSala').textContent = cfg.sala;
    $('tvModo').textContent = cfg.modo === 'online' ? 'online' : 'só este computador';
    if (cfg.modo === 'online' && window.VDS_CONFIG && REDE.Supabase) {
      try {
        rede = new REDE.Supabase(VDS_CONFIG.url, VDS_CONFIG.chave, cfg.sala, papel);
      } catch (e) {
        conexao('erro', e.message);
        return;
      }
      rede.aoConexao = conexao;
      rede.aoPresenca = function (nomes) { presenca = nomes; if (cfg.papel === 'pai') desenharTV(); };
      rede.aoMudar(receber);
      rede.iniciar();
    } else {
      rede = new REDE.Local(cfg.sala);
      conexao('local');
      rede.aoMudar(receber);
    }
  }

  // Indicador de conexão no topo da TV e do celular.
  var ROTULO_CONEXAO = { conectando: 'Conectando…', conectado: 'Conectado', erro: 'Sem conexão', local: 'Modo local' };
  function conexao(estado, detalhe) {
    ['tvConexao', 'celConexao'].forEach(function (id) {
      var c = $(id);
      c.className = 'conexao ' + estado;
      c.textContent = ROTULO_CONEXAO[estado] || estado;
      c.title = detalhe || '';
    });
    if (estado === 'erro' && detalhe && conexao.ultimo !== detalhe) aviso(detalhe + ' Tentando de novo a cada 2 s.', 'ruim');
    conexao.ultimo = estado === 'erro' ? detalhe : null;
  }

  function receber(eventos) {
    var novoSt = ESTADO.novo();
    eventos.forEach(function (ev) { ESTADO.aplicar(novoSt, ev, ENIGMAS); });
    var antes = st;
    st = novoSt;
    var primeiros = !vistos;
    if (!vistos) vistos = {};
    var novos = eventos.filter(function (ev) { return !vistos[ev.id]; });
    eventos.forEach(function (ev) { vistos[ev.id] = true; });
    if (cfg.papel === 'pai') desenharTV(antes);
    else desenharCel(antes, primeiros ? [] : novos);
  }

  // =========================================================
  //  CENA (as duas telas)
  // =========================================================
  function desenharCena(raiz, aoTocar) {
    if (cenaDesenhada === st.cena && raiz.firstChild) return;
    cenaDesenhada = st.cena;
    CENA.montar(raiz, st.cena, { aoTocar: aoTocar, editar: EDITAR });
    raiz.classList.remove('chegou'); void raiz.offsetWidth; raiz.classList.add('chegou');
  }

  // =========================================================
  //  TV DO MESTRE
  // =========================================================
  function montarTV() {
    document.title = 'Vale das Sombras · TV';
    $('tvConvidar').addEventListener('click', convidar);
    document.querySelectorAll('#tv .aba').forEach(function (b) {
      b.addEventListener('click', function () { abaMestre = b.dataset.aba; desenharTV(); });
    });
    $('tvAjustes').addEventListener('click', abrirAjustes);
    $('tvTela').addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {});
    });
  }

  function desenharTV() {
    // fichas
    var f = $('tvFichas');
    f.textContent = '';
    JOG.forEach(function (j) { f.appendChild(fichaTV(j)); });

    // cena
    desenharCena($('tvCena'), function (area) {
      var acao = area.acao.split(':');
      if (acao[0] === 'desafio') {
        abaMestre = 'desafios'; desenharTV();
        aviso('Para alguém jogar "' + nomeDesafio(acao[1]) + '", envie pelo painel ao lado. Os jogadores também acham tocando no celular.');
      } else {
        var ob = TEXTOS.objetos[acao[1]] || TEXTOS.objetos[area.id];
        if (ob) aviso(ob.texto);
      }
    });
    var c = TEXTOS.cenas[st.cena] || { nome: st.cena, texto: '' };
    $('tvCenaNome').textContent = c.nome;
    $('tvCenaTexto').textContent = c.texto;

    // pistas do grupo
    var p = $('tvPistas');
    p.textContent = '';
    if (!st.compartilhadas.length) p.appendChild(el('li', 'vazio', 'Nenhuma pista mostrada ao grupo ainda.'));
    st.compartilhadas.forEach(function (s) {
      var li = el('li', 'pista-chip');
      li.appendChild(el('strong', '', TEXTOS.pistas[s.pista].titulo));
      li.appendChild(el('span', '', ' · ' + nome(s.de)));
      li.title = TEXTOS.pistas[s.pista].texto;
      p.appendChild(li);
    });

    // dado
    var dd = $('tvDado');
    dd.className = 'tv-dado' + (st.dado ? ' ' + ESTADO.faixaD20(st.dado.valor).cls : '');
    dd.querySelector('.d-num').textContent = st.dado ? st.dado.valor : '–';
    dd.querySelector('.d-txt').textContent = st.dado ? nome(st.dado.autor) + ' · ' + ESTADO.faixaD20(st.dado.valor).nome : 'Nenhuma rolagem';

    // painel
    document.querySelectorAll('#tv .aba').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.aba === abaMestre ? 'true' : 'false'); });
    var corpo = $('tvPainel');
    corpo.textContent = '';
    if (abaMestre === 'desafios') Object.keys(DESAFIOS).forEach(function (id) { corpo.appendChild(cartaoDesafio(id)); });
    if (abaMestre === 'cenas') corpo.appendChild(painelCenas());
    if (abaMestre === 'registro') corpo.appendChild(listaRegistro(80));
  }

  function barra(rotulo, cls, valor, mestre, mudar) {
    var linha = el('div', 'barra-linha ' + cls);
    linha.appendChild(el('span', 'barra-rotulo', rotulo));
    var b = el('div', 'barra');
    b.setAttribute('role', 'meter');
    b.setAttribute('aria-valuemin', '0'); b.setAttribute('aria-valuemax', String(ESTADO.MAX)); b.setAttribute('aria-valuenow', String(valor));
    b.setAttribute('aria-label', rotulo);
    var e = el('span'); e.style.width = (valor / ESTADO.MAX * 100) + '%';
    b.appendChild(e);
    linha.appendChild(b);
    linha.appendChild(el('span', 'barra-num', String(valor)));
    if (mestre) {
      linha.appendChild(botao('mini-btn', '−', function () { mudar(-1); }, 'Diminuir ' + rotulo));
      linha.appendChild(botao('mini-btn', '+', function () { mudar(1); }, 'Aumentar ' + rotulo));
    }
    return linha;
  }

  function fichaTV(j) {
    var s = st.status[j];
    var c = el('article', 'ficha');
    c.dataset.jogador = j;
    var topo = el('div', 'ficha-topo');
    topo.appendChild(ARTE.img('retrato_' + j, 'ficha-retrato'));
    var n = el('div', 'ficha-nome');
    n.appendChild(el('h3', '', nome(j)));
    n.appendChild(el('small', '', TEXTOS.personagens[j].papel));
    topo.appendChild(n);
    c.appendChild(topo);
    c.appendChild(barra('Vida', 'vida', s.vida, true, function (d) { enviar('status', { jogador: j, vida: s.vida + d }); }));
    c.appendChild(barra('Coragem', 'coragem', s.coragem, true, function (d) { enviar('status', { jogador: j, coragem: s.coragem + d }); }));
    if (presenca) {
      var p = el('p', 'ficha-presenca' + (presenca[j] ? ' on' : ''), presenca[j] ? 'Com o celular na sala' : 'Celular fora da sala');
      c.appendChild(p);
    }
    var at = st.atividade[j];
    var linha = el('p', 'ficha-status' + (at ? ' ativo' : ''));
    if (at) linha.textContent = 'Investigando: ' + nomeDesafio(at.desafio);
    else {
      var feitos = Object.keys(st.desafios).filter(function (id) { return st.desafios[id].concluidoPor === j; });
      linha.textContent = feitos.length ? 'Resolveu: ' + feitos.map(nomeDesafio).join(', ') : 'Livre';
    }
    c.appendChild(linha);
    var ic = el('div', 'ficha-mochila');
    Object.keys(st.itens[j]).forEach(function (it) {
      if (!st.itens[j][it]) return;
      var im = ARTE.img('item_' + it, 'ficha-item', TEXTOS.itens[it].nome);
      im.title = TEXTOS.itens[it].nome + (st.itens[j][it] > 1 ? ' ×' + st.itens[j][it] : '');
      ic.appendChild(im);
    });
    c.appendChild(ic);
    return c;
  }

  function cartaoDesafio(id) {
    var def = DESAFIOS[id], d = st.desafios[id] || {};
    var c = el('section', 'desafio-cartao' + (d.concluidoPor ? ' feito' : ''));
    var h = el('header', 'desafio-topo');
    h.appendChild(el('h4', '', def.nome));
    var estado;
    if (!def.pronto) estado = 'Chega na próxima fase';
    else if (d.concluidoPor) estado = 'Resolvido por ' + nome(d.concluidoPor) + (d.viaMestre ? ' (ajuda do mestre)' : '');
    else {
      var quem = JOG.filter(function (j) { return st.atividade[j] && st.atividade[j].desafio === id; });
      estado = quem.length ? quem.map(nome).join(', ') + ' investigando' : (d.enviadoPara ? 'Enviado para ' + nome(d.enviadoPara) : 'Ninguém começou');
    }
    h.appendChild(el('span', 'desafio-estado', estado));
    c.appendChild(h);
    if (!def.pronto) { c.classList.add('desligado'); return c; }

    if (!d.concluidoPor) {
      var env = el('div', 'linha-btns');
      env.appendChild(el('span', 'linha-rotulo', 'Enviar para'));
      JOG.forEach(function (j) {
        var b = botao('chip' + (d.enviadoPara === j ? ' marcado' : ''), nome(j), function () {
          if (d.enviadoPara === j) enviar('desafio_cancelar', { desafio: id });
          else enviar('desafio_enviar', { desafio: id, para: j });
        });
        b.setAttribute('aria-pressed', d.enviadoPara === j ? 'true' : 'false');
        env.appendChild(b);
      });
      c.appendChild(env);

      // ajuda: dica e resolver, para um jogador escolhido
      var padrao = alvoResolver[id] || d.enviadoPara || JOG.filter(function (j) { return st.atividade[j] && st.atividade[j].desafio === id; })[0] || 'miguel';
      alvoResolver[id] = padrao;
      var aj = el('div', 'linha-btns');
      aj.appendChild(el('span', 'linha-rotulo', 'Ajudar'));
      JOG.forEach(function (j) {
        var b = botao('chip pequeno' + (padrao === j ? ' marcado' : ''), nome(j), function () { alvoResolver[id] = j; desenharTV(); });
        b.setAttribute('aria-pressed', padrao === j ? 'true' : 'false');
        aj.appendChild(b);
      });
      c.appendChild(aj);
      var usadas = st.dicas[padrao][id] || 0, lib = st.dicas[padrao]['liberada_' + id] || 0;
      var acoes = el('div', 'linha-btns');
      acoes.appendChild(botao('btn mini', 'Liberar dica', function () { enviar('dica_mestre', { desafio: id, para: padrao }); }));
      acoes.appendChild(botao('btn mini', 'Resolver para ' + nome(padrao), function () {
        if (confirm('Resolver "' + def.nome + '" para ' + nome(padrao) + '? A pista vai para o diário dele(a).')) enviar('desafio_mestre', { desafio: id, para: padrao });
      }));
      c.appendChild(acoes);
      c.appendChild(el('p', 'desafio-nota', nome(padrao) + ': ' + usadas + ' dica(s) usada(s)' + (lib ? ', ' + lib + ' liberada(s) pelo mestre' : '') + '. A TV não mostra a resposta nem o texto das dicas.'));
    }
    var fim = el('div', 'linha-btns');
    fim.appendChild(botao('btn mini fraco', 'Reiniciar desafio', function () {
      if (confirm('Reiniciar "' + def.nome + '"? A pista e o item que ele deu saem do diário e da mochila.')) enviar('desafio_reiniciar', { desafio: id });
    }));
    c.appendChild(fim);
    return c;
  }

  function painelCenas() {
    var g = el('div', 'cenas-grade');
    CENAS.ordem.forEach(function (id) {
      var b = botao('cena-btn' + (st.cena === id ? ' marcado' : ''), null, function () { enviar('cena', { cena: id }); });
      b.setAttribute('aria-pressed', st.cena === id ? 'true' : 'false');
      b.appendChild(ARTE.img('cena_' + id, 'cena-mini'));
      b.appendChild(el('span', '', TEXTOS.cenas[id].nome));
      g.appendChild(b);
    });
    return g;
  }

  function listaRegistro(max) {
    var ol = el('ol', 'registro');
    var itens = st.registro.slice(-max).reverse();
    if (!itens.length) ol.appendChild(el('li', 'vazio', 'Nada aconteceu ainda.'));
    itens.forEach(function (r) {
      var li = el('li', 'reg-' + r.tipo);
      li.appendChild(el('span', 'reg-hora', hora(r.t)));
      li.appendChild(el('span', '', textoRegistro(r)));
      ol.appendChild(li);
    });
    return ol;
  }

  // =========================================================
  //  CELULAR DO JOGADOR
  // =========================================================
  function montarCel() {
    var me = cfg.papel;
    document.title = 'Vale das Sombras · ' + nome(me);
    $('celRetrato').appendChild(ARTE.img('retrato_' + me, 'cel-retrato-img', nome(me)));
    $('celNome').textContent = nome(me);
    $('celPapel').textContent = TEXTOS.personagens[me].papel;
    document.querySelectorAll('#cel .tab').forEach(function (b) {
      b.addEventListener('click', function () { abaJog = b.dataset.aba; desenharCel(); });
    });
    $('celAjustes').addEventListener('click', abrirAjustes);
    $('btnRolar').addEventListener('click', function () {
      var b = $('btnRolar'); b.disabled = true;
      SOM.tocar('dado');
      enviar('dado', { valor: rolarD20() });
      setTimeout(function () { b.disabled = false; }, 900);
    });
    $('btnMostrarAreas').addEventListener('click', function () {
      $('celCena').classList.toggle('mostrar-areas');
      $('btnMostrarAreas').setAttribute('aria-pressed', $('celCena').classList.contains('mostrar-areas'));
    });
  }

  function desenharCel(antes, novos) {
    var me = cfg.papel;
    reagir(novos || [], me);

    var s = st.status[me];
    var bs = $('celBarras');
    bs.textContent = '';
    bs.appendChild(barra('Vida', 'vida', s.vida));
    bs.appendChild(barra('Coragem', 'coragem', s.coragem));

    document.querySelectorAll('#cel .tab').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.aba === abaJog ? 'true' : 'false'); });
    document.querySelectorAll('#cel .cel-aba').forEach(function (p) { p.hidden = p.dataset.aba !== abaJog; });

    // pedido do mestre
    var pedido = Object.keys(st.desafios).filter(function (id) { var d = st.desafios[id]; return d.enviadoPara === me && !d.concluidoPor; })[0];
    var bn = $('celPedido');
    bn.hidden = !pedido || (desafioAberto && desafioAberto.id === pedido);
    if (pedido) {
      $('celPedidoTxt').textContent = 'O mestre pediu que você investigue: ' + nomeDesafio(pedido);
      $('celPedidoBtn').onclick = function () { abrirDesafio(pedido); };
    }

    // cena
    desenharCena($('celCena'), tocarArea);
    var c = TEXTOS.cenas[st.cena] || { nome: st.cena, texto: '' };
    $('celCenaNome').textContent = c.nome;
    $('celCenaTexto').textContent = c.texto;
    centralizarCena();

    // mochila
    var m = $('celMochila');
    m.textContent = '';
    var lista = Object.keys(st.itens[me]).filter(function (it) { return st.itens[me][it] > 0; });
    for (var i = 0; i < 9; i++) {
      var it = lista[i];
      var slot = el('li', 'slot' + (it ? ' cheio' : ''));
      if (it) {
        var b = botao('slot-btn', null, (function (it) { return function () { detalheItem(it); }; })(it), TEXTOS.itens[it].nome);
        b.appendChild(ARTE.img('item_' + it, 'slot-img'));
        if (st.itens[me][it] > 1) b.appendChild(el('span', 'slot-qtd', '×' + st.itens[me][it]));
        b.appendChild(el('span', 'slot-nome', TEXTOS.itens[it].nome));
        slot.appendChild(b);
      }
      m.appendChild(slot);
    }

    // diário
    var di = $('celDiario');
    di.textContent = '';
    if (!st.pistas[me].length) di.appendChild(el('li', 'vazio', 'Nenhuma pista ainda. Explore a cena e toque nos objetos.'));
    st.pistas[me].forEach(function (p) {
      var li = el('li', 'pista');
      li.appendChild(el('h4', '', TEXTOS.pistas[p].titulo));
      li.appendChild(el('p', '', TEXTOS.pistas[p].texto));
      var ja = st.compartilhadas.some(function (x) { return x.pista === p; });
      var b = botao('btn mini', ja ? 'O grupo já viu' : 'Mostrar ao grupo', function () { enviar('pista_compartilhar', { pista: p }); aviso('A pista aparece na TV.'); });
      b.disabled = ja;
      li.appendChild(b);
      di.appendChild(li);
    });
    var gr = $('celGrupo');
    gr.textContent = '';
    var deOutros = st.compartilhadas.filter(function (x) { return x.de !== me; });
    if (!deOutros.length) gr.appendChild(el('li', 'vazio', 'Quando alguém mostrar uma pista, ela aparece aqui.'));
    deOutros.forEach(function (x) {
      var li = el('li', 'pista');
      li.appendChild(el('h4', '', TEXTOS.pistas[x.pista].titulo));
      li.appendChild(el('p', '', TEXTOS.pistas[x.pista].texto));
      li.appendChild(el('small', '', 'Mostrada por ' + nome(x.de)));
      gr.appendChild(li);
    });

    // dado
    var dd = $('celDado');
    dd.className = 'tv-dado' + (st.dado ? ' ' + ESTADO.faixaD20(st.dado.valor).cls : '');
    dd.querySelector('.d-num').textContent = st.dado ? st.dado.valor : '–';
    dd.querySelector('.d-txt').textContent = st.dado ? nome(st.dado.autor) + ' rolou D20 · ' + ESTADO.faixaD20(st.dado.valor).nome : 'Ninguém rolou ainda';

    // desafio aberto: acompanha o que o mestre fez
    if (desafioAberto) acompanharDesafio(me);
  }

  // Reações a eventos novos (som, aviso, mestre resolvendo).
  function reagir(novos, me) {
    novos.forEach(function (ev) {
      var d = ev.dados || {};
      if (ev.tipo === 'desafio_enviar' && d.para === me) { SOM.tocar('alerta'); aviso('O mestre enviou um desafio para você: ' + nomeDesafio(d.desafio), 'bom'); if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(120); }
      if (ev.tipo === 'dica_mestre' && d.para === me) { SOM.tocar('dica'); aviso('O mestre liberou uma dica para você.', 'bom'); }
      if (ev.tipo === 'desafio_mestre' && d.para === me && !(desafioAberto && desafioAberto.id === d.desafio)) aviso('O mestre resolveu "' + nomeDesafio(d.desafio) + '" para você. Veja o diário.', 'bom');
      if (ev.tipo === 'cena') SOM.tocar('virar');
      if (ev.tipo === 'pista_compartilhar' && ev.autor !== me) aviso(nome(ev.autor) + ' mostrou uma pista ao grupo.');
      if (ev.tipo === 'item_dar' && d.para === me) aviso(nome(ev.autor) + ' te deu: ' + TEXTOS.itens[d.item].nome, 'bom');
    });
  }

  function centralizarCena() {
    var r = $('celCenaRolagem');
    if (r.dataset.cena === st.cena) return;
    r.dataset.cena = st.cena;
    requestAnimationFrame(function () { r.scrollLeft = (r.scrollWidth - r.clientWidth) / 2; });
  }

  function tocarArea(area) {
    var p = area.acao.split(':'), tipo = p[0], alvo = p[1];
    var o = TEXTOS.objetos[alvo] || TEXTOS.objetos[area.id] || {};
    if (tipo === 'desafio') abrirDesafio(alvo);
    else if (tipo === 'olhar') folha(o.nome, o.texto);
    else if (tipo === 'ir') folha(o.nome, o.aviso || o.texto);
    else if (tipo === 'embreve') folha(o.nome, o.texto + '\n\n' + (o.emBreve || ''));
  }

  function folha(titulo, texto, extra) {
    var f = $('folha');
    $('folhaTitulo').textContent = titulo || '';
    var c = $('folhaTexto');
    c.textContent = '';
    String(texto || '').split('\n\n').forEach(function (par) { if (par) c.appendChild(el('p', '', par)); });
    var x = $('folhaExtra');
    x.textContent = '';
    if (extra) x.appendChild(extra);
    f.hidden = false;
    $('folhaFechar').focus();
  }
  function fecharFolha() { $('folha').hidden = true; }

  function detalheItem(it) {
    var me = cfg.papel;
    var box = el('div', 'item-acoes');
    box.appendChild(ARTE.img('item_' + it, 'item-grande', TEXTOS.itens[it].nome));
    var dar = el('div', 'linha-btns');
    dar.appendChild(el('span', 'linha-rotulo', 'Dar para'));
    JOG.filter(function (j) { return j !== me; }).forEach(function (j) {
      dar.appendChild(botao('chip', nome(j), function () { enviar('item_dar', { item: it, para: j }); fecharFolha(); aviso('Você deu ' + TEXTOS.itens[it].nome + ' para ' + nome(j) + '.'); }));
    });
    box.appendChild(dar);
    folha(TEXTOS.itens[it].nome, TEXTOS.itens[it].texto, box);
  }

  // ---------- desafio em tela cheia ----------
  // Cada desafio: a classe do minigame (carregada pelo seu arquivo).
  var JOGOS = {
    caixa: function () { return CAIXA.Caixa; },
    carta: function () { return CARTA.Carta; },
    relogio: function () { return RELOGIO.Relogio; }
  };
  function textoJaFeito(id, quem) {
    var t = TEXTOS[id];
    return (t.jaAberta || t.jaFeito)(nome(quem));
  }
  function abrirDesafio(id) {
    var me = cfg.papel;
    if (!DESAFIOS[id] || !DESAFIOS[id].pronto || !JOGOS[id]) { aviso('Este desafio chega na próxima fase.'); return; }
    if (desafioAberto) fecharDesafio();
    var d = st.desafios[id] || {};
    var ov = $('desafio');
    $('desafioTitulo').textContent = TEXTOS[id].titulo;
    ov.hidden = false;
    document.body.classList.add('com-desafio');
    var corpo = $('desafioCorpo');
    var jaPorOutro = d.concluidoPor && d.concluidoPor !== me;
    var Jogo = JOGOS[id]();
    var jogo = new Jogo(corpo, {
      chaveLocal: 'vds1_' + id + '_' + cfg.sala + '_' + me + '_' + (d.reinicio || '0'),
      concluida: d.concluidoPor ? (jaPorOutro ? textoJaFeito(id, d.concluidoPor) : true) : null,
      dicasUsadas: st.dicas[me][id] || 0,
      dicasLiberadas: st.dicas[me]['liberada_' + id] || 0,
      som: SOM,
      aoAbrirDica: function (n) { enviar('desafio_dica', { desafio: id, n: n }); },
      aoConcluir: function () { enviar('desafio_concluiu', { desafio: id }); },
      aoFechar: fecharDesafio
    });
    desafioAberto = { id: id, jogo: jogo, reinicio: d.reinicio || '0', concluido: !!d.concluidoPor };
    if (!d.concluidoPor) enviar('desafio_abriu', { desafio: id });
    $('celPedido').hidden = true;
  }
  function fecharDesafio() {
    if (!desafioAberto) return;
    var id = desafioAberto.id;
    desafioAberto.jogo.destruir();
    desafioAberto = null;
    $('desafio').hidden = true;
    document.body.classList.remove('com-desafio');
    enviar('desafio_fechou', { desafio: id });
  }
  function acompanharDesafio(me) {
    var a = desafioAberto, d = st.desafios[a.id] || {};
    if ((d.reinicio || '0') !== a.reinicio) {
      fecharDesafio();
      aviso('O mestre reiniciou o desafio.');
      return;
    }
    a.jogo.liberarDicas(st.dicas[me]['liberada_' + a.id] || 0);
    if (d.concluidoPor && !a.concluido) {
      a.concluido = true;
      if (d.concluidoPor === me && d.viaMestre) a.jogo.resolverPeloMestre();
      else if (d.concluidoPor !== me) {
        a.jogo.mostrarAberta(textoJaFeito(a.id, d.concluidoPor), true);
        aviso(textoJaFeito(a.id, d.concluidoPor));
      }
    }
  }

  // ---------- convite (QR code para os celulares) ----------
  function convidar() {
    var box = el('div', 'convite');
    if (cfg.modo !== 'online') {
      box.appendChild(el('p', '', 'A sala está no modo "só este computador". Para os celulares entrarem, volte à entrada e escolha "Celulares e TV separados".'));
    } else if (location.protocol === 'file:') {
      box.appendChild(el('p', '', 'Este arquivo foi aberto direto do computador, então os celulares não conseguem abrir o mesmo endereço. Use o site publicado para convidar.'));
    } else {
      var link = linkConvite();
      try {
        var q = qrcode(0, 'M');
        q.addData(link);
        q.make();
        var qr = el('div', 'qr');
        qr.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); // SVG gerado aqui, sem dado de fora
        box.appendChild(qr);
      } catch (e) {}
      box.appendChild(el('p', '', 'Aponte a câmera do celular para o código, abra o link e escolha o personagem.'));
      var l = el('p', 'convite-link', link);
      box.appendChild(l);
      box.appendChild(botao('btn mini', 'Copiar link', function () {
        try { navigator.clipboard.writeText(link); aviso('Link copiado.'); } catch (e) { aviso(link); }
      }));
    }
    folha('Convidar jogadores · sala ' + cfg.sala, '', box);
  }

  // ---------- ajustes ----------
  function abrirAjustes() {
    var s = SOM.cfg();
    $('ajSom').checked = s.ligado;
    $('ajVolume').value = Math.round(s.volume * 100);
    $('ajCalmo').checked = !!cfg.calmo;
    $('ajApagar').hidden = cfg.papel !== 'pai';
    $('ajustes').hidden = false;
  }
  function ligarAjustes() {
    $('ajSom').addEventListener('change', function () { SOM.definir({ ligado: this.checked }); });
    $('ajVolume').addEventListener('input', function () { SOM.definir({ volume: this.value / 100 }); });
    $('ajVolume').addEventListener('change', function () { SOM.tocar('clique'); });
    $('ajCalmo').addEventListener('change', function () { cfg.calmo = this.checked; salvarCfg(); aplicarCalmo(); });
    $('ajFechar').addEventListener('click', function () { $('ajustes').hidden = true; });
    $('ajSair').addEventListener('click', function () { location.href = location.pathname; });
    $('ajApagar').addEventListener('click', function () {
      if (confirm('Apagar tudo o que aconteceu na sala ' + cfg.sala + ' neste navegador? (só para testes)')) { rede.apagarTudo(); $('ajustes').hidden = true; }
    });
    $('folhaFechar').addEventListener('click', fecharFolha);
    $('folha').addEventListener('click', function (e) { if (e.target === this) fecharFolha(); });
    $('desafioFechar').addEventListener('click', fecharDesafio);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('folha').hidden) fecharFolha();
      else if (!$('ajustes').hidden) $('ajustes').hidden = true;
      else if (desafioAberto) fecharDesafio();
    });
  }
  function aplicarCalmo() { document.body.classList.toggle('calmo', !!cfg.calmo); }

  // ---------- início ----------
  document.addEventListener('DOMContentLoaded', function () {
    ligarAjustes();
    aplicarCalmo();
    var papel = params.get('papel');
    var sala = params.get('sala');
    var modo = params.get('modo');
    if (modo === 'online' || modo === 'local') { cfg.modo = modo; salvarCfg(); }
    var s = String(sala || cfg.sala || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
    if (sala && s.length >= 4) { cfg.sala = s; salvarCfg(); }
    if (papel && (papel === 'pai' || JOG.indexOf(papel) >= 0)) {
      entrar(papel, s.length >= 4 ? s : 'AUGUSTO1');
    } else telaEntrada();
  });

  window.VDS1 = { estado: function () { return st; } };
})();
