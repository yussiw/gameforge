// Motor do jogo. Roda dentro do iframe do preview (e depois dentro do jogo exportado).
function __engine(CFG) {
  var cv = document.getElementById('c'), cx = cv.getContext('2d');
  var sprites = [], loops = [], taps = [], fixed = [], frameTexts = [];
  var scenes = {}, objs = {}, defs = [], next = null, cam = { x: 0, y: 0, follow: null }, media = {}, A = CFG.assets || {};
  for (var an in A) if (A[an].type === 'img') { media[an] = new Image(); media[an].src = A[an].data; }
  var bg = '#000', grav = 0.6, over = false, halt = false, inLoop = false, ac = null, keys = {};
  var G = window.G = {};
  var W = CFG.w, H = CFG.h;
  var touch = window.touch = { x: 0, y: 0, down: false }, lifted = false;

  function err(e) { try { parent.postMessage({ erro: String((e && e.message) || e) }, '*'); } catch (x) {} }
  window.onerror = function (m) { err(m); };

  function fit() {
    var vw = innerWidth || W, vh = innerHeight || H, k = Math.min(vw / W, vh / H);
    var w = W, h = H, cw = W * k, ch = H * k;
    if (CFG.scale === 'stretch') { cw = vw; ch = vh; }
    if (CFG.scale === 'expand') { w = Math.round(vw / k); h = Math.round(vh / k); cw = vw; ch = vh; }
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    window.width = w; window.height = h;
    cv.style.cssText = 'position:fixed;width:' + cw + 'px;height:' + ch + 'px;left:' + (vw - cw) / 2 + 'px;top:' + (vh - ch) / 2 + 'px';
  }
  addEventListener('resize', fit); fit();
  G.screen = function (w, h) { W = w; H = h; fit(); };
  G.background = function (c) { bg = c; };
  G.gravity = function (g) { grav = g; };
  G.scene = function (name, list, f) { scenes[name] = { list: list, f: f }; };
  function load(name) {
    var sc = scenes[name]; if (!sc) { err('Cena não existe: ' + name); return; }
    sprites = []; loops = []; taps = []; fixed = []; frameTexts = []; objs = {}; clicks = []; msgs = {}; timers = []; cam = { x: 0, y: 0, follow: null }; bg = '#000';
    sc.list.forEach(function (d) {
      var s = G.create(d.shape, d.color, d.w, d.x, d.y);
      s.h = d.h; s.img = d.img; s.solido = d.solid; s.fisica = d.physics; s.fixo = d.fixed; objs[d.name] = s;
    });
    try { sc.f(); } catch (x) { err(x); halt = true; }
  }
  var clicks = [], msgs = {};
  function hit(s, p) {
    var x = p.x + (s.fixo ? 0 : cam.x), y = p.y + (s.fixo ? 0 : cam.y);
    return s.vivo && !s.oculto && x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
  }
  window.pressed = function (s) { for (var k in pts) if (!pts[k].button && hit(s, pts[k])) return true; return false; };
  G.onClick = function (s, f) { clicks.push({ s: s, f: owned(f) }); };
  G.on = function (n, f) { (msgs[n] = msgs[n] || []).push(owned(f)); };
  G.send = function (n) { (msgs[n] || []).forEach(function (f) { f(); }); };
  var timers = [], track = null, last = performance.now();
  G.every = function (t, f) { timers.push({ left: t, every: Math.max(0.02, t), f: owned(f) }); };
  G.after = function (t, f) { timers.push({ left: t, f: owned(f) }); };
  G.music = function (n, loop) { G.stopMusic(); if (!A[n]) return err('Música não existe: ' + n); track = new Audio(A[n].data); track.loop = loop; track.play().catch(function () {}); };
  G.stopMusic = function () { if (track) track.pause(); track = null; };
  window.musicTime = function () { return track ? track.currentTime : 0; };
  G.hide = function (s, v) { s.oculto = v; };
  G.clone = function (s, x, y) { sprites.push(Object.assign({}, s, { x: x, y: y, vx: 0, vy: 0, vivo: true, oculto: false, anim: null, src: s })); };
  G.each = function (s, f) { sprites.filter(function (c) { return c.src === s && c.vivo; }).forEach(f); };
  G.obj = function (n) { return objs[n]; };
  G.goto = function (n) { next = n; };
  G.follow = function (s) { cam.follow = s; };
  G.camera = function (x, y) { cam.follow = null; cam.x = x; cam.y = y; };
  G.image = function (s, n) { s.anim = null; s.img = n; };
  G.animate = function (s, frames, fps) { var id = frames.join() + fps; if (!s.anim || s.anim.id !== id) s.anim = { id: id, f: frames, fps: fps, t: performance.now() }; };
  G.create = function (forma, cor, t, x, y) {
    var s = { forma: forma, cor: cor, w: t, h: t, x: x, y: y, vx: 0, vy: 0, fisica: false, solido: false, vivo: true, noChao: false };
    sprites.push(s); return s;
  };
  G.move = function (s, dx, dy) { s.x += dx; s.y += dy; };
  G.remove = function (s) { s.vivo = false; };
  G.jump = function (s, f) { if (s.noChao) { s.vy = -f; s.noChao = false; } };
  G.text = function (t, x, y) { (inLoop ? frameTexts : fixed).push([String(t), x, y]); };
  function owned(f) { var o = G.owner; return o ? function () { if (o.vivo) f(); } : f; }
  G.forever = function (f) { loops.push(owned(f)); };
  G.onTouch = function (f) { taps.push(owned(f)); };
  G.over = function () { over = true; };
  G.buttons = function (v) { var el = document.getElementById('ctl'); if (el) el.style.display = v ? 'flex' : 'none'; };
  G.sound = function (n) {
    try {
      if (n && A[n]) { new Audio(A[n].data).play().catch(function () {}); return; }
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain();
      o.connect(g); g.connect(ac.destination); o.frequency.value = 520; g.gain.value = 0.1;
      o.start(); o.stop(ac.currentTime + 0.12);
    } catch (e) {}
  };
  window.key = function (k) { return !!keys[k]; };
  window.touches = function (a, b) { return !!(a && b && a.vivo && b.vivo && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y); };
  window.random = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };

  var KM = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'space' };
  window.addEventListener('keydown', function (e) { if (KM[e.code]) { keys[KM[e.code]] = true; e.preventDefault(); } });
  window.addEventListener('keyup', function (e) { if (KM[e.code]) keys[KM[e.code]] = false; });
  var pts = {};
  function btn(ev) { var el = document.elementFromPoint(ev.clientX, ev.clientY); return el && el.getAttribute('data-k'); }
  function sync() { var k; for (k in KM) keys[KM[k]] = false; for (k in pts) if (pts[k].key) keys[pts[k].key] = true; }
  function pos(ev) {
    var r = cv.getBoundingClientRect();
    touch.x = Math.round((ev.clientX - r.left) * cv.width / r.width);
    touch.y = Math.round((ev.clientY - r.top) * cv.height / r.height);
  }
  document.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    if (over) { if (parent !== window) parent.postMessage('reiniciar', '*'); else location.reload(); return; }
    var k = btn(ev);
    pts[ev.pointerId] = { key: k, button: !!k };
    if (k) return sync();
    pos(ev); touch.down = true; lifted = false;
    var pt = pts[ev.pointerId]; pt.x = touch.x; pt.y = touch.y;
    clicks.forEach(function (c) { if (hit(c.s, pt)) try { c.f(); } catch (x) { err(x); halt = true; } });
    for (var i = 0; i < taps.length; i++) { try { taps[i](); } catch (x) { err(x); halt = true; } }
  });
  document.addEventListener('pointermove', function (ev) {
    var p = pts[ev.pointerId]; if (!p) return;
    if (p.button) { p.key = btn(ev); sync(); } else { pos(ev); p.x = touch.x; p.y = touch.y; }
  });
  function up(ev) {
    delete pts[ev.pointerId]; sync();
    for (var k in pts) if (!pts[k].button) return;
    lifted = true;
  }
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  document.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
  addEventListener('blur', function () { pts = {}; sync(); lifted = true; });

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
    var f = cam.follow;
    if (f && f.vivo) { cam.x = f.x + f.w / 2 - cv.width / 2; cam.y = Math.min(0, f.y + f.h / 2 - cv.height / 2); }
    cx.save(); cx.translate(-Math.round(cam.x), -Math.round(cam.y));
    for (var i = 0; i < sprites.length; i++) {
      var s = sprites[i]; if (!s.vivo || s.oculto) continue;
      cx.save(); if (s.fixo) cx.translate(Math.round(cam.x), Math.round(cam.y));
      var n = s.img;
      if (s.anim) n = s.anim.f[Math.floor((performance.now() - s.anim.t) / 1000 * s.anim.fps) % s.anim.f.length];
      if (media[n] && media[n].complete && media[n].width) { cx.drawImage(media[n], s.x, s.y, s.w, s.h); cx.restore(); continue; }
      cx.fillStyle = s.cor;
      if (s.forma === 'circulo') { cx.beginPath(); cx.arc(s.x + s.w / 2, s.y + s.h / 2, s.w / 2, 0, Math.PI * 2); cx.fill(); }
      else cx.fillRect(s.x, s.y, s.w, s.h);
      cx.restore();
    }
    cx.restore();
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
    var now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (over && track) G.stopMusic();
    if (!over && !halt) {
      inLoop = true;
      for (var i = 0; i < loops.length; i++) { try { loops[i](); } catch (e) { err(e); halt = true; break; } }
      timers.slice().forEach(function (t) {
        t.left -= dt; if (t.left > 0 || t.done) return;
        if (t.every) t.left += t.every; else t.done = true;
        try { t.f(); } catch (x) { err(x); halt = true; }
      });
      inLoop = false;
      if (lifted) { touch.down = false; lifted = false; }
      physics();
      if (next !== null) { var nn = next; next = null; load(nn); }
      sprites = sprites.filter(function (s) { return s.vivo; });
    }
    draw();
    requestAnimationFrame(frame);
  }
  G.start = function (first) { load(first); requestAnimationFrame(frame); };
}

function gamePage(game, cfg) {
  var js = game.scenes.map(function (s) {
    var decl = s.objs.map(function (o) { return 'var ' + o.name + '=G.obj("' + o.name + '");'; }).join('');
    return 'G.scene(' + JSON.stringify(s.name) + ',' + JSON.stringify(s.objs) + ',function(){' + decl + '\n' + s.js + '\n});';
  }).join('\n') + '\nG.start(' + JSON.stringify(game.scenes[0].name) + ');';
  function b(k, t) { return js.indexOf('key("' + k + '")') < 0 ? '' : '<b data-k="' + k + '">' + t + '</b>'; }
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">' +
    '<style>*{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}html,body{margin:0;height:100%;background:#000;overflow:hidden}' +
    '#ctl{position:fixed;left:10px;right:10px;bottom:10px;display:' + (cfg.buttons ? 'flex' : 'none') + ';justify-content:space-between;pointer-events:none}' +
    '#ctl div{display:flex;gap:8px}#ctl b{pointer-events:auto;width:56px;height:56px;border-radius:50%;background:#fff3;color:#fff;font:22px sans-serif;display:flex;align-items:center;justify-content:center}</style></head><body>' +
    '<canvas id="c"></canvas><div id="ctl"><div>' + b('left', '◀') + b('right', '▶') + '</div><div>' + b('up', '▲') + b('down', '▼') + b('space', '●') + '</div></div>' +
    '<script>(' + __engine + ')(' + JSON.stringify({ w: cfg.w, h: cfg.h, scale: cfg.scale, assets: game.assets }).replace(/</g, '\\u003c') + ');<\/script><script>' + js.replace(/<\/script/gi, '<\\/script') + '<\/script></body></html>';
}
