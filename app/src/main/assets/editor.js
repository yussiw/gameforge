var Editor = (function () {
  var editing = null, cur = 0, sel = null, view = { x: 20, y: 20, k: 1 }, drag = null, app, imgs = {};
  function $(i) { return document.getElementById(i); }
  function proj() {
    var p = Projects.current();
    if (!p.scenes) p.scenes = [{ name: 'main', objs: [], blocos: p.blocos, codigo: p.codigo, ultimo: p.ultimo }];
    p.assets = p.assets || [];
    return p;
  }
  function scene() { var p = proj(); if (!p.scenes[cur]) cur = 0; return p.scenes[cur]; }
  function target() {
    var s = scene();
    if (s.objs.indexOf(editing) < 0) editing = null;
    return editing || s;
  }
  function edit(o) {
    app.save(); editing = o; app.open();
    if (o) document.querySelector('[data-t=' + (o.ultimo || 'blocos') + ']').click();
  }
  function label() {
    var t = target(), a = $('alvo');
    a.innerHTML = ''; el('span', editing ? 'Código do objeto: ' + t.name + ' ' : 'Código da cena: ' + t.name, null, a);
    if (editing) el('button', 'Voltar à cena', function () { edit(null); }, a);
  }
  function clean(s) { s = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\W/g, ''); return /^\d/.test(s) ? 'o' + s : s; }
  function unique(base, list) {
    var n = base, i = 2;
    while (list.some(function (o) { return o.name === n; })) n = base + i++;
    return n;
  }
  function el(tag, text, fn, parent) {
    var e = document.createElement(tag); e.textContent = text || ''; if (fn) e.onclick = fn; parent.appendChild(e); return e;
  }

  function draw() {
    var cv = $('ecv'), x = cv.getContext('2d'), c = proj().cfg;
    if (!cv.clientWidth) return;
    cv.width = cv.clientWidth; cv.height = cv.clientHeight;
    view.k = Math.min((cv.width - 40) / c.w, (cv.height - 40) / c.h);
    x.translate(view.x, view.y); x.scale(view.k, view.k);
    x.fillStyle = '#000'; x.fillRect(0, 0, c.w, c.h);
    scene().objs.forEach(function (o) {
      var a = proj().assets.filter(function (m) { return m.name === o.img; })[0];
      if (a) {
        if (!imgs[a.data]) { imgs[a.data] = new Image(); imgs[a.data].onload = draw; imgs[a.data].src = a.data; }
        x.drawImage(imgs[a.data], o.x, o.y, o.w, o.h);
      } else {
        x.fillStyle = o.color; x.beginPath();
        if (o.shape === 'circulo') x.arc(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, 0, 7); else x.rect(o.x, o.y, o.w, o.h);
        x.fill();
      }
      if (o === sel) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(o.x, o.y, o.w, o.h); }
    });
  }

  function add(shape) {
    var o = { name: unique('obj', scene().objs), shape: shape, color: '#3498db', x: 100, y: 100, w: 60, h: 60, img: '', solid: false, physics: false, codigo: '', blocos: { blocks: { languageVersion: 0, blocks: [] } } };
    scene().objs.push(o); sel = o; refresh();
  }

  function bar() {
    var b = $('ebar'), p = proj(); b.innerHTML = '';
    var s = el('select', '', null, b);
    p.scenes.forEach(function (sc, i) { el('option', sc.name, null, s).value = i; });
    s.value = cur;
    s.onchange = function () { app.save(); cur = +s.value; app.open(); $('v-cena') && document.querySelector('[data-t=cena]').click(); };
    el('button', '+ Cena', function () {
      var n = clean(prompt('Nome da cena:')); if (!n) return;
      app.save(); p.scenes.push({ name: unique(n, p.scenes), objs: [], codigo: '', blocos: { blocks: { languageVersion: 0, blocks: [] } } });
      cur = p.scenes.length - 1; app.open(); document.querySelector('[data-t=cena]').click();
    }, b);
    el('button', 'Apagar cena', function () {
      if (p.scenes.length < 2 || !confirm('Apagar esta cena?')) return;
      p.scenes.splice(cur, 1); cur = 0; app.open(); app.save();
    }, b);
    el('button', '+ Quadrado', function () { add('quadrado'); }, b);
    el('button', '+ Círculo', function () { add('circulo'); }, b);
    el('button', 'Importar', function () {
      var f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*,audio/*';
      f.onchange = function () { importFile(f.files[0]); };
      f.click();
    }, b);
    el('button', 'Assets (' + p.assets.length + ')', function () {
      var i = $('insp'); i.innerHTML = ''; sel = null;
      p.assets.forEach(function (a, n) {
        el('button', (a.type === 'img' ? '🖼 ' : '🔊 ') + a.name + ' ✕', function () {
          if (confirm('Apagar ' + a.name + '?')) { p.assets.splice(n, 1); refresh(); }
        }, i);
      });
    }, b);
  }

  function importFile(file) {
    if (!file) return;
    var p = proj(), type = file.type.indexOf('audio') === 0 ? 'snd' : 'img', r = new FileReader();
    if (type === 'snd' && file.size > 8e6) return alert('Áudio muito grande (máximo 8 MB).');
    function keep(data) {
      p.assets.push({ name: unique(clean(file.name.replace(/\.[^.]*$/, '')) || 'asset', p.assets), type: type, data: data });
      refresh();
    }
    r.onload = function () {
      if (type === 'snd') return keep(r.result);
      var img = new Image();
      img.onload = function () {
        var k = Math.min(1, 512 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        keep(c.toDataURL('image/png'));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  }

  function inspect() {
    var i = $('insp'); i.innerHTML = '';
    if (!sel) return;
    function field(k, label, type) {
      var l = el('label', label + ' ', null, i), f = el('input', '', null, l);
      f.type = type; if (type === 'checkbox') f.checked = sel[k]; else f.value = sel[k];
      f.onchange = function () {
        if (k === 'name') { var n = clean(f.value); if (n && n !== sel.name) sel.name = unique(n, scene().objs); f.value = sel.name; }
        else sel[k] = type === 'checkbox' ? f.checked : type === 'number' ? Math.max(1, +f.value) : f.value;
        app.save(); draw();
      };
    }
    field('name', 'Nome', 'text'); field('w', 'Larg.', 'number'); field('h', 'Alt.', 'number'); field('color', 'Cor', 'color');
    field('solid', 'Sólido', 'checkbox'); field('physics', 'Física', 'checkbox'); field('fixed', 'Fixo na tela', 'checkbox');
    var s = el('select', '', null, i);
    [''].concat(proj().assets.filter(function (a) { return a.type === 'img'; }).map(function (a) { return a.name; })).forEach(function (n) { el('option', n || 'sem imagem', null, s).value = n; });
    s.value = sel.img; s.onchange = function () { sel.img = s.value; app.save(); draw(); };
    el('button', '✎ Código do objeto', function () { edit(sel); }, i);
    el('button', 'Apagar', function () { var o = sel; if (editing === o) edit(null); scene().objs.splice(scene().objs.indexOf(o), 1); sel = null; refresh(); }, i);
  }

  function refresh() { app.save(); bar(); inspect(); draw(); }

  function init(api) {
    app = api;
    var cv = $('ecv');
    function pt(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.onpointerdown = function (e) {
      var m = pt(e), x = (m.x - view.x) / view.k, y = (m.y - view.y) / view.k;
      sel = scene().objs.filter(function (o) { return x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h; }).pop() || null;
      drag = { m: m, o: sel || view, x: (sel || view).x, y: (sel || view).y };
      cv.setPointerCapture(e.pointerId); inspect(); draw();
    };
    cv.onpointermove = function (e) {
      if (!drag) return;
      var m = pt(e), k = drag.o === view ? 1 : view.k;
      drag.o.x = Math.round(drag.x + (m.x - drag.m.x) / k); drag.o.y = Math.round(drag.y + (m.y - drag.m.y) / k);
      draw();
    };
    cv.onpointerup = cv.onpointercancel = function () { drag = null; app.save(); inspect(); draw(); };
  }
  function reset() { sel = null; view.x = view.y = 20; bar(); inspect(); label(); }
  return { target: target, init: init, scene: scene, draw: draw, reset: reset };
})();
