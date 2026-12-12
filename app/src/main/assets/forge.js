// Forge: linguagem facil em portugues -> JavaScript
var Forge = (function () {
  var CORES = {vermelho:'#e74c3c',azul:'#3498db',verde:'#2ecc71',amarelo:'#f1c40f',laranja:'#e67e22',roxo:'#9b59b6',rosa:'#ff7eb9',branco:'#ffffff',preto:'#000000',cinza:'#95a5a6',marrom:'#8d5524',ciano:'#1abc9c'};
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
        .replace(/\btecla (\w+)/g, 'tecla("$1")')
        .replace(/\b(\w+) toca (\w+)/g, 'toca($1,$2)')
        .replace(/\be\b/g, '&&').replace(/\bou\b/g, '||').replace(/\bnao\b/g, '!')
        .replace(/\bverdadeiro\b/g, 'true').replace(/\bfalso\b/g, 'false');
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
        if (b === 'sempre') { js = 'G.sempre(function(){'; c = '});'; }
        else if (b === 'quando tocar') { js = 'G.aoTocar(function(){'; c = '});'; }
        else if ((m = b.match(/^se +(.+)$/))) js = 'if (' + expr(m[1]) + ') {';
        else if (b === 'senao') js = 'else {';
        else if ((m = b.match(/^senao se +(.+)$/))) js = 'else if (' + expr(m[1]) + ') {';
        else if ((m = b.match(/^repetir +(.+) +vezes$/))) js = 'for (var _i' + lv.length + '=0;_i' + lv.length + '<(' + expr(m[1]) + ');_i' + lv.length + '++) {';
        else { erros.push('Linha ' + (i + 1) + ': não entendi "' + t + '"'); js = '{'; }
        out.push(js);
        lv.push({ n: n, c: c });
        continue;
      }
      if ((m = t.match(/^js (.+)$/))) js = m[1];
      else if ((m = t.match(/^variavel (\w+) *= *(.+)$/))) js = 'var ' + m[1] + ' = ' + expr(m[2]) + ';';
      else if ((m = t.match(/^criar (\w+): *(quadrado|circulo) +(\S+) +(\S+) +em +(.+)$/))) {
        a = args(m[5]);
        js = 'var ' + m[1] + ' = G.criar("' + m[2] + '","' + cor(m[3]) + '",' + expr(m[4]) + ',' + expr(a[0]) + ',' + expr(a[1] || '0') + ');';
      }
      else if ((m = t.match(/^mover (\w+) +(.+)$/))) { a = args(m[2]); js = 'G.mover(' + m[1] + ',' + expr(a[0]) + ',' + expr(a[1] || '0') + ');'; }
      else if ((m = t.match(/^texto (.+?) +em +([^"']+)$/)) || (m = t.match(/^texto (.+) +em +([^"']+)$/))) { a = args(m[2]); js = 'G.texto(' + expr(m[1]) + ',' + expr(a[0]) + ',' + expr(a[1] || '0') + ');'; }
      else if ((m = t.match(/^fundo +(.+)$/))) js = 'G.fundo("' + cor(m[1].trim()) + '");';
      else if ((m = t.match(/^gravidade +(.+)$/))) js = 'G.gravidade(' + expr(m[1]) + ');';
      else if ((m = t.match(/^tela +(.+)$/))) { a = args(m[1]); js = 'G.tela(' + expr(a[0]) + ',' + expr(a[1] || '640') + ');'; }
      else if ((m = t.match(/^pular (\w+) +(.+)$/))) js = 'G.pular(' + m[1] + ',' + expr(m[2]) + ');';
      else if ((m = t.match(/^apagar (\w+)$/))) js = 'G.apagar(' + m[1] + ');';
      else if (t === 'tocar som') js = 'G.som();';
      else if (t === 'fim de jogo' || t === 'fim') js = 'G.fim();';
      else if ((m = t.match(/^controles (sim|nao)$/))) js = 'G.controles(' + (m[1] === 'sim') + ');';
      else if ((m = t.match(/^(\w+) tem fisica$/))) js = m[1] + '.fisica = true;';
      else if ((m = t.match(/^(\w+) e solido$/))) js = m[1] + '.solido = true;';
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
