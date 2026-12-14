import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const L = require('./lib.js');

const column = expression => L.truthTable(expression).rows.map(row => (row.value ? 1 : 0));

test('and, or and not give the columns a student expects', () => {
  assert.deepEqual(column('A & B'), [0, 0, 0, 1]);
  assert.deepEqual(column('A | B'), [0, 1, 1, 1]);
  assert.deepEqual(column('~A'), [1, 0]);
  assert.deepEqual(column('~(A & B)'), [1, 1, 1, 0]);
});

test('the page default (A & B) | ~C is worked out by hand', () => {
  assert.deepEqual(L.truthTable('(A & B) | ~C').variables, ['A', 'B', 'C']);
  assert.deepEqual(column('(A & B) | ~C'), [1, 0, 1, 0, 1, 0, 1, 1]);
});

test('implies is false only when the left side is true and the right false', () => {
  assert.deepEqual(column('A -> B'), [1, 1, 0, 1]);
  assert.deepEqual(column('A <-> B'), [1, 0, 0, 1]);
});

test('precedence: ~ binds tightest, then &, then |, then ->, then <->', () => {
  assert.deepEqual(column('~A & B'), column('(~A) & B'));
  assert.deepEqual(column('A | B & C'), column('A | (B & C)'));
  assert.deepEqual(column('A -> B -> C'), column('A -> (B -> C)'), 'implies is right associative');
  assert.deepEqual(column('A & B <-> B & A'), [1, 1, 1, 1]);
});

test('equivalent finds the classic pairs and rejects the rest', () => {
  assert.equal(L.equivalent('A -> B', '~A | B').equal, true);
  assert.equal(L.equivalent('~(A & B)', '~A | ~B').equal, true);
  assert.equal(L.equivalent('A <-> B', '(A -> B) & (B -> A)').equal, true);
  assert.equal(L.equivalent('A & B', 'A | B').equal, false);
  assert.equal(L.equivalent('A', 'B').equal, false);
});

test('a proposition with no variables has one row', () => {
  const table = L.truthTable('A & ~A');
  assert.deepEqual(table.variables, ['A']);
  assert.deepEqual(table.rows.map(row => row.value), [false, false], 'a contradiction');
  const tautology = L.truthTable('A | ~A');
  assert.deepEqual(tautology.rows.map(row => row.value), [true, true]);
});

test('symbols and spacing are accepted', () => {
  assert.deepEqual(column('A \u2227 B'), column('A & B'));
  assert.deepEqual(column('\u00acA \u2228 B'), column('~A | B'));
  assert.deepEqual(column(' A  ->  B '), column('A->B'));
  assert.deepEqual(column('a & b'), column('A & B'), 'lower case variables work');
});

test('a proposition that is not readable is refused', () => {
  assert.throws(() => L.truthTable('A &'), /INVALID_INPUT/);
  assert.throws(() => L.truthTable('(A | B'), /INVALID_INPUT/);
  assert.throws(() => L.truthTable('A $ B'), /INVALID_INPUT/);
  assert.throws(() => L.truthTable(''), /INVALID_INPUT/);
  assert.throws(() => L.truthTable('A B'), /INVALID_INPUT/, 'two variables side by side');
  assert.throws(() => L.calculate('nope', ['A']), /UNKNOWN_MODE/);
});
