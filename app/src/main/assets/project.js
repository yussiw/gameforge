var Projects = (function () {
  var KEY = 'gameforge_v2', db;
  function novo(name) {
    return { id: 'p' + Date.now(), cfg: { name: name, version: '1.0', pkg: 'com.meujogo.app' + Date.now() % 100000, w: 360, h: 640, orientation: 'portrait', scale: 'fit', buttons: true, fullscreen: false, resizable: true, icon: '' } };
  }
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!db || !db.list || !db.list.length) {
    var p = novo('Meu jogo');
    try { var v1 = JSON.parse(localStorage.getItem('gameforge_v1')); if (v1) { p.blocos = v1.blocos; p.codigo = v1.codigo; } } catch (e) {}
    db = { current: p.id, list: [p] };
  }
  function current() { return db.list.filter(function (p) { return p.id === db.current; })[0] || db.list[0]; }
  // IndexedDB: aguenta músicas e imagens grandes
  var idb = null;
  function save() {
    if (!idb) return;
    var t = idb.transaction('kv', 'readwrite'); t.objectStore('kv').put(db, 'db');
    t.onabort = function () { alert('Sem espaço para salvar!'); };
  }
  function load(cb) {
    var r = indexedDB.open('gameforge', 1);
    r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
    r.onerror = function () { alert('Não consegui abrir o armazenamento.'); };
    r.onsuccess = function () {
      idb = r.result;
      var g = idb.transaction('kv').objectStore('kv').get('db');
      g.onsuccess = function () { if (g.result) db = g.result; cb(); };
    };
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;'); }
  var box = function () { return document.getElementById('modal'); };
  function close() { box().className = ''; }
  function show(html) { box().innerHTML = html; box().className = 'on'; }
  function on(sel, fn) { Array.prototype.forEach.call(box().querySelectorAll(sel), function (el) { el.onclick = function () { fn(el); }; }); }

  function menu(open) {
    show('<h3>Projetos</h3>' + db.list.map(function (p) { return '<div><button data-open="' + p.id + '">' + (p.id === db.current ? '✔ ' : '') + esc(p.cfg.name) + '</button></div>'; }).join('') +
      '<hr><button id="new">Novo</button><button id="dup">Duplicar</button><button id="del">Apagar atual</button><button id="cfg">Propriedades</button><button id="x">Fechar</button>');
    function go(id) { db.current = id; save(); close(); open(); }
    on('[data-open]', function (el) { go(el.getAttribute('data-open')); });
    on('#new', function () { var p = novo('Jogo ' + (db.list.length + 1)); p.codigo = ''; p.blocos = { blocks: { languageVersion: 0, blocks: [] } }; db.list.push(p); go(p.id); });
    on('#dup', function () { var p = JSON.parse(JSON.stringify(current())), n = novo(p.cfg.name + ' (cópia)'); p.id = n.id; p.cfg.name = n.cfg.name; p.cfg.pkg = n.cfg.pkg; db.list.push(p); go(p.id); });
    on('#del', function () { if (db.list.length < 2) return alert('Precisa ter pelo menos um projeto.'); if (confirm('Apagar "' + current().cfg.name + '"?')) { db.list.splice(db.list.indexOf(current()), 1); go(db.list[0].id); } });
    on('#cfg', function () { form('Propriedades', '<button id="ok">Salvar</button>', function () {}); });
    on('#x', close);
  }

  function form(title, buttons, ready) {
    var c = current().cfg;
    function inp(k, label, type) { return '<label>' + label + '<input id="f_' + k + '" type="' + (type || 'text') + '" ' + (type === 'checkbox' ? (c[k] ? 'checked' : '') : 'value="' + esc(c[k]) + '"') + '></label>'; }
    function sel(k, label, opts) { return '<label>' + label + '<select id="f_' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (c[k] === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; }
    show('<h3>' + title + '</h3>' + inp('name', 'Nome') + inp('version', 'Versão') + inp('pkg', 'ID do pacote (Android)') +
      '<label>Ícone' + (c.icon ? ' <img width="48" src="' + c.icon + '">' : '') + '<input id="icon" type="file" accept="image/*"></label>' +
      inp('w', 'Largura do jogo', 'number') + inp('h', 'Altura do jogo', 'number') +
      sel('orientation', 'Orientação', [['portrait', 'Retrato'], ['landscape', 'Paisagem'], ['auto', 'Automática']]) +
      sel('scale', 'Redimensionamento', [['fit', 'Ajustar (com barras)'], ['stretch', 'Esticar'], ['expand', 'Expandir a área visível']]) +
      inp('buttons', 'Botões na tela', 'checkbox') + inp('fullscreen', 'Windows: tela cheia', 'checkbox') + 
      buttons + '<button id="x">Cancelar</button>');
    var el = function (k) { return document.getElementById(k); };
    el('icon').onchange = function () {
      var img = new Image(), url = URL.createObjectURL(this.files[0]);
      img.onload = function () { c.icon = png(img); URL.revokeObjectURL(url); save(); };
      img.src = url;
    };
    function read() {
      ['name', 'version', 'pkg', 'w', 'h', 'orientation', 'scale'].forEach(function (k) { c[k] = el('f_' + k).value.trim() || c[k]; });
      ['buttons', 'fullscreen'].forEach(function (k) { c[k] = el('f_' + k).checked; });
      c.w = Math.max(100, +c.w || 360); c.h = Math.max(100, +c.h || 640);
      if ((c.orientation === 'landscape' && c.h > c.w) || (c.orientation === 'portrait' && c.w > c.h)) { var t = c.w; c.w = c.h; c.h = t; }
      save();
    }
    on('#ok', function () { read(); close(); });
    on('#x', close);
    ready(read);
  }

  function png(img) {
    var cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = 256;
    if (img) x.drawImage(img, 0, 0, 256, 256); else { x.font = '200px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🐱', 128, 140); }
    return cv.toDataURL('image/png');
  }

  function compile(r) {
    if (r.erros.length) return alert(r.erros.join('\n'));
    form('Compilar', '<label>Keystore .p12 para Android (vazio = debug)<input id="ks" type="file"></label><label>Senha da keystore<input id="kspass" type="password"></label><details><summary>Como criar uma keystore?</summary><p>1. Abra o Termux (instale pelo F-Droid).<br>2. Se ainda não fez, rode <b>termux-setup-storage</b> e aceite.<br>3. Cole o comando abaixo e crie uma senha (não aparece enquanto digita).<br>4. O arquivo <b>meujogo.p12</b> fica em Downloads. Escolha ele acima e digite a senha.</p><textarea readonly rows="8" style="width:100%" onfocus="this.select()">pkg install -y openssl-tool && read -s -p "Senha: " S && export S && echo && openssl req -x509 -newkey rsa:2048 -nodes -days 10000 -subj "/CN=MeuJogo" -keyout ~/k.pem -out ~/c.pem && openssl pkcs12 -export -inkey ~/k.pem -in ~/c.pem -name jogo -out ~/storage/downloads/meujogo.p12 -passout env:S -keypbe PBE-SHA1-3DES -certpbe PBE-SHA1-3DES -macalg sha1; rm -f ~/k.pem ~/c.pem; unset S</textarea><p>⚠️ Guarde o arquivo e a senha. Sem eles não dá para atualizar o jogo já instalado.</p></details><p>Escolha a plataforma:</p><button id="android">Android (APK)</button><button id="win">Windows (EXE)</button>', function (read) {
      function build(platform) {
        read(); var c = current().cfg;
        if (!window.Android) return alert('Compilar só funciona no app Android.');
        if (!/^[a-z]\w*(\.[a-z]\w*)+$/i.test(c.pkg)) return alert('ID do pacote inválido. Exemplo: com.gato.jogo');
        var icon = c.icon || png();
        var html = gamePage(r, c).replace('<head>', function () { return '<head><title>' + esc(c.name) + '</title><link rel="icon" href="' + icon + '">'; });
        var file = document.getElementById('ks').files[0], pass = document.getElementById('kspass').value;
        function go(ks) {
          Android.build(platform, JSON.stringify(c), html, icon.split(',')[1], ks, pass);
          close(); alert('Compilando… escolha onde salvar quando a janela abrir.');
        }
        if (!file || platform !== 'android') return go('');
        var r = new FileReader(); r.onload = function () { go(r.result.split(',')[1]); }; r.readAsDataURL(file);
      }
      on('#android', function () { build('android'); });
      on('#win', function () { build('windows'); });
    });
  }
  return { load: load, current: current, save: save, menu: menu, compile: compile };
})();
