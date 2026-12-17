<!-- ak-author -->
<p align="center">
  <a href="https://eng-amer-karim.vercel.app"><img src="author.png" width="88" height="88" alt="Eng. Amer Karim"></a><br>
  <a href="https://eng-amer-karim.vercel.app"><b>Eng. Amer Karim</b> — Senior 2027 · Day One or Day One</a>
</p>

---

# Amer Karim — Truth Tables and Logic

Type a compound proposition and get its full truth table, or check whether two propositions say the
same thing. Built by **Amer Karim** for Thanawiya logic and set work.

- Live page: https://amerkarim114-hab.github.io/Amer-Karim-Truth-Tables/
- Source: https://github.com/amerkarim114-hab/Amer-Karim-Truth-Tables

## What it answers

| Panel | Question | What it shows |
|---|---|---|
| 1 | What is the truth table of this proposition? | one row per combination of A to D, and whether the result is a tautology, a contradiction, or neither |
| 2 | Do these two propositions say the same thing? | every row of the combined table; "equivalent" only when they agree on all of them |

## The language it reads

- not: `~` or `¬`
- and: `&` or `∧`
- or: `|` or `∨`
- implies: `->` or `→`
- if and only if: `<->` or `↔`
- brackets `( )`, variables `A` to `D` in either case, spaces ignored.

Precedence, tightest first: `~`, then `&`, then `|`, then `->` (right associative), then `<->`. So
`A | B & C` means `A | (B & C)`, and `A -> B -> C` means `A -> (B -> C)`.

## Run it in four languages

```bash
node cli.mjs table 'A & B'
python3 logic.py table 'A & B'
g++ -std=c++17 -O2 logic.cpp -o logic && ./logic table 'A & B'
java Logic.java table 'A & B'
```

Modes: `table <proposition>`, `equiv <first> <second>`. A proposition is one shell argument, so put
it in quotes when it contains spaces. Output is `OK <variables> | <values>` — the variables in
alphabetical order, then the result column row by row with 1 for true and 0 for false. Refused input
prints `ERROR INVALID_INPUT` or `ERROR UNKNOWN_MODE`.

## Tests

```bash
npm test            # node --test: 8 tests against lib.js
python3 verify.py   # the stored fixtures in all four languages, compared as exact text
```

The tests check columns a student can work by hand: `A & B` is 0 0 0 1, `A | B` is 0 1 1 1,
`A -> B` is 1 1 0 1, `A <-> B` is 1 0 0 1, and the page default `(A & B) | ~C` is 1 0 1 0 1 0 1 1.
They also pin precedence against bracketed versions of the same expression, and the classic
equivalences: `A -> B` with `~A | B`, and `~(A & B)` with `~A | ~B`.

## What it refuses instead of answering

- An unfinished expression such as `A &`, an unclosed bracket, a symbol it does not know, or two
  variables side by side.

## Layout

```
index.html     the two panels
style.css      the styling, including the truth-table rules
app.mjs        reads the propositions, calls lib.js, prints the table
lib.js         the tokenizer, parser and evaluator (browser global LogicLib, or require in Node)
cli.mjs        the same logic from a terminal
logic.py       Python version
logic.cpp      C++ version
Logic.java     Java version
cases.json     the shared fixtures, as exact expected lines
verify.py      runs the fixtures in four languages
logic.test.mjs the node:test suite
```

## Limits

- Four variables at most (A to D), so at most 16 rows.
- No `xor` of its own; write `A <-> ~B` instead.
- It reads the proposition, it does not simplify it or prove it in a formal system.

By Amer Karim.
