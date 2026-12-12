// Motor do jogo. Roda dentro do iframe do preview (e depois dentro do jogo exportado).
function __engine() {
  var cv = document.getElementById('c'), cx = cv.getContext('2d');
  var sprites = [], loops = [], taps = [], fixed = [], frameTexts = [];
  var bg = '#000', grav = 0.6, over = false, halt = false, inLoop = false, ac = null, keys = {};
  var G = window.G = {};
  window.largura = cv.width; window.altura = cv.height;
  window.toque = { x: 0, y: 0, ativo: false };

  function err(e) { try { parent.postMessage({ erro: String((e && e.message) || e) }, '*'); } catch (x) {} }
  window.onerror = function (m) { err(m); };

  G.tela = function (w, h) { cv.width = w; cv.height = h; window.largura = w; window.altura = h; };
  G.fundo = function (c) { bg = c; };
  G.gravidade = function (g) { grav = g; };
  G.criar = function (forma, cor, t, x, y) {
    var s = { forma: forma, cor: cor, w: t, h: t, x: x, y: y, vx: 0, vy: 0, fisica: false, solido: false, vivo: true, noChao: false };
    sprites.push(s); return s;
  };
  G.mover = function (s, dx, dy) { s.x += dx; s.y += dy; };
  G.apagar = function (s) { s.vivo = false; };
  G.pular = function (s, f) { if (s.noChao) { s.vy = -f; s.noChao = false; } };
  G.texto = function (t, x, y) { (inLoop ? frameTexts : fixed).push([String(t), x, y]); };
  G.sempre = function (f) { loops.push(f); };
  G.aoTocar = function (f) { taps.push(f); };
  G.fim = function () { over = true; };
  G.controles = function (v) { var el = document.getElementById('ctl'); if (el) el.style.display = v ? 'flex' : 'none'; };
  G.som = function () {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain();
      o.connect(g); g.connect(ac.destination); o.frequency.value = 520; g.gain.value = 0.1;
      o.start(); o.stop(ac.currentTime + 0.12);
    } catch (e) {}
  };
  window.tecla = function (k) { return !!keys[k]; };
  window.toca = function (a, b) { return !!(a && b && a.vivo && b.vivo && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y); };
  window.sortear = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };

  var KM = { ArrowLeft: 'esquerda', KeyA: 'esquerda', ArrowRight: 'direita', KeyD: 'direita', ArrowUp: 'cima', KeyW: 'cima', ArrowDown: 'baixo', KeyS: 'baixo', Space: 'espaco' };
  window.addEventListener('keydown', function (e) { if (KM[e.code]) { keys[KM[e.code]] = true; e.preventDefault(); } });
  window.addEventListener('keyup', function (e) { if (KM[e.code]) keys[KM[e.code]] = false; });
  var btns = document.querySelectorAll('#ctl [data-k]');
  for (var bi = 0; bi < btns.length; bi++) (function (el) {
    var k = el.getAttribute('data-k');
    el.addEventListener('pointerdown', function (e) { keys[k] = true; e.preventDefault(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { el.addEventListener(ev, function () { keys[k] = false; }); });
  })(btns[bi]);

  function pos(e) {
    var r = cv.getBoundingClientRect(), s = Math.min(r.width / cv.width, r.height / cv.height);
    var ox = (r.width - cv.width * s) / 2, oy = (r.height - cv.height * s) / 2;
    toque.x = Math.round((e.clientX - r.left - ox) / s); toque.y = Math.round((e.clientY - r.top - oy) / s);
  }
  cv.addEventListener('pointerdown', function (e) {
    if (over === true) { try { parent.postMessage('reiniciar', '*'); } catch (x) {} return; }
    pos(e); toque.ativo = true;
    for (var i = 0; i < taps.length; i++) { try { taps[i](); } catch (x) { err(x); halt = true; } }
  });
  cv.addEventListener('pointermove', function (e) { if (toque.ativo) pos(e); });
  window.addEventListener('pointerup', function () { toque.ativo = false; });

  function physics() {
    for (var i = 0; i < sprites.length; i++) {
      var s = sprites[i];
      if (!s.vivo || !s.fisica) continue;
      s.vy += grav; s.y += s.vy; s.noChao = false;
      if (s.y + s.h >= cv.height) { s.y = cv.height - s.h; s.vy = 0; s.noChao = true; }
      else if (s.vy >= 0) {
        for (var j = 0; j < sprites.length; j++) {
          var o = sprites[j];
          if (o === s || !o.vivo || !o.solido) continue;
          if (s.x < o.x + o.w && s.x + s.w > o.x && s.y + s.h >= o.y && s.y + s.h <= o.y + o.h && s.y + s.h - s.vy <= o.y + 1) {
            s.y = o.y - s.h; s.vy = 0; s.noChao = true; break;
          }
        }
      }
    }
  }

  function draw() {
    cx.fillStyle = bg; cx.fillRect(0, 0, cv.width, cv.height);
    for (var i = 0; i < sprites.length; i++) {
      var s = sprites[i]; if (!s.vivo) continue;
      cx.fillStyle = s.cor;
      if (s.forma === 'circulo') { cx.beginPath(); cx.arc(s.x + s.w / 2, s.y + s.h / 2, s.w / 2, 0, Math.PI * 2); cx.fill(); }
      else cx.fillRect(s.x, s.y, s.w, s.h);
    }
    cx.fillStyle = '#fff'; cx.font = '20px sans-serif'; cx.textBaseline = 'top'; cx.textAlign = 'left';
    var all = fixed.concat(frameTexts);
    for (var k = 0; k < all.length; k++) cx.fillText(all[k][0], all[k][1], all[k][2]);
    frameTexts = [];
    if (over === true) {
      cx.fillStyle = 'rgba(0,0,0,0.6)'; cx.fillRect(0, 0, cv.width, cv.height);
      cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.font = 'bold 32px sans-serif';
      cx.fillText('Fim de jogo', cv.width / 2, cv.height / 2 - 30);
      cx.font = '18px sans-serif'; cx.fillText('toque para jogar de novo', cv.width / 2, cv.height / 2 + 14);
    }
  }

  function frame() {
    if (!over && !halt) {
      inLoop = true;
      for (var i = 0; i < loops.length; i++) { try { loops[i](); } catch (e) { err(e); halt = true; break; } }
      inLoop = false;
      physics();
      sprites = sprites.filter(function (s) { return s.vivo; });
    }
    draw();
    requestAnimationFrame(frame);
  }
  G.start = function () { requestAnimationFrame(frame); };
}
