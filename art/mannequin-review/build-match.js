'use strict';
const fs = require('node:fs');
const path = require('node:path');
const dir = __dirname;
const source = path.resolve(dir, '../../game/index.html');
const output = path.resolve(process.argv[2] || path.join(dir, 'match.html'));
if (output === source) throw new Error('Choose a separate output file.');
const atlas = fs.readFileSync(path.join(dir, 'candidate.png')).toString('base64');
const frameMap = JSON.parse(fs.readFileSync(path.join(dir, 'atlas.json'))).frames;
const frames = Object.fromEntries(Object.entries(frameMap).map(([name, r]) => [name, r.y / 48 * 8 + r.x / 48]));
let game = fs.readFileSync(source, 'utf8');
function replaceOne(before, after) {
  if (game.split(before).length !== 2) throw new Error('Match renderer changed at ' + before);
  game = game.replace(before, () => after);
}
let renderer = fs.readFileSync(path.join(dir, 'match-renderer.js'), 'utf8');
renderer = renderer.replace('/*FRAME_INDEX*/{}', () => JSON.stringify(frames)).replace('__PNG__', () => atlas);
const anchor = '  function drawPerson(pl, J, outline) {';
replaceOne(anchor, renderer + '\n' + anchor);
for (const marker of ['sprite(cx, X, Y, pl.p.look, J, null', 'sprite(cx, X, Y, pl.p.look, J, pl.p.isEli']) {
  replaceOne(marker, marker.replace('sprite(', 'drawMatchMannequin('));
}
fs.writeFileSync(output, game);
console.log('Wrote self-contained match build to ' + output);
