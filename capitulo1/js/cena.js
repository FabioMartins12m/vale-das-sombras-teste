/* Desenha uma cena em camadas, com as áreas tocáveis por cima.
 * Também tem o editor de áreas (?editar=1): arrastar para mover, puxar o canto
 * para mudar o tamanho, e "Copiar" gera o trecho para colar em js/cenas.js.
 */
(function () {
  'use strict';

  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

  /* opts: { aoTocar(area), editar, rotulos } */
  function montar(raiz, id, opts) {
    opts = opts || {};
    var def = CENAS[id] || { camadas: [], areas: [] };
    raiz.textContent = '';
    var quadro = el('div', 'cena-quadro');
    quadro.dataset.cena = id;

    def.camadas.forEach(function (c, i) {
      var img = ARTE.img(c.arte, 'cena-camada' + (i === 0 ? ' cena-fundo' : ' cena-objeto'));
      if (i > 0) {
        img.style.left = c.x + '%';
        img.style.top = c.y + '%';
        img.style.width = c.l + '%';
        if (c.objeto) img.dataset.objeto = c.objeto;
      }
      quadro.appendChild(img);
    });

    var areas = [];
    def.areas.forEach(function (a) {
      var b = el('button', 'cena-area');
      b.type = 'button';
      b.dataset.area = a.id;
      b.style.left = a.x + '%'; b.style.top = a.y + '%';
      b.style.width = a.l + '%'; b.style.height = a.a + '%';
      var alvo = a.acao.split(':')[1];
      var nome = (TEXTOS.objetos[alvo] && TEXTOS.objetos[alvo].nome) || (TEXTOS.objetos[a.id] && TEXTOS.objetos[a.id].nome) || a.id;
      b.setAttribute('aria-label', nome);
      var r = el('span', 'cena-rotulo'); r.textContent = nome;
      b.appendChild(r);
      b.addEventListener('click', function (e) {
        if (opts.editar) { e.preventDefault(); return; }
        if (opts.aoTocar) opts.aoTocar(a, b);
      });
      quadro.appendChild(b);
      areas.push({ def: a, el: b });
    });

    raiz.appendChild(quadro);
    if (opts.editar) editor(quadro, id, areas);
    return quadro;
  }

  // ---------- editor de áreas ----------
  function editor(quadro, id, areas) {
    quadro.classList.add('editando');
    var painel = el('div', 'editor-painel');
    var saida = el('textarea', 'editor-saida');
    saida.readOnly = true;
    var copiar = el('button', 'btn mini'); copiar.type = 'button'; copiar.textContent = 'Copiar';
    copiar.addEventListener('click', function () {
      saida.select();
      try { navigator.clipboard.writeText(saida.value); } catch (e) { document.execCommand('copy'); }
      copiar.textContent = 'Copiado';
    });
    painel.appendChild(el('strong')).textContent = 'Editor de áreas: ' + id;
    painel.appendChild(saida); painel.appendChild(copiar);
    quadro.parentNode.appendChild(painel);

    function r1(n) { return Math.round(n * 10) / 10; }
    function atualizar() {
      saida.value = 'areas: [\n' + areas.map(function (a) {
        var d = a.def;
        return "  { id: '" + d.id + "', acao: '" + d.acao + "', x: " + r1(d.x) + ', y: ' + r1(d.y) + ', l: ' + r1(d.l) + ', a: ' + r1(d.a) + ' }';
      }).join(',\n') + '\n]';
    }
    areas.forEach(function (a) {
      var canto = el('span', 'editor-canto');
      a.el.appendChild(canto);
      var arr = null;
      a.el.addEventListener('pointerdown', function (e) {
        var R = quadro.getBoundingClientRect();
        arr = { x: e.clientX, y: e.clientY, d: Object.assign({}, a.def), canto: e.target === canto, W: R.width, H: R.height };
        a.el.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      a.el.addEventListener('pointermove', function (e) {
        if (!arr) return;
        var dx = (e.clientX - arr.x) / arr.W * 100, dy = (e.clientY - arr.y) / arr.H * 100;
        if (arr.canto) { a.def.l = Math.max(2, arr.d.l + dx); a.def.a = Math.max(2, arr.d.a + dy); }
        else { a.def.x = arr.d.x + dx; a.def.y = arr.d.y + dy; }
        a.el.style.left = a.def.x + '%'; a.el.style.top = a.def.y + '%';
        a.el.style.width = a.def.l + '%'; a.el.style.height = a.def.a + '%';
        atualizar();
      });
      a.el.addEventListener('pointerup', function () { arr = null; });
    });
    atualizar();
  }

  window.CENA = { montar: montar };
})();
