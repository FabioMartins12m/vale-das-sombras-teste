/* Sons curtos feitos na hora (Web Audio), sem arquivo. Opcional, com volume. */
(function () {
  'use strict';
  var ctx = null;
  var CHAVE = 'vds1_som';
  var cfg = { ligado: true, volume: 0.6 };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (e) {}

  function audio() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tom(freq, dur, tipo, vol, quando, desliza) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (quando || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (desliza) o.frequency.exponentialRampToValueAtTime(desliza, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (vol || 0.3) * cfg.volume), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  var SONS = {
    clique: function () { tom(1800, 0.04, 'square', 0.08); tom(900, 0.05, 'triangle', 0.1, 0.01); },
    trava: function () { tom(140, 0.18, 'sawtooth', 0.18, 0, 90); tom(220, 0.08, 'square', 0.08, 0.02); },
    virar: function () { tom(300, 0.25, 'triangle', 0.12, 0, 520); },
    dica: function () { tom(660, 0.2, 'sine', 0.15); tom(990, 0.3, 'sine', 0.12, 0.12); },
    abriu: function () { [523, 659, 784, 1047].forEach(function (f, i) { tom(f, 0.5, 'sine', 0.16, i * 0.11); }); },
    alerta: function () { tom(880, 0.15, 'sine', 0.18); tom(1320, 0.25, 'sine', 0.14, 0.15); },
    dado: function () { for (var i = 0; i < 6; i++) tom(300 + Math.random() * 500, 0.04, 'square', 0.06, i * 0.05); }
  };

  window.SOM = {
    tocar: function (nome) {
      if (!cfg.ligado || !SONS[nome]) return;
      try { SONS[nome](); } catch (e) {}
    },
    cfg: function () { return cfg; },
    definir: function (novo) {
      Object.assign(cfg, novo);
      try { localStorage.setItem(CHAVE, JSON.stringify(cfg)); } catch (e) {}
    }
  };
})();
