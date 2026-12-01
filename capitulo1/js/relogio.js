/* Desafio: O relógio de bolso.
 * O relógio está aberto, sem as engrenagens. Três eixos com um círculo pontilhado do
 * tamanho certo; quatro engrenagens na bandeja (uma delas, do tamanho da média, tem
 * dentes quebrados e trava o mecanismo). Arrastar a engrenagem até o eixo, ou tocar
 * nela e depois no eixo. Tocar numa engrenagem encaixada tira de volta.
 * "Dar corda": diz o que falta ou que travou; com tudo certo, o mecanismo gira e os
 * ponteiros param na hora de TEXTOS.relogio.hora (provisória, decisão do narrador).
 * As peças encaixadas ficam só neste aparelho.
 */
(function () {
  'use strict';
  var B = window.DESAFIO_BASE, el = B.el, botao = B.botao;
  var T = function () { return window.TEXTOS.relogio; };
  var E = function () { return window.ENIGMAS.relogio; };

  function Relogio(raiz, opts) {
    this.raiz = raiz;
    this.o = opts;
    this.som = opts.som || { tocar: function () {} };
    var salvo = B.lerLocal(opts.chaveLocal);
    var validos = Object.keys(E().pecas);
    this.colocados = (Array.isArray(salvo) && salvo.length === 3 && salvo.every(function (p) { return p === null || validos.indexOf(p) >= 0; })) ? salvo : [null, null, null];
    this.selecionada = null;
    this.montar();
    if (opts.concluida) this.mostrarAberta(opts.concluida, true);
  }

  Relogio.prototype.montar = function () {
    var self = this, t = T(), cfg = E();
    var r = this.raiz;
    r.textContent = '';
    r.className = 'jogo-relogio';

    var mostrador = el('div', 'rl-mostrador');
    mostrador.appendChild(ARTE.img('relogio_fundo', 'rl-fundo'));
    var m = cfg.manivela;
    var man = ARTE.img('eng_manivela', 'rl-eng rl-manivela');
    posicionar(man, m.x, m.y, m.r);
    mostrador.appendChild(man);
    this.manivela = man;
    this.eixosEl = cfg.eixos.map(function (e, i) {
      var b = botao('rl-eixo', null, t.eixos[i] + ': vazio');
      posicionar(b, e.x, e.y, e.r);
      b.dataset.eixo = i;
      b.addEventListener('click', function () { self.tocarEixo(i); });
      mostrador.appendChild(b);
      return b;
    });
    var face = el('div', 'rl-face');
    face.appendChild(ARTE.img('relogio_face', 'rl-face-img'));
    var ph = el('div', 'rl-ponteiro rl-horas'), pm = el('div', 'rl-ponteiro rl-minutos');
    face.appendChild(ph); face.appendChild(pm);
    this.face = face; this.ph = ph; this.pm = pm;
    mostrador.appendChild(face);
    this.mostrador = mostrador;

    this.bandeja = el('div', 'rl-bandeja');
    this.bandeja.setAttribute('aria-label', 'Bandeja de engrenagens');

    var instr = el('p', 'cx-instr', t.instrucao);
    this.msg = el('p', 'cx-msg');
    this.msg.setAttribute('role', 'status');
    this.msg.setAttribute('aria-live', 'polite');

    this.dicas = new B.Dicas(t.dicas, cfg.dicasEm, this.o);
    var acoes = el('div', 'cx-acoes dois');
    this.btCorda = botao('btn principal', t.corda);
    this.btCorda.addEventListener('click', function () { self.darCorda(); });
    acoes.appendChild(this.btCorda);
    acoes.appendChild(this.dicas.botao);

    this.resultadoEl = el('div', 'cx-resultado');
    this.resultadoEl.hidden = true;
    this.partesJogo = [this.bandeja, instr, acoes, this.dicas.lista];
    r.appendChild(mostrador);
    r.appendChild(this.bandeja);
    r.appendChild(instr);
    r.appendChild(this.msg);
    r.appendChild(acoes);
    r.appendChild(this.dicas.lista);
    r.appendChild(this.resultadoEl);
    this.desenhar();
  };

  // Posiciona um elemento pelo centro (x, y) e raio r, em % do mostrador.
  function posicionar(e, x, y, r) {
    e.style.left = (x - r) + '%';
    e.style.top = (y - r) + '%';
    e.style.width = (2 * r) + '%';
    e.style.height = (2 * r) + '%';
  }

  Relogio.prototype.desenhar = function () {
    var self = this, t = T(), cfg = E();
    // eixos
    this.eixosEl.forEach(function (b, i) {
      b.textContent = '';
      var p = self.colocados[i];
      b.classList.toggle('cheio', !!p);
      b.classList.remove('nao');
      b.classList.toggle('alvo', !!self.selecionada && !p);
      if (p) {
        var im = ARTE.img('eng_' + p, 'rl-eng rl-no-eixo');
        im.style.setProperty('--sentido', i % 2 ? '-1' : '1');
        b.appendChild(im);
      }
      b.setAttribute('aria-label', t.eixos[i] + ': ' + (p ? t.pecas[p] + ' encaixada. Tocar para tirar.' : 'vazio'));
    });
    // bandeja: as peças que não estão encaixadas
    this.bandeja.textContent = '';
    cfg.bandeja.forEach(function (p) {
      if (self.colocados.indexOf(p) >= 0) return;
      var b = botao('rl-peca' + (self.selecionada === p ? ' escolhida' : ''), null, t.pecas[p]);
      b.dataset.peca = p;
      var im = ARTE.img('eng_' + p, 'rl-eng');
      // o tamanho na bandeja acompanha o tamanho de verdade
      im.style.width = im.style.height = (cfg.pecas[p].r / 21 * 100) + '%';
      b.appendChild(im);
      self.ligarArrasto(b, p);
      self.bandeja.appendChild(b);
    });
    if (!this.bandeja.children.length) this.bandeja.appendChild(el('p', 'rl-vazia', t.tirar));
  };

  Relogio.prototype.salvar = function () { B.salvarLocal(this.o.chaveLocal, this.colocados); };

  Relogio.prototype.escolher = function (p) {
    this.selecionada = this.selecionada === p ? null : p;
    this.som.tocar('clique');
    this.desenhar();
  };

  Relogio.prototype.tocarEixo = function (i) {
    if (this.concluida) return;
    if (this.selecionada) { this.encaixar(this.selecionada, i); return; }
    if (this.colocados[i]) {
      this.colocados[i] = null;
      this.salvar();
      this.som.tocar('virar');
      this.msg.textContent = '';
      this.desenhar();
    }
  };

  Relogio.prototype.encaixar = function (p, i) {
    var cfg = E(), t = T();
    var rp = cfg.pecas[p].r, re = cfg.eixos[i].r;
    if (rp > re) { this.recusar(i, t.grande); return; }
    if (rp < re) { this.recusar(i, t.pequena); return; }
    this.colocados[i] = p; // se tinha outra, ela volta para a bandeja sozinha
    this.selecionada = null;
    this.salvar();
    this.som.tocar('clique');
    this.msg.textContent = t.encaixou;
    this.desenhar();
  };

  Relogio.prototype.recusar = function (i, texto) {
    this.msg.textContent = texto;
    this.som.tocar('trava');
    var b = this.eixosEl[i];
    b.classList.remove('nao'); void b.offsetWidth; b.classList.add('nao');
  };

  // Arrastar da bandeja até um eixo. Sem mexer o dedo, vale como toque (escolher).
  Relogio.prototype.ligarArrasto = function (b, p) {
    var self = this, ini = null, fantasma = null;
    b.addEventListener('pointerdown', function (e) {
      if (self.concluida) return;
      ini = { x: e.clientX, y: e.clientY, id: e.pointerId, moveu: false };
      b.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    b.addEventListener('pointermove', function (e) {
      if (!ini || e.pointerId !== ini.id) return;
      if (!ini.moveu && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < 8) return;
      if (!ini.moveu) {
        ini.moveu = true;
        var tam = self.mostrador.clientWidth * E().pecas[p].r * 2 / 100;
        fantasma = ARTE.img('eng_' + p, 'rl-fantasma');
        fantasma.style.width = fantasma.style.height = tam + 'px';
        document.body.appendChild(fantasma);
      }
      fantasma.style.left = (e.clientX - fantasma.offsetWidth / 2) + 'px';
      fantasma.style.top = (e.clientY - fantasma.offsetHeight / 2) + 'px';
      var sob = self.eixoSob(e.clientX, e.clientY);
      self.eixosEl.forEach(function (x, i) { x.classList.toggle('sobre', i === sob); });
    });
    function soltar(e) {
      if (!ini || e.pointerId !== ini.id) return;
      var moveu = ini.moveu;
      ini = null;
      if (fantasma) { fantasma.remove(); fantasma = null; }
      self.eixosEl.forEach(function (x) { x.classList.remove('sobre'); });
      if (!moveu) { self.escolher(p); return; }
      if (e.type === 'pointercancel') return;
      var i = self.eixoSob(e.clientX, e.clientY);
      if (i >= 0) self.encaixar(p, i);
    }
    b.addEventListener('pointerup', soltar);
    b.addEventListener('pointercancel', soltar);
  };

  Relogio.prototype.eixoSob = function (x, y) {
    var achou = -1;
    this.eixosEl.forEach(function (b, i) {
      var r = b.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (Math.hypot(x - cx, y - cy) <= r.width / 2 + 12) achou = i;
    });
    return achou;
  };

  Relogio.prototype.darCorda = function () {
    if (this.concluida) return;
    var t = T(), cfg = E();
    var vazios = this.colocados.filter(function (p) { return !p; }).length;
    if (vazios) { this.msg.textContent = t.falta(vazios); this.som.tocar('trava'); return; }
    var self = this;
    this.mostrador.classList.remove('engasga'); void this.mostrador.offsetWidth;
    if (this.colocados.some(function (p) { return cfg.pecas[p].quebrada; })) {
      this.mostrador.classList.add('engasga');
      this.msg.textContent = t.travou;
      this.som.tocar('trava');
      return;
    }
    this.sucesso(false);
  };

  Relogio.prototype.sucesso = function (viaMestre) {
    var self = this, t = T();
    this.concluida = true;
    this.selecionada = null;
    this.desenhar();
    this.mostrador.classList.add('gira');
    this.som.tocar('abriu');
    this.msg.textContent = viaMestre ? t.resolvidoMestre : t.andou;
    var hm = String(t.hora).split(':');
    var h = Number(hm[0]) % 12, mi = Number(hm[1]) || 0;
    this.face.classList.add('visivel');
    // dá algumas voltas e para na hora marcada
    this.ph.style.transform = 'rotate(' + (720 + (h + mi / 60) * 30) + 'deg)';
    this.pm.style.transform = 'rotate(' + (2160 + mi * 6) + 'deg)';
    setTimeout(function () {
      self.mostrador.classList.remove('gira');
      self.mostrarAberta(null, false);
      if (!viaMestre && self.o.aoConcluir) self.o.aoConcluir();
    }, 2600);
  };

  Relogio.prototype.resolverPeloMestre = function () {
    if (this.concluida) return;
    this.colocados = E().eixos.map(function (e) { return e.peca; });
    this.salvar();
    this.sucesso(true);
  };

  Relogio.prototype.mostrarAberta = function (aviso, jaEstava) {
    this.concluida = true;
    this.dicas.parar();
    this.partesJogo.forEach(function (p) { p.hidden = true; });
    if (jaEstava) {
      // abrindo de novo: mostra o relógio montado e parado na hora
      this.colocados = E().eixos.map(function (e) { return e.peca; });
      this.desenhar();
      var hm = String(T().hora).split(':');
      this.face.classList.add('visivel', 'sem-anim');
      this.ph.style.transform = 'rotate(' + ((Number(hm[0]) % 12 + (Number(hm[1]) || 0) / 60) * 30) + 'deg)';
      this.pm.style.transform = 'rotate(' + ((Number(hm[1]) || 0) * 6) + 'deg)';
    }
    var outro = jaEstava && aviso && aviso !== true ? aviso : null;
    B.resultado(this.resultadoEl, E(), T().dentro(T().hora), outro, this.o.aoFechar);
  };

  Relogio.prototype.liberarDicas = function (n) { this.dicas.liberar(n); };
  Relogio.prototype.destruir = function () { this.dicas.parar(); };

  window.RELOGIO = { Relogio: Relogio };
})();
