// Fails if game/index.html isn't exactly the parts in src/ joined together (see tools/build.js).
// Fast and browser-free.
'use strict';
const { execFileSync } = require('node:child_process');
const path = require('node:path');
try {
  process.stdout.write(execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'build.js'), '--check'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
} catch (e) { process.stdout.write(String(e.stdout || '') + String(e.stderr || '')); process.exit(1); }
console.log('build-current: ok');
