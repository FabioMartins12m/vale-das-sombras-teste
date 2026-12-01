/* Desafio: A caixa azul.
 * Três anéis com 8 símbolos. Girar (arrastando o anel ou pelos botões ◀ ▶) até o
 * símbolo certo de cada anel ficar sob a seta dourada; "Virar a caixa" mostra a
 * marca gravada embaixo, que diz quais são e em que anel.
 * Sem "perdeu": errar só diz quantos anéis estão no lugar. Dicas em degraus com o
 * tempo, e o mestre pode liberar dica ou resolver por quem ficou preso.
 *
 * A posição dos anéis fica só neste aparelho (não vai para a TV nem para o banco).
 */
(function () {
  'use strict';
  var T = function () { return window.TEXTOS.caixa; };
  var E = function () { return window.ENIGMAS; };
  var NOMES_ANEL = ['Anel de fora', 'Anel do meio', 'Anel de dentro'];
  // Faixa de cada anel, em fração do raio da tampa (bate com a arte: ver PROMPTS_ARTE.md).
  var FAIXAS = [[0.67, 0.88], [0.45, 0.66], [0.236, 0.44]];

  function mod(n, m) { return ((n % m) + m) % m; }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }
  function botao(cls, txt, rotulo) {
    var b = el('button', cls, txt);
    b.type = 'button';
    if (rotulo) b.setAttribute('aria-label', rotulo);
    return b;
  }

  // Símbolo sob a seta para cada anel, dado o giro (em passos de 45°).
  function noTopo(giros) {
    var cfg = E().caixa;
    return giros.map(function (r, i) { return cfg.aneis[i][mod(-r, 8)]; });
  }
  function certos(giros) {
    var cfg = E().caixa, topo = noTopo(giros);
    return topo.filter(function (s, i) { return s === cfg.resposta[i]; }).length;
  }
  // Giro que deixa a resposta no topo (para o "mestre resolve" animar).
  function giroResposta() {
    var cfg = E().caixa;
    return cfg.resposta.map(function (s, i) { return mod(-cfg.aneis[i].indexOf(s), 8); });
  }
  function giroInicial() {
    var g;
    do { g = [0, 1, 2].map(function () { return Math.floor(Math.random() * 8); }); } while (certos(g) > 0);
    return g;
  }

  /* opts: { chaveLocal, concluida (texto ou null), dicasUsadas, dicasLiberadas,
   *         aoAbrirDica(n), aoConcluir(), aoFechar(), som } */
  function Caixa(raiz, opts) {
    this.raiz = raiz;
    this.o = opts;
    this.som = opts.som || { tocar: function () {} };
    this.giros = this.carregar();
    this.salvar();
    this.selecionado = 0;
    this.virada = false;
    this.inicio = Date.now();
    this.dicasUsadas = opts.dicasUsadas || 0;
    this.dicasLiberadas = opts.dicasLiberadas || 0;
    this.tentativas = 0;
    this.montar();
    if (opts.concluida) this.mostrarAberta(opts.concluida, true);
    this.timer = setInterval(this.atualizarDica.bind(this), 1000);
  }

  Caixa.prototype.carregar = function () {
    try {
      var g = JSON.parse(localStorage.getItem(this.o.chaveLocal) || 'null');
      if (Array.isArray(g) && g.length === 3 && g.every(Number.isInteger)) return g;
    } catch (e) {}
    return giroInicial();
  };
  Caixa.prototype.salvar = function () {
    try { localStorage.setItem(this.o.chaveLocal, JSON.stringify(this.giros)); } catch (e) {}
  };

  Caixa.prototype.montar = function () {
    var self = this, t = T(), cfg = E().caixa;
    var r = this.raiz;
    r.textContent = '';
    r.className = 'jogo-caixa';

    var palco = el('div', 'cx-palco');
    var cubo = el('div', 'cx-cubo');
    // frente: tampa com anéis
    var frente = el('div', 'cx-face cx-frente');
    frente.appendChild(ARTE.img('caixa_tampa', 'cx-tampa'));
    this.aneisEl = [];
    for (var i = 0; i < 3; i++) {
      var a = el('div', 'cx-anel cx-anel-' + (i + 1));
      a.dataset.anel = i;
      a.appendChild(ARTE.img('caixa_anel_' + (i + 1), 'cx-anel-img'));
      var meio = (FAIXAS[i][0] + FAIXAS[i][1]) / 2;
      var tam = (FAIXAS[i][1] - FAIXAS[i][0]) * 50 * 0.92; // % da largura da tampa
      cfg.aneis[i].forEach(function (s, j) {
        var ang = (j * 45 - 90) * Math.PI / 180;
        var im = ARTE.img('simb_' + s, 'cx-simb');
        im.style.left = (50 + 50 * meio * Math.cos(ang)) + '%';
        im.style.top = (50 + 50 * meio * Math.sin(ang)) + '%';
        im.style.width = tam + '%';
        im.style.setProperty('--giro', (j * 45) + 'deg');
        a.appendChild(im);
      });
      frente.appendChild(a);
      this.aneisEl.push(a);
    }
    frente.appendChild(ARTE.img('caixa_centro', 'cx-centro'));
    var seta = el('div', 'cx-seta');
    seta.setAttribute('aria-hidden', 'true');
    frente.appendChild(seta);
    // verso: base com a marca
    var verso = el('div', 'cx-face cx-verso');
    verso.appendChild(ARTE.img('caixa_base', 'cx-tampa'));
    var marca = el('div', 'cx-marca');
    cfg.marca.forEach(function (m) {
      var g = el('div', 'cx-marca-item');
      g.appendChild(ARTE.img('simb_' + m.simbolo, 'cx-marca-simb', E().nomesSimbolos[m.simbolo]));
      var p = el('div', 'cx-pontos');
      p.setAttribute('aria-label', m.pontos + (m.pontos > 1 ? ' pontos' : ' ponto'));
      for (var k = 0; k < m.pontos; k++) p.appendChild(el('span'));
      g.appendChild(p);
      marca.appendChild(g);
    });
    verso.appendChild(marca);
    // aberta
    var aberta = el('div', 'cx-face cx-aberta-face');
    aberta.appendChild(ARTE.img('caixa_aberta', 'cx-tampa'));
    cubo.appendChild(frente); cubo.appendChild(verso); cubo.appendChild(aberta);
    palco.appendChild(cubo);
    this.palco = palco; this.cubo = cubo;

    var instr = el('p', 'cx-instr', t.instrucao);
    this.msg = el('p', 'cx-msg');
    this.msg.setAttribute('role', 'status');
    this.msg.setAttribute('aria-live', 'polite');

    // controles dos anéis
    var ctr = el('div', 'cx-controles');
    this.linhas = [];
    for (var n = 0; n < 3; n++) {
      (function (n) {
        var linha = el('div', 'cx-linha');
        var menos = botao('cx-girar', '◀', 'Girar ' + NOMES_ANEL[n].toLowerCase() + ' para a esquerda');
        var nome = botao('cx-nome-anel', NOMES_ANEL[n], 'Escolher ' + NOMES_ANEL[n].toLowerCase());
        var mais = botao('cx-girar', '▶', 'Girar ' + NOMES_ANEL[n].toLowerCase() + ' para a direita');
        menos.addEventListener('click', function () { self.girar(n, -1); });
        mais.addEventListener('click', function () { self.girar(n, 1); });
        nome.addEventListener('click', function () { self.selecionar(n); });
        linha.appendChild(menos); linha.appendChild(nome); linha.appendChild(mais);
        ctr.appendChild(linha);
        self.linhas.push(linha);
      })(n);
    }

    var acoes = el('div', 'cx-acoes');
    this.btVirar = botao('btn', t.virar);
    this.btAbrir = botao('btn principal', t.abrir);
    this.btDica = botao('btn cx-dica', 'Dica');
    this.btVirar.addEventListener('click', function () { self.virar(); });
    this.btAbrir.addEventListener('click', function () { self.testar(); });
    this.btDica.addEventListener('click', function () { self.usarDica(); });
    acoes.appendChild(this.btVirar); acoes.appendChild(this.btAbrir); acoes.appendChild(this.btDica);

    this.caixaDica = el('div', 'cx-dicas');
    this.resultado = el('div', 'cx-resultado');
    this.resultado.hidden = true;

    r.appendChild(palco);
    r.appendChild(instr);
    r.appendChild(this.msg);
    this.partesJogo = [ctr, acoes, this.caixaDica, instr];
    r.appendChild(ctr);
    r.appendChild(acoes);
    r.appendChild(this.caixaDica);
    r.appendChild(this.resultado);

    this.ligarArrasto(frente);
    this.selecionar(0);
    this.desenhar(false);
    this.mostrarDicasUsadas();
    this.atualizarDica();

    // teclado: setas giram o anel escolhido, 1-3 escolhem o anel
    this.tecla = function (e) {
      if (self.virada || self.concluida) return;
      if (e.key === 'ArrowLeft') { self.girar(self.selecionado, -1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { self.girar(self.selecionado, 1); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { self.selecionar(Math.max(0, self.selecionado - 1)); e.preventDefault(); }
      else if (e.key === 'ArrowDown') { self.selecionar(Math.min(2, self.selecionado + 1)); e.preventDefault(); }
    };
    document.addEventListener('keydown', this.tecla);
  };

  Caixa.prototype.selecionar = function (n) {
    this.selecionado = n;
    this.aneisEl.forEach(function (a, i) { a.classList.toggle('ativo', i === n); });
    this.linhas.forEach(function (l, i) { l.classList.toggle('ativo', i === n); });
  };

  Caixa.prototype.desenhar = function (animar, extra) {
    var self = this;
    this.aneisEl.forEach(function (a, i) {
      a.classList.toggle('sem-anim', !animar);
      var g = self.giros[i] * 45 + ((extra && extra.anel === i) ? extra.graus : 0);
      a.style.transform = 'rotate(' + g + 'deg)';
    });
    var topo = noTopo(this.giros);
    this.palco.setAttribute('aria-label', 'Sob a seta: ' + topo.map(function (s, i) {
      return NOMES_ANEL[i].toLowerCase() + ', ' + E().nomesSimbolos[s];
    }).join('; '));
  };

  Caixa.prototype.girar = function (n, passo) {
    if (this.concluida || this.virada) return;
    this.selecionar(n);
    this.giros[n] += passo;
    this.salvar();
    this.desenhar(true);
    this.som.tocar('clique');
    this.msg.textContent = '';
  };

  // Arrastar o anel com o dedo (ou mouse): gira junto e encaixa no passo mais perto.
  Caixa.prototype.ligarArrasto = function (alvo) {
    var self = this, atual = null;
    function angulo(e) {
      var r = alvo.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
    }
    function qualAnel(e) {
      var r = alvo.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      var d = Math.sqrt(dx * dx + dy * dy) / (r.width / 2);
      for (var i = 0; i < 3; i++) if (d >= FAIXAS[i][0] - 0.04 && d <= FAIXAS[i][1] + 0.04) return i;
      return -1;
    }
    alvo.addEventListener('pointerdown', function (e) {
      if (self.concluida || self.virada) return;
      var n = qualAnel(e);
      if (n < 0) return;
      e.preventDefault();
      alvo.setPointerCapture(e.pointerId);
      atual = { anel: n, a0: angulo(e), graus: 0, passos: 0, id: e.pointerId };
      self.selecionar(n);
    });
    alvo.addEventListener('pointermove', function (e) {
      if (!atual || e.pointerId !== atual.id) return;
      var d = angulo(e) - atual.a0;
      if (d > 180) d -= 360; if (d < -180) d += 360;
      atual.graus += d;
      atual.a0 = angulo(e);
      // a cada 45° arrastados conta um passo (com clique), o resto fica de "sobra" visual
      while (atual.graus >= 45) { atual.graus -= 45; self.giros[atual.anel]++; self.som.tocar('clique'); }
      while (atual.graus <= -45) { atual.graus += 45; self.giros[atual.anel]--; self.som.tocar('clique'); }
      self.desenhar(false, { anel: atual.anel, graus: atual.graus });
    });
    function soltar(e) {
      if (!atual || e.pointerId !== atual.id) return;
      if (atual.graus > 22.5) { self.giros[atual.anel]++; self.som.tocar('clique'); }
      else if (atual.graus < -22.5) { self.giros[atual.anel]--; self.som.tocar('clique'); }
      atual = null;
      self.salvar();
      self.desenhar(true);
      self.msg.textContent = '';
    }
    alvo.addEventListener('pointerup', soltar);
    alvo.addEventListener('pointercancel', soltar);
  };

  Caixa.prototype.virar = function () {
    if (this.concluida) return;
    this.virada = !this.virada;
    this.cubo.classList.toggle('virada', this.virada);
    this.btVirar.textContent = this.virada ? T().desvirar : T().virar;
    this.btAbrir.disabled = this.virada;
    this.msg.textContent = this.virada ? T().base : '';
    this.som.tocar('virar');
    this.viuBase = true;
  };

  Caixa.prototype.testar = function () {
    if (this.concluida || this.virada) return;
    this.tentativas++;
    var c = certos(this.giros);
    if (c === 3) { this.abrirComSucesso(false); return; }
    this.msg.textContent = T().errou(c);
    this.som.tocar('trava');
    this.palco.classList.remove('treme'); void this.palco.offsetWidth; this.palco.classList.add('treme');
  };

  Caixa.prototype.abrirComSucesso = function (viaMestre) {
    var self = this;
    this.concluida = true;
    this.som.tocar('abriu');
    this.msg.textContent = viaMestre ? T().resolvidoMestre : T().abriu;
    this.palco.classList.add('acertou');
    setTimeout(function () {
      self.mostrarAberta(null, false);
      if (!viaMestre && self.o.aoConcluir) self.o.aoConcluir();
    }, viaMestre ? 300 : 1100);
  };

  // Chamado quando o mestre resolve por este jogador: os anéis vão sozinhos ao lugar.
  Caixa.prototype.resolverPeloMestre = function () {
    if (this.concluida) return;
    if (this.virada) this.virar();
    var self = this, alvo = giroResposta();
    this.giros = this.giros.map(function (g, i) {
      // menor caminho até a posição certa
      var d = mod(alvo[i] - g, 8); if (d > 4) d -= 8; return g + d;
    });
    this.salvar();
    this.desenhar(true);
    this.concluida = true;
    this.msg.textContent = T().resolvidoMestre;
    setTimeout(function () { self.concluida = false; self.abrirComSucesso(true); }, 900);
  };

  Caixa.prototype.mostrarAberta = function (quemAbriu, jaEstava) {
    this.concluida = true;
    this.cubo.classList.remove('virada');
    this.cubo.classList.add('aberta');
    this.partesJogo.forEach(function (p) { p.hidden = true; });
    var r = this.resultado;
    r.hidden = false;
    r.textContent = '';
    if (jaEstava && quemAbriu && quemAbriu !== true) r.appendChild(el('p', 'cx-ja', quemAbriu));
    r.appendChild(el('p', 'cx-dentro', T().dentro));
    var cfg = E().caixa;
    var ul = el('ul', 'cx-ganhou');
    cfg.recompensa.forEach(function (p) {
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
    if (!jaEstava || !quemAbriu || quemAbriu === true) r.appendChild(ul);
    var self = this;
    var f = botao('btn principal', 'Fechar');
    f.addEventListener('click', function () { self.o.aoFechar && self.o.aoFechar(); });
    r.appendChild(f);
  };

  // ---------- dicas ----------
  Caixa.prototype.disponiveis = function () {
    var cfg = E().caixa, s = (Date.now() - this.inicio) / 1000;
    var pelo_tempo = cfg.dicasEm.filter(function (t) { return s >= t; }).length;
    return Math.max(pelo_tempo, this.dicasLiberadas, this.dicasUsadas);
  };
  Caixa.prototype.atualizarDica = function () {
    if (this.concluida) { clearInterval(this.timer); return; }
    var cfg = E().caixa, total = cfg.dicasEm.length;
    var disp = this.disponiveis();
    var b = this.btDica;
    if (this.dicasUsadas >= total) {
      b.textContent = 'Sem mais dicas';
      b.disabled = true; b.classList.remove('pronta');
    } else if (disp > this.dicasUsadas) {
      b.textContent = 'Dica ' + (this.dicasUsadas + 1);
      b.disabled = false; b.classList.add('pronta');
    } else {
      var falta = Math.max(0, Math.ceil(cfg.dicasEm[this.dicasUsadas] - (Date.now() - this.inicio) / 1000));
      b.textContent = 'Dica em ' + Math.floor(falta / 60) + ':' + String(falta % 60).padStart(2, '0');
      b.disabled = true; b.classList.remove('pronta');
    }
  };
  Caixa.prototype.usarDica = function () {
    if (this.disponiveis() <= this.dicasUsadas) return;
    this.dicasUsadas++;
    this.mostrarDicasUsadas();
    this.atualizarDica();
    this.som.tocar('dica');
    if (this.o.aoAbrirDica) this.o.aoAbrirDica(this.dicasUsadas);
  };
  Caixa.prototype.liberarDicas = function (n) {
    this.dicasLiberadas = Math.max(this.dicasLiberadas, n);
    this.atualizarDica();
  };
  Caixa.prototype.mostrarDicasUsadas = function () {
    var c = this.caixaDica;
    c.textContent = '';
    T().dicas.slice(0, this.dicasUsadas).forEach(function (d, i) {
      var p = el('p', 'cx-dica-txt');
      p.appendChild(el('b', '', 'Dica ' + (i + 1) + ': '));
      p.appendChild(document.createTextNode(d));
      c.appendChild(p);
    });
  };

  Caixa.prototype.destruir = function () {
    clearInterval(this.timer);
    document.removeEventListener('keydown', this.tecla);
  };

  window.CAIXA = { Caixa: Caixa, _certos: certos, _giroResposta: giroResposta, _noTopo: noTopo };
})();
