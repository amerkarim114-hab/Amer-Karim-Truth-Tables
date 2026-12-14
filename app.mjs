/**
 * Page wiring: read the proposition, ask the library, print the table.
 * Every parse and every row comes from lib.js; nothing here evaluates typed text.
 */
const { truthTable, equivalent } = globalThis.LogicLib;

const MESSAGES = {
  INVALID_INPUT: 'That proposition is not readable. Check the brackets and the symbols.',
  UNKNOWN_MODE: 'That calculation is not part of this tool.'
};

const text = id => document.getElementById(id).value;

function renderTable(box, table, expression) {
  box.replaceChildren();
  const element = document.createElement('table');
  element.className = 'truthtable';
  const head = document.createElement('tr');
  for (const name of table.variables) {
    const cell = document.createElement('th');
    cell.textContent = name;
    head.append(cell);
  }
  const resultHead = document.createElement('th');
  resultHead.textContent = expression;
  head.append(resultHead);
  element.append(head);
  for (const row of table.rows) {
    const line = document.createElement('tr');
    for (const name of table.variables) {
      const cell = document.createElement('td');
      cell.textContent = row.assignment[name] ? 'T' : 'F';
      line.append(cell);
    }
    const value = document.createElement('td');
    value.textContent = row.value ? 'T' : 'F';
    value.className = row.value ? 'yes' : 'no';
    line.append(value);
    element.append(line);
  }
  box.append(element);
  const note = document.createElement('p');
  note.className = 'note';
  const trues = table.rows.filter(row => row.value).length;
  note.textContent = `${table.rows.length} rows, true on ${trues} of them${trues === table.rows.length ? ' — a tautology' : (trues === 0 ? ' — a contradiction' : '')}.`;
  box.append(note);
  box.hidden = false;
}

function failTable(box, message) {
  box.replaceChildren();
  const note = document.createElement('p');
  note.className = 'error';
  note.textContent = message;
  box.append(note);
  box.hidden = false;
}

function show(id, rows) {
  const box = document.getElementById(id);
  box.replaceChildren();
  for (const [label, value] of rows) {
    const term = document.createElement('dt');
    term.textContent = label;
    const detail = document.createElement('dd');
    detail.textContent = value;
    box.append(term, detail);
  }
  box.hidden = false;
}

document.getElementById('btnTable').addEventListener('click', () => {
  const box = document.getElementById('outTable');
  try {
    renderTable(box, truthTable(text('prop')), text('prop').trim());
  } catch (error) {
    failTable(box, MESSAGES[error.message] || 'That proposition could not be read.');
  }
});

document.getElementById('btnEquiv').addEventListener('click', () => {
  try {
    const result = equivalent(text('p1'), text('p2'));
    show('outEquiv', [
      ['Variables compared', result.variables.join(', ') || 'none'],
      ['Do they agree on every row?', result.equal ? 'yes — they are equivalent' : 'no — they differ on at least one row']
    ]);
  } catch (error) {
    show('outEquiv', [['Problem', MESSAGES[error.message] || 'That proposition could not be read.']]);
  }
});
