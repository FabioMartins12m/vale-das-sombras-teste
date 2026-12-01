/* Estado da sala, recalculado a partir dos eventos (em ordem).
 * Função pura: o mesmo registro de eventos dá o mesmo estado em todo aparelho,
 * depois de atualizar a página ou de reconectar.
 *
 * Evento: { id, autor, tipo, dados, t }
 * autor: 'pai' (mestre) ou um jogador. Só o mestre pode: cena, enviar/cancelar
 * desafio, resolver por alguém, reiniciar, dar dica, mudar vida/coragem.
 */
(function (raiz) {
  'use strict';
  var JOGADORES = ['miguel', 'vitoria', 'natasha'];
  var MESTRE = 'pai';
  var MAX = 10;

  function novo() {
    var st = {
      cena: 'jantar',
      desafios: {},
      pistas: {}, itens: {}, status: {}, dicas: {},
      compartilhadas: [],
      atividade: {},
      dado: null,
      registro: [],
      vistos: {}
    };
    JOGADORES.forEach(function (j) {
      st.pistas[j] = []; st.itens[j] = {}; st.dicas[j] = {};
      st.status[j] = { vida: MAX, coragem: MAX };
    });
    // Mochila inicial de teste (a mesma do protótipo).
    st.itens.miguel.lanterna = 1;
    st.itens.vitoria.pergaminho = 1;
    st.itens.natasha.chave = 1;
    return st;
  }

  function desafio(st, id) {
    if (!st.desafios[id]) st.desafios[id] = { enviadoPara: null, concluidoPor: null, viaMestre: false, concedido: [] };
    return st.desafios[id];
  }
  function registrar(st, ev, tipo, dados) {
    st.registro.push({ tipo: tipo, dados: dados, autor: ev.autor, t: ev.t });
    if (st.registro.length > 300) st.registro.shift();
  }
  function ehJogador(j) { return JOGADORES.indexOf(j) >= 0; }
  function limitar(v) { v = Math.round(Number(v)); return isNaN(v) ? null : Math.max(0, Math.min(MAX, v)); }

  // Dá as recompensas UMA vez só, para quem concluiu.
  function conceder(st, id, quem, cfgDesafio) {
    var d = desafio(st, id);
    if (d.concluidoPor) return false;
    d.concluidoPor = quem;
    d.concedido = [];
    (cfgDesafio.recompensa || []).forEach(function (p) {
      if (st.pistas[quem].indexOf(p) < 0) { st.pistas[quem].push(p); d.concedido.push({ pista: p, para: quem }); }
    });
    if (cfgDesafio.item) {
      st.itens[quem][cfgDesafio.item] = (st.itens[quem][cfgDesafio.item] || 0) + 1;
      d.concedido.push({ item: cfgDesafio.item, para: quem });
    }
    delete st.atividade[quem];
    return true;
  }

  function aplicar(st, ev, enigmas) {
    if (!ev || st.vistos[ev.id]) return st;
    st.vistos[ev.id] = true;
    var a = ev.autor, d = ev.dados || {};
    var mestre = a === MESTRE;
    if (!mestre && !ehJogador(a)) return st;
    var cfg = d.desafio && enigmas && enigmas[d.desafio];

    switch (ev.tipo) {
      case 'cena':
        if (!mestre || typeof d.cena !== 'string') return st;
        // cena que o capítulo não conhece (ex.: evento do protótipo antigo na mesma sala) é ignorada
        if (typeof CENAS !== 'undefined' && !CENAS[d.cena]) return st;
        st.cena = d.cena;
        registrar(st, ev, 'cena', { cena: d.cena });
        break;

      case 'desafio_enviar':
        if (!mestre || !cfg || !ehJogador(d.para)) return st;
        desafio(st, d.desafio).enviadoPara = d.para;
        registrar(st, ev, 'enviou', { desafio: d.desafio, para: d.para });
        break;

      case 'desafio_cancelar':
        if (!mestre || !cfg) return st;
        desafio(st, d.desafio).enviadoPara = null;
        break;

      case 'desafio_abriu':
        if (!ehJogador(a) || !cfg) return st;
        st.atividade[a] = { desafio: d.desafio, t: ev.t };
        if (!desafio(st, d.desafio).concluidoPor) registrar(st, ev, 'abriu', { desafio: d.desafio });
        break;

      case 'desafio_fechou':
        if (!ehJogador(a)) return st;
        if (st.atividade[a] && st.atividade[a].desafio === d.desafio) delete st.atividade[a];
        break;

      case 'desafio_dica':
        // jogador usou a dica n (1, 2, 3)
        if (!ehJogador(a) || !cfg) return st;
        var n = Math.round(d.n);
        if (!(n >= 1 && n <= (cfg.dicasEm || []).length)) return st;
        st.dicas[a][d.desafio] = Math.max(st.dicas[a][d.desafio] || 0, n);
        registrar(st, ev, 'dica', { desafio: d.desafio, n: n });
        break;

      case 'dica_mestre':
        // mestre libera a próxima dica para alguém, sem esperar o tempo
        if (!mestre || !cfg || !ehJogador(d.para)) return st;
        var lib = st.dicas[d.para]['liberada_' + d.desafio] || 0;
        st.dicas[d.para]['liberada_' + d.desafio] = Math.min((cfg.dicasEm || []).length, lib + 1);
        registrar(st, ev, 'dicaMestre', { desafio: d.desafio, para: d.para });
        break;

      case 'desafio_concluiu':
        if (!ehJogador(a) || !cfg) return st;
        if (conceder(st, d.desafio, a, cfg)) registrar(st, ev, 'concluiu', { desafio: d.desafio, quem: a });
        break;

      case 'desafio_mestre':
        // mestre resolve por alguém que ficou preso
        if (!mestre || !cfg || !ehJogador(d.para)) return st;
        if (conceder(st, d.desafio, d.para, cfg)) {
          desafio(st, d.desafio).viaMestre = true;
          registrar(st, ev, 'concluiu', { desafio: d.desafio, quem: d.para, viaMestre: true });
        }
        break;

      case 'desafio_reiniciar':
        // para testar de novo: devolve o que o desafio tinha dado
        if (!mestre || !cfg) return st;
        var dd = desafio(st, d.desafio);
        dd.concedido.forEach(function (c) {
          if (c.pista) {
            st.pistas[c.para] = st.pistas[c.para].filter(function (p) { return p !== c.pista; });
            st.compartilhadas = st.compartilhadas.filter(function (s) { return !(s.pista === c.pista && s.de === c.para); });
          }
          if (c.item && st.itens[c.para][c.item]) st.itens[c.para][c.item]--;
        });
        st.desafios[d.desafio] = { enviadoPara: null, concluidoPor: null, viaMestre: false, concedido: [], reinicio: ev.id };
        JOGADORES.forEach(function (j) {
          delete st.dicas[j][d.desafio]; delete st.dicas[j]['liberada_' + d.desafio];
          if (st.atividade[j] && st.atividade[j].desafio === d.desafio) delete st.atividade[j];
        });
        registrar(st, ev, 'reiniciou', { desafio: d.desafio });
        break;

      case 'pista_compartilhar':
        if (!ehJogador(a) || st.pistas[a].indexOf(d.pista) < 0) return st;
        if (st.compartilhadas.some(function (s) { return s.pista === d.pista; })) return st;
        st.compartilhadas.push({ pista: d.pista, de: a, t: ev.t });
        registrar(st, ev, 'compartilhou', { pista: d.pista });
        break;

      case 'status':
        if (!mestre || !ehJogador(d.jogador)) return st;
        var v = limitar(d.vida), c = limitar(d.coragem);
        if (v !== null) st.status[d.jogador].vida = v;
        if (c !== null) st.status[d.jogador].coragem = c;
        break;

      case 'item_dar':
        if (!ehJogador(a) || !ehJogador(d.para) || d.para === a) return st;
        if (!(st.itens[a][d.item] > 0)) return st;
        st.itens[a][d.item]--;
        st.itens[d.para][d.item] = (st.itens[d.para][d.item] || 0) + 1;
        registrar(st, ev, 'deu', { item: d.item, para: d.para });
        break;

      case 'dado':
        var val = d.valor;
        if (!(Number.isInteger(val) && val >= 1 && val <= 20)) return st;
        st.dado = { autor: a, valor: val, id: ev.id };
        registrar(st, ev, 'dado', { valor: val });
        break;
    }
    return st;
  }

  function faixaD20(v) {
    if (v === 1) return { nome: 'Falha crítica', cls: 'critfalha' };
    if (v <= 9) return { nome: 'Falha', cls: 'falha' };
    if (v <= 14) return { nome: 'Sucesso parcial', cls: 'parcial' };
    if (v <= 19) return { nome: 'Sucesso', cls: 'sucesso' };
    return { nome: 'Sucesso crítico', cls: 'critsucesso' };
  }

  var API = { JOGADORES: JOGADORES, MESTRE: MESTRE, MAX: MAX, novo: novo, aplicar: aplicar, faixaD20: faixaD20 };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.ESTADO = API;
})(this);
