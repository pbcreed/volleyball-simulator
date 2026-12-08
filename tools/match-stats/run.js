#!/usr/bin/env node
// Match-stats harness (Key Rallies step K0): plays seeded headless matches across a profile grid
// (ages, skill tiers, opponent strength, bodies, weather, the men's game) and writes per-phase rates.
//
//   node tools/match-stats/run.js                       full grid, 300 matches per cell, prints a summary
//   node tools/match-stats/run.js --matches 60          quicker, noisier
//   node tools/match-stats/run.js --only "f 24"         only cells whose id contains the text
//   node tools/match-stats/run.js --shard 2/4          only piece 2 of 4 of the cells (GitHub runs the 4 pieces side by side)
//   node tools/match-stats/run.js --write               also rewrite reports/match-stats/baseline.{json,md}
//   node tools/match-stats/run.js --save <file>         also save this run (same shape as baseline.json), to --compare later
//   The matches play as the game does: since Key Rallies K4c every doubles match has volleyball IQ, on the spatial model.
//   node tools/match-stats/run.js --iq-off tgt,recv,call,tilt,adj,def,mem
//        switches parts of volleyball IQ off again, to measure each part
//   node tools/match-stats/run.js --classic
//        the old AI (plan.iq === false), without the spatial model; add --spatial to build its timelines too
//        (with every player on AI that must not change a result: compare with a --classic run)
//   node tools/match-stats/run.js --compare reports/match-stats/baseline.json
//        compares with a saved run: "exact" when every count is identical (same seeds, same engine),
//        otherwise lists the rates that moved by more than the noise allows.
//
// The game file is not changed: a copy is served with a small hook at the end of its script.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { grid } = require('./cells');
const { pageCode } = require('./page');
const { instrument } = require('../../tests/lib-career');
const { rates, markdown, compare } = require('./report');

const root = path.join(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i < 0 ? dflt : args[i + 1]; };
const has = (name) => args.indexOf(name) >= 0;
const matches = +opt('--matches', 300);
const only = opt('--only', '');
const classic = has('--classic'), iq = !classic, iqOff = opt('--iq-off', ''), spatial = has('--spatial') || iq;
const gameFile = path.resolve(opt('--game', path.join(root, 'game', 'index.html')));
const outDir = path.join(root, 'reports', 'match-stats');

async function main() {
  const html = fs.readFileSync(gameFile, 'utf8');
  const body = pageCode.toString();
  const page = instrument(html, '\n' + body.slice(body.indexOf('{') + 1, body.lastIndexOf('}')));
  const url = 'http://127.0.0.1:3993/index.html';

  const browser = await chromium.launch();
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  await context.route(url, (route) => route.fulfill({ contentType: 'text/html', body: page }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  const tab = await context.newPage();
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  await tab.goto(url);
  await tab.waitForFunction(() => window.matchStats);

  const shard = opt('--shard', '').split('/').map(Number);
  const cells = grid().filter((c) => !only || c.id.indexOf(only) >= 0).filter((c, i) => !shard[1] || i % shard[1] === shard[0] - 1);
  const out = { matchesPerCell: matches, game: path.relative(root, gameFile), cells: [] };
  const t0 = Date.now();
  for (const c of cells) {
    const raw = await tab.evaluate(([cell, n, sp]) => window.matchStats.run(cell, n, sp), [c, matches * (c.mult || 1), { spatial, classic, iqOff }]);
    out.cells.push({ cell: c, raw, rates: rates(raw) });
    process.stdout.write('.');
  }
  process.stdout.write('\n');
  await browser.close();
  if (errors.length) { console.error('Page errors:\n' + errors.slice(0, 5).join('\n')); process.exitCode = 1; }
  if (spatial) {
    const sp = out.cells.reduce((a, x) => { const s = x.raw.sp || {}; a.r += s.rallies || 0; a.t += s.tl || 0; a.s += s.secs || 0; a.f += s.flights || 0; return a; }, { r: 0, t: 0, s: 0, f: 0 });
    console.log('spatial: ' + sp.t + ' of ' + sp.r + ' rallies have a timeline; ' + (sp.s / Math.max(1, sp.t)).toFixed(2) + ' s and ' + (sp.f / Math.max(1, sp.t)).toFixed(2) + ' ball flights per rally');
  }
  console.log(cells.length + ' cells, ' + out.cells.reduce((a, x) => a + x.raw.matches, 0) + ' matches in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');

  if (opt('--save', '')) fs.writeFileSync(path.resolve(opt('--save', '')), JSON.stringify(out));
  const baselinePath = opt('--compare', '');
  if (baselinePath) {
    const base = JSON.parse(fs.readFileSync(path.resolve(baselinePath), 'utf8'));
    const result = compare(base, out);
    console.log(result.text);
    if (!result.exact && has('--strict')) process.exitCode = 1;
  }
  if (has('--write')) {
    fs.mkdirSync(outDir, { recursive: true });
    // one cell per line, without the machine-dependent timings, so the file diffs cleanly
    const cellsJson = out.cells.map((x) => JSON.stringify({ cell: x.cell, raw: Object.assign({}, x.raw, { ms: undefined, sp: undefined }), rates: Object.assign({}, x.rates, { msPerMatch: undefined }) }));
    fs.writeFileSync(path.join(outDir, 'baseline.json'), '{"matchesPerCell":' + out.matchesPerCell + ',"game":' + JSON.stringify(out.game) + ',"cells":[\n' + cellsJson.join(',\n') + '\n]}\n');
    fs.writeFileSync(path.join(outDir, 'baseline.md'), markdown(out));
    console.log('Wrote reports/match-stats/baseline.json and baseline.md');
  } else if (!baselinePath && !opt('--save', '')) {
    const head = out.cells.find((x) => x.cell.id === 'f 24 typ opp+0 rand mixed') || out.cells[0];
    console.log(JSON.stringify(head.rates, null, 1));
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
