/**
 * Truth tables for compound propositions: A to D, not, and, or, implies, if and only if.
 * A small recursive-descent parser, no eval and no page code.
 * Precedence, tightest first: ~ then & then | then -> (right associative) then <->.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LogicLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const VARIABLES = ['A', 'B', 'C', 'D'];
  const SYMBOLS = {
    '\u00ac': '~',
    '\u2227': '&',
    '\u2228': '|',
    '\u2192': '->',
    '\u2194': '<->'
  };

  function tokenize(text) {
    let source = String(text === undefined || text === null ? '' : text);
    for (const [symbol, plain] of Object.entries(SYMBOLS)) source = source.split(symbol).join(plain);
    source = source.replace(/\s+/g, '');
    if (source === '') throw new RangeError('INVALID_INPUT');
    const tokens = [];
    let i = 0;
    while (i < source.length) {
      const rest = source.slice(i);
      if (rest.startsWith('<->')) { tokens.push({ type: 'iff' }); i += 3; continue; }
      if (rest.startsWith('->')) { tokens.push({ type: 'implies' }); i += 2; continue; }
      const c = source[i];
      if (c === '~') { tokens.push({ type: 'not' }); i += 1; continue; }
      if (c === '&') { tokens.push({ type: 'and' }); i += 1; continue; }
      if (c === '|') { tokens.push({ type: 'or' }); i += 1; continue; }
      if (c === '(') { tokens.push({ type: 'open' }); i += 1; continue; }
      if (c === ')') { tokens.push({ type: 'close' }); i += 1; continue; }
      const upper = c.toUpperCase();
      if (VARIABLES.includes(upper)) { tokens.push({ type: 'var', name: upper }); i += 1; continue; }
      throw new RangeError('INVALID_INPUT');
    }
    return tokens;
  }

  function parse(tokens) {
    let position = 0;
    const peek = () => tokens[position];
    const take = () => tokens[position++];

    function parseIff() {
      let left = parseImplies();
      while (peek() && peek().type === 'iff') {
        take();
        left = { type: 'iff', left, right: parseImplies() };
      }
      return left;
    }

    function parseImplies() {
      const left = parseOr();
      if (peek() && peek().type === 'implies') {
        take();
        return { type: 'implies', left, right: parseImplies() };
      }
      return left;
    }

    function parseOr() {
      let left = parseAnd();
      while (peek() && peek().type === 'or') {
        take();
        left = { type: 'or', left, right: parseAnd() };
      }
      return left;
    }

    function parseAnd() {
      let left = parseUnary();
      while (peek() && peek().type === 'and') {
        take();
        left = { type: 'and', left, right: parseUnary() };
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().type === 'not') {
        take();
        return { type: 'not', operand: parseUnary() };
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const token = peek();
      if (!token) throw new RangeError('INVALID_INPUT');
      if (token.type === 'open') {
        take();
        const inner = parseIff();
        if (!peek() || peek().type !== 'close') throw new RangeError('INVALID_INPUT');
        take();
        return inner;
      }
      if (token.type === 'var') {
        take();
        return { type: 'var', name: token.name };
      }
      throw new RangeError('INVALID_INPUT');
    }

    const tree = parseIff();
    if (position !== tokens.length) throw new RangeError('INVALID_INPUT');
    return tree;
  }

  function variablesOf(node, found) {
    const out = found || new Set();
    if (node.type === 'var') out.add(node.name);
    else if (node.type === 'not') variablesOf(node.operand, out);
    else if (node.left) { variablesOf(node.left, out); variablesOf(node.right, out); }
    return out;
  }

  function evaluate(node, assignment) {
    switch (node.type) {
      case 'var': return Boolean(assignment[node.name]);
      case 'not': return !evaluate(node.operand, assignment);
      case 'and': return evaluate(node.left, assignment) && evaluate(node.right, assignment);
      case 'or': return evaluate(node.left, assignment) || evaluate(node.right, assignment);
      case 'implies': return !evaluate(node.left, assignment) || evaluate(node.right, assignment);
      case 'iff': return evaluate(node.left, assignment) === evaluate(node.right, assignment);
      default: throw new RangeError('INVALID_INPUT');
    }
  }

  /** Every row of the truth table, variables in alphabetical order. */
  function truthTable(expression) {
    const tree = parse(tokenize(expression));
    const names = VARIABLES.filter(name => variablesOf(tree).has(name));
    const rows = [];
    const total = Math.pow(2, names.length);
    for (let counter = 0; counter < total; counter += 1) {
      const assignment = {};
      names.forEach((name, index) => {
        const bit = (counter >> (names.length - 1 - index)) & 1;
        assignment[name] = bit === 1;
      });
      rows.push({ assignment, value: evaluate(tree, assignment) });
    }
    return { variables: names, rows };
  }

  /** Do two propositions agree on every row of the combined table? */
  function equivalent(first, second) {
    const left = truthTable(first);
    const right = truthTable(second);
    const names = VARIABLES.filter(name => left.variables.includes(name) || right.variables.includes(name));
    const treeLeft = parse(tokenize(first));
    const treeRight = parse(tokenize(second));
    const total = Math.pow(2, names.length);
    for (let counter = 0; counter < total; counter += 1) {
      const assignment = {};
      names.forEach((name, index) => {
        assignment[name] = ((counter >> (names.length - 1 - index)) & 1) === 1;
      });
      if (evaluate(treeLeft, assignment) !== evaluate(treeRight, assignment)) {
        return { equal: false, variables: names };
      }
    }
    return { equal: true, variables: names };
  }

  /** One entry point for every language: mode plus proposition text in, text out. */
  function calculate(mode, args) {
    if (mode === 'table') {
      if (args.length !== 1) throw new RangeError('INVALID_INPUT');
      const table = truthTable(args[0]);
      return { variables: table.variables, values: table.rows.map(row => (row.value ? 1 : 0)) };
    }
    if (mode === 'equiv') {
      if (args.length !== 2) throw new RangeError('INVALID_INPUT');
      const result = equivalent(args[0], args[1]);
      return { variables: result.variables, values: [result.equal ? 1 : 0] };
    }
    throw new RangeError('UNKNOWN_MODE');
  }

  return { VARIABLES, tokenize, parse, variablesOf, evaluate, truthTable, equivalent, calculate };
});
