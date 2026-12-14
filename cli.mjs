import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { calculate } = require('./lib.js');

const args = process.argv.slice(2);
const lines = args.length ? [args.join(' ')] : createInterface({ input: process.stdin });

for await (const line of lines) {
  if (!line.trim()) continue;
  const [mode, ...rest] = line.trim().split(/\s+/);
  try {
    const result = calculate(mode, rest);
    console.log('OK', ...result.variables, '|', ...result.values.map(value => String(value)));
  } catch (error) {
    console.log('ERROR', error.message);
  }
}
