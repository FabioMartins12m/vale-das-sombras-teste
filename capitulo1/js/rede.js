/* Como os aparelhos conversam.
 *
 * FASE 1: modo LOCAL. Os eventos ficam no armazenamento do navegador e passam
 * entre abas/janelas do MESMO navegador (TV numa janela, celulares em outras).
 * Serve para jogar e testar tudo sem mexer no banco.
 *
 * FASE 4: modo SUPABASE, com os mesmos eventos na tabela rpg_events, depois da
 * migração aprovada pelo Fábio (sql/migracao_capitulo1.sql). Os tipos novos
 * (desafio, pista, progresso) NÃO são enviados ao banco antes disso.
 */
(function () {
  'use strict';

  function Local(sala) {
    this.chave = 'vds1_eventos_' + sala;
    this.ouvintes = [];
    var self = this;
    window.addEventListener('storage', function (e) {
      if (e.key === self.chave) self.avisar();
    });
  }
  Local.prototype.ler = function () {
    try { return JSON.parse(localStorage.getItem(this.chave) || '[]'); } catch (e) { return []; }
  };
  Local.prototype.enviar = function (autor, tipo, dados) {
    var lista = this.ler();
    lista.push({
      id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
      autor: autor, tipo: tipo, dados: dados || {}, t: Date.now()
    });
    try {
      localStorage.setItem(this.chave, JSON.stringify(lista));
    } catch (e) {
      return Promise.reject(new Error('Não deu para salvar neste navegador.'));
    }
    this.avisar();
    return Promise.resolve();
  };
  Local.prototype.aoMudar = function (fn) { this.ouvintes.push(fn); fn(this.ler()); };
  Local.prototype.avisar = function () {
    var l = this.ler();
    this.ouvintes.forEach(function (fn) { fn(l); });
  };
  Local.prototype.apagarTudo = function () {
    localStorage.removeItem(this.chave);
    this.avisar();
  };

  window.REDE = { Local: Local };
})();

/* ===================== MODO ONLINE (Supabase) =====================
 * Mesmos eventos, gravados na tabela public.rpg_events. Cada tipo do jogo vira
 * um "kind" do banco (coluna kind) e o resto vai no payload:
 *   cena  -> scene     dado -> roll     item_dar -> item     status -> status
 *   pista_compartilhar -> clue
 *   desafio_enviar/cancelar/mestre/reiniciar, dica_mestre -> challenge
 *   desafio_abriu/fechou/dica/concluiu                     -> progress
 * scene, roll e item o banco já aceita; status, clue, challenge e progress só
 * depois da migração (sql/migracao_capitulo1.sql), que o Fábio aprova antes.
 * Atualiza a cada 2 s; o Realtime do Supabase avisa na hora quando chega evento
 * novo (se cair, a consulta de 2 em 2 s continua). Presença também pelo Realtime.
 */
(function () {
  'use strict';
  var TABELA = 'rpg_events';
  var SIMPLES = { cena: 'scene', dado: 'roll', status: 'status', pista_compartilhar: 'clue' };
  var DESAFIO = ['desafio_enviar', 'desafio_cancelar', 'desafio_mestre', 'desafio_reiniciar', 'dica_mestre'];
  var PROGRESSO = ['desafio_abriu', 'desafio_fechou', 'desafio_dica', 'desafio_concluiu'];

  function paraBanco(tipo, dados) {
    dados = dados || {};
    if (SIMPLES[tipo]) return { kind: SIMPLES[tipo], payload: dados };
    if (tipo === 'item_dar') return { kind: 'item', payload: Object.assign({ acao: 'dar' }, dados) };
    if (DESAFIO.indexOf(tipo) >= 0) return { kind: 'challenge', payload: Object.assign({ acao: tipo }, dados) };
    if (PROGRESSO.indexOf(tipo) >= 0) return { kind: 'progress', payload: Object.assign({ acao: tipo }, dados) };
    return null;
  }
  function doBanco(l) {
    var p = l.payload && typeof l.payload === 'object' ? l.payload : {};
    var tipo = null, dados = Object.assign({}, p);
    if (l.kind === 'scene') tipo = 'cena';
    else if (l.kind === 'roll') tipo = 'dado';
    else if (l.kind === 'status') tipo = 'status';
    else if (l.kind === 'clue') tipo = 'pista_compartilhar';
    else if (l.kind === 'item' && p.acao === 'dar') tipo = 'item_dar';
    else if (l.kind === 'challenge' && DESAFIO.indexOf(p.acao) >= 0) tipo = p.acao;
    else if (l.kind === 'progress' && PROGRESSO.indexOf(p.acao) >= 0) tipo = p.acao;
    if (!tipo) return null; // evento de outra versão do jogo: ignorado
    delete dados.acao;
    return { id: 'b' + l.id, n: l.id, autor: l.actor, tipo: tipo, dados: dados, t: Date.parse(l.created_at) || Date.now() };
  }

  function explicar(err, kind) {
    var msg = String((err && (err.message || err.error_description)) || err || 'erro');
    var cod = err && err.code;
    if (cod === '23514' || /check constraint/i.test(msg)) {
      return 'O banco ainda não aceita este tipo de evento (' + (kind || '?') + '). Falta aplicar a migração do Capítulo 1.';
    }
    if (cod === '42501' || /row-level security|permission denied/i.test(msg)) return 'O banco recusou pela regra de segurança (RLS).';
    if (/Invalid API key|apikey|JWT/i.test(msg) || (err && err.status === 401)) return 'Chave recusada. Confira a Publishable key em js/config.js.';
    if (/fetch|network|abort|timeout|Load failed/i.test(msg)) return 'Sem resposta do Supabase. Confira a internet.';
    return msg;
  }
  function tempoLimite(ms) {
    if (window.AbortSignal && AbortSignal.timeout) return AbortSignal.timeout(ms);
    var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal;
  }

  function Supabase(url, chave, sala, quem) {
    if (!window.supabase || !window.supabase.createClient) throw new Error('A biblioteca do Supabase não carregou.');
    this.cliente = window.supabase.createClient(url, chave, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    this.sala = sala; this.quem = quem;
    this.eventos = []; this.vistos = {}; this.ultimo = 0;
    this.ouvintes = []; this.aoConexao = function () {}; this.aoPresenca = function () {};
    this.falhas = 0; this.buscando = false; this.online = true;
  }
  Supabase.prototype.iniciar = function () {
    var self = this;
    this.aoConexao('conectando');
    // a consulta de 2 em 2 s começa mesmo se a primeira falhar: volta sozinho quando a internet voltar
    this.timer = setInterval(function () { self.buscar().catch(function () {}); }, 2000);
    this.ligarRealtime();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) self.buscar().catch(function () {}); });
    return this.buscar().catch(function () {});
  };
  Supabase.prototype.buscar = function () {
    var self = this;
    if (this.buscando) { this.deNovo = true; return Promise.resolve(); }
    this.buscando = true;
    return this.cliente.from(TABELA).select('*').eq('room', this.sala).gt('id', this.ultimo)
      .order('id', { ascending: true }).limit(1000).retry(false).abortSignal(tempoLimite(8000))
      .then(function (r) {
        self.buscando = false;
        if (r.error) throw r.error;
        var novos = 0;
        (r.data || []).forEach(function (l) {
          if (l.room !== self.sala) return;
          if (l.id > self.ultimo) self.ultimo = l.id;
          var ev = doBanco(l);
          if (!ev || self.vistos[ev.id]) return;
          self.vistos[ev.id] = true;
          self.eventos.push(ev);
          novos++;
        });
        self.falhas = 0;
        self.aoConexao('conectado');
        if (novos || !self.primeiro) { self.primeiro = true; self.avisar(); }
        if (self.deNovo) { self.deNovo = false; self.buscar().catch(function () {}); }
      }, function (e) {
        self.deNovo = false;
        self.buscando = false;
        self.falhas++;
        if (self.falhas >= 2 || !self.primeiro) self.aoConexao('erro', explicar(e));
        throw e;
      });
  };
  Supabase.prototype.ligarRealtime = function () {
    var self = this;
    try {
      var canal = this.cliente.channel('vds1-' + this.sala, { config: { presence: { key: this.quem + '-' + Math.random().toString(36).slice(2, 8) } } });
      canal.on('postgres_changes', { event: 'INSERT', schema: 'public', table: TABELA, filter: 'room=eq.' + this.sala }, function () {
        self.buscar().catch(function () {});
      });
      canal.on('presence', { event: 'sync' }, function () {
        var st = canal.presenceState(), nomes = {};
        Object.keys(st).forEach(function (k) { st[k].forEach(function (m) { if (m && m.quem) nomes[m.quem] = true; }); });
        self.aoPresenca(nomes);
      });
      canal.subscribe(function (s) {
        if (s === 'SUBSCRIBED') canal.track({ quem: self.quem });
        if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') self.aoPresenca(null);
      });
      this.canal = canal;
    } catch (e) { this.aoPresenca(null); }
  };
  Supabase.prototype.enviar = function (autor, tipo, dados) {
    var self = this, b = paraBanco(tipo, dados);
    if (!b) return Promise.reject(new Error('Tipo de evento desconhecido: ' + tipo));
    return this.cliente.from(TABELA).insert({ room: this.sala, actor: autor, kind: b.kind, payload: b.payload })
      .abortSignal(tempoLimite(8000))
      .then(function (r) {
        if (r.error) throw new Error(explicar(r.error, b.kind));
        return self.buscar().catch(function () {});
      }, function (e) { throw new Error(explicar(e, b.kind)); });
  };
  Supabase.prototype.aoMudar = function (fn) { this.ouvintes.push(fn); };
  Supabase.prototype.avisar = function () {
    var l = this.eventos.slice();
    this.ouvintes.forEach(function (fn) { fn(l); });
  };
  Supabase.prototype.apagarTudo = function () {
    alert('No modo online a sala não pode ser apagada pelo site (o banco não deixa). Para recomeçar, use outro código de sala.');
  };

  window.REDE.Supabase = Supabase;
  window.REDE._paraBanco = paraBanco;
  window.REDE._doBanco = doBanco;
})();
