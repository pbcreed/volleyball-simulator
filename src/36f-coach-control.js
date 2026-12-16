  /* ---------- Coach Mode, overhaul Stage 6: the coach's control (docs/coach-mode.md, "Stage 6 as built") ----------
     Rules only; the screens are src/36g. Four things the coach decides, none of them with dice:
       entries    a pair is entered in an event, sits it out, or is left to the world's own draw     pr.ent = { event key: 1 | -1 }
       a focus    two of a player's skill hours a week go to one skill of her own                    pr.fo = [skill | '', skill | '']
       match plan a standing plan every match of the pair starts on (the talk's three settings)      pr.gp = { serve, off, opt }
       talks      a one-on-one talk that lands by her personality, and a promise that must be kept   st.tk, st.tl, st.pm, st.pw, st.pk, st.pb
     Nothing set gives the pair's weeks and matches as they were before this stage, with one new rule that needs no choice:
     a Workhorse likes a full training week and a Free spirit a light one (coLoadMo). */
  var CO_CTL = { foH: 2, heavy: 0.9, light: 0.6, loadMo: 0.5, chatEvery: 4, chat: [4, 1, -3], pmEvery: 8, pmEv: [4, 3, -10], pmRest: [3, 2, -8], pmRestBy: 3, pmRep: -1, rep: [6, 10, 14] };

  /* ---- entries. The world draws a junior field from the teams near the event's level, so a pair does not play every
     event. A coach may put his pair in a Local or Regional event ahead of the draw (it takes one of the field's places),
     or keep it out of any event. Nationals keeps the world's own rule. Open until the Saturday the event is played. ---- */
  function coEntOf(pr, key) { return (pr.ent && pr.ent[key]) || 0; }
  function coEntOpen(c, e) { return !e.done && (e.w > c.week || (e.w === c.week && cmDay(c) < CM_EVDAY)); }
  function coEntSet(c, pr, e, v) {   // v: 1 enter, -1 sit out, 0 leave it to the draw
    if (!e || !coEntOpen(c, e) || coDayHeld(c) || (v !== 1 && v !== 0 && v !== -1) || e.tier === 'dual' || (v === 1 && (e.tier === 'nationals' || e.tier === 'ncaa' || WD_TOUR[e.tier]))) return false;   // (a pro tour event can be sat out, never entered: its entry list decides, src/36j)
    if (!pr.ent) pr.ent = {};
    if (v) pr.ent[e.key] = v; else delete pr.ent[e.key];
    if (!Object.keys(pr.ent).length) delete pr.ent;
    return true;
  }
  // what the world's week is told (wdWeek's ent): null while no pair has an entry, so the week is the one it always was
  function coEntFn(c) {
    if (!coHas(c) || !c.coach.pairs.some(function (pr) { return pr.ent; })) return null;
    return function (e) {
      var o = null;
      c.coach.pairs.forEach(function (pr) {
        var v = coEntOf(pr, e.key); if (!v) return;
        o = o || { skip: {}, add: {} };
        if (v < 0) o.skip[pr.a] = o.skip[pr.b] = 1; else o.add[Math.min(pr.a, pr.b) + '-' + Math.max(pr.a, pr.b)] = 1;
      });
      return o;
    };
  }
  // everything here a match day's look-ahead depends on (part of its key, src/36a coRound)
  function coCtlKey(c) { return JSON.stringify(c.coach.pairs.map(function (pr) { return [pr.ent || 0, pr.gp || 0]; })); }

  /* ---- a focus for each player. The pair trains one plan together; a player's focus moves CO_CTL.foH of her skill hours
     onto one skill, taken from her other skills in proportion. Her load, energy and injury risk are the plan's. ---- */
  function coFoOf(pr, i) { var k = pr.fo && pr.fo[i]; return TRS.indexOf(k) >= 0 ? k : ''; }
  function coFoSet(c, pr, i, k) {
    if ((i !== 0 && i !== 1) || (k && TRS.indexOf(k) < 0)) return false;
    var f = [coFoOf(pr, 0), coFoOf(pr, 1)]; f[i] = k || '';
    if (f[0] || f[1]) pr.fo = f; else delete pr.fo;
    return true;
  }
  // her own week: the pair's plan itself when she has no focus
  function coFoPlan(pr, i) {
    var k = coFoOf(pr, i), t = pr.tr; if (!k) return t;
    var rest = TRS.filter(function (x) { return x !== k; }), S = rest.reduce(function (a, x) { return a + (t[x] || 0); }, 0), m = Math.min(CO_CTL.foH, S), o = {};
    if (m <= 0) return t;
    TRK.forEach(function (x) { o[x] = t[x] || 0; });
    rest.forEach(function (x) { o[x] -= m * o[x] / S; }); o[k] += m;
    return o;
  }
  // a training week by her type: a Workhorse likes a full week (90% of the budget or more) and sours on a light one
  // (60% or less); a Free spirit is the other way round. Morale a week; nobody else minds.
  function coLoadMo(c, p, t, B) {
    var k = coPs(c, p).k, f = trLoad(t) / Math.max(1, B), s = f >= CO_CTL.heavy ? 1 : f <= CO_CTL.light ? -1 : 0;
    return k === 'wh' ? s * CO_CTL.loadMo : k === 'fs' ? -s * CO_CTL.loadMo : 0;
  }

  /* ---- the standing match plan: the talk's three settings (CO_TALK, src/36b), set ahead. Every match of the pair starts
     on it, watched or not; a setting left to the pair is the pair's own plan. It is a plan the engine plays, never a bonus. ---- */
  var CO_GP = ['serve', 'off', 'opt'];
  function coGpOf(pr, k) { return (pr.gp && pr.gp[k]) || ''; }
  function coGpSet(c, pr, k, v) {
    var R = CO_TALK.filter(function (x) { return x[0] === k; })[0];
    if (!R || coDayHeld(c) || (v && !R[3].some(function (o) { return o[0] === v; }))) return false;   // not while a match waits: its plan is already set
    if (!pr.gp) pr.gp = {};
    if (v) pr.gp[k] = v; else delete pr.gp[k];
    if (!Object.keys(pr.gp).length) delete pr.gp;
    return true;
  }
  function coGpApply(pr, plan) { if (pr.gp) CO_GP.forEach(function (k) { if (pr.gp[k]) plan[k] = pr.gp[k]; }); return plan; }

  /* ---- the scouting report on the other team before a match: what the coach knows grows with his Scouting.
     From 6: each player's best skill. From 10: her weakest too, and who passes worse. From 14: the numbers. ---- */
  function coReport(c, S) {
    var sco = coAt(c).sco, T = CO_CTL.rep, out = { lv: sco >= T[2] ? 3 : sco >= T[1] ? 2 : sco >= T[0] ? 1 : 0, ps: [], serve: '' };
    if (S.pr2 || !out.lv) return out;
    var keys = SK.filter(function (k) { return k !== 'mental'; });
    out.ps = S.them.map(function (q) {
      var by = keys.slice().sort(function (a, b) { return (q[b] - q[a]) || (keys.indexOf(a) - keys.indexOf(b)); });
      return { n: q.name, best: by[0], worst: out.lv >= 2 ? by[by.length - 1] : '', v: out.lv >= 3 ? [q[by[0]], q[by[by.length - 1]]] : null };
    });
    if (out.lv >= 2 && S.them[0].pass !== S.them[1].pass) out.serve = S.them[S.them[0].pass < S.them[1].pass ? 0 : 1].name;
    return out;
  }

  /* ---- talks. One talk with a player every CO_CTL.chatEvery weeks. How it lands is her type's, and the page says so:
     1 lands, 0 is fine, -1 falls flat. It moves her morale and nothing else. ---- */
  var CO_CHAT = [['praise', 'Praise', 'Tell her what she is doing well.'], ['push', 'Challenge', 'Tell her you expect more from her.'], ['listen', 'Listen', 'Ask how she is, and let her talk.']];
  var CO_CHATFX = { fb: { praise: 1, push: -1 }, ic: { listen: 1, praise: -1 }, ge: { listen: 1, push: -1 }, wh: { push: 1, listen: -1 }, pf: { push: 1, praise: -1 }, cp: { push: 1, listen: -1 }, fs: { praise: 1, push: -1 }, gl: { listen: 1, push: -1 } };
  function coChatFx(k, kind) { return (CO_CHATFX[k] && CO_CHATFX[k][kind]) || 0; }
  function coChatIn(c, st) { return st && st.tk != null ? Math.max(0, CO_CTL.chatEvery - (wdWk(c.year, c.week) - st.tk)) : 0; }   // weeks until the next talk
  function coChat(c, pr, i, kind) {
    var ps = coPlayers(c, pr); if (!ps || !ps[i] || !CO_CHAT.some(function (x) { return x[0] === kind; })) return null;
    coPlanFix(c, pr); var st = pr.st[i]; if (coChatIn(c, st) > 0) return null;
    var fx = coChatFx(coPs(c, ps[i]).k, kind), d = CO_CTL.chat[1 - fx];
    coMoAdd(st, d); st.tk = wdWk(c.year, c.week); st.tl = kind + ':' + fx;
    return { fx: fx, d: d };
  }

  /* ---- promises. One open promise a player, and a new one CO_CTL.pmEvery weeks after the last was made. Making it lifts
     her morale a little, keeping it a little more; breaking it costs far more than both, and a point of reputation.
       ev    she plays the next Regional event of her age group (enter the pair, or the draw may do it)
       rest  a light training week (60% of the budget or less) within CO_CTL.pmRestBy weeks, this one included (by: the last of them) ---- */
  var CO_PM = [['ev', 'A regional start', 'Promise she plays the next Regional event.'], ['rest', 'A light week', 'Promise a light training week within three weeks.']];
  function coPmEv(c, pr) { return coSeason(c, coLvl(c, pr)).filter(function (e) { return e.tier === 'regional' && coEntOpen(c, e); })[0] || null; }
  function coPmIn(c, st) { return st && st.pw != null ? Math.max(0, CO_CTL.pmEvery - (wdWk(c.year, c.week) - st.pw)) : 0; }
  function coPmCan(c, pr, i, k) {
    var st = pr.st && pr.st[i]; if (!st || st.pm || coPmIn(c, st) > 0) return false;
    return k === 'rest' || (k === 'ev' && !!coPmEv(c, pr));
  }
  function coPromise(c, pr, i, k) {
    if (!coPlayers(c, pr)) return false;
    coPlanFix(c, pr); if (!coPmCan(c, pr, i, k)) return false;
    var st = pr.st[i], wk = wdWk(c.year, c.week), e = k === 'ev' ? coPmEv(c, pr) : null;
    st.pm = e ? { k: 'ev', ev: e.key, w: wdWk(c.year, e.w), n: e.name } : { k: 'rest', by: wk + CO_CTL.pmRestBy - 1 };
    st.pw = wk; coMoAdd(st, (e ? CO_CTL.pmEv : CO_CTL.pmRest)[0]);
    return true;
  }
  // the week's end for a pair, after its training week (wk: the week just played; ev: they played an event in it)
  function coCtlWeek(c, pr, wk, ev) {
    var ps = coPlayers(c, pr); if (!ps || !pr.st) return;
    var light = !ev && trLoad(pr.tr) <= CO_CTL.light * coPairBudget(c, pr);
    pr.st.forEach(function (st, i) {
      var pm = st.pm, kept = null; if (!pm) return;
      if (pm.k === 'ev') { if (wk >= pm.w) kept = (ps[i].res || []).some(function (x) { var r = wdDec(x); return r.wk === pm.w && r.tier === 'regional'; }); }
      else if (light) kept = true; else if (wk >= pm.by) kept = false;
      if (kept === null) return;
      var T = pm.k === 'ev' ? CO_CTL.pmEv : CO_CTL.pmRest, what = pm.k === 'ev' ? 'she would play the ' + pm.n : 'a light week';
      delete st.pm; coMoAdd(st, kept ? T[1] : T[2]);
      if (kept) st.pk = (st.pk || 0) + 1; else { st.pb = (st.pb || 0) + 1; coRepAdd(c, CO_CTL.pmRep); }
      coNews(c, kept ? 'You kept your promise to ' + coFirst(ps[i]) + ': ' + what + '.' : 'You broke your promise to ' + coFirst(ps[i]) + ' that ' + what + '. She has not forgotten, and word gets around.', !kept);
    });
    if (pr.ent) { Object.keys(pr.ent).forEach(function (k) { if (c.world.done[k] || +k.split('-')[0] < c.year) delete pr.ent[k]; }); if (!Object.keys(pr.ent).length) delete pr.ent; }
  }
