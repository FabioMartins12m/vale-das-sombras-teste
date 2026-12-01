/* Desafio: A carta.
 * A carta está rasgada em três pedaços e a tinta quase sumiu. Uma lente com luz de
 * vela (arrastar com o dedo, ou setas do teclado) mostra o texto e as estrelinhas
 * escondidas embaixo de cada frase; com ▲ ▼ os pedaços trocam de lugar.
 * "Conferir a ordem" diz quantos estão certos, sem bloqueio.
 * A ordem dos pedaços fica só neste aparelho.
 */
(function () {
  'use strict';
  var B = window.DESAFIO_BASE, el = B.el, botao = B.botao;
  var T = function () { return window.TEXTOS.carta; };
  var E = function () { return window.ENIGMAS.carta; };

  function Carta(raiz, opts) {
    this.raiz = raiz;
    this.o = opts;
    this.som = opts.som || { tocar: function () {} };
    var salvo = B.lerLocal(opts.chaveLocal);
    this.ordem = (Array.isArray(salvo) && salvo.length === 3 && salvo.slice().sort().join() === '0,1,2') ? salvo : E().inicio.slice();
    B.salvarLocal(opts.chaveLocal, this.ordem);
    this.lente = { x: 50, y: 30 };
    this.montar();
    if (opts.concluida) this.mostrarAberta(opts.concluida, true);
  }

  Carta.prototype.montar = function () {
    var self = this, t = T();
    var r = this.raiz;
    r.textContent = '';
    r.className = 'jogo-carta';

    var mesa = el('div', 'ct-mesa');
    var papeis = el('div', 'ct-papeis');
    papeis.tabIndex = 0;
    papeis.setAttribute('role', 'application');
    papeis.setAttribute('aria-label', 'Carta rasgada. Arraste para mover a lente; no teclado, use as setas.');
    this.camadaFraca = el('div', 'ct-camada ct-fraca');
    this.camadaViva = el('div', 'ct-camada ct-viva');
    this.camadaViva.setAttribute('aria-hidden', 'true');
    this.anel = el('div', 'ct-lente');
    this.anel.setAttribute('aria-hidden', 'true');
    papeis.appendChild(this.camadaFraca);
    papeis.appendChild(this.camadaViva);
    papeis.appendChild(this.anel);
    var setas = el('div', 'ct-setas');
    this.setas = setas;
    mesa.appendChild(papeis);
    mesa.appendChild(setas);
    this.papeis = papeis;

    var instr = el('p', 'cx-instr', t.instrucao);
    this.msg = el('p', 'cx-msg');
    this.msg.setAttribute('role', 'status');
    this.msg.setAttribute('aria-live', 'polite');

    this.dicas = new B.Dicas(t.dicas, E().dicasEm, this.o);
    var acoes = el('div', 'cx-acoes dois');
    this.btConferir = botao('btn principal', t.conferir);
    this.btConferir.addEventListener('click', function () { self.conferir(); });
    acoes.appendChild(this.btConferir);
    acoes.appendChild(this.dicas.botao);

    this.resultadoEl = el('div', 'cx-resultado');
    this.resultadoEl.hidden = true;
    this.partesJogo = [mesa, instr, acoes, this.dicas.lista];
    r.appendChild(mesa);
    r.appendChild(instr);
    r.appendChild(this.msg);
    r.appendChild(acoes);
    r.appendChild(this.dicas.lista);
    r.appendChild(this.resultadoEl);

    this.ligarLente();
    this.desenhar();
  };

  // Um pedaço de papel com a frase e (na camada viva) as estrelinhas escondidas.
  function pedaco(i, viva) {
    var p = el('div', 'ct-pedaco ct-rasgo-' + i);
    p.appendChild(el('p', 'ct-frase', T().trechos[i]));
    var est = el('p', 'ct-estrelas', viva ? new Array(E().estrelas[i] + 1).join('✦ ').trim() : '');
    p.appendChild(est);
    return p;
  }

  Carta.prototype.desenhar = function () {
    var self = this;
    this.camadaFraca.textContent = '';
    this.camadaViva.textContent = '';
    this.setas.textContent = '';
    this.ordem.forEach(function (i, pos) {
      var fraco = pedaco(i, false);
      fraco.setAttribute('aria-label', 'Pedaço ' + (pos + 1) + ': ' + T().trechos[i] + ' (' + E().estrelas[i] + (E().estrelas[i] > 1 ? ' estrelinhas' : ' estrelinha') + ' escondidas)');
      self.camadaFraca.appendChild(fraco);
      self.camadaViva.appendChild(pedaco(i, true));
      var par = el('div', 'ct-par');
      var sobe = botao('ct-mover', '▲', 'Subir o pedaço ' + (pos + 1));
      var desce = botao('ct-mover', '▼', 'Descer o pedaço ' + (pos + 1));
      sobe.disabled = pos === 0;
      desce.disabled = pos === 2;
      sobe.addEventListener('click', function () { self.mover(pos, -1); });
      desce.addEventListener('click', function () { self.mover(pos, 1); });
      par.appendChild(sobe); par.appendChild(desce);
      self.setas.appendChild(par);
    });
    this.posicionarLente();
  };

  Carta.prototype.mover = function (pos, d) {
    if (this.concluida) return;
    var alvo = pos + d;
    if (alvo < 0 || alvo > 2) return;
    var o = this.ordem, tmp = o[pos];
    o[pos] = o[alvo]; o[alvo] = tmp;
    B.salvarLocal(this.o.chaveLocal, o);
    this.som.tocar('virar');
    this.msg.textContent = '';
    this.desenhar();
  };

  Carta.prototype.posicionarLente = function () {
    var w = this.papeis.clientWidth || 300, h = this.papeis.clientHeight || 300;
    var raio = Math.max(64, Math.min(w, h) * 0.26);
    var x = this.lente.x / 100 * w, y = this.lente.y / 100 * h;
    this.camadaViva.style.clipPath = 'circle(' + raio + 'px at ' + x + 'px ' + y + 'px)';
    this.camadaViva.style.setProperty('--lx', x + 'px');
    this.camadaViva.style.setProperty('--ly', y + 'px');
    this.anel.style.width = this.anel.style.height = (raio * 2) + 'px';
    this.anel.style.left = (x - raio) + 'px';
    this.anel.style.top = (y - raio) + 'px';
  };

  Carta.prototype.ligarLente = function () {
    var self = this, ativo = null;
    var alvo = this.papeis;
    function mover(e) {
      var r = alvo.getBoundingClientRect();
      self.lente.x = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
      self.lente.y = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100));
      self.posicionarLente();
    }
    alvo.addEventListener('pointerdown', function (e) {
      if (self.concluida) return;
      ativo = e.pointerId;
      alvo.setPointerCapture(e.pointerId);
      e.preventDefault();
      mover(e);
    });
    alvo.addEventListener('pointermove', function (e) { if (ativo === e.pointerId) mover(e); });
    function soltar(e) { if (ativo === e.pointerId) ativo = null; }
    alvo.addEventListener('pointerup', soltar);
    alvo.addEventListener('pointercancel', soltar);
    alvo.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
      if (!d) return;
      e.preventDefault();
      self.lente.x = Math.max(0, Math.min(100, self.lente.x + d[0]));
      self.lente.y = Math.max(0, Math.min(100, self.lente.y + d[1]));
      self.posicionarLente();
    });
    this.aoRedimensionar = function () { self.posicionarLente(); };
    window.addEventListener('resize', this.aoRedimensionar);
    requestAnimationFrame(function () { self.posicionarLente(); });
  };

  Carta.prototype.certos = function () {
    return this.ordem.filter(function (i, pos) { return i === pos; }).length;
  };

  Carta.prototype.conferir = function () {
    if (this.concluida) return;
    var c = this.certos();
    if (c === 3) { this.sucesso(false); return; }
    this.msg.textContent = T().errou(c);
    this.som.tocar('trava');
    this.raiz.classList.remove('treme'); void this.raiz.offsetWidth; this.raiz.classList.add('treme');
  };

  Carta.prototype.sucesso = function (viaMestre) {
    var self = this;
    this.concluida = true;
    this.som.tocar('abriu');
    this.msg.textContent = viaMestre ? T().resolvidoMestre : T().acertou;
    this.raiz.classList.add('ct-inteira');
    setTimeout(function () {
      self.mostrarAberta(null, false);
      if (!viaMestre && self.o.aoConcluir) self.o.aoConcluir();
    }, 1200);
  };

  Carta.prototype.resolverPeloMestre = function () {
    if (this.concluida) return;
    this.ordem = [0, 1, 2];
    B.salvarLocal(this.o.chaveLocal, this.ordem);
    this.desenhar();
    this.lente = { x: 50, y: 50 };
    this.posicionarLente();
    this.sucesso(true);
  };

  Carta.prototype.mostrarAberta = function (aviso, jaEstava) {
    this.concluida = true;
    this.dicas.parar();
    this.partesJogo.forEach(function (p) { p.hidden = true; });
    var outro = jaEstava && aviso && aviso !== true ? aviso : null;
    B.resultado(this.resultadoEl, E(), T().dentro, outro, this.o.aoFechar);
    this.resultadoEl.classList.add('ct-resultado');
  };

  Carta.prototype.liberarDicas = function (n) { this.dicas.liberar(n); };
  Carta.prototype.destruir = function () {
    this.dicas.parar();
    window.removeEventListener('resize', this.aoRedimensionar);
  };

  window.CARTA = { Carta: Carta };
})();
