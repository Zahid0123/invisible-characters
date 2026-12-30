import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { characters, clean, find, has, isBlank, reveal } from '../src/index.js';

test('the character list is sorted, unique and one UTF-16 unit each', () => {
  const points = characters.map((c) => c.codePoint);
  assert.deepEqual(points, [...new Set(points)].sort((a, b) => a - b));
  assert.ok(characters.every((c) => c.char.length === 1));
});

test('every listed character is detected and cleaned', () => {
  for (const { char, code, category } of characters) {
    assert.equal(find(`a${char}b`)[0]?.code, code);
    assert.equal(clean(`a${char}b`), category === 'space' ? 'a b' : 'ab', code);
  }
});

test('ordinary text is left alone', () => {
  const text = 'Hello, world!\n\tنص عادي 😀';
  assert.equal(has(text), false);
  assert.equal(clean(text), text);
});

test('find reports line and column', () => {
  const [match] = find('one\ntw\u200bo');
  assert.deepEqual([match.index, match.line, match.column], [6, 2, 3]);
});

test('joiners in emoji and Persian are kept by default', () => {
  for (const text of ['👨‍👩‍👧', '👩🏽‍💻', '❤️‍🔥', 'می\u200cخواهم']) {
    assert.equal(clean(text), text);
    assert.notEqual(clean(text, { keepJoiners: false }), text);
  }
});

test('stray joiners are removed', () => {
  assert.equal(clean('pass\u200dword\u200c'), 'password');
});

test('reveal shows code points', () => {
  assert.equal(reveal('a\u200bb'), 'a[U+200B]b');
});

test('isBlank catches invisible-only input', () => {
  assert.equal(isBlank('\u3164\u200b \n'), true);
  assert.equal(isBlank(''), true);
  assert.equal(isBlank('\u200bx'), false);
});

test('non-string input throws', () => {
  assert.throws(() => find(null), TypeError);
});

test('CLI reports positions and exit codes', () => {
  const cli = fileURLToPath(new URL('../bin/cli.js', import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  const dir = mkdtempSync(join(tmpdir(), 'invisible-'));
  try {
    const dirty = join(dir, 'dirty.txt');
    const tidy = join(dir, 'tidy.txt');
    writeFileSync(dirty, 'a\u200bb');
    writeFileSync(tidy, '\ufeffab');
    const result = run(dirty);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /:1:2 {2}U\+200B/);
    assert.equal(run(tidy).status, 0);
    assert.equal(run(join(dir, 'missing.txt')).status, 2);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
