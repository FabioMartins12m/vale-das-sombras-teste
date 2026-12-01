/* Vale das Sombras — camada de dados (Supabase).
 *
 * Tudo o que acontece na sala vira uma LINHA na tabela public.rpg_events
 * (um "evento"). O estado da sala (cenário, inventários, dados) é sempre
 * recalculado lendo os eventos em ordem. Assim, atualizar a página ou entrar
 * atrasado dá o mesmo resultado em todos os aparelhos.
 *
 * Os nomes das colunas ficam TODOS aqui, em COLUNAS. Se o banco tiver nomes
 * diferentes, é só trocar aqui.
 */
(function () {
  'use strict';

  var TABELA = 'rpg_events';

  // Nome da coluna no banco para cada papel.
  // Conferidos no banco real e no supabase.sql (ver sql/README.md).
  var COLUNAS = {
    id: 'id',
    sala: 'room',
    autor: 'actor',
    tipo: 'kind',
    dados: 'payload',
    criado: 'created_at'
  };

  var POR_CONSULTA = 500;

  function criarCliente(url, chave) {
    if (!window.supabase || !window.supabase.createClient) {
      throw new Error('A biblioteca do Supabase não carregou (js/vendor/supabase.min.js).');
    }
    return window.supabase.createClient(url, chave, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 2 } }
    });
  }

  // Converte a linha do banco no formato que o app usa.
  function lerLinha(l) {
    var dados = l[COLUNAS.dados];
    if (typeof dados === 'string') {
      try { dados = JSON.parse(dados); } catch (e) { dados = {}; }
    }
    return {
      id: l[COLUNAS.id],
      sala: l[COLUNAS.sala],
      autor: l[COLUNAS.autor],
      tipo: l[COLUNAS.tipo],
      dados: dados && typeof dados === 'object' ? dados : {},
      criado: l[COLUNAS.criado] || null
    };
  }

  // Traduz erro do Supabase/PostgREST para português, com a pista certa.
  function explicarErro(err) {
    if (!err) return 'Erro desconhecido.';
    var msg = String(err.message || err.error_description || err);
    var cod = err.code || '';
    if (/Failed to fetch|NetworkError|Load failed|fetch/i.test(msg) && !cod) {
      return 'Sem resposta do Supabase. Confira a internet e a Project URL.';
    }
    if (cod === 'PGRST204' || /Could not find the '.*' column/i.test(msg)) {
      return 'A tabela não tem uma coluna que o site usa (' + msg + '). Os nomes das colunas precisam ser ajustados em js/supabase.js.';
    }
    if (cod === '42703' || /column .* does not exist/i.test(msg)) {
      return 'Coluna não existe na tabela: ' + msg;
    }
    if (cod === 'PGRST205' || cod === '42P01' || /relation .* does not exist|Could not find the table/i.test(msg)) {
      return 'A tabela public.rpg_events não foi encontrada neste projeto.';
    }
    if (cod === '42501' || /row-level security|permission denied/i.test(msg)) {
      return 'O banco recusou pela regra de segurança (RLS): ' + msg;
    }
    if (/Invalid API key|No API key|JWT|apikey/i.test(msg) || err.status === 401) {
      return 'Chave recusada. Confira a Publishable key.';
    }
    return msg;
  }

  function tempoLimite(ms) {
    if (window.AbortSignal && AbortSignal.timeout) return AbortSignal.timeout(ms);
    var c = new AbortController();
    setTimeout(function () { c.abort(); }, ms);
    return c.signal;
  }

  function Sala(url, chave, sala) {
    this.cliente = criarCliente(url, chave);
    this.sala = sala;
    this.vistos = new Set();
    this.ultimoId = null;     // usado quando o id é número (busca só os novos)
    this.idNumerico = null;   // descoberto na primeira leitura
  }

  // Busca os eventos novos desta sala. Devolve só os que ainda não tinham vindo.
  Sala.prototype.buscarNovos = async function () {
    var q = this.cliente.from(TABELA).select('*').eq(COLUNAS.sala, this.sala);
    if (this.idNumerico && this.ultimoId !== null) {
      q = q.gt(COLUNAS.id, this.ultimoId);
    }
    // Sem nova tentativa embutida da biblioteca (ela segura a consulta por
    // vários segundos): a própria consulta de 2 em 2 s já tenta de novo.
    q = q.order(COLUNAS.id, { ascending: true }).limit(POR_CONSULTA)
      .retry(false).abortSignal(tempoLimite(8000));
    var r = await q;
    if (r.error) throw r.error;
    var linhas = r.data || [];
    if (this.idNumerico === null && linhas.length) {
      this.idNumerico = typeof linhas[0][COLUNAS.id] === 'number';
    }
    var novos = [];
    for (var i = 0; i < linhas.length; i++) {
      var ev = lerLinha(linhas[i]);
      // Defesa: nunca aceitar evento de outra sala, mesmo que o filtro falhe.
      if (ev.sala !== this.sala) continue;
      if (this.vistos.has(String(ev.id))) continue;
      this.vistos.add(String(ev.id));
      if (this.idNumerico && (this.ultimoId === null || ev.id > this.ultimoId)) this.ultimoId = ev.id;
      novos.push(ev);
    }
    // id que não é número (uuid): a ordem vem pela data de criação.
    if (!this.idNumerico) {
      novos.sort(function (a, b) { return String(a.criado || '').localeCompare(String(b.criado || '')); });
    }
    // Se veio a página cheia, há mais: busca o resto na mesma chamada.
    if (this.idNumerico && linhas.length === POR_CONSULTA) {
      var resto = await this.buscarNovos();
      novos = novos.concat(resto);
    }
    return novos;
  };

  // Grava um evento. Não pede a linha de volta (só precisa da permissão de INSERT).
  Sala.prototype.enviar = async function (autor, tipo, dados) {
    var linha = {};
    linha[COLUNAS.sala] = this.sala;
    linha[COLUNAS.autor] = autor;
    linha[COLUNAS.tipo] = tipo;
    linha[COLUNAS.dados] = dados || {};
    var r = await this.cliente.from(TABELA).insert(linha).abortSignal(tempoLimite(8000));
    if (r.error) throw r.error;
  };

  // Presença: canal do Supabase Realtime por sala. Quem está com o site aberto
  // aparece; fechou a aba ou perdeu a conexão, some. Não grava nada no banco.
  Sala.prototype.presenca = function (jogador, aoMudar, aoStatus) {
    var canal = this.cliente.channel('vds-presenca-' + this.sala, {
      config: { presence: { key: jogador + '-' + Math.random().toString(36).slice(2, 8) } }
    });
    canal.on('presence', { event: 'sync' }, function () {
      var nomes = new Set(), st = canal.presenceState();
      Object.keys(st).forEach(function (k) {
        st[k].forEach(function (m) { if (m && m.jogador) nomes.add(m.jogador); });
      });
      aoMudar(nomes);
    });
    canal.subscribe(function (st) {
      aoStatus(st);
      if (st === 'SUBSCRIBED') canal.track({ jogador: jogador });
    });
    this.canal = canal;
  };
  Sala.prototype.sairPresenca = function () {
    if (this.canal) { this.cliente.removeChannel(this.canal); this.canal = null; }
  };

  window.VDS_DADOS = {
    TABELA: TABELA,
    COLUNAS: COLUNAS,
    Sala: Sala,
    explicarErro: explicarErro
  };
})();
