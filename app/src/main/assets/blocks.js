// Blocos (Blockly) que geram a linguagem Forge
(function () {
  var COR = ['vermelho','azul','verde','amarelo','laranja','roxo','rosa','branco','preto','cinza','marrom','ciano'].map(function (c) { return [c, c]; });
  var TECLAS = [['esquerda','esquerda'],['direita','direita'],['cima','cima'],['baixo','baixo'],['espaço / ●','espaco']];
  var PROPS = [['x','x'],['y','y'],['largura','w'],['altura','h'],['velocidade y','vy']];
  var def = (Blockly.common && Blockly.common.defineBlocksWithJsonArray) || Blockly.defineBlocksWithJsonArray;
  var ST = { previousStatement: null, nextStatement: null };
  function nome(n) { return { type: 'field_input', name: n, text: 'jogador' }; }

  def([
    Object.assign({ type: 'f_fundo', message0: 'fundo %1', args0: [{ type: 'field_dropdown', name: 'COR', options: COR }], colour: 210 }, ST),
    Object.assign({ type: 'f_tela', message0: 'tamanho da tela %1 x %2', args0: [{ type: 'field_number', name: 'L', value: 360 }, { type: 'field_number', name: 'A', value: 640 }], colour: 210 }, ST),
    Object.assign({ type: 'f_gravidade', message0: 'gravidade %1', args0: [{ type: 'field_number', name: 'G', value: 0.6 }], colour: 210 }, ST),
    Object.assign({ type: 'f_controles', message0: 'botões na tela: %1', args0: [{ type: 'field_dropdown', name: 'V', options: [['sim','sim'],['não','nao']] }], colour: 210 }, ST),
    Object.assign({ type: 'f_som', message0: 'tocar som', colour: 210 }, ST),
    Object.assign({ type: 'f_fim', message0: 'fim de jogo', colour: 210 }, ST),

    Object.assign({ type: 'f_criar', message0: 'criar %1 : %2 %3 tamanho %4 %5 em x %6 y %7', inputsInline: false,
      args0: [nome('NOME'), { type: 'field_dropdown', name: 'FORMA', options: [['quadrado','quadrado'],['círculo','circulo']] },
        { type: 'field_dropdown', name: 'COR', options: COR }, { type: 'field_number', name: 'TAM', value: 40 }, { type: 'input_dummy' },
        { type: 'input_value', name: 'X' }, { type: 'input_value', name: 'Y' }], colour: 20 }, ST),
    Object.assign({ type: 'f_mover', message0: 'mover %1 x %2 y %3', args0: [nome('NOME'), { type: 'input_value', name: 'DX' }, { type: 'input_value', name: 'DY' }], inputsInline: true, colour: 20 }, ST),
    Object.assign({ type: 'f_fisica', message0: '%1 %2', args0: [nome('NOME'), { type: 'field_dropdown', name: 'OPC', options: [['tem física','tem fisica'],['é sólido','e solido']] }], colour: 20 }, ST),
    Object.assign({ type: 'f_pular', message0: 'fazer %1 pular com força %2', args0: [nome('NOME'), { type: 'input_value', name: 'F' }], inputsInline: true, colour: 20 }, ST),
    Object.assign({ type: 'f_apagar', message0: 'apagar %1', args0: [nome('NOME')], colour: 20 }, ST),
    Object.assign({ type: 'f_setprop', message0: '%1 . %2 = %3', args0: [nome('NOME'), { type: 'field_dropdown', name: 'P', options: PROPS }, { type: 'input_value', name: 'V' }], inputsInline: true, colour: 20 }, ST),
    { type: 'f_prop', message0: '%1 . %2', args0: [nome('NOME'), { type: 'field_dropdown', name: 'P', options: PROPS }], output: null, colour: 20 },

    { type: 'f_sempre', message0: 'sempre %1', args0: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: 120 },
    { type: 'f_tocar', message0: 'quando tocar na tela %1', args0: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: 120 },
    { type: 'f_se', message0: 'se %1 então', args0: [{ type: 'input_value', name: 'COND' }], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }],
      message2: 'senão', message3: '%1', args3: [{ type: 'input_statement', name: 'ELSE' }], previousStatement: null, nextStatement: null, colour: 120 },
    { type: 'f_repetir', message0: 'repetir %1 vezes', args0: [{ type: 'input_value', name: 'N' }], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: 120 },

    Object.assign({ type: 'f_var', message0: 'criar variável %1 = %2', args0: [{ type: 'field_input', name: 'NOME', text: 'pontos' }, { type: 'input_value', name: 'V' }], inputsInline: true, colour: 330 }, ST),
    Object.assign({ type: 'f_set', message0: '%1 = %2', args0: [{ type: 'field_input', name: 'NOME', text: 'pontos' }, { type: 'input_value', name: 'V' }], inputsInline: true, colour: 330 }, ST),
    { type: 'f_get', message0: '%1', args0: [{ type: 'field_input', name: 'NOME', text: 'pontos' }], output: null, colour: 330 },

    { type: 'f_num', message0: '%1', args0: [{ type: 'field_number', name: 'N', value: 0 }], output: null, colour: 230 },
    { type: 'f_str', message0: '“%1”', args0: [{ type: 'field_input', name: 'S', text: 'Olá' }], output: null, colour: 160 },
    { type: 'f_op', message0: '%1 %2 %3', args0: [{ type: 'input_value', name: 'A' }, { type: 'field_dropdown', name: 'OP', options: ['+','-','*','/','==','!=','<','>','<=','>=','e','ou'].map(function (o) { return [o, o]; }) }, { type: 'input_value', name: 'B' }], inputsInline: true, output: null, colour: 230 },
    { type: 'f_nao', message0: 'não %1', args0: [{ type: 'input_value', name: 'A' }], output: null, colour: 230 },
    { type: 'f_sortear', message0: 'sortear de %1 até %2', args0: [{ type: 'input_value', name: 'A' }, { type: 'input_value', name: 'B' }], inputsInline: true, output: null, colour: 230 },

    { type: 'f_tecla', message0: 'tecla %1 apertada', args0: [{ type: 'field_dropdown', name: 'T', options: TECLAS }], output: null, colour: 60 },
    { type: 'f_toca', message0: '%1 toca em %2', args0: [nome('A'), { type: 'field_input', name: 'B', text: 'moeda' }], output: null, colour: 60 },
    { type: 'f_toque', message0: 'toque na tela %1', args0: [{ type: 'field_dropdown', name: 'P', options: [['x','x'],['y','y'],['está tocando','ativo']] }], output: null, colour: 60 },

    Object.assign({ type: 'f_texto', message0: 'mostrar texto %1 em x %2 y %3', args0: [{ type: 'input_value', name: 'T' }, { type: 'input_value', name: 'X' }, { type: 'input_value', name: 'Y' }], inputsInline: true, colour: 160 }, ST)
  ]);

  var F = new Blockly.Generator('Forge');
  F.INDENT = '  ';
  F.scrub_ = function (block, code, thisOnly) {
    var nx = block.nextConnection && block.nextConnection.targetBlock();
    return code + (thisOnly ? '' : F.blockToCode(nx));
  };
  F.scrubNakedValue = function () { return ''; };
  function v(b, n) { return F.valueToCode(b, n, 0) || '0'; }
  function s(b, n) { return F.statementToCode(b, n); }
  function fv(b, n) { return b.getFieldValue(n); }
  var G = F.forBlock;

  var EN = {'vermelho':'red','azul':'blue','verde':'green','amarelo':'yellow','laranja':'orange','roxo':'purple','rosa':'pink','branco':'white','preto':'black','cinza':'gray','marrom':'brown','ciano':'cyan','quadrado':'square','circulo':'circle','sim':'yes','nao':'no','e':'and','ou':'or','esquerda':'left','direita':'right','cima':'up','baixo':'down','espaco':'space','ativo':'down','tem fisica':'has physics','e solido':'is solid'};
  function en(x) { return EN[x] || x; }
  G.f_fundo = function (b) { return 'background ' + en(fv(b, 'COR')) + '\n'; };
  G.f_tela = function (b) { return 'screen ' + fv(b, 'L') + ', ' + fv(b, 'A') + '\n'; };
  G.f_gravidade = function (b) { return 'gravity ' + fv(b, 'G') + '\n'; };
  G.f_controles = function (b) { return 'buttons ' + en(fv(b, 'V')) + '\n'; };
  G.f_som = function () { return 'play sound\n'; };
  G.f_fim = function () { return 'game over\n'; };
  G.f_criar = function (b) { return 'create ' + fv(b, 'NOME') + ': ' + en(fv(b, 'FORMA')) + ' ' + en(fv(b, 'COR')) + ' ' + fv(b, 'TAM') + ' at ' + v(b, 'X') + ', ' + v(b, 'Y') + '\n'; };
  G.f_mover = function (b) { return 'move ' + fv(b, 'NOME') + ' ' + v(b, 'DX') + ', ' + v(b, 'DY') + '\n'; };
  G.f_fisica = function (b) { return fv(b, 'NOME') + ' ' + en(fv(b, 'OPC')) + '\n'; };
  G.f_pular = function (b) { return 'jump ' + fv(b, 'NOME') + ' ' + v(b, 'F') + '\n'; };
  G.f_apagar = function (b) { return 'delete ' + fv(b, 'NOME') + '\n'; };
  G.f_setprop = function (b) { return fv(b, 'NOME') + '.' + fv(b, 'P') + ' = ' + v(b, 'V') + '\n'; };
  G.f_prop = function (b) { return [fv(b, 'NOME') + '.' + fv(b, 'P'), 0]; };
  G.f_sempre = function (b) { return 'forever:\n' + s(b, 'DO'); };
  G.f_tocar = function (b) { return 'when touched:\n' + s(b, 'DO'); };
  G.f_se = function (b) {
    var c = 'if ' + v(b, 'COND') + ':\n' + s(b, 'DO'), e = s(b, 'ELSE');
    return e ? c + 'else:\n' + e : c;
  };
  G.f_repetir = function (b) { return 'repeat ' + v(b, 'N') + ' times:\n' + s(b, 'DO'); };
  G.f_var = function (b) { return 'var ' + fv(b, 'NOME') + ' = ' + v(b, 'V') + '\n'; };
  G.f_set = function (b) { return fv(b, 'NOME') + ' = ' + v(b, 'V') + '\n'; };
  G.f_get = function (b) { return [fv(b, 'NOME'), 0]; };
  G.f_num = function (b) { return [String(fv(b, 'N')), 0]; };
  G.f_str = function (b) { return ['"' + String(fv(b, 'S')).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"', 0]; };
  G.f_op = function (b) { return ['(' + v(b, 'A') + ' ' + en(fv(b, 'OP')) + ' ' + v(b, 'B') + ')', 0]; };
  G.f_nao = function (b) { return ['not (' + v(b, 'A') + ')', 0]; };
  G.f_sortear = function (b) { return ['sortear(' + v(b, 'A') + ', ' + v(b, 'B') + ')', 0]; };
  G.f_tecla = function (b) { return ['key ' + en(fv(b, 'T')), 0]; };
  G.f_toca = function (b) { return ['(' + fv(b, 'A') + ' touches ' + fv(b, 'B') + ')', 0]; };
  G.f_toque = function (b) { return ['touch.' + en(fv(b, 'P')), 0]; };
  G.f_texto = function (b) { return 'text ' + v(b, 'T') + ' at ' + v(b, 'X') + ', ' + v(b, 'Y') + '\n'; };

  function extra(type, msg, fields, code) {
    def([Object.assign({ type: type, message0: msg, args0: fields.map(function (x) { return { type: 'field_input', name: x[0], text: x[1] }; }), colour: 260 }, ST)]);
    G[type] = function (b) { return code.replace(/\$(\w+)/g, function (_, k) { return fv(b, k); }) + '\n'; };
    return bl(type);
  }
  var MIDIA = [
    extra('f_goto', 'ir para a cena %1', [['C', 'fase2']], 'go to scene $C'),
    extra('f_follow', 'câmera segue %1', [['N', 'jogador']], 'camera follows $N'),
    extra('f_image', 'imagem de %1 = %2', [['N', 'jogador'], ['I', 'heroi']], 'image $N $I'),
    extra('f_animate', 'animar %1 com %2 a %3 quadros/s', [['N', 'jogador'], ['L', 'andar1, andar2'], ['F', '8']], 'animate $N $L at $F'),
    extra('f_snd', 'tocar o som %1', [['S', 'pulo']], 'play sound $S'),
    extra('f_global', 'variável entre cenas %1 = %2', [['N', 'pontos'], ['V', '0']], 'global $N = $V')
  ];
  function campo(n, t) { return { type: 'field_input', name: n, text: t }; }
  def([
    Object.assign({ type: 'f_click', message0: 'quando clicar em %1 %2', args0: [campo('N', 'self'), { type: 'input_statement', name: 'DO' }], colour: 260 }, ST),
    Object.assign({ type: 'f_recv', message0: 'quando receber %1 %2', args0: [campo('M', 'pular'), { type: 'input_statement', name: 'DO' }], colour: 260 }, ST),
    { type: 'f_pressed', message0: '%1 está pressionado', args0: [campo('N', 'self')], output: null, colour: 260 }
  ]);
  G.f_click = function (b) { return 'when ' + fv(b, 'N') + ' is clicked:\n' + s(b, 'DO'); };
  G.f_recv = function (b) { return 'when received ' + fv(b, 'M') + ':\n' + s(b, 'DO'); };
  G.f_pressed = function (b) { return [fv(b, 'N') + ' is pressed', 0]; };
  MIDIA.push(bl('f_click'), bl('f_pressed'), extra('f_send', 'enviar %1', [['M', 'pular']], 'send $M'), bl('f_recv'));
  function abre(type, msg, ini, code) {
    def([Object.assign({ type: type, message0: msg + ' %2', args0: [campo('A', ini), { type: 'input_statement', name: 'DO' }], colour: 290 }, ST)]);
    G[type] = function (b) { return code.replace('$', fv(b, 'A')) + ':\n' + s(b, 'DO'); };
    return bl(type);
  }
  def([{ type: 'f_mtime', message0: 'tempo da música', output: null, colour: 290 }]);
  G.f_mtime = function () { return ['music time', 0]; };
  MIDIA.push(abre('f_every', 'a cada %1 segundos', '1', 'every $ seconds'), abre('f_after', 'depois de %1 segundos', '3', 'after $ seconds'),
    abre('f_each', 'para cada clone de %1', 'nota', 'for each $'),
    extra('f_clone', 'clonar %1 em x %2 y %3', [['N', 'nota'], ['X', '100'], ['Y', '0']], 'clone $N at $X, $Y'),
    extra('f_hide', 'esconder %1', [['N', 'self']], 'hide $N'), extra('f_show', 'mostrar %1', [['N', 'self']], 'show $N'),
    extra('f_music', 'tocar música %1', [['M', 'musica']], 'play music $M'), extra('f_loop', 'repetir música %1', [['M', 'musica']], 'loop music $M'),
    extra('f_stop', 'parar música', [], 'stop music'), bl('f_mtime'));
  function num(n) { return { shadow: { type: 'f_num', fields: { N: n } } }; }
  function bl(type, inputs) { return { kind: 'block', type: type, inputs: inputs }; }
  function cat(name, colour, items) { return { kind: 'category', name: name, colour: colour, contents: items }; }
  window.ForgeBlocks = {
    gen: F,
    toolbox: { kind: 'categoryToolbox', contents: [
      cat('Jogo', '210', [bl('f_fundo'), bl('f_tela'), bl('f_gravidade'), bl('f_controles'), bl('f_som'), bl('f_fim')]),
      cat('Cenas e mídia', '260', MIDIA),
      cat('Objetos', '20', [bl('f_criar', { X: num(160), Y: num(300) }), bl('f_mover', { DX: num(5), DY: num(0) }), bl('f_fisica'), bl('f_pular', { F: num(12) }), bl('f_apagar'), bl('f_setprop', { V: num(0) }), bl('f_prop')]),
      cat('Controle', '120', [bl('f_sempre'), bl('f_tocar'), bl('f_se'), bl('f_repetir', { N: num(3) })]),
      cat('Sensores', '60', [bl('f_tecla'), bl('f_toca'), bl('f_toque')]),
      cat('Variáveis', '330', [bl('f_var', { V: num(0) }), bl('f_set', { V: num(0) }), bl('f_get')]),
      cat('Valores', '230', [bl('f_num'), bl('f_str'), bl('f_op', { A: num(1), B: num(1) }), bl('f_nao'), bl('f_sortear', { A: num(0), B: num(10) })]),
      cat('Texto', '160', [bl('f_texto', { T: { shadow: { type: 'f_str', fields: { S: 'Olá!' } } }, X: num(10), Y: num(30) })])
    ] },
    exemplo: (function () {
      function n(v) { return { block: { type: 'f_num', fields: { N: v } } }; }
      function se(tecla, dx, next) {
        return { type: 'f_se', inputs: { COND: { block: { type: 'f_tecla', fields: { T: tecla } } },
          DO: { block: { type: 'f_mover', fields: { NOME: 'jogador' }, inputs: { DX: n(dx), DY: n(0) } } } }, next: next && { block: next } };
      }
      return { blocks: { languageVersion: 0, blocks: [{ type: 'f_fundo', x: 20, y: 20, fields: { COR: 'preto' }, next: { block: { type: 'f_criar',
        fields: { NOME: 'jogador', FORMA: 'quadrado', COR: 'azul', TAM: 40 }, inputs: { X: n(160), Y: n(560) },
        next: { block: { type: 'f_sempre', inputs: { DO: { block: se('esquerda', -5, se('direita', 5)) } } } } } } }] } };
    })()
  };
})();
if (typeof module !== 'undefined') module.exports = window.ForgeBlocks;
