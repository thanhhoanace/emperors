#!/usr/bin/env node
/**
 * tools/extract-index-js.js
 * Extracts all <script type="module"> blocks from index.html
 * and writes them to stdout as a single .mjs for syntax checking.
 */
const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const scripts = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map(m => m[1]);

if (scripts.length === 0) {
  process.stderr.write('No <script type="module"> blocks found in index.html\n');
  process.exit(1);
}

process.stdout.write(scripts.join('\n'));
