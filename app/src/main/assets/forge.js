// CatScript: linguagem facil em ingles -> JavaScript
var Forge = (function () {
  var CORES = {red:'#e74c3c',blue:'#3498db',green:'#2ecc71',yellow:'#f1c40f',orange:'#e67e22',purple:'#9b59b6',pink:'#ff7eb9',white:'#ffffff',black:'#000000',gray:'#95a5a6',brown:'#8d5524',cyan:'#1abc9c'};
  function cor(c) { return CORES[c] || c; }
  function ind(l) { return l.match(/^ */)[0].length; }

  function args(s) {
    var r = [], d = 0, q = null, cur = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (q) { cur += c; if (c === '\\') { cur += s.charAt(++i); } else if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; cur += c; continue; }
      if (c === '(' || c === '[') d++;
      if (c === ')' || c === ']') d--;
      if (c === ',' && d === 0) { r.push(cur.trim()); cur = ''; continue; }
      cur += c;
    }
    r.push(cur.trim());
    return r;
  }

  function expr(s) {
    return s.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/).map(function (p, i) {
      if (i % 2) return p;
      return p
        .replace(/\bmusic time\b/g, 'musicTime()')
        .replace(/\b(\w+) is pressed\b/g, 'pressed($1)')
        .replace(/\bkey (\w+)/g, 'key("$1")')
        .replace(/\b(\w+) touches (\w+)/g, 'touches($1,$2)')
        .replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\b/g, '!')
        ;
    }).join('');
  }

  function compile(src) {
    var lines = String(src).replace(/\t/g, '  ').split('\n');
    var out = [], lv = [], erros = [], raw = null;
    function close(n) { while (lv.length && n <= lv[lv.length - 1].n) out.push(lv.pop().c); }
    for (var i = 0; i < lines.length; i++) {
      var L = lines[i], t = L.trim(), n = ind(L);
      if (raw !== null) { if (!t || n > raw) { out.push(L); continue; } raw = null; }
      if (!t || t.indexOf('//') === 0) continue;
      close(n);
      if (t === 'js:') { raw = n; continue; }
      var open = t.charAt(t.length - 1) === ':';
      var b = open ? t.slice(0, -1).trim() : t;
      var m, a, js = null, c = '}';
      if (open) {
        if (b === 'forever') { js = 'G.forever(function(){'; c = '});'; }
        else if ((m = b.match(/^when (\w+) is clicked$/))) { js = 'G.onClick(' + m[1] + ',function(){'; c = '});'; }
        else if ((m = b.match(/^when received (\w+)$/))) { js = 'G.on("' + m[1] + '",function(){'; c = '});'; }
        else if ((m = b.match(/^(every|after) +(.+) +seconds?$/))) { js = 'G.' + m[1] + '(' + expr(m[2]) + ',function(){'; c = '});'; }
        else if ((m = b.match(/^for each (\w+)$/))) { js = 'G.each(' + m[1] + ',function(self){'; c = '});'; }
        else if (b === 'when touched') { js = 'G.onTouch(function(){'; c = '});'; }
        else if ((m = b.match(/^if +(.+)$/))) js = 'if (' + expr(m[1]) + ') {';
        else if (b === 'else') js = 'else {';
        else if ((m = b.match(/^else if +(.+)$/))) js = 'else if (' + expr(m[1]) + ') {';
        else if ((m = b.match(/^repeat +(.+) +times$/))) js = 'for (var _i' + lv.length + '=0;_i' + lv.length + '<(' + expr(m[1]) + ');_i' + lv.length + '++) {';
        else { erros.push('Linha ' + (i + 1) + ': não entendi "' + t + '"'); js = '{'; }
        out.push(js);
        lv.push({ n: n, c: c });
        continue;
      }
      if ((m = t.match(/^js (.+)$/))) js = m[1];
      else if ((m = t.match(/^var (\w+) *= *(.+)$/))) js = 'var ' + m[1] + ' = ' + expr(m[2]) + ';';
      else if ((m = t.match(/^create (\w+): *(square|circle) +(\S+) +(\S+) +at +(.+)$/))) {
        a = args(m[5]);
        js = 'var ' + m[1] + ' = G.create("' + (m[2] === 'circle' ? 'circulo' : 'quadrado') + '","' + cor(m[3]) + '",' + expr(m[4]) + ',' + expr(a[0]) + ',' + expr(a[1] || '0') + ');';
      }
      else if ((m = t.match(/^move (\w+) +(.+)$/))) { a = args(m[2]); js = 'G.move(' + m[1] + ',' + expr(a[0]) + ',' + expr(a[1] || '0') + ');'; }
      else if ((m = t.match(/^text (.+?) +at +([^"']+)$/)) || (m = t.match(/^text (.+) +at +([^"']+)$/))) { a = args(m[2]); js = 'G.text(' + expr(m[1]) + ',' + expr(a[0]) + ',' + expr(a[1] || '0') + ');'; }
      else if ((m = t.match(/^background +(.+)$/))) js = 'G.background("' + cor(m[1].trim()) + '");';
      else if ((m = t.match(/^gravity +(.+)$/))) js = 'G.gravity(' + expr(m[1]) + ');';
      else if ((m = t.match(/^screen +(.+)$/))) { a = args(m[1]); js = 'G.screen(' + expr(a[0]) + ',' + expr(a[1] || '640') + ');'; }
      else if ((m = t.match(/^jump (\w+) +(.+)$/))) js = 'G.jump(' + m[1] + ',' + expr(m[2]) + ');';
      else if ((m = t.match(/^delete (\w+)$/))) js = 'G.remove(' + m[1] + ');';
      else if ((m = t.match(/^play sound (\w+)$/))) js = 'G.sound("' + m[1] + '");';
      else if ((m = t.match(/^go to scene (\w+)$/))) js = 'G.goto("' + m[1] + '");';
      else if ((m = t.match(/^camera follows (\w+)$/))) js = 'G.follow(' + m[1] + ');';
      else if ((m = t.match(/^camera +(.+)$/))) { a = args(m[1]); js = 'G.camera(' + expr(a[0]) + ',' + expr(a[1] || '0') + ');'; }
      else if ((m = t.match(/^image (\w+) +(\w+)$/))) js = 'G.image(' + m[1] + ',"' + m[2] + '");';
      else if ((m = t.match(/^animate (\w+) +(.+) +at +(\d+)$/))) js = 'G.animate(' + m[1] + ',' + JSON.stringify(args(m[2])) + ',' + m[3] + ');';
      else if ((m = t.match(/^global (\w+) *= *(.+)$/))) js = 'if (window.' + m[1] + ' === undefined) window.' + m[1] + ' = ' + expr(m[2]) + ';';
      else if ((m = t.match(/^send (\w+)$/))) js = 'G.send("' + m[1] + '");';
      else if ((m = t.match(/^(play|loop) music (\w+)$/))) js = 'G.music("' + m[2] + '",' + (m[1] === 'loop') + ');';
      else if (t === 'stop music') js = 'G.stopMusic();';
      else if ((m = t.match(/^(hide|show) (\w+)$/))) js = 'G.hide(' + m[2] + ',' + (m[1] === 'hide') + ');';
      else if ((m = t.match(/^clone (\w+) +at +(.+)$/))) { a = args(m[2]); js = 'G.clone(' + m[1] + ',' + expr(a[0]) + ',' + expr(a[1] || '0') + ');'; }
      else if (t === 'play sound') js = 'G.sound();';
      else if (t === 'game over') js = 'G.over();';
      else if ((m = t.match(/^buttons (yes|no)$/))) js = 'G.buttons(' + (m[1] === 'yes') + ');';
      else if ((m = t.match(/^(\w+) has physics$/))) js = m[1] + '.fisica = true;';
      else if ((m = t.match(/^(\w+) is solid$/))) js = m[1] + '.solido = true;';
      else if (/^[\w.\[\]]+ *([+\-*\/]?=[^=]|\+\+|--)/.test(t) || /^[\w.]+\(/.test(t)) js = expr(t) + ';';
      else { erros.push('Linha ' + (i + 1) + ': não entendi "' + t + '"'); continue; }
      out.push(js);
    }
    close(-1);
    return { js: out.join('\n'), erros: erros };
  }
  return { compile: compile, cor: cor, CORES: CORES };
})();
if (typeof module !== 'undefined') module.exports = Forge;
