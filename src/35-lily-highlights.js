  /* ---------- highlights (P5): Lily's best rallies per era, and Coach's Corner ----------
     Saved under their own storage keys (eli-hl-*), never inside eli-career, so the weekly save stays small.
     A highlight keeps the rally itself (its contact events), the four players' looks and names, the venue,
     the score at that point and the stage look, so it replays like archive footage. Never a match seed. */
  var HL_ERAS = ['youth', 'college', 'pro'], HL_ERAN = { youth: 'Youth', college: 'College', pro: 'Pro' }, HL_N = 5;
  // [key, name, kind, tooltip]. "contact": Lily's own touch. "moment": her team wins the point and she made a notable play in it.
  var HL_CATS = [
    ['rally', 'Longest rally', 'moment', 'The rallies with the most contacts (serves, passes, sets, attacks, digs, blocks). Only points her team won with a [[hlnotable|notable play]] from Lily.'],
    ['dig', 'Best dig', 'contact', 'Lily\'s own digs, scored on difficulty: a hard-driven ball, a dive, a great dig, a pancake, reading it early, and how clean the dig was.'],
    ['ace', 'Aces', 'contact', 'Lily\'s own aces and service winners. Set point and match point aces rank higher, then aces against stronger teams.'],
    ['stuff', 'Stuff blocks', 'contact', 'Lily\'s own stuff blocks (point straight off her block). Set point and match point stuffs rank higher.'],
    ['mpsave', 'Match points saved', 'moment', 'The other team had match point and Lily\'s team won the point, with a [[hlnotable|notable play]] from Lily. Ranked higher if they went on to win the match.'],
    ['comeback', 'Comeback sets', 'moment', 'Sets won after trailing by 4 or more (3 in a set to 15). The clip is the last point of the comeback where Lily made a [[hlnotable|notable play]]. Ranked by the deficit.'],
    ['potm', 'Play of the match', 'moment', 'One rally per match: Lily\'s best [[hlnotable|notable play]] in a point her team won, by the play, the rally\'s length and the pressure.'],
    ['swing', 'Hardest swing', 'contact', 'Hidden until attacks carry a power number.']
  ];
  var HL_CONTACT = { serve: 1, pass: 1, set: 1, attack: 1, dig: 1, block: 1, joust: 1 };
  var HL_PARTS = ['youth', 'college', 'pro', 'c0', 'c1', 'c2', 'last'];
  var HL_DOC = { youth: 'highlights/youth', college: 'highlights/college', pro: 'highlights/pro', c0: 'corner/slot1', c1: 'corner/slot2', c2: 'corner/slot3', last: 'corner/last' };
  function hlLsKey(part) { return 'eli-hl-' + part; }
  function hlFin(v, d) { v = +v; return isFinite(v) ? v : d; }
  function hlStr(v, n) { return String(v == null ? '' : v).slice(0, n || 60); }
  function hlP(p) {   // the bits of a player the playback reads: name, look, gender, ratings, partner trait
    var o = { name: hlStr(p && p.name, 24), look: cleanLook(p && p.look, BASE_LOOK), g: p && p.g === 'm' ? 'm' : 'f' };
    if (p && p.isEli) o.isEli = true; var tq = p && (typeof p.say === 'string' ? p.say : p.trait); if (typeof tq === 'string') o.trait = tq.slice(0, 16);   // what her chatter sounds like
    SK.forEach(function (k) { o[k] = clamp(Math.round(hlFin(p && p[k], 50)), 1, 99); });
    return o;
  }
  function hlPs(ps) { return Array.isArray(ps) && ps.length === 2 && ps.every(function (s) { return Array.isArray(s) && s.length >= 1 && s.length <= 6; }) ? ps.map(function (s) { return s.map(hlP); }) : null; }
  function hlEnv(e) { e = e || {}; var o = { wind: e.wind === -1 ? -1 : 1, str: clamp(Math.round(hlFin(e.str, 0)), 0, 2), sun: !!e.sun, beach: e.beach !== false }; if (e.wx) o.wx = hlStr(e.wx, 12); if (e.venue) o.venue = e.venue === 'gym' ? 'gym' : 'beach'; if (e.tod) o.tod = hlStr(e.tod, 10); return o; }
  // one rally, compact: set, score before the point, winner, contact events, set/match point, side switch, court sides at the start
  function hlRl(M, i) {
    var r = M.rallies[i], pv = i ? M.rallies[i - 1] : null, pre = r.score.slice(); pre[r.win]--;
    var o = { s: r.set, p: pre, w: r.win, e: JSON.parse(JSON.stringify(r.ev)), fl: !!(pv && pv.state && pv.state.flip) };
    if (r.sp >= 0) o.sp = r.sp; if (r.mp) o.mp = 1; if (r.sw) o.sw = 1; if (r.tto) o.tto = 1; if (r.text) o.t = String(r.text).slice(0, 300);
    return o;
  }
  function hlRlClean(q) {
    if (!q || !Array.isArray(q.e) || !q.e.length || !Array.isArray(q.p) || q.p.length !== 2) return null;
    var o = { s: clamp(Math.round(hlFin(q.s, 0)), 0, 4), p: q.p.map(function (v) { return clamp(Math.round(hlFin(v, 0)), 0, 99); }), w: q.w === 1 ? 1 : 0, e: q.e.filter(function (x) { return x && typeof x.a === 'string'; }), fl: !!q.fl };
    if (q.sp === 0 || q.sp === 1) o.sp = q.sp; if (q.mp) o.mp = 1; if (q.sw) o.sw = 1; if (q.tto) o.tto = 1; if (typeof q.t === 'string') o.t = q.t.slice(0, 300);
    return o.e.length ? o : null;
  }
  // where and when: shared by a highlight and a saved match
  function hlMeta(o, q) {
    o.era = HL_ERAN[q.era] ? q.era : 'youth'; o.lk = LOOK_N[q.lk] ? q.lk : o.era; o.sch = hlStr(q.sch, 40); o.y = Math.round(hlFin(q.y, CM_Y0)); o.wk = clamp(Math.round(hlFin(q.wk, 1)), 1, 52); o.age = Math.round(hlFin(q.age, 12));
    o.evn = hlStr(q.evn, 60); o.rd = hlStr(q.rd, 30); o.opp = hlStr(q.opp, 60); o.mate = hlStr(q.mate, 24); o.res = q.res === 'L' ? 'L' : 'W';
    o.sets = Array.isArray(q.sets) ? q.sets.slice(0, 5).map(function (s) { return [clamp(Math.round(hlFin(s && s[0], 0)), 0, 99), clamp(Math.round(hlFin(s && s[1], 0)), 0, 99)]; }) : [];
    o.ob = hlFin(q.ob, 0); o.mn = Math.round(hlFin(q.mn, 0)); o.cr = clamp(hlFin(q.cr, 0.5), 0, 1); o.env = hlEnv(q.env); o.ps = hlPs(q.ps);
    return o.ps ? o : null;
  }
  function hlClipClean(q) { if (!q || typeof q.id !== 'string') return null; var o = hlMeta({ id: q.id.slice(0, 40) }, q); if (!o) return null; o.r = hlRlClean(q.r); return o.r ? o : null; }
  function hlMatchClean(q) {
    if (!q || typeof q.id !== 'string' || !Array.isArray(q.rl)) return null;
    var o = hlMeta({ id: q.id.slice(0, 40) }, q); if (!o) return null;
    o.rl = q.rl.map(hlRlClean).filter(Boolean); if (!o.rl.length) return null;
    var L = q.line || {}; o.line = {}; ['k', 'dig', 'ace', 'blk', 'gd'].forEach(function (k) { o.line[k] = Math.max(0, Math.round(hlFin(L[k], 0))); });
    if (q.saved) o.saved = hlStr(q.saved, 10);
    return o;
  }
  function hlEraClean(r) {
    var o = { cats: {}, clips: {} }, src = r && r.clips && typeof r.clips === 'object' ? r.clips : {};
    HL_CATS.forEach(function (k) {
      var L = r && r.cats && Array.isArray(r.cats[k[0]]) ? r.cats[k[0]] : [];
      o.cats[k[0]] = L.filter(function (x) { return x && typeof x.id === 'string' && isFinite(+x.sc); }).slice(0, HL_N).map(function (x) {
        if (!o.clips[x.id]) { var cl = hlClipClean(src[x.id]); if (!cl) return null; o.clips[x.id] = cl; }
        return { id: x.id, sc: +x.sc, ob: hlFin(x.ob, 0), why: hlStr(x.why, 80) };
      }).filter(Boolean);
    });
    return o;
  }
  // old saves (and careers started before highlights) get empty reels
  function hlClean(raw) {
    var o = { v: 1, eras: {}, corner: [null, null, null], last: null };
    HL_ERAS.forEach(function (e) { o.eras[e] = hlEraClean(raw && raw.eras && raw.eras[e]); });
    var cr = raw && Array.isArray(raw.corner) ? raw.corner : [];
    for (var i = 0; i < 3; i++) o.corner[i] = hlMatchClean(cr[i]);
    o.last = hlMatchClean(raw && raw.last);
    return o;
  }
  function hlPart(part) { return HL_ERAN[part] ? HL.eras[part] : part === 'last' ? HL.last : HL.corner[+part.slice(1)]; }
  function hlPartSet(part, v) { if (HL_ERAN[part]) HL.eras[part] = hlEraClean(v); else if (part === 'last') HL.last = hlMatchClean(v); else HL.corner[+part.slice(1)] = hlMatchClean(v); }
  function hlLoad() {
    var raw = { eras: {}, corner: [] };
    HL_PARTS.forEach(function (part) {
      var v = null; try { var s = localStorage.getItem(hlLsKey(part)); if (s) v = JSON.parse(s); } catch (e) {}
      if (HL_ERAN[part]) raw.eras[part] = v; else if (part === 'last') raw.last = v; else raw.corner[+part.slice(1)] = v;
    });
    return hlClean(raw);
  }
  var HL = hlLoad(), HLDB = { db: null, wr: {}, n: {}, t: {} };
  // write one part: this device first, then (on claude.ai) its own db document, one write at a time per document
  function hlStore(part) {
    var v = hlPart(part);
    lsPut(hlLsKey(part), v ? JSON.stringify(v) : null);
    if (!HLDB.db) return;
    clearTimeout(HLDB.t[part]); HLDB.n[part] = (HLDB.n[part] || 0) + 1;
    HLDB.t[part] = setTimeout(function () {
      var body = { v: 1, d: hlPart(part) || null };
      HLDB.wr[part] = (HLDB.wr[part] || Promise.resolve()).then(function () { return HLDB.db.doc(HL_DOC[part]).set(body); })
        .catch(function () {}).then(function () { HLDB.n[part] = Math.max(0, HLDB.n[part] - 1); });
    }, 700);
  }
  function hlStoreAll() { HL_PARTS.forEach(hlStore); }
  function hlReset() { HL = hlClean(null); hlStoreAll(); }
  function hlDbStart(db) {
    HLDB.db = db;
    HL_PARTS.forEach(function (part) {
      db.doc(HL_DOC[part]).onSnapshot(function (snap) {
        if (HLDB.n[part] > 0 || snap.metadata.hasPendingWrites) return;
        if (snap.exists) { var d = snap.data(); hlPartSet(part, d && d.d); try { var v = hlPart(part); if (v) localStorage.setItem(hlLsKey(part), JSON.stringify(v)); else localStorage.removeItem(hlLsKey(part)); } catch (e) {} if (typeof tab !== 'undefined' && tab === 'cm' && C.cm && !cmBusy) renderCM(); }
        else if (hlPart(part)) hlStore(part);   // reels kept on this device before the account had any: send them up
      }, function () {});
    });
  }

  /* ---- what counts: Lily's own contacts, and "notable plays" ----
     A notable play by Lily (index ci on team 0) in a rally is any of:
       a kill (her attack ends the rally on the other side, including a dig they shank and can't run down; or a joust she wins outright),
       an ace or service winner off her serve, a stuff block (no cover dig after it),
       or a dig that is great, a pancake, or a controlled (OK or perfect) dig that is diving or on a hard-driven ball. */
  function hlPlays(ev, ci) {
    var out = [];
    ev.forEach(function (e, j) {
      var nx = ev[j + 1] || {}, nx2 = ev[j + 2] || {};
      if (e.a === 'serve' && e.s === 0 && e.i === ci && (nx.a === 'ace' || nx.a === 'shank')) out.push({ k: 'ace', v: nx.a === 'ace' ? 2.5 : 2, why: nx.a === 'ace' ? 'Ace' : 'Service winner', e: e });
      else if (e.a === 'attack' && e.s === 0 && e.i === ci && e.shot !== 'free' && ((nx.a === 'kill' && !nx.shankLost) || (nx.a === 'dig' && nx.lost && nx2.a === 'kill'))) out.push({ k: 'kill', v: 2 + (nx.tool ? 0.3 : 0), why: nx.tool ? 'Kill off the block' : 'Kill', e: e });
      else if (e.a === 'joust' && e.w === 0 && e.up < 0 && ((e.s === 0 && e.i === ci) || (e.s === 1 && e.bi === ci))) out.push({ k: 'kill', v: 2.5, why: 'Won the joust', e: e });
      else if (e.a === 'block' && e.s === 0 && e.i === ci && !e.cover) out.push({ k: 'stuff', v: 3, why: 'Stuff block', e: e });
      else if (e.a === 'dig' && e.s === 0 && e.i === ci && !e.shank && !e.touch && !e.free && (e.great || e.pancake || ((e.q || 0) >= 1 && (e.dive || e.hard)))) {
        var w = [e.pancake ? 'Pancake' : e.great ? 'Great' : '', e.dive && !e.pancake ? 'diving' : '', 'dig', e.hard ? 'on a hard-driven ball' : '', e.read ? '(read it early)' : ''].filter(Boolean).join(' ');
        out.push({ k: 'dig', v: hlDigV(e), why: w.charAt(0).toUpperCase() + w.slice(1), e: e });
      }
    });
    return out;
  }
  function hlDigV(e) { return (e.q || 0) + (e.hard ? 2 : 0) + (e.dive ? 1.5 : 0) + (e.great ? 2 : 0) + (e.pancake ? 2.5 : 0) + (e.read ? 0.5 : 0); }
  function hlContacts(ev) { return ev.filter(function (e) { return HL_CONTACT[e.a]; }).length; }
  function hlPress(r) { return (r.sp >= 0 ? 1 : 0) + (r.mp ? 1 : 0); }
  function hlAt(r) { return (r.sp === 1 ? 'facing ' : '') + (r.mp ? 'match point, ' : r.sp >= 0 ? 'set point, ' : '') + 'set ' + (r.set + 1) + ' at ' + (r.score[0] - (r.win === 0 ? 1 : 0)) + '-' + (r.score[1] - (r.win === 1 ? 1 : 0)); }
  function hlBest(pl) { return pl.reduce(function (b, p) { return !b || p.v > b.v ? p : b; }, null); }
  // every candidate in one match: { cat, ri, sc, why }. No randomness is used, so recording never changes a match or a career.
  function hlScan(M, ci) {
    var C2 = [], R = M.rallies, won = M.res === 'W', perMatch = null;
    R.forEach(function (r, ri) {
      var pl = hlPlays(r.ev, ci), mine = pl.length > 0, n = hlContacts(r.ev), P = hlPress(r), at = hlAt(r), b = hlBest(pl);
      pl.forEach(function (p) {
        if (p.k === 'dig') C2.push({ cat: 'dig', ri: ri, sc: p.v + (r.win === 0 ? 1 : 0) + P * 0.5, why: p.why });
        if (p.k === 'ace') C2.push({ cat: 'ace', ri: ri, sc: 10 + 2 * P + (p.v > 2 ? 1 : 0), why: p.why + ', ' + at });
        if (p.k === 'stuff') C2.push({ cat: 'stuff', ri: ri, sc: 10 + 2 * P, why: 'Stuff block, ' + at });
        if (p.k === 'kill' && typeof p.e.pw === 'number' && isFinite(p.e.pw)) C2.push({ cat: 'swing', ri: ri, sc: p.e.pw, why: 'Kill' });   // hardest swing: waits for a power number on attack events
      });
      if (r.win !== 0 || !mine) return;   // moments: her team wins the point and she made a notable play in it
      C2.push({ cat: 'rally', ri: ri, sc: n + P * 0.01, why: n + ' contacts, ' + b.why.toLowerCase() + ' from Lily' });
      if (r.sp === 1 && r.mp) C2.push({ cat: 'mpsave', ri: ri, sc: 10 + (won ? 3 : 0) + b.v * 0.1, why: 'Saved match point at ' + (r.score[0] - 1) + '-' + r.score[1] + ': ' + b.why.toLowerCase() + (won ? '. Won the match' : '') });
      var pv = b.v + n * 0.15 + P * 1.5;
      if (!perMatch || pv > perMatch.sc) perMatch = { cat: 'potm', ri: ri, sc: pv, why: b.why + ', ' + at };
    });
    if (perMatch) C2.push(perMatch);
    // comeback sets: trailing by 4+ (3+ in a set to 15) and won the set; clip = her last notable winning point after the low point
    var bySet = {};
    R.forEach(function (r, ri) { (bySet[r.set] = bySet[r.set] || []).push(ri); });
    Object.keys(bySet).forEach(function (s) {
      var L = bySet[s], last = R[L[L.length - 1]]; if (last.win !== 0 || last.score[0] <= last.score[1]) return;
      var deep = 0, lowAt = -1; L.forEach(function (ri) { var d = R[ri].score[1] - R[ri].score[0]; if (d > deep) { deep = d; lowAt = ri; } });
      var to = Math.max(last.score[0], last.score[1]), need = to <= 17 ? 3 : 4; if (deep < need) return;
      var pick = -1; L.forEach(function (ri) { if (ri > lowAt && R[ri].win === 0 && hlPlays(R[ri].ev, ci).length) pick = ri; });
      if (pick < 0) return;
      var b2 = hlBest(hlPlays(R[pick].ev, ci));
      C2.push({ cat: 'comeback', ri: pick, sc: deep + (pick === L[L.length - 1] ? 0.5 : 0), why: 'Came back from ' + deep + ' down to win set ' + (+s + 1) + ' ' + last.score[0] + '-' + last.score[1] + '. ' + b2.why });
    });
    return C2;
  }
  // context of the match being recorded, read from the career before the result moves the event on
  function hlCtx(M, base) {
    var c = C.cm, E = c && c.ev; if (!c) return null;
    var nm = function (p) { return (p && p.name ? String(p.name) : '').split(' ')[0]; };
    return { era: c.stage === 'college' || c.stage === 'pro' ? c.stage : 'youth', lk: cmLookStage(c), sch: (cmSchoolOf(c) || {}).n || '', y: c.year, wk: c.week, age: c.age,
      evn: E ? E.name : '', rd: E && E.kind !== 'dual' ? evRd(E) : '', opp: M.them.map(nm).join(' / '), mate: nm(M.us[1]), res: M.res, sets: M.sets.map(function (s) { return s.slice(); }),
      ob: Math.round(hlFin(base, 0) * 10) / 10, mn: (c.rec.w || 0) + (c.rec.l || 0) + 1, cr: E ? clamp((CM_CROWD[E.tier] != null ? CM_CROWD[E.tier] : 0.5) - (evRd(E) === 'Final' ? 0.15 : evRd(E) === 'Semifinal' ? 0.07 : 0), 0, 1) : 0.5, env: M.env, ps: [M.us, M.them] };
  }
  function hlIns(era, cat, entry, clip) {
    var L = HL.eras[era].cats[cat], better = function (a, b) { return a.sc > b.sc || (a.sc === b.sc && a.ob > b.ob); };
    if (L.some(function (x) { return x.id === entry.id; })) return false;
    var at = L.length; while (at > 0 && better(entry, L[at - 1])) at--;
    if (at >= HL_N) return false;
    L.splice(at, 0, entry); if (L.length > HL_N) L.length = HL_N;
    HL.eras[era].clips[entry.id] = HL.eras[era].clips[entry.id] || clip;
    return true;
  }
  function hlPrune(era) { var E = HL.eras[era], keep = {}; HL_CATS.forEach(function (k) { E.cats[k[0]].forEach(function (x) { keep[x.id] = 1; }); }); Object.keys(E.clips).forEach(function (id) { if (!keep[id]) delete E.clips[id]; }); }
  function hlMatchPack(M, ctx) {
    var o = hlMeta({ id: 'm' + ctx.mn }, ctx); if (!o) return null;
    o.rl = M.rallies.map(function (r, i) { return hlRl(M, i); });
    var st = (M.us[0] && M.us[0].st) || {}; o.line = { k: st.k || 0, dig: st.dig || 0, ace: st.ace || 0, blk: st.blk || 0, gd: st.gd || 0 };
    return o;
  }
  // after each of Lily's matches (watched or simulated): keep the era's top 5 per category, and keep the match on hand
  function hlAfterMatch(M, base) {
    try {
      if (!M || !M.rallies || !M.rallies.length || !M.us || !M.us[0] || M.us[0].name !== 'Lily') return;
      var ctx = hlCtx(M, base); if (!ctx) return;
      var era = ctx.era, hit = false, mid = 'm' + ctx.mn;
      hlScan(M, 0).forEach(function (cd) {
        var id = mid + 'r' + cd.ri, clip = HL.eras[era].clips[id] || hlMeta({ id: id }, ctx);
        if (!clip) return; if (!clip.r) clip.r = hlRl(M, cd.ri);
        if (hlIns(era, cd.cat, { id: id, sc: Math.round(cd.sc * 1000) / 1000, ob: ctx.ob, why: hlStr(cd.why, 80) }, clip)) hit = true;
      });
      if (hit) { hlPrune(era); hlStore(era); }
      HL.last = hlMatchPack(M, ctx); hlStore('last');
    } catch (e) {}
  }
  function hlNewMatch() { if (HL.last) { HL.last = null; hlStore('last'); } }   // the last match stays on hand until the next one starts

  /* ---- Coach's Corner: up to 3 whole matches, plus the last match until the next one starts ---- */
  // save a match into a free slot, or into the given slot (replacing it). Returns the slot, or 'full' / 'dup' / 'none'.
  function hlCornerSave(m, slot) {
    if (!m) return 'none';
    for (var j = 0; j < 3; j++) if (HL.corner[j] && HL.corner[j].id === m.id && j !== slot) return 'dup';
    var i = slot != null ? slot : HL.corner.indexOf(null); if (i < 0) return 'full';
    var cp = hlMatchClean(JSON.parse(JSON.stringify(m))); if (!cp) return 'none';
    HL.corner[i] = cp; hlStore('c' + i); return i;
  }
  function hlCornerDrop(i) { if (HL.corner[i]) { HL.corner[i] = null; hlStore('c' + i); } }
  function hlInCorner(m) { if (!m) return -1; for (var j = 0; j < 3; j++) if (HL.corner[j] && HL.corner[j].id === m.id) return j; return -1; }

  /* ---- replay a stored rally (or a whole stored match) in the match playback, wrapped in the stage look it was played in ----
     The only new entry point: it feeds the saved events and players to the same playback replayRally uses. Nothing is simulated. */
  var HLR = null;
  function hlPlayer(p) { return Object.assign({}, p, { look: Object.assign({}, p.look) }); }
  function hlRallyOf(q) { var post = q.p.slice(); post[q.w]++; return { set: q.s, score: post, ev: JSON.parse(JSON.stringify(q.e)), text: q.t || '', win: q.w, sp: q.sp != null ? q.sp : -1, mp: !!q.mp, sw: !!q.sw, tto: !!q.tto, to: -1, toShown: true }; }
  function hlWhen(o) { return cmMon(o.wk) + ' ' + o.y; }
  function hlEvTxt(o) { return o.evn + (o.rd && o.rd !== 'Match' ? ' · ' + o.rd : ''); }
  function hlPlay(src, opts) {
    if (!src || !src.ps || (play && !play.done && !play.replay) || cmBusy && !HLR) return;
    var one = !!opts.clip, rl = one ? [src.r] : src.rl; if (!rl || !rl.length) return;
    if (HLR) hlStop(true);
    HLR = { src: src, opts: opts, back: opts.back || null };
    var us = src.ps[0].map(hlPlayer), them = src.ps[1].map(hlPlayer), rallies = rl.map(hlRallyOf), A = $('arena');
    cmBusy = true; renderCM();
    $('cmArenaSlot').appendChild(A);
    CROWD_NOW = src.cr; sceneInit(us, them, us.length); arena.cm = true;
    arena.env = src.env; BGV = { venue: src.env.venue || 'beach', tod: src.env.tod || null }; $('envTxt').textContent = envText(src.env);
    $('usName').textContent = 'Lily + ' + src.mate; $('themName').textContent = src.opp;
    try { boardFaces({ us: us, them: them }); } catch (e) {}
    current = { date: today(), fmt: us.length, ev: src.evn, opp: src.opp, usLabel: 'Lily + ' + src.mate, cm: false, plan: {}, auto: false, hlView: true };
    loopId++; lastTs = 0; paused = false;
    ambStop(); ambStart(src.env.beach, src.env.str);
    var M = { rallies: rallies, us: us, them: them, env: src.env, sets: src.sets.length ? src.sets : [rallies[rallies.length - 1].score], res: src.res, line: {} };
    var first = rallies[0], pre = rl[0].p;
    play = { M: M, ri: 0, segs: null, si: 0, t: 0, seg: null, from: null, to: null, wait: 400, done: false, lastSet: one ? first.set : -1, replay: { hl: true, M: M, speed: speed } };
    arena.flip = !!rl[0].fl; arena.ball = null; arena.msg = ''; arena.cheerAll = false;
    $('score').textContent = one ? pre[0] + ' - ' + pre[1] : '0 - 0';
    var done = src.sets.filter(function (s, i) { return i < first.set; }).map(function (s) { return s[0] + '-' + s[1]; });
    $('setsTxt').textContent = 'Set ' + (first.set + 1) + (one && done.length ? ' · ' + done.join(', ') : '');
    $('feed').innerHTML = ''; $('feed2').innerHTML = ''; $('xpBar').hidden = true; $('result').hidden = true; $('live').hidden = true; $('coachStatus').textContent = '';
    ['toBtn'].forEach(function (id) { var b = $(id); if (b) { b.dataset.hlHid = b.hidden ? '1' : ''; b.hidden = true; } });
    addFeed('<div class="setline">' + esc(one ? (opts.title || 'Highlight') + ': ' + (opts.why || '') : 'Coach\'s Corner: ' + hlEvTxt(src) + ' vs ' + src.opp) + '</div>');
    hlBar(); A.hidden = false;
    setSpeed(one ? 0.5 : 1); $('pauseBtn').textContent = 'Pause'; $('pauseBtn').setAttribute('aria-pressed', 'false');
    sayPlay(one ? 'Archive: ' + (opts.title || 'highlight') + ' at ½ speed' : 'Coach\'s Corner: ' + hlEvTxt(src)); sayCall('');
    var bk = $('hlBack'); if (bk) bk.focus({ preventScroll: true });
    A.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    var myId = loopId; requestAnimationFrame(function (ts) { tick(ts, myId); });
  }
  // the archive frame: two bars in the stage look the clip was played in (the court itself keeps the game look)
  function hlBar() {
    var A = $('arena'), R = HLR; if (!A || !R) return; var src = R.src, one = !!R.opts.clip, old = $('hlTop'); if (old) old.remove(); old = $('hlBot'); if (old) old.remove();
    var S = src.lk === 'college' ? lookSchool({ n: src.sch }) : null, sty = S ? ' style="--sc-p:' + S.p + ';--sc-s:' + S.s + ';--sc-hi:' + S.hi + '"' : '';
    var top = document.createElement('div'); top.id = 'hlTop'; top.className = 'hlWrap'; top.setAttribute('data-look', src.lk); if (S) top.setAttribute('style', sty.slice(8, -1));
    var sc = one ? 'Set ' + (src.r.s + 1) + ' · ' + src.r.p[0] + '-' + src.r.p[1] : (src.res === 'W' ? 'Won ' : 'Lost ') + src.sets.map(function (s) { return s[0] + '-' + s[1]; }).join(', ');
    top.innerHTML = '<div class="lkS hlBar"><span class="hlTag">' + (one ? 'ARCHIVE' : 'COACH\'S CORNER') + '</span><span class="hlEra">' + esc(HL_ERAN[src.era] + (src.lk === 'college' && src.sch ? ' · ' + src.sch : '')) + '</span>' +
      '<span class="hlT"><b>' + esc(one ? R.opts.title || 'Highlight' : hlEvTxt(src)) + '</b>' + (one && R.opts.why ? ' · ' + esc(R.opts.why) : '') + '</span>' +
      '<span class="hlM">' + esc(hlWhen(src)) + ' · ' + esc(one ? hlEvTxt(src) + ' · ' : '') + 'vs ' + esc(src.opp) + ' · ' + esc(sc) + '</span></div>';
    var bot = document.createElement('div'); bot.id = 'hlBot'; bot.className = 'hlWrap'; bot.setAttribute('data-look', src.lk); if (S) bot.setAttribute('style', sty.slice(8, -1));
    bot.innerHTML = '<div class="lkS hlBar hlBtns">' + (R.over ? '<button type="button" class="btn" data-hl="again">' + (one ? 'Watch again' : 'Watch from the start') + '</button>' : '') + '<button type="button" class="btn ghost" id="hlBack" data-hl="close">Back to Career</button></div>';
    A.insertBefore(top, A.firstChild); A.appendChild(bot);
    if (ST.on) requestAnimationFrame(stFit);
  }
  function hlLog(r, i, M) { if (r.text) addFeed('<div class="' + (r.win === 0 ? 'us' : 'them') + ' hl">' + r.score[0] + '-' + r.score[1] + ' · ' + esc(r.text) + '</div>'); addFeed2(pbpHtml(r, i, M)); }
  function hlDone() {
    var M = play.M, last = M.rallies[M.rallies.length - 1];
    play.done = true; arena.ball = null; arena.msg = ''; ambStop();
    $('score').textContent = last.score[0] + ' - ' + last.score[1]; sayPlay('Replay over.');
    if (HLR) { setSpeed(play.replay.speed); HLR.over = true; hlBar(); var b = $('arena').querySelector('[data-hl="again"]'); if (b) b.focus({ preventScroll: true }); }
  }
  function hlStop(keep) {
    if (!HLR) return; var back = HLR.back; HLR = null;
    loopId++; ambStop(); play = null; current = null; arena.ball = null;
    ['hlTop', 'hlBot'].forEach(function (id) { var el = $(id); if (el) el.remove(); });
    ['toBtn'].forEach(function (id) { var b = $(id); if (b) { b.hidden = b.dataset.hlHid === '1'; delete b.dataset.hlHid; } });
    if (keep) return;
    $('arena').hidden = true; cmBusy = false; renderCM();
    var f = back && $(back); if (!f) return;
    var go = function () { f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); };
    // Stadium's full screen makes the rest of the page unfocusable until it ends
    var pr = null; try { if (document.fullscreenElement && document.exitFullscreen) pr = document.exitFullscreen(); } catch (e) {}
    if (pr && pr.then) pr.then(go, go); else go();
  }

  /* ---- Career > Highlights and Coach's Corner ---- */
  var HLUI = { tab: null, open: {}, ask: null, arm: -1, msg: '' };
  function hlCatsShown() { return HL_CATS.filter(function (k) { return k[0] !== 'swing' || HL_ERAS.some(function (e) { return HL.eras[e].cats.swing.length; }); }); }
  function hlCount(era) { return Object.keys(HL.eras[era].clips).length; }
  // career bests come from the three eras' top 5, never stored on their own
  function hlBestOf(cat) {
    var all = []; HL_ERAS.forEach(function (e) { HL.eras[e].cats[cat].forEach(function (x) { all.push({ x: x, era: e }); }); });
    return all.sort(function (a, b) { return b.x.sc - a.x.sc || b.x.ob - a.x.ob; }).slice(0, HL_N);
  }
  function hlRowHtml(cat, x, era, rank, best) {
    var cl = HL.eras[era].clips[x.id]; if (!cl) return '';
    var id = 'hlp-' + era + '-' + cat + '-' + rank;
    return '<div class="hlRow' + (rank ? ' sub' : '') + '"><span class="hlRk num">' + (rank + 1) + '</span><span class="hlW"><b>' + esc(x.why) + '</b><small>' + esc(hlWhen(cl)) + ' · ' + esc(hlEvTxt(cl)) + ' · vs ' + esc(cl.opp) + (best ? ' · ' + HL_ERAN[era] : '') + '</small></span>' +
      '<button type="button" class="btn ghost hlGo" id="' + id + '" data-hl="play" data-era="' + era + '" data-cat="' + cat + '" data-i="' + x.id + '" aria-label="Replay: ' + esc(x.why) + ', ' + esc(hlWhen(cl)) + '">' + '&#9654; Replay</button></div>';
  }
  function hlEraHtml(era) {
    var best = era === 'best', rows = hlCatsShown().map(function (k) {
      var L = best ? hlBestOf(k[0]) : HL.eras[era].cats[k[0]].map(function (x) { return { x: x, era: era }; });
      var key = era + ':' + k[0], open = !!HLUI.open[key];
      var head = '<div class="hlCatH"><span class="hlCn tt" tabindex="0"' + tipA(k[1], k[3]) + '>' + esc(k[1]) + '</span>' + (L.length > 1 ? '<button type="button" class="hlMore" data-hl="more" data-k="' + key + '" aria-expanded="' + open + '">Top ' + L.length + ' ' + (open ? '&#9652;' : '&#9662;') + '</button>' : '') + '</div>';
      if (!L.length) return '<div class="hlCat empty">' + head + '<span class="hlNone">None yet</span></div>';
      return '<div class="hlCat">' + head + L.map(function (y, i) { return i && !open ? '' : hlRowHtml(k[0], y.x, y.era, i, best); }).join('') + '</div>';
    }).join('');
    return '<div class="hlCats">' + rows + '</div>';
  }
  function hlMatchRow(m, label, slot) {
    var sets = m.sets.map(function (s) { return s[0] + '-' + s[1]; }).join(', '), L = m.line;
    var btns = '<button type="button" class="btn ghost hlGo" id="hlw-' + slot + '" data-hl="watch" data-s="' + slot + '">' + '&#9654; Watch</button>';
    if (slot === 'last') { var inC = hlInCorner(m); btns += inC >= 0 ? '<span class="hlSaved">In slot ' + (inC + 1) + '</span>' : '<button type="button" class="btn hlGo" data-hl="save" data-from="last">Save to Coach\'s Corner</button>'; }
    else btns += '<button type="button" class="btn ghost hlGo" data-hl="drop" data-s="' + slot + '">' + (HLUI.arm === slot ? 'Tap again to remove' : 'Remove') + '</button>';
    return '<div class="ccRow"><span class="ccL px">' + esc(label) + '</span><span class="hlW"><b class="' + (m.res === 'W' ? 'good' : 'bad') + '">' + (m.res === 'W' ? 'Won' : 'Lost') + ' ' + esc(sets) + '</b> vs ' + esc(m.opp) + '<small>' + esc(hlWhen(m)) + ' · ' + esc(hlEvTxt(m)) + ' · ' + HL_ERAN[m.era] + ' · Lily ' + [[L.k, 'kill'], [L.dig, 'dig'], [L.ace, 'ace'], [L.blk, 'block']].map(function (q) { return q[0] + ' ' + q[1] + (q[0] === 1 ? '' : 's'); }).join(', ') + '</small></span><span class="ccB">' + btns + '</span></div>';
  }
  function hlAskHtml(from) {
    return '<div class="ccAsk" role="group" aria-label="Replace which match?"><span>Coach\'s Corner is full. Replace which match?</span>' + HL.corner.map(function (m, i) { return '<button type="button" class="btn ghost" data-hl="replace" data-s="' + i + '" data-from="' + from + '">Slot ' + (i + 1) + ': ' + esc(m ? hlWhen(m) + ' vs ' + m.opp : 'empty') + '</button>'; }).join('') + '<button type="button" class="btn ghost" data-hl="cancel">Cancel</button></div>';
  }
  function hlCareerHtml() {
    var c = C.cm, cur = c && (c.stage === 'college' || c.stage === 'pro') ? c.stage : 'youth', tab = HLUI.tab || cur;
    var tabs = HL_ERAS.concat(['best']).map(function (e) {
      var n = e === 'best' ? 0 : hlCount(e), off = e !== 'best' && !n && HL_ERAS.indexOf(e) > HL_ERAS.indexOf(cur);
      return '<button type="button" role="tab" class="hlTab" data-hl="tab" data-v="' + e + '" aria-selected="' + (tab === e) + '"' + (off ? ' disabled' : '') + '>' + (e === 'best' ? 'Career best' : HL_ERAN[e]) + (n ? ' <small class="num">' + n + '</small>' : '') + '</button>';
    }).join('');
    var lk = tab === 'best' ? '' : tab, S = lk === 'college' ? lookSchool(cmSchoolOf(c)) : null;
    if (lk === 'college') { var any = HL.eras.college.clips[Object.keys(HL.eras.college.clips)[0]]; if (any && any.sch) S = lookSchool({ n: any.sch }); }
    var body = hlEraHtml(tab), wrap = lk ? '<div class="hlWrap hlEraBox" data-look="' + lk + '"' + (S ? ' style="--sc-p:' + S.p + ';--sc-s:' + S.s + ';--sc-hi:' + S.hi + '"' : '') + '><div class="lkS hlIn">' + body + '</div></div>' : '<div class="hlIn">' + body + '</div>';
    var slots = HL.corner.map(function (m, i) { return m ? hlMatchRow(m, 'Slot ' + (i + 1), i) : '<div class="ccRow empty"><span class="ccL px">Slot ' + (i + 1) + '</span><span class="hlNone">Empty</span></div>'; }).join('');
    var last = HL.last ? hlMatchRow(HL.last, 'Last match', 'last') + (HLUI.ask === 'last' ? hlAskHtml('last') : '') : '';
    return '<section class="panel hlP" id="hlPanel"><div class="ptitle px">' + icon('ball', 12) + ' HIGHLIGHTS' + infoChip('Highlights', 'Lily\'s best plays, saved as real rallies after every match she plays (watched or simulated): the top ' + HL_N + ' in each category for each stage of her career. Replays play in the look of the stage they happened in. See [[hlnotable|notable play]].') + '</div>' +
      '<div class="hlTabs" role="tablist" aria-label="Career stage">' + tabs + '</div>' + wrap + '</section>' +
      '<section class="panel ccP" id="ccPanel"><div class="ptitle px">' + icon('star', 12) + ' COACH\'S CORNER' + infoChip('Coach\'s Corner', 'Keep up to 3 whole matches to watch again. Save one from the result screen, or save the last match from here until her next match starts.') + '</div>' + slots + last + (HLUI.msg ? '<div class="mini" role="status">' + esc(HLUI.msg) + '</div>' : '') + '</section>';
  }
  function hlClipFind(era, id) { return HL.eras[era] && HL.eras[era].clips[id]; }
  function hlClick(e) {
    var b = e.target.closest('[data-hl]'); if (!b) return; var a = b.dataset.hl;
    if (a === 'close') { sfx('blip', 0.8); hlStop(false); return; }
    if (a === 'again') { if (HLR) { var R0 = HLR; hlPlay(R0.src, R0.opts); } return; }
    if (a === 'rsave' || a === 'rreplace' || a === 'rcancel') { hlResultSave(a, b); return; }
    if (!C.cm) return;
    HLUI.msg = '';
    if (a === 'tab') { sfx('blip', 0.8); HLUI.tab = b.dataset.v; }
    else if (a === 'more') HLUI.open[b.dataset.k] = !HLUI.open[b.dataset.k];
    else if (a === 'play') {
      var cl = hlClipFind(b.dataset.era, b.dataset.i), cat = HL_CATS.filter(function (k) { return k[0] === b.dataset.cat; })[0], x = cl && HL.eras[b.dataset.era].cats[b.dataset.cat].filter(function (q) { return q.id === b.dataset.i; })[0];
      if (cl) hlPlay(cl, { clip: true, title: cat ? cat[1] : 'Highlight', why: x ? x.why : '', back: b.id });
      return;
    }
    else if (a === 'watch') { var m = b.dataset.s === 'last' ? HL.last : HL.corner[+b.dataset.s]; if (m) hlPlay(m, { back: b.id }); return; }
    else if (a === 'save') { var r = hlCornerSave(HL.last); if (r === 'full') HLUI.ask = 'last'; else if (typeof r === 'number') { HLUI.ask = null; HLUI.msg = 'Saved to slot ' + (r + 1) + '.'; } }
    else if (a === 'replace') { var r2 = hlCornerSave(HL.last, +b.dataset.s); HLUI.ask = null; if (typeof r2 === 'number') HLUI.msg = 'Saved to slot ' + (r2 + 1) + '.'; }
    else if (a === 'cancel') HLUI.ask = null;
    else if (a === 'drop') { var s = +b.dataset.s; if (HLUI.arm !== s) { HLUI.arm = s; renderCM(); hlFocus('[data-hl="drop"][data-s="' + s + '"]'); return; } HLUI.arm = -1; hlCornerDrop(s); }
    if (a !== 'drop') HLUI.arm = -1;
    renderCM(); if (a === 'tab') paneIn(document.querySelector('#hlPanel .hlIn')); hlFocus(a === 'tab' ? '[data-hl="tab"][data-v="' + b.dataset.v + '"]' : a === 'more' ? '[data-hl="more"][data-k="' + b.dataset.k + '"]' : a === 'save' && HLUI.ask ? '[data-hl="replace"]' : '#ccPanel');
  }
  function hlFocus(sel) { var el = document.querySelector('#cmScreen ' + sel) || (sel.charAt(0) === '#' && $(sel.slice(1))); if (el) { if (!el.hasAttribute('tabindex') && !/BUTTON|A|INPUT/.test(el.tagName)) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } }
  document.addEventListener('click', hlClick);

  /* ---- result screen: Save to Coach's Corner ---- */
  function hlResultHtml() { return current && current.cm && current.hl && !current.hlView ? '<div class="ccSave" id="hlSaveBox">' + hlResultInner() + '</div>' : ''; }
  function hlResultInner() {
    var R = current && current.hl; if (!R) return '';
    if (R.slot != null) return '<span class="hlSaved" role="status">Saved to Coach\'s Corner, slot ' + (R.slot + 1) + '.</span>';
    if (R.ask) return '<div class="ccAsk" role="group" aria-label="Replace which match?"><span>Coach\'s Corner is full. Replace which match?</span>' + HL.corner.map(function (m, i) { return '<button type="button" class="btn ghost" data-hl="rreplace" data-s="' + i + '">Slot ' + (i + 1) + ': ' + esc(m ? hlWhen(m) + ' vs ' + m.opp : 'empty') + '</button>'; }).join('') + '<button type="button" class="btn ghost" data-hl="rcancel">Cancel</button></div>';
    return '<button type="button" class="btn" data-hl="rsave"' + tipA('Coach\'s Corner', 'Keep this whole match to watch again from Career. Up to 3 matches.') + '>Save to Coach\'s Corner</button>';
  }
  function hlResultSave(a, b) {
    var R = current && current.hl, M = play && play.M; if (!R || !M || !C.cm) return;
    if (a === 'rcancel') R.ask = false;
    else { var m = hlMatchPack(M, hlCtx(M, R.base)), r = hlCornerSave(m, a === 'rreplace' ? +b.dataset.s : null); if (r === 'full') R.ask = true; else if (typeof r === 'number') { R.slot = r; R.ask = false; } else if (r === 'dup') { R.slot = hlInCorner(m); R.ask = false; } }
    var box = $('hlSaveBox'); if (box) { box.innerHTML = hlResultInner(); var f = box.querySelector('button') || box.querySelector('.hlSaved'); if (f) { if (!/BUTTON/.test(f.tagName)) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); } }
  }


