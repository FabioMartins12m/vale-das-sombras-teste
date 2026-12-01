/* Peças comuns dos desafios novos (carta e relógio): dicas em degraus, caixa de
 * resultado e o contrato que o app espera de todo desafio:
 *   new Jogo(raiz, opts)   opts: { chaveLocal, concluida, dicasUsadas, dicasLiberadas,
 *                                  som, aoAbrirDica(n), aoConcluir(), aoFechar() }
 *   jogo.resolverPeloMestre()   jogo.mostrarAberta(texto, jaEstava)
 *   jogo.liberarDicas(n)        jogo.destruir()
 */
(function () {
  'use strict';

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined && txt !== null) e.textContent = txt;
    return e;
  }
  function botao(cls, txt, rotulo) {
    var b = el('button', cls, txt);
    b.type = 'button';
    if (rotulo) b.setAttribute('aria-label', rotulo);
    return b;
  }

  /* Dicas: botão que acende com o tempo (ou quando o mestre libera) e a lista das usadas. */
  function Dicas(textos, tempos, opts) {
    this.textos = textos; this.tempos = tempos; this.o = opts;
    this.inicio = Date.now();
    this.usadas = opts.dicasUsadas || 0;
    this.liberadas = opts.dicasLiberadas || 0;
    this.botao = botao('btn cx-dica', 'Dica');
    this.lista = el('div', 'cx-dicas');
    var self = this;
    this.botao.addEventListener('click', function () { self.usar(); });
    this.timer = setInterval(function () { self.atualizar(); }, 1000);
    this.mostrar();
    this.atualizar();
  }
  Dicas.prototype.disponiveis = function () {
    var s = (Date.now() - this.inicio) / 1000;
    var tempo = this.tempos.filter(function (t) { return s >= t; }).length;
    return Math.max(tempo, this.liberadas, this.usadas);
  };
  Dicas.prototype.atualizar = function () {
    var b = this.botao, total = this.tempos.length;
    if (this.usadas >= total) { b.textContent = 'Sem mais dicas'; b.disabled = true; b.classList.remove('pronta'); return; }
    if (this.disponiveis() > this.usadas) { b.textContent = 'Dica ' + (this.usadas + 1); b.disabled = false; b.classList.add('pronta'); return; }
    var falta = Math.max(0, Math.ceil(this.tempos[this.usadas] - (Date.now() - this.inicio) / 1000));
    b.textContent = 'Dica em ' + Math.floor(falta / 60) + ':' + String(falta % 60).padStart(2, '0');
    b.disabled = true; b.classList.remove('pronta');
  };
  Dicas.prototype.usar = function () {
    if (this.disponiveis() <= this.usadas) return;
    this.usadas++;
    this.mostrar(); this.atualizar();
    if (this.o.som) this.o.som.tocar('dica');
    if (this.o.aoAbrirDica) this.o.aoAbrirDica(this.usadas);
  };
  Dicas.prototype.liberar = function (n) { this.liberadas = Math.max(this.liberadas, n); this.atualizar(); };
  Dicas.prototype.mostrar = function () {
    var c = this.lista;
    c.textContent = '';
    this.textos.slice(0, this.usadas).forEach(function (d, i) {
      var p = el('p', 'cx-dica-txt');
      p.appendChild(el('b', '', 'Dica ' + (i + 1) + ': '));
      p.appendChild(document.createTextNode(d));
      c.appendChild(p);
    });
  };
  Dicas.prototype.parar = function () { clearInterval(this.timer); };

  /* Caixa de resultado: o que foi achado e o que foi para o diário e a mochila. */
  function resultado(caixa, cfg, texto, aviso, aoFechar) {
    caixa.textContent = '';
    caixa.hidden = false;
    if (aviso) caixa.appendChild(el('p', 'cx-ja', aviso));
    caixa.appendChild(el('p', 'cx-dentro', texto));
    if (!aviso) {
      var ul = el('ul', 'cx-ganhou');
      (cfg.recompensa || []).forEach(function (p) {
        var li = el('li', '');
        li.appendChild(el('strong', '', TEXTOS.pistas[p].titulo));
        li.appendChild(document.createTextNode(' · foi para o diário'));
        ul.appendChild(li);
      });
      if (cfg.item) {
        var li = el('li', '');
        li.appendChild(el('strong', '', TEXTOS.itens[cfg.item].nome));
        li.appendChild(document.createTextNode(' · foi para a mochila'));
        ul.appendChild(li);
      }
      if (ul.children.length) caixa.appendChild(ul);
    }
    var f = botao('btn principal', 'Fechar');
    f.addEventListener('click', function () { if (aoFechar) aoFechar(); });
    caixa.appendChild(f);
  }

  function lerLocal(chave) {
    try { return JSON.parse(localStorage.getItem(chave) || 'null'); } catch (e) { return null; }
  }
  function salvarLocal(chave, v) {
    try { localStorage.setItem(chave, JSON.stringify(v)); } catch (e) {}
  }

  window.DESAFIO_BASE = { el: el, botao: botao, Dicas: Dicas, resultado: resultado, lerLocal: lerLocal, salvarLocal: salvarLocal };
})();
