#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { find } from '../src/index.js';

const files = process.argv.slice(2);

if (files.length === 0 || files.includes('--help') || files.includes('-h')) {
  console.log('Usage: invisible-characters <file...>\n');
  console.log('Lists invisible characters in UTF-8 text files.');
  console.log('Exit codes: 0 = none found, 1 = found, 2 = error.');
  process.exit(files.length === 0 ? 2 : 0);
}

let found = 0;
let failed = false;

for (const file of files) {
  try {
    for (const match of find(readFileSync(file, 'utf8'))) {
      // A byte order mark at the very start of a file is normal.
      if (match.index === 0 && match.codePoint === 0xfeff) continue;
      found++;
      console.log(`${file}:${match.line}:${match.column}  ${match.code}  ${match.name}`);
    }
  } catch (error) {
    failed = true;
    console.error(`${file}: ${error.message}`);
  }
}

process.exitCode = failed ? 2 : found > 0 ? 1 : 0;
