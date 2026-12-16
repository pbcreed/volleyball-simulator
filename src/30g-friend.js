  /* ---------- Lily's friend on tour (docs/rivals.md, 8B; Round 2, Stage 5) ----------
     One player on another team whom Lily trains with some weeks, trades scouting with, and still has to play.
     Who she is lives on her world player. The career keeps only the friendship:
       c.fr = { id (world player), y0 (year it began), tw (weeks trained together), sc (scouting notes traded),
                w, l (Lily's matches against her since), ap (year they were last at the same level), off (year it ended), why }
     It starts from the record, never by lot (frMaybe): a player Lily has met at least FR.meet times, playing at her level,
     whose personality does not clash with hers (a click comes first). Not her partner, not a rival, not a former partner
     after a hard split. One friend at a time; a friend is never earned as a rival (frId, read by rvEarnMaybe).
     What she is worth:
       - a session together every FR.every-th training week while both play at the same level and Lily is fit (frOn): one
         skill Lily would have trained alone that week counts as trained with someone (PT_SH.on in place of PT_SH.solo,
         the partner rule's own numbers, src/30a). Nothing is added to her hours.
       - in that week she passes on one scouting note about one of Lily's rivals (frScout): notes sharpen reads in a key
         rally and change no result (src/30b).
       - nothing in a match: across the net she is an opponent like any other. Her record against Lily is kept.
     It ends when she stops playing, becomes Lily's partner, or after FR.apart years at different levels.
     These rules draw no dice and use only plain JavaScript, the world and the helpers in FR_NEEDS: tests/friend.js runs
     them in Node. */
  var FR_NEEDS = ['cmLvl', 'cmAbsW', 'cmNews', 'wdById', 'wdLvl', 'psOf', 'ptFitK', 'ptEx', 'ptShareSk', 'PT_SH', 'vsOf', 'rvOf', 'rvNow', 'rvMate', 'CM_NOTES', 'cmNotesTrim'];
  var FR = { meet: 2, every: 3, apart: 2 };
  // the friendship that is on now, or null
  function frNow(c) { var r = c && c.fr; return r && !r.off && r.id && c.world && wdById(c.world, r.id) ? r : null; }
  function frId(c) { var r = frNow(c); return r ? r.id : 0; }
  function frP(c) { var r = frNow(c); return r ? wdById(c.world, r.id) : null; }
  // is she in this team ("id-id")?
  function frIn(c, tid) { var id = frId(c); return !!id && String(tid || '').split('-').indexOf(String(id)) >= 0; }
  // both playing at the same level now
  function frTogether(c) { var p = frP(c); return !!p && p.st !== 'x' && wdLvl(p, c.world.y) === cmLvl(c); }
  // could this player become her friend? Returns { id, fit, n (meetings) } or null
  function frCan(c, id) {
    var W = c.world, p = wdById(W, id), v = vsOf(c, id); if (!p || !v) return null;
    var r = rvOf(c, id), n = v.w + v.l, fit = ptFitK(c, psOf(W, p).k);
    if (p.st === 'x' || p.m === 'L' || (c.partner && c.partner.wid === id) || (r && !r.off) || (ptEx(c, id) || {}).end === 'hard') return null;
    if (n < FR.meet || fit < 0 || wdLvl(p, W.y) !== cmLvl(c)) return null;
    return { id: id, fit: fit, n: n };
  }
  // after a match against team tid: a friendship may start. Returns it, or null. The caller tells the player.
  function frMaybe(c, tid) {
    var W = c && c.world; if (!W || c.retired || frNow(c)) return null;
    var C2 = String(tid || '').split('-').map(Number).filter(function (id) { return id > 0; }).map(function (id) { return frCan(c, id); }).filter(Boolean);
    if (!C2.length) return null;
    C2.sort(function (a, b) { return (b.fit - a.fit) || (b.n - a.n) || (a.id - b.id); });
    var p = wdById(W, C2[0].id); p.k = 1;
    if (c.fr && c.fr.id) c.frx = (c.frx || 0) + 1;
    c.fr = { id: p.i, y0: c.year, tw: 0, sc: 0, w: 0, l: 0, ap: c.year };
    return c.fr;
  }
  // a match against her team is over
  function frMeet(c, tid, win) { var r = frNow(c); if (!r || !frIn(c, tid)) return false; r[win ? 'w' : 'l']++; return true; }
  // is this a week they train together? Every FR.every-th week, both at the same level, Lily fit
  function frOn(c) { var r = frNow(c); return !!r && !c.inj && !c.retired && (cmAbsW(c) + r.id) % FR.every === 0 && frTogether(c); }
  // the skill they work on: the together-skill with the most hours this week that Lily isn't already training with her partner
  function frSkill(c) {
    if (!frOn(c)) return null;
    var t = c.tr || {}, K = ptShareSk(c), L = PT_SH.sk.filter(function (k) { return (t[k] || 0) > 0 && !K[k]; });
    L.sort(function (a, b) { return (t[b] || 0) - (t[a] || 0) || PT_SH.sk.indexOf(a) - PT_SH.sk.indexOf(b); });
    return L[0] || null;
  }
  // the week's training multipliers by skill, given the partner's (P, from ptShareX): the friend's skill counts as trained together
  function frShareX(c, P) { var k = frSkill(c); if (!k) return P; var o = {}, q; for (q in P) if (Object.prototype.hasOwnProperty.call(P, q)) o[q] = P[q]; o[k] = PT_SH.on; return o; }
  // one scouting note from her, on the rival Lily knows least. Returns { id, k } or null. Notes: c.notes[id] = [shots, calls, serves, year]
  function frScout(c) {
    var W = c.world, ids = [];
    rvNow(c).forEach(function (r) { if (!r.k) return; [r.pa, rvMate(c, r)].forEach(function (id) { var p = id ? wdById(W, id) : null; if (p && p.st !== 'x' && id !== frId(c) && ids.indexOf(id) < 0) ids.push(id); }); });
    if (!ids.length) return null;
    c.notes = c.notes || {};
    var cur = function (id) { var n = c.notes[id], f = n ? Math.pow(CM_NOTES.fade, Math.max(0, (c.year || 0) - (n[3] || 0))) : 0; return n ? [n[0] * f, n[1] * f, n[2] * f] : [0, 0, 0]; };
    var sum = function (id) { var n = cur(id); return n[0] + n[1] + n[2]; };
    ids.sort(function (a, b) { return (sum(a) - sum(b)) || (a - b); });
    var id = ids[0], n = cur(id), k = 0; if (n[1] < n[k]) k = 1; if (n[2] < n[k]) k = 2;
    if (n[k] >= CM_NOTES.cap) return null;   // she knows all of them as well as notes go
    n[k] = Math.min(CM_NOTES.cap, n[k] + 1);
    c.notes[id] = [Math.round(n[0] * 10) / 10, Math.round(n[1] * 10) / 10, Math.round(n[2] * 10) / 10, c.year || 0];
    cmNotesTrim(c);
    return { id: id, k: ['s', 'c', 'z'][k] };
  }
  // a training week is over: if it was one together, count it and trade a note. Returns { k: the skill or null, note } or null
  function frShare(c) {
    if (!frOn(c)) return null;
    var r = frNow(c), k = frSkill(c), note = frScout(c);
    r.tw++; if (note) r.sc++;
    return { k: k, note: note };
  }
  // every week: where the friendship stands. It ends when she stops playing, becomes Lily's partner, or after FR.apart years apart
  function frWeek(c) {
    var r = c && c.fr; if (!r || r.off || !c.world || c.retired) return;
    var p = wdById(c.world, r.id);
    if (!p || p.st === 'x') { r.off = c.year; r.why = 'x'; if (p) cmNews(p.n + ', Lily\'s friend, has stopped playing. They trained together ' + r.tw + ' week' + (r.tw === 1 ? '' : 's') + '.'); return; }
    if (p.m === 'L' || (c.partner && c.partner.wid === r.id)) { r.off = c.year; r.why = 'pt'; return; }   // friends who became partners
    if (frTogether(c)) { r.ap = c.year; return; }
    if (c.year - (r.ap == null ? r.y0 : r.ap) >= FR.apart) { r.off = c.year; r.why = 'ap'; cmNews('Lily and ' + p.n + ' have drifted apart: ' + FR.apart + ' years at different levels.'); }
  }
  // the friend as one object for the screens, or null: { r, p, n, first, k (type key), fit, mate (her partner's name), together, on, skill }
  function frView(c) {
    var r = frNow(c), p = frP(c); if (!r) return null;
    var m = typeof p.m === 'number' && p.m ? wdById(c.world, p.m) : null;
    return { r: r, p: p, n: p.n, first: String(p.n || '').split(' ')[0], k: psOf(c.world, p).k, fit: ptFitK(c, psOf(c.world, p).k), mate: m ? m.n : '', together: frTogether(c), on: frOn(c), skill: frSkill(c) };
  }
  // weeks until they next train together (0: this week), or -1 while they are at different levels
  function frNext(c) { var r = frNow(c); if (!r || !frTogether(c)) return -1; return (FR.every - (cmAbsW(c) + r.id) % FR.every) % FR.every; }
