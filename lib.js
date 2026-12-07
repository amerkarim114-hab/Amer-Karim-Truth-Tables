(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LogicLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function fin(x) { return typeof x === 'number' && isFinite(x); }

  // Read a proposition into a small tree. Symbols: ~ not, & and, | or, -> implies, <-> iff.
  function parse(text) {
    var s = String(text)
      .replace(/¬|~|!/g, '~')
      .replace(/∧|&&|&/g, '&')
      .replace(/∨|\|\|/g, '|')
      .replace(/↔|⇔|<->/g, '=')
      .replace(/→|⇒|->/g, '>')
      .replace(/\s+/g, '');
    if (s === '') return { ok: false, reason: 'Type a proposition first, for example A & ~B.' };
    var i = 0, vars = [];

    function peek() { return s[i]; }
    function eat(ch) { if (s[i] === ch) { i++; return true; } return false; }

    function iff() {
      var left = implies();
      while (peek() === '=') { i++; left = { op: 'iff', a: left, b: implies() }; }
      return left;
    }
    function implies() {
      var left = orExpr();
      while (peek() === '>') { i++; left = { op: 'imp', a: left, b: orExpr() }; }
      return left;
    }
    function orExpr() {
      var left = andExpr();
      while (peek() === '|') { i++; left = { op: 'or', a: left, b: andExpr() }; }
      return left;
    }
    function andExpr() {
      var left = unary();
      while (peek() === '&') { i++; left = { op: 'and', a: left, b: unary() }; }
      return left;
    }
    function unary() {
      if (eat('~')) return { op: 'not', a: unary() };
      if (eat('(')) {
        var inner = iff();
        if (!eat(')')) throw new Error('a bracket is not closed');
        return inner;
      }
      var ch = peek();
      if (ch === undefined) throw new Error('the proposition ends too early');
      if (/[A-Za-z]/.test(ch)) {
        i++;
        var name = ch.toUpperCase();
        if (vars.indexOf(name) === -1) vars.push(name);
        return { op: 'var', name: name };
      }
      throw new Error('cannot read the character "' + ch + '"');
    }

    var tree;
    try { tree = iff(); } catch (e) { return { ok: false, reason: e.message }; }
    if (i !== s.length) return { ok: false, reason: 'There is extra text after the proposition: "' + s.slice(i) + '".' };
    vars.sort();
    if (vars.length > 4) return { ok: false, reason: 'Use at most four variables (A to D).' };
    return { ok: true, tree: tree, vars: vars, cleaned: s };
  }

  function evaluate(tree, env) {
    if (tree.op === 'var') return !!env[tree.name];
    if (tree.op === 'not') return !evaluate(tree.a, env);
    var a = evaluate(tree.a, env), b = evaluate(tree.b, env);
    if (tree.op === 'and') return a && b;
    if (tree.op === 'or') return a || b;
    if (tree.op === 'imp') return (!a) || b;
    if (tree.op === 'iff') return a === b;
    return false;
  }

  function truthTable(text) {
    var p = parse(text);
    if (!p.ok) return p;
    var rows = [], n = p.vars.length, total = Math.pow(2, n), i, j;
    for (i = 0; i < total; i++) {
      var env = {}, bits = [];
      for (j = 0; j < n; j++) {
        var bit = (i >> (n - 1 - j)) & 1;
        env[p.vars[j]] = !!bit;
        bits.push(bit);
      }
      rows.push({ bits: bits, value: evaluate(p.tree, env) });
    }
    var trues = rows.filter(function (r) { return r.value; }).length;
    return {
      ok: true, vars: p.vars, rows: rows, trues: trues, falses: rows.length - trues,
      kind: trues === rows.length ? 'always true (a tautology)' : (trues === 0 ? 'never true (a contradiction)' : 'true for some cases'),
      cleaned: p.cleaned
    };
  }

  function equivalent(aText, bText) {
    var A = parse(aText), B = parse(bText);
    if (!A.ok) return { ok: false, reason: 'First proposition: ' + A.reason };
    if (!B.ok) return { ok: false, reason: 'Second proposition: ' + B.reason };
    var vars = A.vars.slice(), i;
    for (i = 0; i < B.vars.length; i++) if (vars.indexOf(B.vars[i]) === -1) vars.push(B.vars[i]);
    if (vars.length > 4) return { ok: false, reason: 'Use at most four variables in total.' };
    vars.sort();
    var n = vars.length, total = Math.pow(2, n), diff = [], r, j;
    for (r = 0; r < total; r++) {
      var env = {}, bits = [];
      for (j = 0; j < n; j++) { var bit = (r >> (n - 1 - j)) & 1; env[vars[j]] = !!bit; bits.push(bit); }
      var va = evaluate(A.tree, env), vb = evaluate(B.tree, env);
      if (va !== vb) diff.push({ bits: bits, a: va, b: vb });
    }
    return { ok: true, vars: vars, same: diff.length === 0, differences: diff, cases: total };
  }

  return { parse: parse, evaluate: evaluate, truthTable: truthTable, equivalent: equivalent };
});
