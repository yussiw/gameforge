(function () {
  var $ = function (i) { return document.getElementById(i); };
  var KEY = 'gameforge_v1';
  var ultimo = 'blocos', ws, saveT;

  var EXEMPLO = 'background black\nvar score = 0\ncreate player: square blue 40 at 160, 560\ncreate coin: circle yellow 26 at 100, 0\n\nforever:\n  if key left:\n    move player -6, 0\n  if key right:\n    move player 6, 0\n  if touch.down:\n    player.x = touch.x - 20\n  move coin 0, 4\n  if player touches coin:\n    score = score + 1\n    coin.y = 0\n    coin.x = random(0, 330)\n    play sound\n  if coin.y > height:\n    game over\n  text "Score: " + score at 10, 30\n';
  var SNIPS = [['␣␣','  '],['create','create player: square blue 40 at 160, 300\n'],['forever','forever:\n  '],['if','if key left:\n  '],['move','move player 5, 0\n'],['touches','if player touches coin:\n  '],['text','text "Hi" at 10, 30\n'],['var','var score = 0\n'],[':',':'],[',',', '],['"','"']];
  var P = Projects;

  function mostrar(t) {
    ['cena', 'blocos', 'codigo', 'jogo'].forEach(function (n) {
      $('v-' + n).classList.toggle('on', n === t);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
    if (t === 'blocos' || t === 'codigo') ultimo = t;
    if (t === 'blocos') setTimeout(function () { Blockly.svgResize(ws); }, 30);
    if (t === 'cena') Editor.draw();
    if (t !== 'jogo') $('jogo').srcdoc = '';
    salvarLogo();
  }

  function salvar() {
    var s = Editor.target();
    s.blocos = Blockly.serialization.workspaces.save(ws); s.codigo = $('codigo').value; s.ultimo = ultimo;
    P.save();
  }
  function abrir() {
    var s = Editor.target();
    ws.clear();
    try { Blockly.serialization.workspaces.load(s.blocos || ForgeBlocks.exemplo, ws); } catch (e) { erro('Não consegui abrir os blocos.'); }
    $('codigo').value = typeof s.codigo === 'string' ? s.codigo : EXEMPLO;
    ultimo = s.ultimo || 'blocos'; $('jogo').srcdoc = ''; erro(''); Editor.reset(); mostrar(ultimo);
  }
  function codigoAtual() {
    salvar();
    var p = P.current(), erros = [];
    function build(s, where) {
      var src = s.codigo || '';
      if (s.ultimo !== 'codigo') {
        var w = new Blockly.Workspace();
        Blockly.serialization.workspaces.load(s.blocos || ForgeBlocks.exemplo, w);
        src = ForgeBlocks.gen.workspaceToCode(w); w.dispose();
      }
      var r = Forge.compile(src);
      if (!r.erros.length) try { new Function(r.js); } catch (e) { r.erros.push('Erro de escrita: ' + e.message); }
      r.erros.forEach(function (m) { erros.push(where + ': ' + m); });
      return r.js;
    }
    var scenes = p.scenes.map(function (s) {
      var js = build(s, 'Cena ' + s.name);
      var objs = s.objs.map(function (o) {
        if (o.codigo || (o.blocos && o.blocos.blocks && (o.blocos.blocks.blocks || []).length)) {
          var own = build({ codigo: o.codigo, ultimo: o.ultimo, blocos: o.blocos || { blocks: { languageVersion: 0, blocks: [] } } }, 'Objeto ' + o.name);
          js += '\nG.owner=G.obj("' + o.name + '");(function(self){\n' + own + '\n})(G.owner);G.owner=null;';
        }
        return { name: o.name, shape: o.shape, color: o.color, x: o.x, y: o.y, w: o.w, h: o.h, img: o.img, solid: o.solid, physics: o.physics, fixed: o.fixed };
      });
      return { name: s.name, objs: objs, js: js };
    });
    var assets = {};
    p.assets.forEach(function (x) { assets[x.name] = x; });
    return { erros: erros, scenes: scenes, assets: assets };
  }
  function salvarLogo() { clearTimeout(saveT); saveT = setTimeout(salvar, 400); }

  function erro(msg) { var e = $('err'); e.textContent = msg || ''; e.classList.toggle('on', !!msg); }

  function rodar() {
    var r = codigoAtual();
    mostrar('jogo'); erro(r.erros.join('\n'));
    $('jogo').srcdoc = r.erros.length ? '' : gamePage(r, P.current().cfg);
  }

  window.addEventListener('message', function (e) {
    if (e.data === 'reiniciar') rodar();
    else if (e.data && e.data.erro) erro('Erro no jogo: ' + e.data.erro);
  });

  function iniciar() {
    ws = Blockly.inject('bw', {
      toolbox: ForgeBlocks.toolbox, renderer: 'zelos', media: 'blockly/media/', sounds: false,
      horizontalLayout: true, toolboxPosition: 'start',
      zoom: { controls: true, startScale: 0.85, pinch: true, minScale: 0.4, maxScale: 1.6 },
      move: { scrollbars: true, drag: true, wheel: false }, trashcan: true
    });
    ws.addChangeListener(function (e) { if (!e.isUiEvent) salvarLogo(); });

    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.addEventListener('click', function () { mostrar(b.getAttribute('data-t')); });
    });
    $('rodar').addEventListener('click', rodar);
    $('ajuda').addEventListener('click', function () { $('ajudaBox').classList.toggle('on'); });
    $('doBlocos').addEventListener('click', function () {
      if ($('codigo').value.trim() && !confirm('Isso substitui o código que está aqui. Continuar?')) return;
      $('codigo').value = ForgeBlocks.gen.workspaceToCode(ws); salvarLogo();
    });
    $('codigo').addEventListener('input', salvarLogo);

    var sn = $('snip');
    SNIPS.forEach(function (s) {
      var b = document.createElement('button'); b.textContent = s[0];
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function () {
        var t = $('codigo'), a = t.selectionStart, z = t.selectionEnd;
        t.value = t.value.slice(0, a) + s[1] + t.value.slice(z);
        t.selectionStart = t.selectionEnd = a + s[1].length; t.focus(); salvarLogo();
      });
      sn.appendChild(b);
    });
    $('menu').addEventListener('click', function () { salvar(); P.menu(abrir); });
    $('compilar').addEventListener('click', function () { salvar(); P.compile(codigoAtual()); });
    Editor.init({ save: salvar, open: abrir });
    abrir();
  }
  Projects.load(iniciar);
})();
