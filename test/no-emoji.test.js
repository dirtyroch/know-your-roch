'use strict';
// Tesla's browser (and some other devices) have no color emoji font, so raw emoji and symbol glyphs
// show up as empty boxes. Every UI symbol in Roch Risk must be an inline SVG or plain text instead.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const EXT = new Set(['.js', '.html', '.css', '.svg', '.webmanifest', '.json']);

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (EXT.has(path.extname(ent.name))) out.push(p);
  }
  return out;
}

// Pictographs, emoji presentation selectors, keycaps, dingbats, misc symbols, geometric shapes used as
// icons, and arrows that the bundled font does not include.
const RISKY = /[\p{Extended_Pictographic}\uFE0E\uFE0F\u20E3\u200D\u2190\u2192\u2194\u2196-\u2199\u2300-\u23FF\u25A0-\u25FF\u2600-\u27BF\u2B00-\u2BFF\u{1F000}-\u{1FAFF}]/u;
// (c), (r) and TM are Extended_Pictographic but render as plain text.
const PLAIN = new Set(['\u00A9', '\u00AE', '\u2122']);
// Legacy avatar tables map OLD emoji avatar strings (sent by older saves/clients) onto the 12 character
// ids. They are lookup keys only and are never drawn.
const LEGACY_KEY_LINE = /^\s*'\\u\{?[0-9a-fA-F]+\}?(x)?': '[a-z]+',/;
const ESCAPED = /\\u\{?1[fF][0-9a-fA-F]{3}\}?|\\u(?:2[67][0-9a-fA-F]{2}|FE0F|fe0f|23[0-9a-fA-F]{2}|25[0-9a-fA-F]{2})/g;

function scan(text) {
  const hits = [];
  text.split('\n').forEach((line, i) => {
    if (LEGACY_KEY_LINE.test(line)) return;
    if (/bare\s*=/.test(line) && /\\uFE0F/.test(line)) return;
    for (const ch of line) {
      if (PLAIN.has(ch)) continue;
      if (RISKY.test(ch)) hits.push((i + 1) + ': U+' + ch.codePointAt(0).toString(16).toUpperCase() + ' ' + JSON.stringify(line.trim().slice(0, 90)));
    }
    // Escaped emoji in source strings still render as emoji at runtime.
    const esc = line.match(ESCAPED);
    if (esc) hits.push((i + 1) + ': escaped ' + esc.join(' ') + ' ' + JSON.stringify(line.trim().slice(0, 90)));
  });
  return hits;
}

test('no raw emoji or missing-glyph symbols in Know Your Roch UI sources', () => {
  const files = [...walk(path.join(ROOT, 'public')), ...walk(path.join(ROOT, 'lib')), path.join(ROOT, 'server.js')];
  const problems = [];
  for (const f of files) {
    const hits = scan(fs.readFileSync(f, 'utf8'));
    if (hits.length) problems.push(path.relative(ROOT, f) + '\n  ' + hits.join('\n  '));
  }
  assert.strictEqual(problems.length, 0, 'Emoji/symbol glyphs found:\n' + problems.join('\n'));
});

test('inline SVG icon set is loaded before the game scripts', () => {
  const html = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  const icons = html.indexOf('/icons.js');
  assert.ok(icons > 0, 'index.html loads /icons.js');
  assert.ok(icons < html.indexOf('/app.js'), 'icons.js loads before app.js');
  assert.ok(fs.existsSync(path.join(ROOT, 'public', 'icons.js')));
});
