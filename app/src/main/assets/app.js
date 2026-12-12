(function () {
  var $ = function (i) { return document.getElementById(i); };
  var KEY = 'gameforge_v1';
  var ultimo = 'blocos', ws, saveT;

  var EXEMPLO = [
    '// Pegue as moedas!', 'fundo preto', 'variavel pontos = 0', '',
    'criar jogador: quadrado azul 40 em 160, 560',
    'criar moeda: circulo amarelo 26 em 100, 0', '',
    'sempre:', '  se tecla esquerda:', '    mover jogador -6, 0',
    '  se tecla direita:', '    mover jogador 6, 0',
    '  mover moeda 0, 4',
    '  se jogador toca moeda:', '    pontos = pontos + 1', '    moeda.y = 0',
    '    moeda.x = sortear(0, 330)', '    tocar som',
    '  se moeda.y > altura:', '    fim de jogo',
    '  texto "Pontos: " + pontos em 10, 30', ''
  ].join('\n');

  var SNIPS = [
    ['␣␣', '  '], ['criar', 'criar jogador: quadrado azul 40 em 160, 300\n'], ['sempre', 'sempre:\n  '],
    ['se', 'se tecla esquerda:\n  '], ['mover', 'mover jogador 5, 0\n'], ['toca', 'se jogador toca moeda:\n  '],
    ['texto', 'texto "Oi" em 10, 30\n'], ['variavel', 'variavel pontos = 0\n'], [':', ':'], [',', ', '], ['"', '"']
  ];

  function mostrar(t) {
    ['blocos', 'codigo', 'jogo'].forEach(function (n) {
      $('v-' + n).classList.toggle('on', n === t);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
    if (t === 'blocos' || t === 'codigo') ultimo = t;
    if (t === 'blocos') setTimeout(function () { Blockly.svgResize(ws); }, 30);
    salvarLogo();
  }

  function salvar() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ blocos: Blockly.serialization.workspaces.save(ws), codigo: $('codigo').value, ultimo: ultimo }));
    } catch (e) {}
  }
  function salvarLogo() { clearTimeout(saveT); saveT = setTimeout(salvar, 400); }

  function erro(msg) { var e = $('err'); e.textContent = msg || ''; e.classList.toggle('on', !!msg); }

  var ENGINE = '(' + __engine.toString() + ')();';
  function pagina(js) {
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">' +
      '<style>html,body{margin:0;height:100%;background:#000;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}' +
      '#c{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}' +
      '#ctl{position:absolute;left:0;right:0;bottom:8px;display:flex;justify-content:space-between;padding:0 10px;pointer-events:none}' +
      '#ctl div{display:flex;gap:8px}#ctl b{pointer-events:auto;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font:22px sans-serif;display:flex;align-items:center;justify-content:center}</style></head><body>' +
      '<canvas id="c" width="360" height="640"></canvas>' +
      '<div id="ctl"><div><b data-k="esquerda">◀</b><b data-k="direita">▶</b></div><div><b data-k="cima">▲</b><b data-k="baixo">▼</b><b data-k="espaco">●</b></div></div>' +
      '<script>' + ENGINE + '<\/script><script>' + js.replace(/<\/script/gi, '<\\/script') + '<\/script><script>G.start()<\/script></body></html>';
  }

  function rodar() {
    var src = ultimo === 'blocos' ? ForgeBlocks.gen.workspaceToCode(ws) : $('codigo').value;
    var r = Forge.compile(src);
    mostrar('jogo');
    if (r.erros.length) { erro(r.erros.join('\n')); $('jogo').srcdoc = ''; return; }
    try { new Function(r.js); } catch (e) { erro('Erro de escrita: ' + e.message); $('jogo').srcdoc = ''; return; }
    erro('');
    $('jogo').srcdoc = pagina(r.js);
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

    var salvo = null;
    try { salvo = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    try { Blockly.serialization.workspaces.load(salvo && salvo.blocos ? salvo.blocos : ForgeBlocks.exemplo, ws); } catch (e) { Blockly.serialization.workspaces.load(ForgeBlocks.exemplo, ws); }
    $('codigo').value = salvo && salvo.codigo ? salvo.codigo : EXEMPLO;
    if (salvo && salvo.ultimo) ultimo = salvo.ultimo;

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
    mostrar(ultimo);
  }
  iniciar();
})();
