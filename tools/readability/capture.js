// Readability test: capture blind quiz clips from real Simulator matches.
//
// What it does
//   1. Plays seeded beach-doubles Simulator matches (skipped to the end).
//   2. Finds rallies where an attack ends in one of the test's outcomes:
//        block  - the attack is stuffed by the blocker's hands
//        roll   - a roll shot lands for a kill
//        dig    - a diving/lunging dig keeps the ball alive
//        other  - distractors: a hard spike kill or a cut/poke kill
//   3. Replays each chosen rally at 1x speed and records the court canvas
//      frame by frame, from just before that attack to just after its result.
//   4. Round A clips are recorded with helpers OFF (no shot tags, trail colours,
//      speech bubbles or IN!/OUT). Round B uses different rallies with helpers ON,
//      plus the ticker line shown under the court.
//
// The game file is not modified. Test-only hooks are added to an in-memory
// copy, the same way tests/block-coaching.js does it.
//
// Usage:  node tools/readability/capture.js [--per 5] [--out tools/readability/out]
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const arg = (name, dflt) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : dflt; };
const PER = +arg('per', 5);                      // clips per category per round
const OUT = path.resolve(arg('out', path.join(__dirname, 'out')));
const VIEW = { width: 1440, height: 900 };       // computer layout
const PRE_MS = 1400, POST_MS = 1300;             // clip window around the target attack
const URL = 'http://127.0.0.1:3987/index.html';

// ---- in-memory instrumented copy of the game ----
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'game', 'index.html'), 'utf8');
const patches = [
  // helpers off: shot tags, trail/halo colours, speech bubbles, IN!/OUT banner
  ["if (arena.tags && arena.tags.length) {", "if (!window.__noHelpers && arena.tags && arena.tags.length) {"],
  ["tok(FXC[q.bs] || '--ball')", "tok((window.__noHelpers ? null : FXC[q.bs]) || '--ball')"],
  ["fx = FXC[arena.bs];", "fx = window.__noHelpers ? null : FXC[arena.bs];"],
  ["if (arena.bubbles && arena.bubbles.length) {", "if (!window.__noHelpers && arena.bubbles && arena.bubbles.length) {"],
  ["    if (arena.msg) {", "    if (!window.__noHelpers && arena.msg) {"],
  // the cartoon "?" over a player on a mix-up (the blocker's number card stays: it is visible on real sand)
  ["if (pl.qAt && t > pl.qAt", "if (!window.__noHelpers && pl.qAt && t > pl.qAt"],
  // the REPLAY badge is an artefact of how clips are captured: hide it in both rounds
  ["if (play && play.replay && !play.done) { cx.font", "if (false) { cx.font"],
];
let inst = html;
for (const [a, b] of patches) {
  const n = inst.split(a).length - 1;
  if (n !== 1) throw new Error('Patch target found ' + n + ' times (expected 1): ' + a);
  inst = inst.replace(a, b);
}
const end = inst.lastIndexOf('\n})();');
inst = inst.slice(0, end) + `
  window.RT = {
    ev: function (x) { return eval(x); },
    seed: function (s) { rnd = function () { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; }; }
  };
` + inst.slice(end);

// ---- choosing targets from a finished match ----
function classify(rally) {
  const out = [];
  let ord = -1;
  rally.ev.forEach((e, k) => {
    if (e.a !== 'attack') return;
    ord++;
    const n = rally.ev[k + 1];
    if (!n || e.shot === 'free' || e.over || e.miss) return;
    let cat = null, kind = null;
    if (n.a === 'block') { cat = 'block'; kind = 'block'; }
    else if (n.a === 'kill' && e.dir === 'roll' && !n.tool && !n.tch && !n.close) { cat = 'roll'; kind = 'roll'; }
    else if (n.a === 'dig' && n.dive && !n.touch) { cat = 'dig'; kind = 'dig'; }
    else if (n.a === 'kill' && !n.tool && !n.tch && !n.close && !e.soft && ['line', 'cross', 'middle'].includes(e.dir)) { cat = 'other'; kind = 'spike'; }
    else if (n.a === 'kill' && !n.tool && !n.tch && !n.close && ['cut', 'poke'].includes(e.dir)) { cat = 'other'; kind = e.dir; }
    if (cat) out.push({ cat, kind, ord, dir: e.dir });
  });
  return out;
}

async function newMatch(page, seed) {
  await page.goto(URL);
  await page.locator('.mmList [data-mm="sim"]').click();
  await page.locator('#fmtSeg [data-f="2"]').click();
  await page.evaluate((s) => RT.seed(s), seed);
  await page.locator('[data-u="rand"]').click();
  await page.locator('#play').click();
  await page.locator('#skip').click();
  await page.locator('#result').waitFor({ timeout: 60000 });
}

// Replays one rally at 1x and returns the frames inside the clip window.
async function record(page, ri, ord, noHelpers) {
  return page.evaluate(async ({ ri, ord, noHelpers, PRE_MS, POST_MS }) => {
    window.__noHelpers = noHelpers;
    const cv = document.getElementById('court'), tk = document.getElementById('tkPlay');
    const frames = [];
    let attackSegs = null, firstT = null, lastT = null, segsOk = true;
    const done = new Promise((resolve) => {
      function grab() {
        const play = RT.ev('play');
        if (play && play.segs && !attackSegs) {
          // every attack segment carries a `track` key (true only when a blocker tracks it)
          attackSegs = play.segs.map((s, i) => ('track' in s ? i : -1)).filter((i) => i >= 0);
        }
        const now = performance.now();
        let inTarget = false;
        if (play && play.segs && attackSegs && play.seg) {
          const si = play.segs.indexOf(play.seg);
          inTarget = si >= 0 && si === attackSegs[ord];
        }
        if (inTarget) { if (firstT === null) firstT = now; lastT = now; }
        frames.push({ t: now, png: cv.toDataURL('image/png'), tk: tk ? tk.textContent : '', hit: inTarget });
        if (frames.length > 2400) frames.splice(0, 1);       // safety cap
        if (play && play.done && frames.length > 5) return resolve();
        requestAnimationFrame(grab);
      }
      requestAnimationFrame(grab);
    });
    RT.ev('replayRally(' + ri + ')');
    RT.ev('speed = 1');
    await done;
    window.__noHelpers = false;
    if (firstT === null) return { ok: false, why: 'target attack never played', nSegs: attackSegs && attackSegs.length };
    const t0 = firstT - PRE_MS, t1 = lastT + POST_MS;
    const keep = frames.filter((f) => f.t >= t0 && f.t <= t1);
    return { ok: true, attackMs: Math.round(lastT - firstT), frames: keep.map((f) => ({ t: Math.round(f.t - keep[0].t), png: f.png, tk: f.tk, hit: f.hit })) };
  }, { ri, ord, noHelpers, PRE_MS, POST_MS });
}

function encode(frames, file, workDir) {
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });
  const list = [];
  frames.forEach((f, i) => {
    const name = 'f' + String(i).padStart(4, '0') + '.png';
    fs.writeFileSync(path.join(workDir, name), Buffer.from(f.png.split(',')[1], 'base64'));
    const next = frames[i + 1];
    list.push("file '" + name + "'", 'duration ' + (((next ? next.t : f.t + 16) - f.t) / 1000).toFixed(4));
  });
  list.push("file '" + 'f' + String(frames.length - 1).padStart(4, '0') + ".png'");
  fs.writeFileSync(path.join(workDir, 'list.txt'), list.join('\n'));
  // 2x nearest-neighbour upscale keeps pixel edges crisp through 4:2:0 colour
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(workDir, 'list.txt'),
    '-vf', 'scale=1280:640:flags=neighbor', '-r', '60', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', file]);
}

function captions(frames) {
  const out = [];
  frames.forEach((f) => { const txt = (f.tk || '').trim(); if (!out.length || out[out.length - 1].txt !== txt) out.push({ t: f.t, txt }); });
  return out.filter((c) => c.txt && !/^Replay/.test(c.txt));
}

(async () => {
  fs.mkdirSync(path.join(OUT, 'clips'), { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: VIEW });
  await context.route(URL, (r) => r.fulfill({ contentType: 'text/html', body: inst }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // other = 3 spikes + 2 placed shots per round (scaled with PER)
  const need = { block: PER * 2, roll: PER * 2, dig: PER * 2, spike: Math.ceil(PER * 0.6) * 2, placed: (PER - Math.ceil(PER * 0.6)) * 2 };
  const got = { block: 0, roll: 0, dig: 0, spike: 0, placed: 0 };
  const clips = [];
  const bucket = (t) => (t.cat === 'other' ? (t.kind === 'spike' ? 'spike' : 'placed') : t.cat);
  const full = () => Object.keys(need).every((k) => got[k] >= need[k]);

  for (let seed = 1; seed <= 60 && !full(); seed++) {
    await newMatch(page, seed);
    const rallies = await page.evaluate(() => RT.ev('AN.M').rallies.map((r) => ({ ev: r.ev })));
    const targets = [];
    rallies.forEach((r, ri) => {
      // one target per rally, and avoid rallies with several kinds of target so the clip stays clean
      const ts = classify(r).filter((t) => got[bucket(t)] < need[bucket(t)]);
      if (ts.length) targets.push({ ri, t: ts[ts.length - 1] });
    });
    for (const { ri, t } of targets) {
      const b = bucket(t);
      if (got[b] >= need[b]) continue;
      const round = got[b] % 2 === 0 ? 'A' : 'B';       // alternate rounds so both get every kind
      const res = await record(page, ri, t.ord, round === 'A');
      if (!res.ok) { console.log('skip seed', seed, 'rally', ri, res.why); continue; }
      const id = (round + '-' + b + '-' + String(got[b] + 1).padStart(2, '0'));
      encode(res.frames, path.join(OUT, 'clips', id + '.mp4'), path.join(OUT, 'work'));
      clips.push({ id, round, cat: t.cat, kind: t.kind, dir: t.dir, seed, rally: ri + 1, ms: res.frames[res.frames.length - 1].t,
        attackMs: res.attackMs, captions: round === 'B' ? captions(res.frames) : [] });
      got[b]++;
      console.log(id, 'seed', seed, 'rally', ri + 1, t.kind, res.frames.length + ' frames', res.frames[res.frames.length - 1].t + 'ms');
    }
  }
  fs.rmSync(path.join(OUT, 'work'), { recursive: true, force: true });
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ made: new Date().toISOString(), view: VIEW, per: PER, clips }, null, 1));
  console.log('got', got, 'need', need, 'page errors', errors);
  await browser.close();
  if (!full()) process.exitCode = 1;
})();
