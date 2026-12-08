// Embeds art/mannequin/master-atlas.png into index.html so the tool works as one file
// (also when published as an artifact). Run after the atlas changes: node tools/pose-tool/build.js
var fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..', '..');
var atlas = JSON.parse(fs.readFileSync(path.join(root, 'art/mannequin/master-atlas.json'), 'utf8'));
var png = fs.readFileSync(path.join(root, 'art/mannequin/' + atlas.image)).toString('base64');
var frames = {};
Object.keys(atlas.frames).forEach(function (n) { frames[n] = [atlas.frames[n].x, atlas.frames[n].y]; });
var data = 'var ATLAS=' + JSON.stringify({ png: 'data:image/png;base64,' + png, frames: frames }) + ';';
var file = path.join(__dirname, 'index.html'), html = fs.readFileSync(file, 'utf8');
html = html.replace(/\/\*ATLAS_BEGIN\*\/[\s\S]*?\/\*ATLAS_END\*\//, function () { return '/*ATLAS_BEGIN*/' + data + '/*ATLAS_END*/'; });
fs.writeFileSync(file, html);
console.log('embedded ' + Object.keys(frames).length + ' frames');
