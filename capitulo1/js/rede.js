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
