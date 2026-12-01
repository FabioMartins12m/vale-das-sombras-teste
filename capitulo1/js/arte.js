/* Artes: usa a imagem pronta de arte/<id>.webp quando ela existe (lista em
 * js/arte_lista.js, gerada por ferramentas/preparar_arte.py); senão, um desenho
 * PROVISÓRIO feito aqui, só para o jogo funcionar enquanto a arte não chega.
 * O jogo não depende de nenhum desenho daqui: trocar a arte não muda o código.
 */
(function () {
  'use strict';
  var LISTA = window.ARTE_LISTA || {};
  var cache = {};

  function svg(w, h, corpo) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + corpo + '</svg>');
  }
  var OURO = '<linearGradient id="ouro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e3a3"/><stop offset=".45" stop-color="#c9973f"/><stop offset="1" stop-color="#7a5320"/></linearGradient>';
  var VELA = '<radialGradient id="vela"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset=".3" stop-color="#ffb347" stop-opacity=".35"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>';
  var AVISO = function (w, h) {
    return '<text x="' + (w - 20) + '" y="' + (h - 18) + '" text-anchor="end" font-family="Georgia" font-size="' + Math.round(h / 32) + '" fill="#ffffff" fill-opacity=".28">arte provisória</text>';
  };

  // ---------- cenários (1600×900) ----------
  function cenaJantar() {
    return svg(1600, 900, '<defs>' + OURO + VELA +
      '<linearGradient id="parede" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1730"/><stop offset="1" stop-color="#1a2747"/></linearGradient>' +
      '<linearGradient id="piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a10"/><stop offset="1" stop-color="#120b06"/></linearGradient>' +
      '<linearGradient id="toalha" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b1622"/><stop offset="1" stop-color="#2c0a10"/></linearGradient>' +
      '<radialGradient id="vinheta" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></radialGradient>' +
      '</defs>' +
      '<rect width="1600" height="900" fill="url(#parede)"/>' +
      '<g stroke="#22335a" stroke-width="3" opacity=".6">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<line x1="' + (i * 200 + 100) + '" y1="0" x2="' + (i * 200 + 100) + '" y2="560"/>'; }).join('') + '</g>' +
      // janela com lua
      '<rect x="560" y="70" width="300" height="330" rx="150" fill="#0a1022" stroke="url(#ouro)" stroke-width="10"/>' +
      '<circle cx="760" cy="170" r="42" fill="#dfe8ff" opacity=".85"/><path d="M710 70 V400 M560 235 H860" stroke="#5a4320" stroke-width="8"/>' +
      // porta do corredor (direita)
      '<rect x="1290" y="190" width="230" height="420" fill="#05070d" stroke="#3a2a14" stroke-width="16"/>' +
      '<rect x="1330" y="250" width="150" height="360" fill="#0b0f1c"/><circle cx="1400" cy="420" r="70" fill="#29406f" opacity=".25"/>' +
      // aparador com porta-retratos (esquerda)
      '<rect x="60" y="430" width="300" height="150" fill="#2b1a0e" stroke="#4a3018" stroke-width="6"/>' +
      '<rect y="560" width="1600" height="340" fill="url(#piso)"/>' +
      // mesa
      '<path d="M300 600 L1300 600 L1380 720 L220 720 Z" fill="url(#toalha)"/>' +
      '<rect x="220" y="720" width="1160" height="40" fill="#3a0f17"/>' +
      '<rect x="260" y="760" width="30" height="140" fill="#1e120a"/><rect x="1310" y="760" width="30" height="140" fill="#1e120a"/>' +
      // pratos
      [420, 640, 1060, 1220].map(function (x) { return '<ellipse cx="' + x + '" cy="650" rx="70" ry="22" fill="#d9d4c6"/><ellipse cx="' + x + '" cy="650" rx="45" ry="13" fill="#bfb8a6"/>'; }).join('') +
      // castiçais
      [520, 900, 1150].map(function (x) { return '<rect x="' + (x - 6) + '" y="520" width="12" height="90" fill="url(#ouro)"/><rect x="' + (x - 5) + '" y="490" width="10" height="34" fill="#efe6cf"/><ellipse cx="' + x + '" cy="478" rx="7" ry="14" fill="#ffd27a"/><circle cx="' + x + '" cy="480" r="150" fill="url(#vela)"/>'; }).join('') +
      '<rect width="1600" height="900" fill="url(#vinheta)"/>' + AVISO(1600, 900));
  }
  function cenaSimples(c1, c2, desenho) {
    return svg(1600, 900, '<defs>' + OURO + VELA +
      '<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
      '<radialGradient id="vinheta" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></radialGradient></defs>' +
      '<rect width="1600" height="900" fill="url(#f)"/>' + desenho + '<rect width="1600" height="900" fill="url(#vinheta)"/>' + AVISO(1600, 900));
  }
  var CENAS = {
    cena_jantar: cenaJantar,
    cena_chegada: function () {
      return cenaSimples('#0a1430', '#1b2a4a',
        '<circle cx="1250" cy="160" r="60" fill="#e8eeff" opacity=".8"/>' +
        '<path d="M0 900 V640 L180 600 L320 650 L480 590 L600 640 L1000 600 L1200 650 L1400 610 L1600 650 V900Z" fill="#070b16"/>' +
        '<rect x="700" y="160" width="200" height="560" fill="#0b1020"/><path d="M680 170 L800 40 L920 170Z" fill="#0b1020"/>' +
        '<circle cx="800" cy="290" r="72" fill="#1d2640" stroke="url(#ouro)" stroke-width="8"/><path d="M800 290 V240 M800 290 L835 305" stroke="#d8b26a" stroke-width="7" stroke-linecap="round"/>');
    },
    cena_fachada: function () {
      return cenaSimples('#0b1530', '#14203a',
        '<path d="M380 900 V420 L800 160 L1220 420 V900Z" fill="#0a0e1a"/>' +
        '<rect x="730" y="600" width="140" height="300" fill="#140d07" stroke="#3a2a14" stroke-width="8"/>' +
        '<rect x="480" y="480" width="140" height="120" fill="#0d1428" stroke="#3a2a14" stroke-width="8"/><rect x="980" y="480" width="140" height="120" fill="#0d1428" stroke="#3a2a14" stroke-width="8"/>');
    },
    cena_carta: function () {
      return cenaSimples('#2a1d10', '#120b06',
        '<g transform="rotate(-4 800 450)"><rect x="470" y="170" width="660" height="560" fill="#e9dcc0"/><g stroke="#6b5a3d" stroke-width="5" opacity=".55">' +
        [260, 320, 380, 440, 500, 560, 620].map(function (y) { return '<line x1="540" y1="' + y + '" x2="' + (1060 - (y % 3) * 40) + '" y2="' + y + '"/>'; }).join('') + '</g></g>');
    },
    cena_caixa: function () {
      return cenaSimples('#101a33', '#060a14', '<rect x="560" y="260" width="480" height="380" rx="18" fill="#1b3d7a" stroke="url(#ouro)" stroke-width="10"/><circle cx="800" cy="450" r="140" fill="none" stroke="url(#ouro)" stroke-width="8"/>');
    },
    cena_corredor: function () {
      return cenaSimples('#0a0f1e', '#05070d',
        '<path d="M0 0 L600 300 V640 L0 900Z" fill="#0f1730"/><path d="M1600 0 L1000 300 V640 L1600 900Z" fill="#0f1730"/>' +
        '<rect x="700" y="330" width="200" height="310" fill="#1d120a" stroke="#3a2a14" stroke-width="10"/><circle cx="870" cy="490" r="8" fill="#c9973f"/>');
    }
  };

  // ---------- objetos da cena (fundo transparente) ----------
  var OBJ = {
    obj_carta: function () {
      return svg(400, 260, '<defs>' + OURO + '</defs><g transform="rotate(-6 200 130)"><rect x="40" y="40" width="320" height="190" fill="#e8dcc0" stroke="#9c8a63" stroke-width="4"/><path d="M40 40 L200 150 L360 40" fill="none" stroke="#9c8a63" stroke-width="4"/><circle cx="200" cy="150" r="26" fill="#7d1a24"/><circle cx="200" cy="150" r="14" fill="#a3303b"/></g>');
    },
    obj_caixa: function () {
      return svg(400, 320, '<defs>' + OURO + '<linearGradient id="az" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3567c4"/><stop offset="1" stop-color="#132e66"/></linearGradient></defs>' +
        '<path d="M60 120 L200 70 L340 120 L200 170Z" fill="#2c5bb3" stroke="url(#ouro)" stroke-width="6"/><path d="M60 120 V240 L200 290 V170Z" fill="url(#az)" stroke="url(#ouro)" stroke-width="6"/><path d="M340 120 V240 L200 290 V170Z" fill="#102856" stroke="url(#ouro)" stroke-width="6"/>' +
        '<ellipse cx="200" cy="120" rx="70" ry="25" fill="none" stroke="url(#ouro)" stroke-width="5"/><ellipse cx="200" cy="120" rx="40" ry="14" fill="none" stroke="url(#ouro)" stroke-width="4"/>');
    },
    obj_foto: function () {
      return svg(300, 360, '<defs>' + OURO + '</defs><rect x="40" y="30" width="220" height="280" fill="url(#ouro)"/><rect x="62" y="52" width="176" height="236" fill="#2b2620"/><circle cx="150" cy="140" r="40" fill="#4a4137"/><path d="M90 290 Q150 190 210 290Z" fill="#4a4137"/><path d="M200 60 L236 96" stroke="#d8e4ff" stroke-width="3" opacity=".7"/><path d="M110 310 L90 350 H210 L190 310Z" fill="#7a5320"/>');
    }
  };

  // ---------- retratos ----------
  var CORES = { pai: ['#8a6a2e', 'P'], miguel: ['#2c5bb3', 'M'], vitoria: ['#7b3f8f', 'V'], natasha: ['#2f7a63', 'N'] };
  function retrato(id) {
    var c = CORES[id] || ['#555', '?'];
    return svg(400, 400, '<defs>' + OURO + '<radialGradient id="r" cx=".4" cy=".35"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="#0b0f1c"/></radialGradient></defs>' +
      '<circle cx="200" cy="200" r="190" fill="url(#ouro)"/><circle cx="200" cy="200" r="172" fill="url(#r)"/>' +
      '<circle cx="200" cy="165" r="62" fill="#000" opacity=".35"/><path d="M90 330 Q200 210 310 330Z" fill="#000" opacity=".35"/>' +
      '<text x="200" y="240" text-anchor="middle" font-family="Georgia" font-size="150" fill="#f7e3a3" fill-opacity=".9">' + c[1] + '</text>');
  }

  // ---------- caixa azul (minigame) ----------
  function tampa() {
    return svg(1000, 1000, '<defs>' + OURO +
      '<radialGradient id="laca" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#2f62c2"/><stop offset=".7" stop-color="#14306b"/><stop offset="1" stop-color="#0a1736"/></radialGradient></defs>' +
      '<rect x="20" y="20" width="960" height="960" rx="60" fill="url(#laca)" stroke="url(#ouro)" stroke-width="22"/>' +
      '<rect x="70" y="70" width="860" height="860" rx="40" fill="none" stroke="#c9973f" stroke-opacity=".5" stroke-width="4" stroke-dasharray="14 10"/>' +
      [[90, 90], [910, 90], [90, 910], [910, 910]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="26" fill="url(#ouro)"/>'; }).join(''));
  }
  // disco provisório com a mesma geometria da arte: encaixes a 0,745 do raio, furo de 0,55
  function disco() {
    var enc = '';
    for (var i = 0; i < 8; i++) {
      var ang = (i * 45 - 90) * Math.PI / 180;
      enc += '<circle cx="' + (500 + 372 * Math.cos(ang)).toFixed(1) + '" cy="' + (500 + 372 * Math.sin(ang)).toFixed(1) + '" r="62" fill="#3a2a14" stroke="url(#ouro)" stroke-width="10"/>';
    }
    return svg(1000, 1000, '<defs>' + OURO + '</defs><path fill-rule="evenodd" d="M10 500a490 490 0 1 0 980 0a490 490 0 1 0 -980 0Z M225 500a275 275 0 1 0 550 0a275 275 0 1 0 -550 0Z" fill="#17306b" stroke="url(#ouro)" stroke-width="18"/>' + enc);
  }
  function centro() {
    return svg(400, 400, '<defs>' + OURO + '</defs><circle cx="200" cy="200" r="190" fill="url(#ouro)"/><circle cx="200" cy="200" r="150" fill="#10224a"/><circle cx="200" cy="200" r="40" fill="url(#ouro)"/>');
  }
  function base() {
    return svg(1000, 1000, '<defs>' + OURO + '<radialGradient id="b" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#1b3567"/><stop offset="1" stop-color="#091530"/></radialGradient></defs>' +
      '<rect x="20" y="20" width="960" height="960" rx="60" fill="url(#b)" stroke="url(#ouro)" stroke-width="22"/>' +
      '<g fill="#000" opacity=".18">' + [[200, 260, 60], [760, 700, 90], [640, 220, 40], [300, 780, 70]].map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '"/>'; }).join('') + '</g>');
  }
  function aberta() {
    return svg(1000, 1000, '<defs>' + OURO + '</defs><rect x="20" y="20" width="960" height="960" rx="60" fill="#0a1736" stroke="url(#ouro)" stroke-width="22"/>' +
      '<rect x="110" y="110" width="780" height="780" rx="30" fill="#4b1420"/><rect x="110" y="110" width="780" height="780" rx="30" fill="#000" opacity=".25"/>' +
      '<g transform="translate(380 470)"><circle r="95" fill="url(#ouro)"/><circle r="38" fill="#4b1420"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return '<rect x="-16" y="-125" width="32" height="40" rx="6" fill="url(#ouro)" transform="rotate(' + (i * 36) + ')"/>'; }).join('') + '</g>' +
      '<g transform="translate(650 560) rotate(8)"><rect x="-130" y="-100" width="260" height="200" fill="#e8dcc0"/><circle r="70" fill="none" stroke="#4a3b22" stroke-width="6"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return '<line x1="0" y1="-60" x2="0" y2="-50" stroke="#4a3b22" stroke-width="5" transform="rotate(' + (i * 30) + ')"/>'; }).join('') + '</g>');
  }

  // ---------- símbolos (dourados, fundo transparente) ----------
  var SIMB = {
    lua: '<path d="M60 14 A36 36 0 1 0 86 74 A28 28 0 1 1 60 14Z"/>',
    sol: '<circle cx="50" cy="50" r="18"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { return '<rect x="47" y="8" width="6" height="18" rx="3" transform="rotate(' + a + ' 50 50)"/>'; }).join(''),
    estrela: '<path d="M50 8 L61 38 L93 38 L67 57 L77 88 L50 69 L23 88 L33 57 L7 38 L39 38Z"/>',
    olho: '<path d="M6 50 Q50 10 94 50 Q50 90 6 50Z" fill="none" stroke-width="7"/><circle cx="50" cy="50" r="14"/>',
    chave: '<circle cx="30" cy="50" r="16" fill="none" stroke-width="8"/><rect x="44" y="46" width="46" height="8"/><rect x="74" y="54" width="7" height="14"/><rect x="84" y="54" width="7" height="10"/>',
    torre: '<path d="M34 92 V34 L50 10 L66 34 V92Z"/><circle cx="50" cy="44" r="8" fill="#10224a"/>',
    onda: '<path d="M6 44 Q20 28 34 44 T62 44 T94 44" fill="none" stroke-width="8" stroke-linecap="round"/><path d="M6 66 Q20 50 34 66 T62 66 T94 66" fill="none" stroke-width="8" stroke-linecap="round"/>',
    folha: '<path d="M18 84 Q14 22 84 16 Q86 80 18 84Z"/><path d="M22 80 L70 30" stroke="#10224a" stroke-width="5"/>'
  };
  function simbolo(nome) {
    return svg(100, 100, '<defs>' + OURO + '</defs><g fill="url(#ouro)" stroke="url(#ouro)">' + (SIMB[nome] || '') + '</g>');
  }

  // ---------- itens ----------
  var ITEM = {
    chave: '<circle cx="30" cy="50" r="18" fill="none" stroke="url(#ouro)" stroke-width="9"/><rect x="46" y="45" width="44" height="10" fill="url(#ouro)"/><rect x="72" y="55" width="8" height="14" fill="url(#ouro)"/>',
    lanterna: '<rect x="35" y="10" width="30" height="10" fill="url(#ouro)"/><path d="M30 20 H70 L64 86 H36Z" fill="#1d2a48" stroke="url(#ouro)" stroke-width="5"/><circle cx="50" cy="50" r="12" fill="#ffd27a"/>',
    cristal: '<path d="M50 6 L78 40 L50 94 L22 40Z" fill="#6fb6ff" stroke="#cdeaff" stroke-width="3"/><path d="M22 40 H78" stroke="#cdeaff" stroke-width="3"/>',
    pergaminho: '<rect x="20" y="22" width="60" height="56" fill="#e8dcc0"/><rect x="14" y="16" width="72" height="12" rx="6" fill="#c9b48a"/><rect x="14" y="72" width="72" height="12" rx="6" fill="#c9b48a"/>',
    engrenagem: '<g transform="translate(50 50)"><circle r="28" fill="url(#ouro)"/><circle r="10" fill="#10224a"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<rect x="-7" y="-42" width="14" height="16" rx="3" fill="url(#ouro)" transform="rotate(' + i * 45 + ')"/>'; }).join('') + '</g>'
  };
  function item(id) { return svg(100, 100, '<defs>' + OURO + '</defs>' + (ITEM[id] || '<circle cx="50" cy="50" r="30" fill="#334"/>')); }

  // ---------- relógio de bolso ----------
  function engrenagem(dentes, quebrada, cor) {
    var c = '', R = 470, r = 400;
    for (var i = 0; i < dentes; i++) {
      if (quebrada && i >= 1 && i <= 3) continue;
      c += '<rect x="-42" y="-' + R + '" width="84" height="' + (R - r + 40) + '" rx="14" fill="url(#ouro)" transform="rotate(' + (i * 360 / dentes) + ')"/>';
    }
    var furos = '';
    for (var k = 0; k < 5; k++) furos += '<circle r="70" cx="0" cy="-230" fill="#0b1224" transform="rotate(' + (k * 72) + ')"/>';
    return svg(1000, 1000, '<defs>' + OURO + '</defs><g transform="translate(500 500)">' + c +
      '<circle r="' + r + '" fill="url(#ouro)" stroke="' + (cor || '#7a5320') + '" stroke-width="14"/>' + furos +
      '<circle r="90" fill="#7a5320"/><circle r="40" fill="#0b1224"/>' +
      (quebrada ? '<path d="M-60 -380 L20 -250 L-30 -150" stroke="#2a1a08" stroke-width="16" fill="none"/>' : '') + '</g>');
  }
  function relogioFundo() {
    return svg(1000, 1000, '<defs>' + OURO + '<radialGradient id="pl" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#3a3326"/><stop offset="1" stop-color="#14110c"/></radialGradient></defs>' +
      '<circle cx="500" cy="500" r="490" fill="url(#ouro)"/><circle cx="500" cy="500" r="455" fill="url(#pl)"/>' +
      '<circle cx="500" cy="500" r="455" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="18"/>' +
      [[150, 300], [820, 760], [600, 860], [300, 860], [860, 330]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="16" fill="#b0213a"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="26" fill="none" stroke="url(#ouro)" stroke-width="8"/>'; }).join('') +
      '<rect x="470" y="-10" width="60" height="40" rx="10" fill="url(#ouro)"/>' + AVISO(1000, 1000));
  }
  function relogioFace() {
    var marcas = '';
    for (var i = 0; i < 12; i++) marcas += '<rect x="-6" y="-300" width="12" height="' + (i % 3 ? 26 : 48) + '" fill="#2a1d0c" transform="rotate(' + (i * 30) + ')"/>';
    return svg(700, 700, '<defs>' + OURO + '</defs><g transform="translate(350 350)"><circle r="340" fill="url(#ouro)"/><circle r="315" fill="#efe4c8"/>' + marcas + '<circle r="18" fill="#2a1d0c"/></g>');
  }

  function provisorio(id) {
    if (CENAS[id]) return CENAS[id]();
    if (OBJ[id]) return OBJ[id]();
    var m;
    if ((m = /^retrato_(\w+)$/.exec(id))) return retrato(m[1]);
    if (id === 'caixa_disco') return disco();
    if (id === 'caixa_tampa') return tampa();
    if (id === 'caixa_centro') return centro();
    if (id === 'caixa_base') return base();
    if (id === 'caixa_aberta') return aberta();
    if (id === 'eng_grande') return engrenagem(16);
    if (id === 'eng_media') return engrenagem(12);
    if (id === 'eng_quebrada') return engrenagem(12, true);
    if (id === 'eng_pequena') return engrenagem(9);
    if (id === 'eng_manivela') return engrenagem(8, false, '#4a3012');
    if (id === 'relogio_fundo') return relogioFundo();
    if (id === 'relogio_face') return relogioFace();
    if ((m = /^simb_(\w+)$/.exec(id))) return simbolo(m[1]);
    if ((m = /^item_(\w+)$/.exec(id))) return item(m[1]);
    return svg(10, 10, '');
  }

  window.ARTE = {
    // Endereço da imagem: a pronta (arte/<id>.webp) ou o provisório.
    src: function (id) {
      if (cache[id]) return cache[id];
      cache[id] = LISTA[id] ? 'arte/' + LISTA[id] : provisorio(id);
      return cache[id];
    },
    pronta: function (id) { return !!LISTA[id]; },
    img: function (id, cls, alt) {
      var i = document.createElement('img');
      i.src = this.src(id);
      i.alt = alt || '';
      i.draggable = false;
      if (cls) i.className = cls;
      if (!alt) i.setAttribute('aria-hidden', 'true');
      return i;
    }
  };
})();
