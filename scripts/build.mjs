// Run with Node.js from any working directory. No third-party dependencies.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const file = path => new URL(path, root);
const read = path => readFileSync(file(path), 'utf8');

function replaceOnce(input, token, replacement) {
  if (input.split(token).length !== 2) throw new Error('Expected one occurrence of ' + token);
  return input.replace(token, () => replacement);
}

const art = readFileSync(file('assets/depot.png')).toString('base64');
const css = replaceOnce(read('style.css'), 'assets/depot.png', 'data:image/png;base64,' + art);
const page = replaceOnce(read('index.html'), '<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>');
const game = replaceOnce(page, '<script src="game.js"></script>', '<script>' + read('game.js') + '</script>');

mkdirSync(file('build/'), { recursive: true });
const out = 'build/Last-Service-03.html';
writeFileSync(file(out), game, 'utf8');
console.log(createHash('sha256').update(game).digest('hex') + '  ' + out);
