// The art palette (Eli, 2026-12-07: Endesga 32 for all game art; docs/art-style.md) stays one list:
// PAL in src/12a-art-palette.js equals art/endesga-32.gpl (the copy Aseprite opens), every character color in MQC and in
// the look ramps (MQ_SKIN, MQ_HAIR, MQ_CLOTH) is on it, every ramp uses only it, and pal()/palIn() always answer with a palette color. Plain Node, under a second.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'src', '12a-art-palette.js'), 'utf8');
const ctx = {}; vm.createContext(ctx); vm.runInContext(src + '\nthis.PAL = PAL; this.PAL_RAMP = PAL_RAMP; this.pal = pal; this.palIn = palIn;', ctx);
const PAL = ctx.PAL.map((h) => h.toLowerCase());
const on = new Set(PAL);

assert.equal(PAL.length, 32, 'Endesga 32 has 32 colors');
assert.equal(on.size, 32, 'no color is listed twice');

const gpl = fs.readFileSync(path.join(ROOT, 'art', 'endesga-32.gpl'), 'utf8').split('\n')
  .filter((l) => /^\s*\d+\s+\d+\s+\d+/.test(l)).map((l) => '#' + l.trim().split(/\s+/).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join(''));
assert.deepEqual(gpl, PAL, 'art/endesga-32.gpl lists the same colors as PAL, in the same order');

const arena = fs.readFileSync(path.join(ROOT, 'src', '20-arena-drawing.js'), 'utf8');
const mqc = arena.slice(arena.indexOf('var MQC = ['), arena.indexOf('];', arena.indexOf('var MQC = [')));
const used = mqc.match(/#[0-9a-f]{6}/gi).map((h) => h.toLowerCase());
assert.equal(used.length, 4 * 15, 'MQC has 15 colors for each of the 4 characters');
used.forEach((h) => assert(on.has(h), 'character color ' + h + ' in MQC is on the art palette'));
// the ramps a player's own look is colored from (skin, hair, cloth: Wardrobe rework, 2026-12-09)
const ramps = arena.slice(arena.indexOf('var MQ_SKIN = {'), arena.indexOf('var MQ_NEAR = {')).match(/#[0-9a-f]{6}/gi).map((h) => h.toLowerCase());
assert(ramps.length >= 6 * 3 + 13 * 4 + 13 * 3, 'MQ_SKIN, MQ_HAIR and MQ_CLOTH list their ramps');
ramps.forEach((h) => assert(on.has(h), 'look color ' + h + ' in MQ_SKIN, MQ_HAIR or MQ_CLOTH is on the art palette'));

Object.keys(ctx.PAL_RAMP).forEach((r) => ctx.PAL_RAMP[r].forEach((h) => assert(on.has(h.toLowerCase()), 'ramp ' + r + ' uses only palette colors (' + h + ')')));

['#E7C27D', '#1b2340', '#fff', 'rgb(12,200,40)', '#FFFFFF'].forEach((c) => assert(on.has(ctx.pal(c)), 'pal(' + c + ') is a palette color'));
assert.match(ctx.pal('rgba(27,35,64,0.5)'), /^rgba\(\d+,\d+,\d+,0\.5\)$/, 'pal() keeps an rgba color\'s opacity');
Object.keys(ctx.PAL_RAMP).forEach((r) => ['#E7C27D', '#f0e0b0', 'rgb(40,40,80)'].forEach((c) => assert(ctx.PAL_RAMP[r].indexOf(ctx.palIn(c, r)) >= 0, 'palIn(' + c + ', ' + r + ') stays in its ramp')));

console.log('Art palette: 32 colors, the Aseprite copy matches, ' + used.length + ' character colors and every ramp are on it.');
