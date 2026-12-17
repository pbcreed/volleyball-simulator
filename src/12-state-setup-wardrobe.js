  /* ---------- state ---------- */
  var eli = Object.assign({}, DEFAULT_ELI), eliMeta = null;
  var C = { unl: {}, roster: JSON.parse(JSON.stringify(DEFAULT_ROSTER)), matches: [], eliLook: Object.assign({}, ELI_LOOK), fans: cleanFans(null), eliSR: cleanSR(null, ELI_SR), eliATK: cleanATK(null), tour: null, tourHist: [], cm: null, co: null, scene: {} };
  C.roster.forEach(function (m) { m.sr = cleanSR(m.sr); m.atk = cleanATK(m.atk); m.g = guessG(m); });
  var setup = { fmt: 2, ev: 'League', mates: ['eli', 'tavren'], opps: [], len: 'best3', oppSrc: 'rand', oppMates: [], usSrc: 'mine', rollA: null };
  var ref = null, pending = 0, saveT = null, saveLz = 0, writing = Promise.resolve();
  try { var ls = localStorage.getItem('eli-career'); if (ls) C = cleanC(JSON.parse(ls)); } catch (e) {}
  // when this device's copy was last saved, as loaded: saves made while the page starts up (repairs) must not make it look newer
  var bootAt = +C.savedAt > 0 ? +C.savedAt : 0, synced = false;
  // the Visuals settings (src/30 draws the screen); the match engine reads the time of day, so they live with the state
  var SCN_OPTS = { chars: ['mannequin', 'classic'], sky: ['auto', 'day', 'sunset', 'night'], sand: ['auto', 'golden', 'white', 'pink', 'dark', 'red clay'], lines: ['auto', 'blue', 'red', 'yellow', 'white', 'black'], tape: ['white', 'black', 'red', 'blue', 'gold'], ball: ['hand-drawn', 'classic', 'yellow & blue', 'red white & blue', 'pink', 'neon', 'all white'], crowd: ['normal', 'empty', 'light', 'packed'], palms: ['on', 'off'], clouds: ['on', 'off'], hype: ['pro', 'legend'] };
  function scene() { var s = (C && C.scene) || {}, o = {}; Object.keys(SCN_OPTS).forEach(function (k) { o[k] = SCN_OPTS[k].indexOf(s[k]) >= 0 ? s[k] : SCN_OPTS[k][0]; }); return o; }
  setTimeout(function () { try { unlSync(); } catch (e) {} }, 0);

  function cleanC(raw) {
    var o = { roster: [], matches: [], eliLook: null };
    (raw && raw.roster || []).forEach(function (m) {
      if (!m || !m.id) return;
      var p = { id: String(m.id), name: String(m.name || 'Teammate').slice(0, 24) };
      SK.forEach(function (k) { p[k] = clamp(Math.round(+m[k] || 50), 1, 99); });
      p.look = cleanLook(m.look, BASE_LOOK); p.g = guessG(m);
      p.sr = cleanSR(m.sr); p.atk = cleanATK(m.atk);
      o.roster.push(p);
    });
    if (!o.roster.length) { o.roster = JSON.parse(JSON.stringify(DEFAULT_ROSTER)); o.roster.forEach(function (m) { m.sr = cleanSR(null); m.atk = cleanATK(null); m.g = guessG(m); }); }
    o.eliSR = cleanSR(raw && raw.eliSR, ELI_SR); o.eliATK = cleanATK(raw && raw.eliATK);
    o.matches = Array.isArray(raw && raw.matches) ? raw.matches.slice(-200) : [];
    o.eliLook = cleanLook(raw && raw.eliLook, ELI_LOOK);
    o.fans = cleanFans(raw && raw.fans);
    o.tour = raw && raw.tour && typeof raw.tour.stage === 'number' && Array.isArray(raw.tour.log) ? JSON.parse(JSON.stringify(raw.tour)) : null;
    o.tourHist = Array.isArray(raw && raw.tourHist) ? raw.tourHist.slice(-50) : [];
    // copy (not reference) saved objects: data loaded from the account save is read-only
    o.cm = raw && raw.cm && raw.cm.v === 1 ? JSON.parse(JSON.stringify(raw.cm)) : null;
    o.co = raw && raw.co && raw.co.v === 1 && raw.co.world && raw.co.coach ? JSON.parse(JSON.stringify(raw.co)) : null;   // Coach Mode's own career (src/36c)
    o.ec = raw && raw.ec && raw.ec.v === 1 ? JSON.parse(JSON.stringify(raw.ec)) : null;
    o.scene = raw && raw.scene && typeof raw.scene === 'object' ? JSON.parse(JSON.stringify(raw.scene)) : {};
    o.idle = raw && raw.idle && raw.idle.v === 1 && Array.isArray(raw.idle.duo) && raw.idle.duo.length === 2 ? JSON.parse(JSON.stringify(raw.idle)) : null;
    o.unl = raw && raw.unl && typeof raw.unl === 'object' ? JSON.parse(JSON.stringify(raw.unl)) : {};
    if (raw && +raw.sv > 0) o.sv = +raw.sv;   // save version, read by migrate()
    if (raw && isFinite(+raw.savedAt) && +raw.savedAt > 0) o.savedAt = +raw.savedAt;
    o.eliBody = cleanBody(raw && raw.eliBody, 'm'); o.asked = raw && raw.asked && typeof raw.asked === 'object' ? JSON.parse(JSON.stringify(raw.asked)) : {};
    ['simPri', 'simRoll', 'simRollA'].forEach(function (k) { if (raw && raw[k] && typeof raw[k] === 'object') o[k] = JSON.parse(JSON.stringify(raw[k])); });
    return o;
  }

  /* ---------- cosmetic unlocks: earned in Lily's Career and Bare's Rec Career (never the Simulator) ---------- */
  var UNL = {
    cm_firstwin: "Win a match in Lily's Career", cm_firsttitle: "Win an event in Lily's Career", cm_jrnats: 'Win Junior Nationals with Lily', cm_elite: 'Sign Lily with an Elite program',
    cm_ncaa: 'Win the Collegiate Pairs Championship with Lily', cm_pro: 'Take Lily to the pro tour', cm_protitle: 'Win a Pro Tour stop with Lily', cm_finals: 'Win the Pro Tour Finals with Lily',
    cm_olympian: 'Play in the Summit Games with Lily', cm_gold: 'Win Summit gold with Lily', cm_no1: 'Get Lily to #1 in the world', cm_w100: 'Win 100 matches in Lily\'s Career',
    cm_sk80: 'Get any of Lily\'s skills to 80', cm_million: 'Earn $1,000,000 in Lily\'s Career',
    ec_firstwin: "Win a match in Bare's Rec Career", ec_title: 'Win a Rec tournament with Bare', ec_promo: 'Move Bare up a Rec level', ec_4s: 'Win the Boombox Coed 4s',
    ec_kob: 'Win a King of the Beach event with Bare', ec_comeback: 'Win a double-elimination event through the contenders bracket', ec_league: 'Finish a Rec league season with a winning record', ec_balance: 'End a Rec year with Family and Work both at 60+', ec_state: 'Win the Rec State Championship', ec_w50: 'Win 50 Rec matches', ec_open: 'Reach the Open level with Bare'
  };
  var LOCKS = {
    'emblem:clover': 'cm_firstwin', 'emblem:heart': 'ec_firstwin', 'emblem:star': 'cm_firsttitle', 'emblem:trophy': 'ec_title', 'emblem:crown': 'cm_jrnats', 'emblem:shield': 'cm_ncaa',
    'emblem:wings': 'cm_pro', 'emblem:bolt': 'cm_sk80', 'emblem:flame': 'cm_w100', 'emblem:laurel': 'cm_olympian', 'emblem:medal': 'cm_gold', 'emblem:diamond': 'cm_million',
    'hc:pink': 'cm_firsttitle', 'hc:blue': 'ec_title', 'hc:green': 'cm_elite', 'hc:purple': 'cm_pro', 'hc:platinum': 'cm_protitle',
    'head:bandana': 'ec_firstwin', 'head:backwards cap': 'ec_promo', 'head:bucket hat': 'ec_4s', 'glasses:round shades': 'cm_protitle',
    'lens:gold mirror': 'cm_finals', 'lens:blue mirror': 'cm_ncaa', 'lens:red mirror': 'ec_4s', 'neck:chain': 'cm_no1', 'neck:puka shells': 'ec_title', 'top:rash guard': 'cm_elite',
    'emblem:sun': 'ec_kob', 'emblem:wave': 'ec_comeback', 'emblem:palm': 'ec_league', 'emblem:paw': 'ec_balance', 'emblem:anchor': 'ec_open', 'hc:teal': 'ec_state', 'lens:purple mirror': 'ec_w50',
    'head:sun hat': 'ec_league', 'head:trucker cap': 'ec_kob', 'head:flat brim': 'ec_w50', 'head:flower': 'cm_jrnats', 'top:hoodie': 'ec_balance', 'spat:print': 'ec_state', 'pattern:sash': 'cm_ncaa'
  };
  function lookName(k, v) { return k === 'sk' ? 'Skin tone ' + v : (String(v).charAt(0).toUpperCase() + String(v).slice(1)) + (k === 'emblem' ? ' emblem' : k === 'hc' ? ' hair' : k === 'spat' ? ' shorts' : k === 'pattern' ? ' top design' : k === 'lens' ? ' lenses' : k === 'neck' ? ' necklace' : ''); }
  function lookOpen(k, v) { var id = LOCKS[k + ':' + v]; return !id || !!(C.unl && (C.unl[id] || C.unl['own:' + k + ':' + v])); }
  function grantUnl(id, quiet) {
    if (!UNL[id]) return; C.unl = C.unl || {}; if (C.unl[id]) return; C.unl[id] = 1;
    var items = Object.keys(LOCKS).filter(function (q) { return LOCKS[q] === id; }).map(function (q) { var kv = q.split(':'); return lookName(kv[0], kv[1]); });
    if (quiet || !items.length) return;
    try { cmToast('<span class="px tl">UNLOCKED</span><span class="up">' + esc(items.join(', ')) + '</span>', 'lvl'); } catch (e) {}
  }
  // old saves: anything already being worn stays available; achievements already earned count
  function unlSync() {
    C.unl = C.unl || {};
    var looks = [C.eliLook, C.fans && C.fans.lori, C.cm && C.cm.look].concat((C.roster || []).map(function (m) { return m.look; }));
    looks.forEach(function (L) { if (!L) return; Object.keys(L).forEach(function (k) { var id = LOCKS[k + ':' + L[k]]; if (id && !C.unl[id]) C.unl['own:' + k + ':' + L[k]] = 1; }); });
    if (C.cm && C.cm.ach) Object.keys(C.cm.ach).forEach(function (a) { if (a.indexOf('a_') === 0) grantUnl('cm_' + a.slice(2), true); });
    if (C.ec) { if (C.ec.rec && C.ec.rec.w > 0) grantUnl('ec_firstwin', true); if (C.ec.titles && C.ec.titles.length) grantUnl('ec_title', true); if (C.ec.promos && C.ec.promos.length) grantUnl('ec_promo', true); }
  }
  function setStatus(t) { $('status').textContent = t; }
  // A device write can fail (storage full or blocked). Say so on screen until a later write works, instead of failing silently.
  var saveBad = {};
  function saveWarn(key, ok) {
    if (ok) delete saveBad[key]; else saveBad[key] = 1;
    var bad = Object.keys(saveBad).length > 0, el = $('saveWarn');
    if (!bad) { if (el) el.hidden = true; return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'saveWarn'; el.setAttribute('role', 'alert');
      el.innerHTML = '<span' + tipA('Saving failed', 'This device refused to store the game, usually because its storage is full or blocked. Progress since then will be lost if the page reloads. Export a copy from Options > Save file, then free up space.') + ' tabindex="0">\u26a0 Not saved on this device</span><button type="button" aria-label="Hide">\u00d7</button>';
      el.querySelector('button').addEventListener('click', function () { el.hidden = true; });
      document.body.appendChild(el);
    }
    el.hidden = false;
  }
  function lsPut(key, text) {
    try { if (text == null) localStorage.removeItem(key); else localStorage.setItem(key, text); saveWarn(key, true); return true; }
    catch (e) { saveWarn(key, false); return false; }
  }
  // lazy (the running career clock, src/34a): the device copy is written now, the account copy at most once every 4 seconds
  function save(lazy) {
    C.savedAt = Date.now();   // which copy is newer when the device and the account disagree (claude.ai)
    var ok = lsPut('eli-career', JSON.stringify(C));
    if (!ref) { setStatus(ok ? 'Saved on this device only' : 'Could not save on this device'); return; }
    var wait = 400; if (lazy) { saveLz = saveLz || C.savedAt; wait = Math.max(400, saveLz + 4000 - C.savedAt); } else saveLz = 0;
    setStatus('Saving...'); pending++; clearTimeout(saveT);
    saveT = setTimeout(function () {
      saveLz = 0;
      var snap = JSON.parse(JSON.stringify(C));
      writing = writing.then(function () { return ref.set(snap); })
        .then(function () { setStatus('Saved'); })
        .catch(function () { setStatus('Could not save to your account. Kept on this device.'); })
        .then(function () { pending = Math.max(0, pending - 1); });
    }, 400);
  }

  /* ---------- player card ---------- */
  function px(c, x, y, w, h, col) { c.fillStyle = pal(col); c.fillRect(x, y, w, h); }
  function drawAvatar() {
    var c = $('avatar').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 40, 48); c.setTransform(2, 0, 0, 2, 0, 0); c.imageSmoothingEnabled = false;
    sprite(c, 10, 24, C.eliLook, tok('--leg'), null, 'idle', 1, false, 0);
  }
  function renderCard() {
    try { renderEliBody(); } catch (e) {}
    var o = ovrOf(eli), tv = tvOf(o);
    $('ovr').textContent = Math.round(o);
    $('estTV').textContent = 'Est. CourtRating ' + tv.toFixed(1);
    $('rankChip').textContent = 'Level: ' + rankFor(tv);
    var em = C.matches.filter(function (m) { return m.eli !== false; }), w = em.filter(function (m) { return m.res === 'W'; }).length;
    $('recChip').textContent = 'Record ' + w + '-' + (em.length - w);
    $('syncNote').hidden = testerOn();
    $('syncNote').textContent = eliMeta
      ? 'Your stats come from ' + eliMeta.games + ' postgame reports (synced ' + eliMeta.syncedAt + '). After new reports, ask Claude to "sync my career stats."'
      : 'Your stats are from your postgame reports as of Nov 30. After new reports, ask Claude to "sync my career stats."';
    $('eliStats').innerHTML = SK.map(function (k) {
      return '<div class="stat"><span class="tt"' + tipA(SKL[k], SKD[k].replace(/\bher\b/g, 'his').replace(/\bshe\b/g, 'he')) + '>' + SKL[k] + '</span><div class="track"><i style="width:' + eli[k] + '%"></i></div><b>' + eli[k] + '</b></div>' + (k === 'def' ? '<div class="mini dsline">' + DSUB.map(function (d) { return DSL[d] + ' ' + dsubOf(Object.assign({ name: 'Bare' }, eli), d); }).join(' · ') + '</div>' : '');
    }).join('');
    drawAvatar();
  }

  /* ---------- setup ---------- */
  function segInit(id, attr, key, cb) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('[data-' + attr + ']'); if (!b) return;
      setup[key] = attr === 'f' ? +b.dataset[attr] : b.dataset[attr];
      $(id).querySelectorAll('[data-' + attr + ']').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      if (cb) cb();
    });
  }
  segInit('fmtSeg', 'f', 'fmt', function () { setup.mates = setup.mates.slice(0, setup.fmt); setup.oppMates = setup.oppMates.slice(0, setup.fmt); $('planLen').options[0].textContent = setup.fmt === 6 ? '2 of 3 sets (25-25-15)' : '2 of 3 sets (21-21-15)'; renderMates(); renderOpps(); });
  function setLen(v) { setup.len = v; $('planLen').value = v; }
  $('planLen').addEventListener('change', function () { setup.len = this.value; });
  segInit('usSrcSeg', 'u', 'usSrc', function () { renderMates(); renderRoll(); });
  segInit('oppSrcSeg', 'o', 'oppSrc', function () { if (setup.oppSrc === 'roster' && setup.ev === 'Tournament') { setup.ev = 'League'; $('evSeg').querySelectorAll('[data-e]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.e === 'League')); }); renderTour(); } renderMates(); });
  segInit('evSeg', 'e', 'ev', function () { if (setup.ev === 'Tournament' && setup.oppSrc === 'roster') { setup.oppSrc = 'rand'; $('oppSrcSeg').querySelectorAll('[data-o]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.o === 'rand')); }); renderMates(); } if (setup.ev === 'Pickup') setLen('one21'); else if (setup.ev === 'League') setLen('best3'); renderTour(); });
  function tourTV(st) { return clamp((parseFloat($('oppTV').value) || 5.6) + st.bump, 0, 14); }
  function renderTour() {
    var box = $('tourBox'), on = setup.ev === 'Tournament';
    box.hidden = !on; $('planLen').disabled = on;
    if (!on) { $('play').textContent = 'Play match'; return; }
    var T = C.tour || (C.tour = newRun()), st = TSTAGES[Math.min(T.stage, 3)];
    var steps = TSTAGES.map(function (s, i) {
      var lg = T.log[i], cls = lg ? lg.res : (!T.done && i === T.stage ? 'now' : '');
      return '<span class="tstep ' + cls + '">' + s.l + (lg ? ' · ' + lg.res + ' ' + esc(lg.sets) : '') + '</span>';
    }).join('');
    box.innerHTML = '<div class="row between"><span class="label">Tournament run</span><button type="button" class="btn ghost" id="tourReset" style="padding:2px 8px;font-size:12px">' + (T.done ? 'New tournament' : 'Restart') + '</button></div>' +
      '<div class="tsteps">' + steps + '</div>' +
      '<div class="mini">' + (T.done ? 'Finished: <b>' + esc(T.finish) + '</b>. Play to start a new tournament.' : 'Next: ' + st.l + ' · ' + LENS[st.len].l + ' · opponents about ' + tourTV(st).toFixed(1) + ' CourtRating. Pool record ' + T.poolW + '-' + T.poolL + '. Win at least one pool match to make the bracket.') + '</div>';
    if (!T.done) { $('planLen').value = st.len; setup.len = st.len; } else { $('planLen').value = 'one21'; setup.len = 'one21'; }
    $('play').textContent = T.done ? 'Start new tournament' : 'Play ' + st.l.toLowerCase();
  }
  $('tourBox').addEventListener('click', function (e) {
    var b = e.target.closest('#tourReset'); if (!b) return;
    if (C.tour && !C.tour.done && C.tour.log.length && b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = 'Tap to confirm'; return; }
    C.tour = newRun(); save(); renderTour();
  });
  function advanceTour(M) {
    var T = C.tour; if (!T || T.done || !current || !current.stage || TSTAGES[T.stage].k !== current.stage) return '';
    var i = T.stage, w = M.res === 'W', msg;
    T.log[i] = { res: M.res, sets: M.sets.map(function (s) { return s[0] + '-' + s[1]; }).join(', ') };
    if (i < 2) {
      if (w) T.poolW++; else T.poolL++;
      if (i === 0) { T.stage = 1; msg = 'Pool record ' + T.poolW + '-' + T.poolL + '. Next: pool match 2.'; }
      else if (T.poolW >= 1) { T.stage = 2; msg = 'Out of pool at ' + T.poolW + '-' + T.poolL + '. On to the semifinal (2 of 3 sets).'; }
      else { T.done = true; T.finish = 'Out in pool'; msg = 'Out in pool play at 0-2.'; }
    } else if (i === 2) { if (w) { T.stage = 3; msg = 'Into the final!'; } else { T.done = true; T.finish = 'Semifinalist'; msg = 'Out in the semifinal.'; } }
    else { T.done = true; T.finish = w ? 'Champion' : 'Runner-up'; msg = w ? 'Tournament champions!' : 'Runner-up. Lost in the final.'; }
    if (T.done) C.tourHist.push({ date: today(), finish: T.finish, fmt: current.fmt, mates: current.mates, log: T.log.slice() });
    save(); renderTour(); renderCareer();
    return msg;
  }
  // every saved player, Bare included, is available to either team
  function simPool() { return [{ id: 'eli', name: 'Bare' }].concat(C.roster); }
  function simPlayer(id) { return id === 'eli' ? eli : C.roster.filter(function (m) { return m.id === id; })[0]; }
  function renderMates() {
    var need = setup.fmt, pool = simPool();
    setup.mates = setup.mates.filter(function (id) { return pool.some(function (m) { return m.id === id; }); });
    setup.oppMates = setup.oppMates.filter(function (id) { return (setup.usSrc === 'rand' || setup.mates.indexOf(id) < 0) && pool.some(function (m) { return m.id === id; }); });
    var btn = function (m, list, attr) { var i = list.indexOf(m.id); return '<button type="button" class="btn ghost" data-' + attr + '="' + esc(m.id) + '" aria-pressed="' + (i >= 0) + '">' + (i >= 0 ? (i + 1) + '. ' : '') + esc(m.name) + '</button>'; };
    var ra = setup.usSrc === 'rand';
    if (ra && (!setup.rollA || setup.rollA.length !== need)) simRollA();
    $('mates').hidden = ra; $('usRandBox').hidden = !ra; if (ra) renderRollA();
    $('mates').innerHTML = ra ? '' : pool.map(function (m) { return btn(m, setup.mates, 'm'); }).join('');
    var have = ra ? need : setup.mates.length, ro = setup.oppSrc === 'roster', oh = setup.oppMates.length;
    $('mateLbl').textContent = ra ? 'Team A (random players)' : 'Team A (pick ' + need + ')';
    $('mateHint').textContent = have === need ? '' : (have < need ? 'Pick ' + (need - have) + ' more.' : 'Too many picked.');
    if (!ra && have < need && pool.length < need) $('mateHint').textContent = 'Add more players below to play this format.';
    $('oppMates').hidden = !ro; $('oppRandBox').hidden = ro;
    $('oppMates').innerHTML = ro ? pool.filter(function (m) { return ra || setup.mates.indexOf(m.id) < 0; }).map(function (m) { return btn(m, setup.oppMates, 'om'); }).join('') : '';
    $('oppHint').textContent = !ro || oh === need ? '' : pool.length - have < need ? 'Not enough players left for Team B. Add more players below.' : 'Pick ' + (need - oh) + ' more for Team B.';
    $('play').disabled = have !== need || (ro && oh !== need);
    var team = ra ? setup.rollA : setup.mates.map(simPlayer);
    renderRosterTV(have === need ? team : null);
    $('teamTV').textContent = have === need ? 'Team A: about ' + tvOf(team.reduce(function (s, p) { return s + ovrOf(p); }, 0) / team.length).toFixed(1) + ' CourtRating' + (ro && oh === need ? ' · Team B: about ' + tvOf(setup.oppMates.map(simPlayer).reduce(function (s, p) { return s + ovrOf(p); }, 0) / need).toFixed(1) : '') : '';
  }
  /* ---- random opponents: real names, looks, a level you pick, and a preview of who you're facing ---- */
  var SIM_FIRST = ['Tyler', 'Justin', 'Marco', 'Andre', 'Kai', 'Diego', 'Luca', 'Jalen', 'Noah', 'Mateo', 'Owen', 'Theo', 'Malik', 'Rafa', 'Sam', 'Jordan', 'Alex', 'Casey', 'Devin', 'Miles', 'Maya', 'Kenzie', 'Brooke', 'Sienna', 'Jada', 'Riley', 'Nia', 'Tessa', 'Quinn', 'Paige', 'Sofia', 'Dani'];
  function simRollPref() { if (!C.simRoll) C.simRoll = { lv: 'near', each: false }; return C.simRoll; }
  function rollTeam(n, base) {
    var used = [], out = [];
    for (var i = 0; i < n; i++) {
      var tv = clamp(Math.round((base + rr(-0.5, 0.5)) * 10) / 10, 0.5, 13.5), nm;
      do { nm = oneOf(SIM_FIRST) + ' ' + oneOf(CM_LAST); } while (used.indexOf(nm) >= 0 || (setup.roll || []).concat(setup.rollA || []).some(function (q) { return q.name === nm; })); used.push(nm);
      var op = makeOpp(tv, 1, nm)[0]; op.name = nm; op.tv = tv; out.push(op);
    }
    return out;
  }
  function simRollPrefA() { if (!C.simRollA) C.simRollA = { lv: 'default', each: false }; return C.simRollA; }
  function simRollA() {
    var lv = simRollPrefA().lv, def = parseFloat($('oppTV').value) || 5.6;
    var base = lv === 'any' ? rr(1.5, 10) : lv === 'beg' ? rr(2, 3.8) : lv === 'rec' ? rr(4.2, 5.8) : lv === 'comp' ? rr(6.2, 7.8) : lv === 'pro' ? rr(8.2, 10.2) : def + rr(-0.4, 0.4);
    setup.rollA = null; setup.rollA = rollTeam(setup.fmt, base);
  }
  function usRolled() { return setup.usSrc === 'rand' && setup.rollA && setup.rollA.length === setup.fmt ? setup.rollA : null; }
  function renderRollA() {
    var P = simRollPrefA(); if ($('rollLvA').value !== P.lv) $('rollLvA').value = P.lv; $('rollEachA').checked = !!P.each;
    if (setup.rollA && setup.rollA.length !== setup.fmt) setup.rollA = null;
    var R = setup.rollA;
    $('rollBtnA').innerHTML = R ? '&#127922; Re-roll' : '&#127922; Roll a random team';
    $('rollCardsA').innerHTML = R ? R.map(function (op) { return rollCardHtml(op, tok('--leg')); }).join('') + '<div class="rollFoot"><span class="mini">' + (P.each ? 'A new Team A is drawn every time you press Play.' : 'You play as this team until you re-roll.') + ' The first player listed is "first player picked" in the game plan.</span></div>' : '';
    sprFlush();
  }
  $('rollBtnA').addEventListener('click', function () { simRollA(); renderMates(); var c = $('rollCardsA'); c.classList.remove('spin'); void c.offsetWidth; c.classList.add('spin'); if (typeof sfx === 'function') sfx('blip'); });
  $('rollLvA').addEventListener('change', function () { simRollPrefA().lv = this.value; save(); simRollA(); renderMates(); });
  $('rollEachA').addEventListener('change', function () { simRollPrefA().each = this.checked; save(); renderMates(); });
  function simTeamTV() { var team = usRolled() || setup.mates.map(simPlayer).filter(Boolean); return team.length ? tvOf(team.reduce(function (a, p) { return a + ovrOf(p); }, 0) / team.length) : (parseFloat($('oppTV').value) || 5.6); }
  function simRoll() {
    var lv = simRollPref().lv, me = simTeamTV(), def = parseFloat($('oppTV').value) || 5.6, used = [];
    var base = lv === 'easier' ? me - rr(0.8, 2) : lv === 'tougher' ? me + rr(0.6, 2) : lv === 'default' ? def + rr(-0.4, 0.4) : lv === 'any' ? rr(1.5, 10) : me + rr(-0.6, 0.6);
    setup.roll = null; setup.roll = rollTeam(setup.fmt, base);
  }
  function rollCardHtml(op, kit) {
    var best = SK.slice().sort(function (a, b) { return op[b] - op[a]; }).slice(0, 2).map(function (k) { return SKL[k] + ' ' + op[k]; }).join(' · ');
    return '<div class="rcard">' + sprC(op.look, kit || tok('--opp'), 'ready', 'rcSpr', kit ? 1 : -1) + '<div class="rcInfo"><b>' + esc(op.name) + '</b><span class="rcTV">CourtRating ' + op.tv.toFixed(1) + '</span>' +
      '<span>' + STYLES[op.atk.style] + ' hitter · loves the ' + ATL[op.atk.fav].toLowerCase() + '</span><span>Serves ' + SVL[op.sr.pref].toLowerCase() + '</span><span class="rcBest">Best: ' + best + '</span></div></div>';
  }
  function renderRoll() {
    var P = simRollPref(); if ($('rollLv').value !== P.lv) $('rollLv').value = P.lv; $('rollEach').checked = !!P.each;
    var R = setup.roll && setup.roll.length === setup.fmt ? setup.roll : null; if (!R) setup.roll = null;
    $('oppManual').hidden = !!R;
    $('rollBtn').innerHTML = R ? '&#127922; Re-roll' : '&#127922; Roll random opponents';
    $('rollCards').innerHTML = R ? R.map(function (op) { return rollCardHtml(op); }).join('') + '<div class="rollFoot"><span class="mini">' + (P.each ? 'A new team is drawn every time you press Play.' : 'You\'ll face these two until you re-roll.').replace('these two', R.length === 2 ? 'these two' : 'this team') + '</span><button type="button" class="btn ghost" id="rollClear">Type my own instead</button></div>' : '';
    sprFlush();
  }
  $('rollBtn').addEventListener('click', function () { simRoll(); renderRoll(); var c = $('rollCards'); c.classList.remove('spin'); void c.offsetWidth; c.classList.add('spin'); if (typeof sfx === 'function') sfx('blip'); });
  $('rollLv').addEventListener('change', function () { simRollPref().lv = this.value; save(); if (setup.roll) { simRoll(); renderRoll(); } });
  $('rollEach').addEventListener('change', function () { simRollPref().each = this.checked; save(); if (this.checked && !setup.roll) simRoll(); renderRoll(); });
  $('rollCards').addEventListener('click', function (e) { if (e.target.id === 'rollClear') { setup.roll = null; simRollPref().each = false; save(); renderRoll(); } });
  function renderOpps() {
    renderRoll();
    var n = setup.fmt, def = $('oppTV').value || '5.6';
    while (setup.opps.length < n) setup.opps.push({ name: '', tv: '' });
    $('opps').innerHTML = setup.opps.slice(0, n).map(function (o, i) {
      return '<div class="orow"><input type="text" id="on-' + i + '" data-i="' + i + '" data-f="name" placeholder="Opp ' + (i + 1) + '" value="' + esc(o.name) + '" aria-label="Opponent ' + (i + 1) + ' name">' +
        '<input type="number" id="ot-' + i + '" data-i="' + i + '" data-f="tv" min="0" max="14" step="0.1" inputmode="decimal" placeholder="' + esc(def) + '" value="' + esc(o.tv) + '" aria-label="Opponent ' + (i + 1) + ' CourtRating"></div>';
    }).join('');
  }
  $('opps').addEventListener('input', function (e) {
    var i = +e.target.dataset.i, f = e.target.dataset.f; if (!f || !setup.opps[i]) return;
    setup.opps[i][f] = e.target.value;
  });
  $('oppTV').addEventListener('input', function () { if (setup.ev === 'Tournament') renderTour(); });
  $('oppTV').addEventListener('input', function () { $('opps').querySelectorAll('[data-f="tv"]').forEach(function (x) { x.placeholder = $('oppTV').value || '5.6'; }); });
  $('mates').addEventListener('click', function (e) {
    var b = e.target.closest('[data-m]'); if (!b) return;
    var id = b.dataset.m, i = setup.mates.indexOf(id);
    if (i >= 0) setup.mates.splice(i, 1);
    else { setup.mates.push(id); if (setup.mates.length > setup.fmt) setup.mates.shift(); }
    renderMates();
  });
  $('oppMates').addEventListener('click', function (e) {
    var b = e.target.closest('[data-om]'); if (!b) return;
    var id = b.dataset.om, i = setup.oppMates.indexOf(id);
    if (i >= 0) setup.oppMates.splice(i, 1);
    else { setup.oppMates.push(id); if (setup.oppMates.length > setup.fmt) setup.oppMates.shift(); }
    renderMates();
  });

  /* ---------- serve / receive editor ---------- */
  function srInner(sr) {
    var tog = function (f) { return '<div class="mates" role="group">' + SVT.map(function (t) { return '<button type="button" class="btn ghost" data-sr="' + f + '" data-v="' + t + '" aria-pressed="' + (sr[f].indexOf(t) >= 0) + '">' + SVL[t] + '</button>'; }).join('') + '</div>'; };
    return '<div class="lk"><span>Serves they can hit</span>' + tog('can') + '</div>' +
      priHtml('eli-svs', 'Serve priorities', sr.can.map(function (t) { return [t, SVL[t]]; }), sr.pri || [sr.pref], { share: 0.9, foot: 'The rest of the time: any serve they have.' }) +
      '<div class="lk"><span>Struggles to pass</span>' + tog('weak') + '</div>' +
      '<label class="lk"><span>Weak side on serve receive</span><select data-sr="side">' + [['none', 'No weak side'], ['left', 'Left'], ['right', 'Right']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sr.side ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
      '<div class="mini hint">They serve down their priority list: the first serve about half the time, the second about a quarter, and so on. Without a list, tough serving picks the hardest serve and safe serving the easiest. Servers aim at weak sides and serves a passer struggles with.</div>';
  }
  function srApply(sr, el) {
    var f = el.dataset.sr;
    if (f === 'can' || f === 'weak') {
      var v = el.dataset.v, i = sr[f].indexOf(v);
      if (i >= 0) { if (f === 'can' && sr.can.length === 1) return false; sr[f].splice(i, 1); } else sr[f].push(v);
      sr[f] = SVT.filter(function (t) { return sr[f].indexOf(t) >= 0; });
      if (sr.can.indexOf(sr.pref) < 0) sr.pref = sr.can[sr.can.length - 1];
      if (sr.pri) { sr.pri = sr.pri.filter(function (t) { return sr.can.indexOf(t) >= 0; }); if (!sr.pri.length) sr.pri = [sr.pref]; sr.pref = sr.pri[0]; }
    } else if (f === 'pref' || f === 'side') sr[f] = el.value;
    return true;
  }
  function atkInner(at) {
    var tog = '<div class="mates" role="group">' + ATT.map(function (t) { return '<button type="button" class="btn ghost" data-atk="can" data-v="' + t + '" aria-pressed="' + (at.can.indexOf(t) >= 0) + '">' + ATL[t] + '</button>'; }).join('') + '</div>';
    return '<label class="lk"><span>Style</span><select data-atk="style">' + Object.keys(STYLES).map(function (k) { return '<option value="' + k + '"' + (k === at.style ? ' selected' : '') + '>' + STYLES[k] + (k === 'power' ? ' (swings hard most of the time)' : k === 'placement' ? ' (shots and placed balls)' : ' (mix)') + '</option>'; }).join('') + '</select></label>' +
      priHtml('eli-shots', 'Shot priorities', at.can.map(function (t) { return [t, ATL[t]]; }), at.pri || [at.fav], { tags: true, foot: 'Shots not on the list still come out now and then.' }) +
      '<div class="lk hint"><span>Shots they can hit</span>' + tog + '</div>' +
      '<div class="mini hint">Style sets how often they swing versus place it. They pick from the shots they have, leaning on their priority list from the top down. Line swings and cuts score more but miss more; rolls and pokes are safe but easier to dig. On sand a poke has to be knuckles or a rigid-finger cobra; low Hit players sometimes get called for an open-hand tip.</div>';
  }
  function atkApply(at, el) {
    var f = el.dataset.atk;
    if (f === 'can') {
      var v = el.dataset.v, i = at.can.indexOf(v);
      if (i >= 0) { if (at.can.length === 1) return false; at.can.splice(i, 1); } else at.can.push(v);
      at.can = ATT.filter(function (t) { return at.can.indexOf(t) >= 0; });
      if (at.can.indexOf(at.fav) < 0) at.fav = at.can[0];
      if (at.pri) { at.pri = at.pri.filter(function (t) { return at.can.indexOf(t) >= 0; }); if (!at.pri.length) at.pri = [at.can[0]]; at.fav = at.pri[0]; }
    } else if (f === 'fav' || f === 'style') at[f] = el.value;
    return true;
  }
  function renderEliATK() { priReg('eli-shots', function () { return C.eliATK.pri || [C.eliATK.fav]; }, function (L) { C.eliATK.pri = L; C.eliATK.fav = L[0]; save(); }, function () { renderEliATK(); renderMates(); }); $('eliATKGrid').innerHTML = atkInner(C.eliATK); }
  $('eliATKGrid').addEventListener('click', function (e) { var b = e.target.closest('button[data-atk]'); if (!b) return; if (atkApply(C.eliATK, b)) { renderEliATK(); renderMates(); save(); } });
  $('eliATKGrid').addEventListener('change', function (e) { if (!e.target.dataset.atk) return; atkApply(C.eliATK, e.target); renderEliATK(); renderMates(); save(); });
  function renderEliSR() { priReg('eli-svs', function () { return C.eliSR.pri || [C.eliSR.pref]; }, function (L) { C.eliSR.pri = L; C.eliSR.pref = L[0]; save(); }, function () { renderEliSR(); renderMates(); }); $('eliSRGrid').innerHTML = srInner(C.eliSR); }
  $('eliSRGrid').addEventListener('click', function (e) { var b = e.target.closest('button[data-sr]'); if (!b) return; if (srApply(C.eliSR, b)) { renderEliSR(); renderMates(); save(); } });
  $('eliSRGrid').addEventListener('change', function (e) { if (!e.target.dataset.sr) return; srApply(C.eliSR, e.target); renderEliSR(); renderMates(); save(); });

  /* ---------- roster ---------- */
  function renderRosterTV(team) {
    var all = [eli].concat(C.roster).map(function (p) { var o = ovrOf(p); return { p: p, o: o, tv: tvOf(o) }; }).sort(function (a, b) { return b.tv - a.tv; });
    var row = function (name, o, tv, cls, sr, at) { return '<tr class="' + (cls || '') + '"><td>' + esc(name) + '</td><td>' + Math.round(o) + '</td><td>' + tv.toFixed(1) + '</td><td>' + rankFor(tv) + '</td><td>' + (sr ? SVL[sr.pref] : '') + '</td><td>' + (at ? STYLES[at.style] + ' · ' + ATL[at.fav] : '') + '</td></tr>'; };
    var body = all.map(function (r) { var me = r.p === eli; return row(me ? 'Bare' : r.p.name, r.o, r.tv, me ? 'me' : '', me ? C.eliSR : r.p.sr, me ? C.eliATK : r.p.atk); }).join('');
    if (team) { var to = team.reduce(function (s, p) { return s + ovrOf(p); }, 0) / team.length; body += row('Picked team', to, tvOf(to), 'tot', null); }
    $('rosterTV').innerHTML = '<table><thead><tr><th>Player</th><th>OVR</th><th>Est. CourtRating</th><th>Level</th><th>Go-to serve</th><th>Attack</th></tr></thead><tbody>' + body + '</tbody></table>';
  }
  var mateChip = function (m) { var o = ovrOf(m); return Math.round(o) + ' · TV ' + tvOf(o).toFixed(1); };
  function renderRoster() {
    $('roster').innerHTML = C.roster.map(function (m) {
      return '<div class="mate" data-id="' + esc(m.id) + '"><div class="row"><input type="text" id="nm-' + esc(m.id) + '" value="' + esc(m.name) + '" aria-label="Name" data-k="name">' +
        '<span class="chip num">' + mateChip(m) + '</span><select data-mg="1" aria-label="' + esc(m.name) + ' plays in" style="padding:3px 6px;font-size:12px"><option value="m"' + (guessG(m) === 'm' ? ' selected' : '') + '>Men\'s</option><option value="f"' + (guessG(m) === 'f' ? ' selected' : '') + '>Women\'s</option></select><button type="button" class="btn ghost" data-rm="1" aria-label="Remove ' + esc(m.name) + '" style="padding:2px 8px;font-size:12px">Remove</button></div>' +
        '<div class="look"><canvas width="32" height="56" id="pv-' + esc(m.id) + '" aria-hidden="true"></canvas><button type="button" class="btn ghost" data-wd="mate" data-id="' + esc(m.id) + '">' + icon('gear', 12) + ' Wardrobe</button></div>' +
        '<details class="cust"><summary>Attacking style and shots</summary><div class="srgrid atkgrid">' + atkInner(m.atk) + '</div></details>' +
        '<details class="cust"><summary>Serves and serve receive</summary><div class="srgrid">' + srInner(m.sr) + '</div></details>' +
        SK.map(function (k) {
          if (k === 'def') return '<div class="sl dsl"><span>Defense</span><span class="mini">average of the three below</span><b data-defv="1">' + m.def + '</b></div>' + DSUB.map(function (d) { var v = dsubOf(m, d); return '<label class="sl sub"><span>' + DSL[d] + '</span><input type="range" min="1" max="99" value="' + v + '" data-k="' + d + '" id="sl-' + esc(m.id) + '-' + d + '"><b>' + v + '</b></label>'; }).join('');
          return '<label class="sl"><span>' + SKL[k] + '</span><input type="range" min="1" max="99" value="' + m[k] + '" data-k="' + k + '" id="sl-' + esc(m.id) + '-' + k + '"><b>' + m[k] + '</b></label>';
        }).join('') + '<details class="cust"><summary>Abilities (from their skills)</summary><div class="abauto">' + abAutoHtml(m) + '</div></details></div>';
    }).join('');
    C.roster.forEach(drawPreview);
  }
  // the sandbox: abilities come straight from skill level (no learning), so you can see what a rating buys
  function abAutoHtml(m) {
    var a = autoAb(m);
    return Object.keys(ABC).map(function (cat) {
      var ks = ABK.filter(function (k) { return ABIL[k].c === cat && !ABIL[k].base; });
      return '<div class="mini"><b>' + ABC[cat] + ':</b> ' + ks.map(function (k) { var A = ABIL[k]; return a[k] ? esc(A.n) : '<s' + tipA('Locked', 'Needs ' + (DSL[A.sk] || SKL[A.sk]) + ' ' + A.lv) + '>' + esc(A.n) + ' (' + (DSL[A.sk] || SKL[A.sk]) + ' ' + A.lv + ')</s>'; }).join(', ') + '</div>';
    }).join('') + '<div class="mini">Shots and serves picked above only get used if the skill is high enough.</div>';
  }
  function renderEliLook() {
    $('eliLookGrid').innerHTML = '<button type="button" class="btn" data-wd="eli">' + icon('gear', 12) + ' Open wardrobe</button><div class="mini">Build, hair, clothes and gear, with a big preview.</div>';
    drawEliPreview();
  }
  function drawEliPreview() {
    var g = $('pv-eli').getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 16, 28);
    sprite(g, 8, 27, C.eliLook, tok('--leg'), null, 'idle', 1, false, 0);
  }
  $('eliLookGrid').addEventListener('change', function (e) {
    var k = e.target.dataset.look; if (!k) return;
    C.eliLook[k] = k === 'sk' ? +e.target.value : e.target.value; drawEliPreview(); save();
  });

  /* ---------- wardrobe: one big editor for every character, with a live preview ---------- */
  var WD = { tgt: null, tab: 'body', f: 1, pose: 'idle' };
  var WD_TABS = [['body', 'Body', ['body', 'height', 'sk']], ['hair', 'Hair', ['hair', 'hc']], ['face', 'Face', ['eyes', 'face']], ['top', 'Top', ['top', 'topc', 'team', 'tcw', 'pattern', 'emblem', 'num']],
    ['bottom', 'Bottoms + feet', ['shorts', 'slen', 'spat', 'feet', 'footc']], ['head', 'Head + eyes', ['head', 'headc', 'glasses', 'lens']], ['extras', 'Extras', ['wrist', 'knee', 'sleeve', 'ankle', 'fingers', 'neck', 'ears', 'gearc']]];
  var WD_LORI = [['body', 'Body', ['body', 'height', 'sk']], ['hair', 'Hair', ['hair', 'hc']], ['face', 'Face', ['eyes', 'face']], ['head', 'Head + eyes', ['head', 'headc', 'glasses', 'lens']], ['extras', 'Extras', ['neck', 'ears']], ['side', 'Sideline', ['shirt', 'blanket', 'show']]];
  var WD_POSES = [['idle', 'Stand'], ['ready', 'Ready'], ['pass', 'Pass'], ['set', 'Set'], ['block', 'Block'], ['cock', 'Swing']];
  var WD_HEADK = ['hair', 'eyes', 'face', 'head', 'glasses', 'lens', 'ears', 'neck', 'hc', 'headc'], WD_TORSOK = ['emblem', 'num', 'pattern'], WD_LEGK = ['slen', 'spat'];
  function wdTarget(kind, id) {
    if (kind === 'eli') return { kind: kind, title: 'Bare', look: C.eliLook, J: tok('--leg'), isEli: true, done: function () { if ($('pv-eli')) drawEliPreview(); } };
    if (kind === 'start') return { kind: kind, title: 'Lily', look: pastLook(), J: tok('--leg'), done: function () { renderCM(); } };   // before her career starts (the start screen)
    if (kind === 'clover' && CM) return { kind: kind, title: 'Lily', look: CM.look, J: tok('--leg'), done: function () { renderCM(); } };
    if (kind === 'partner' && CM && CM.partner) return { kind: kind, title: ptFirst(CM), look: ptView(CM).look, J: teamJ(CM.look, tok('--leg')), done: function () { renderCM(); } };
    if (kind === 'lori') return { kind: kind, title: 'Prez and Lily', look: C.fans.lori, J: tok(SHIRTS[C.fans.lori.shirt] || '--good'), lori: true, done: function () { if ($('fansGrid')) renderFans(); if (arena) drawScene(); } };
    var m = C.roster.filter(function (x) { return x.id === id; })[0];
    if (m) return { kind: 'mate', id: id, title: m.name, look: m.look, J: tok('--leg'), done: function () { drawPreview(m); } };
    return null;
  }
  /* The Wardrobe for the match players (Eli, 2026-12-09: 1A). With Characters on mannequin, Lily and her partner are dressed as
     they play: three hairs, two tops, two bottoms, and the colors. The picks are stored in the same look fields the classic
     Wardrobe uses, so saves don't change; the classic choices stay in the save and show again with Characters on classic.
     The top is always the team color (Eli, Dec 15: no separate top color); picking a team color puts an older top color back to "team". */
  var WD_MQ = [['hair', 'Hair', ['hair', 'hc']], ['skin', 'Skin', ['sk']], ['top', 'Top', ['top', 'team']], ['bottom', 'Bottom', ['slen', 'shorts']], ['gear', 'Gear', ['head', 'headc', 'glasses']]];   // gear: the visor and sunglasses (Eli, Dec 17, 4B)
  var WD_MQV = { hair: ['ponytail', 'high ponytail', 'bun', 'braids', 'short', 'bob', 'long', 'curly', 'afro', 'locs'], top: ['tank', 'crop top', 'long sleeve', 'sports bra'], slen: ['regular', 'compression', 'leggings', 'brief'], head: ['none', 'visor'], glasses: ['none', 'sunglasses'] }, WD_MQN = { 'top:sports bra': 'Pro top', 'top:long sleeve': 'Sun shirt', 'slen:regular': 'Shorts', 'slen:compression': 'Bike shorts', 'slen:brief': 'Pro bottom', 'head:none': 'No visor', 'glasses:none': 'No sunglasses' };
  function wdMq(T) { return !!T && (T.kind === 'clover' || T.kind === 'partner' || T.kind === 'start') && mqOn(); }
  // the mannequin piece a saved value shows as (a classic bun is a ponytail here), so the right chip is lit
  function wdMqCur(k, v) { return k === 'hair' ? MQ_HAIRLOOK[MQ_HAIRSTYLE[v] || 'ponytail'] : k === 'top' ? (MQ_PROTOP[v] ? 'sports bra' : MQ_TOP[v] ? v : 'tank') : k === 'slen' ? (MQ_PROBOTTOM[v] ? 'brief' : MQ_BOTTOM[v] ? v : 'regular') : k === 'head' ? (v === 'visor' ? v : 'none') : k === 'glasses' ? (v && v !== 'none' ? 'sunglasses' : 'none') : v; }
  function wdMqColor(k, v, T) {
    if (k === 'sk') return MQ_SKIN[v][0]; if (k === 'hc') return MQ_HAIR[v][1];
    if (k === 'team') return (v === 'auto' ? mqCloth(T.J) : MQ_CLOTH[v])[1];
    if (k === 'topc') return (v === 'team' ? mqCloth(T.look.team !== 'auto' && LPAL[T.look.team] ? T.look.team : T.J) : MQ_CLOTH[v])[1];
    return k === 'shorts' ? MQ_CLOTH[v][1] : null;
  }
  function wdMqDraw(cv, look, J, pose, f, head) {
    var g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    var q = head === 'big' ? 6 : head ? 3 : 2, k = q * 32 / MQ_H;   // q screen pixels per sheet pixel
    g.setTransform(k, 0, 0, k, 0, 0);
    if (!mqDraw(g, (head === 'big' ? 80 : head ? 21 : 26) / k, (head === 'big' ? 250 : head ? 101 : 66) / k, 0, pose, f, 0, null, false, look, J)) MQS.wait.push({ id: 'wardrobe', wd: 1 });   // the sheet is still loading: draw again when it has
  }
  function wdColor(k, v, T) {
    if (wdMq(T)) return wdMqColor(k, v, T);
    if (k === 'sk') return tok('--sk' + v); if (k === 'hc') return v === 'dark' ? tok('--hair') : HAIRC[v]; if (k === 'eyes') return v === 'dark' ? tok('--line') : EYEC[v];
    if (k === 'lens') return v === 'black' ? '#1E1B22' : LENSC[v]; if ((k === 'topc' || k === 'team') && (v === 'team' || v === 'auto')) return T.J; if (k === 'team') return LPAL[v]; if (k === 'shirt') return tok(SHIRTS[v]); if (k === 'blanket') return tok(BLANKETS[v]);
    if (k === 'gearc' && v === 'match headwear') return null; return ['topc', 'shorts', 'footc', 'headc', 'gearc'].indexOf(k) >= 0 ? LPAL[v] : null;
  }
  function wdVals(k) { return wdMq(WD.tgt) && WD_MQV[k] ? WD_MQV[k] : k === 'slen' ? LOOKS.slen.filter(function (v) { return v !== 'brief'; }) : k === 'shirt' ? Object.keys(SHIRTS) : k === 'blanket' ? Object.keys(BLANKETS) : k === 'show' ? ['show', 'hide'] : LOOKS[k]; }
  function wdCur(T, k) { return k === 'shirt' ? T.look.shirt : k === 'blanket' ? C.fans.clover.blanket : k === 'show' ? (C.fans.show ? 'show' : 'hide') : T.look[k]; }
  function wdDraw(cv, look, J, pose, f, head) {
    var g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    if (head === 't') { g.setTransform(4, 0, 0, 4, 0, 0); sprite(g, 6, 15, look, J, null, 'idle', f, false, 0); }
    else if (head === 'l') { g.setTransform(8, 0, 0, 8, 0, 0); sprite(g, 3, 5.2, look, J, null, 'idle', f, false, 0); }   // hips and legs, close up
    else if (head) { g.setTransform(3, 0, 0, 3, 0, 0); sprite(g, 8, 26, look, J, null, 'idle', f, false, 0); }
    else { var sc = cv.width / 16; g.setTransform(sc, 0, 0, sc, 0, 0); sprite(g, 8, 27, look, J, null, pose, f, false, 0); }
  }
  function wdHtml() {
    var T = WD.tgt, mq = wdMq(T), young = mq && (T.kind === 'start' || mqYouth()), tabs = T.lori ? WD_LORI : mq ? WD_MQ : WD_TABS, tab = tabs.filter(function (t) { return t[0] === WD.tab; })[0] || tabs[0]; WD.tab = tab[0];
    var nU = Object.keys(UNL).filter(function (id) { return C.unl && C.unl[id]; }).length;
    var groups = tab[2].map(function (k) {
      var cur = mq ? wdMqCur(k, wdCur(T, k)) : wdCur(T, k), lbl = mq && k === 'slen' ? 'Bottom' : mq && k === 'shorts' ? 'Bottom color' : k === 'shirt' ? "Prez's shirt" : k === 'blanket' ? "Lily's blanket" : k === 'show' ? 'On the sideline' : LOOKL[k];
      var chips = wdVals(k).map(function (v) {
        var col = wdColor(k, v, T), kid = young && (k + ':' + v === 'top:sports bra' || k + ':' + v === 'slen:brief'), open = kid ? false : T.lori && ['shirt', 'blanket', 'show'].indexOf(k) >= 0 ? true : lookOpen(k, v), on = String(cur) === String(v), why = kid ? 'from age 18' : LOCKS[k + ':' + v] ? UNL[LOCKS[k + ':' + v]] : '';
        var name = mq && WD_MQN[k + ':' + v] ? WD_MQN[k + ':' + v] : k === 'sk' ? String(v) : v === 'none' ? 'None' : String(v).charAt(0).toUpperCase() + String(v).slice(1);
        if (mq && !col) return '<button type="button" class="wchip' + (on ? ' on' : '') + (open ? '' : ' lock') + '" data-wk="' + k + '" data-wv="' + esc(String(v)) + '" aria-pressed="' + on + '"' + (open ? '' : ' aria-disabled="true"' + tipA('Locked', 'Unlock: ' + why + '.')) + '><canvas class="wpv m' + (k === 'hair' || k === 'head' || k === 'glasses' ? ' h' : '') + '" width="48" height="' + (k === 'hair' || k === 'head' || k === 'glasses' ? 48 : 68) + '" data-k="' + k + '" data-v="' + esc(String(v)) + '"></canvas><span>' + (open ? '' : icon('lock', 9) + ' ') + esc(name) + '</span></button>';
        var vis = col ? '<i class="wsw" style="background:' + col + '"></i>' : ['show', 'gearc'].indexOf(k) >= 0 ? '' : '<canvas class="wpv' + (WD_HEADK.indexOf(k) >= 0 ? ' h' : WD_TORSOK.indexOf(k) >= 0 ? ' h t' : WD_LEGK.indexOf(k) >= 0 ? ' h l' : '') + '" width="' + (WD_HEADK.indexOf(k) >= 0 || WD_TORSOK.indexOf(k) >= 0 || WD_LEGK.indexOf(k) >= 0 ? 48 : 32) + '" height="' + (WD_HEADK.indexOf(k) >= 0 || WD_TORSOK.indexOf(k) >= 0 || WD_LEGK.indexOf(k) >= 0 ? 48 : 56) + '" data-k="' + k + '" data-v="' + esc(String(v)) + '"></canvas>';
        return '<button type="button" class="wchip' + (on ? ' on' : '') + (open ? '' : ' lock') + (col ? ' col' : '') + '" data-wk="' + k + '" data-wv="' + esc(String(v)) + '" aria-pressed="' + on + '"' + (open ? '' : ' aria-disabled="true"' + tipA('Locked', 'Unlock: ' + why + '.')) + '>' + vis + '<span>' + (open ? '' : icon('lock', 9) + ' ') + esc(name) + '</span></button>';
      }).join('');
      return '<div class="wgrp"><div class="label">' + lbl + '</div><div class="wchips">' + chips + '</div></div>';
    }).join('');
    return '<div class="wdbg" data-wdx="1"></div><div class="wdcard" role="dialog" aria-modal="true" aria-label="Wardrobe: ' + esc(T.title) + '">' +
      '<div class="wdhead"><div><span class="px">WARDROBE</span><b>' + esc(T.title) + '</b></div>' + (mq && CM && CM.partner ? '<div class="wdwho">' + [['clover', 'Lily'], ['partner', ptFirst(CM)]].map(function (w) { return '<button type="button" class="btn ghost' + (T.kind === w[0] ? ' on' : '') + '" data-wwho="' + w[0] + '">' + esc(w[1]) + '</button>'; }).join('') + '</div>' : '') + '<span class="mini"' + tipA('Unlocks', 'Many emblems, hair colors and accessories unlock through achievements in Lily\'s Career and Bare\'s Rec Career. The Simulator never unlocks anything.') + '>' + icon('star', 10) + ' ' + nU + ' / ' + Object.keys(UNL).length + ' unlocks</span><button type="button" class="btn" data-wdx="1">Done</button></div>' +
      '<div class="wdbody"><div class="wdstage"><canvas id="wdBig" width="160" height="280" aria-label="Preview of ' + esc(T.title) + '"></canvas><div class="wdpose">' +
      WD_POSES.map(function (q) { return '<button type="button" class="btn ghost' + (WD.pose === q[0] ? ' on' : '') + '" data-wpose="' + q[0] + '">' + q[1] + '</button>'; }).join('') + '<button type="button" class="btn ghost" data-wturn="1">Turn</button></div></div>' +
      '<div class="wdopts"><div class="wdtabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" class="wtab" aria-selected="' + (t[0] === WD.tab) + '" data-wtab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div class="wdlist">' + groups + '</div></div></div></div>';
  }
  function wdRender() {
    var box = $('wardrobe'); if (!box) { box = document.createElement('div'); box.id = 'wardrobe'; document.body.appendChild(box); }
    var sc = box.querySelector('.wdlist') ? box.querySelector('.wdlist').scrollTop : 0;
    box.innerHTML = wdHtml(); box.hidden = false; document.body.classList.add('wd-on');
    var T = WD.tgt;
    if (wdMq(T)) { wdMqDraw($('wdBig'), T.look, T.J, WD.pose, WD.f, 'big'); box.querySelectorAll('canvas.wpv').forEach(function (cv) { var L = Object.assign({}, T.look); L[cv.dataset.k] = cv.dataset.v; wdMqDraw(cv, L, T.J, 'idle', 1, cv.classList.contains('h')); }); }
    else wdDraw($('wdBig'), T.lori ? Object.assign({}, T.look) : T.look, T.lori ? tok(SHIRTS[T.look.shirt] || '--good') : T.J, WD.pose, WD.f, false);
    if (!wdMq(T)) box.querySelectorAll('canvas.wpv').forEach(function (cv) { var k = cv.dataset.k, v = k === 'sk' ? +cv.dataset.v : cv.dataset.v, L = Object.assign({}, T.look); L[k] = v; wdDraw(cv, L, T.J, 'idle', 1, cv.classList.contains('t') ? 't' : cv.classList.contains('l') ? 'l' : cv.classList.contains('h')); });
    var li = box.querySelector('.wdlist'); if (li) li.scrollTop = sc;
  }
  function openWardrobe(kind, id) { var T = wdTarget(kind, id); if (!T) return; WD.tgt = T; WD.tab = wdMq(T) ? 'hair' : 'body'; WD.pose = 'idle'; WD.f = 1; sfx('blip', 0.8); wdRender(); var d = $('wardrobe').querySelector('[data-wdx].btn'); if (d) d.focus(); }
  function closeWardrobe() { var box = $('wardrobe'); if (box) { box.hidden = true; box.innerHTML = ''; } document.body.classList.remove('wd-on'); if (WD.tgt && WD.tgt.done) WD.tgt.done(); WD.tgt = null; save(); }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-wd]'); if (o) { openWardrobe(o.dataset.wd, o.dataset.id); return; }
    if (!WD.tgt || !e.target.closest('#wardrobe')) return;
    var b = e.target.closest('[data-wdx],[data-wk],[data-wtab],[data-wpose],[data-wturn],[data-wwho]'); if (!b) return;
    if (b.dataset.wwho) { var T2 = wdTarget(b.dataset.wwho); if (T2) { WD.tgt = T2; wdRender(); } return; }
    if (b.dataset.wdx) { closeWardrobe(); return; }
    if (b.dataset.wtab) { WD.tab = b.dataset.wtab; wdRender(); var l2 = $('wardrobe').querySelector('.wdlist'); if (l2) l2.scrollTop = 0; return; }
    if (b.dataset.wpose) { WD.pose = b.dataset.wpose; wdRender(); return; }
    if (b.dataset.wturn) { WD.f = -WD.f; wdRender(); return; }
    var k = b.dataset.wk, v = k === 'sk' ? +b.dataset.wv : b.dataset.wv, T = WD.tgt;
    if (b.classList.contains('lock')) { sfx('blip', 0.4); return; }
    if (k === 'shirt') T.look.shirt = v; else if (k === 'blanket') C.fans.clover.blanket = v; else if (k === 'show') C.fans.show = v === 'show'; else { T.look[k] = v; if (k === 'team' && wdMq(T)) T.look.topc = 'team'; }   // match players' tops are always the team color (Eli, Dec 15)
    sfx('blip', 0.9); wdRender(); save();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && WD.tgt) closeWardrobe(); });
  function fansGridHtml() {
    var F = C.fans;
    var sel = function (id, key, map, val, lbl) {
      return '<label class="lk"><span>' + lbl + '</span><select id="' + id + '" data-fan="' + key + '">' + Object.keys(map).map(function (v) { return '<option value="' + v + '"' + (v === val ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></label>';
    };
    return '<label class="lk"><span>Sideline</span><select id="fan-show" data-fan="show"><option value="1"' + (F.show ? ' selected' : '') + '>Show them</option><option value="0"' + (F.show ? '' : ' selected') + '>Hide them</option></select></label>' +
      '<button type="button" class="btn" data-wd="lori">' + icon('gear', 12) + ' Open wardrobe</button>';
  }
  function renderFans() { $('fansGrid').innerHTML = fansGridHtml(); drawFansPreview(); }
  function drawFansPreview() {
    var g = $('pv-fans').getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 16, 28);
    drawFan(g, 8, 27, false, 0);
  }
  $('fansGrid').addEventListener('change', function (e) {
    var t = e.target, F = C.fans;
    if (t.dataset.look) F.lori[t.dataset.look] = t.dataset.look === 'sk' ? +t.value : t.value;
    else if (t.dataset.fan === 'show') F.show = t.value === '1';
    else if (t.dataset.fan === 'shirt') F.lori.shirt = t.value;
    else if (t.dataset.fan === 'blanket') F.clover.blanket = t.value;
    drawFansPreview(); if (arena) drawScene(); save();
  });
  // Prez holding Lily in a wrap. Cheering = arms up, with a heart.
  function drawFan(g, X, Y, cheer, t) {
    var F = C.fans, L = F.lori;
    var bob = cheer && Math.floor(t / 140) % 2 ? 1 : 0;
    Y -= bob;
    sprite(g, X, Y, L, tok(SHIRTS[L.shirt]), null, cheer ? 'block' : 'hold', 1, false, t);
    var tTop = Y - 9, BK = tok(BLANKETS[F.clover.blanket]), S = tok('--sk' + (L.sk || 2));
    px(g, X - 1, tTop + 2, 5, 5, BK); px(g, X - 1, tTop + 6, 5, 1, shade(BK, 0.8));
    px(g, X, tTop, 3, 3, S); px(g, X, tTop - 1, 2, 1, tok('--hair')); px(g, X + 2, tTop + 1, 1, 1, tok('--line'));
    if (cheer) { px(g, X + 3, tTop + 2, 1, 1, S); var hy = tTop - 18, PK = tok('--pink'); px(g, X - 2, hy, 2, 1, PK); px(g, X + 1, hy, 2, 1, PK); px(g, X - 2, hy + 1, 5, 1, PK); px(g, X - 1, hy + 2, 3, 1, PK); px(g, X, hy + 3, 1, 1, PK); }
  }
  function drawPreview(m) {
    var c = $('pv-' + m.id); if (!c) return;
    var g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 16, 28);
    sprite(g, 8, 27, m.look, tok('--leg'), null, 'idle', 1, false, 0);
  }
  $('roster').addEventListener('change', function (e) {
    if (e.target.dataset.atk) {
      var ca = e.target.closest('.mate'), ma = C.roster.filter(function (x) { return x.id === ca.dataset.id; })[0]; if (!ma) return;
      atkApply(ma.atk, e.target); ca.querySelector('.atkgrid').innerHTML = atkInner(ma.atk); renderMates(); save(); return;
    }
    if (e.target.dataset.sr) {
      var cd = e.target.closest('.mate'), mm = C.roster.filter(function (x) { return x.id === cd.dataset.id; })[0]; if (!mm) return;
      srApply(mm.sr, e.target); cd.querySelector('.srgrid:not(.atkgrid)').innerHTML = srInner(mm.sr); renderMates(); save(); return;
    }
    var k = e.target.dataset.look; if (!k) return;
    var card = e.target.closest('.mate'); var m = C.roster.filter(function (x) { return x.id === card.dataset.id; })[0]; if (!m) return;
    m.look[k] = k === 'sk' ? +e.target.value : e.target.value; drawPreview(m); save();
  });
  $('roster').addEventListener('change', function (e) { if (!e.target.dataset || !e.target.dataset.mg) return; var cd = e.target.closest('.mate'), mm = cd && C.roster.filter(function (x) { return x.id === cd.dataset.id; })[0]; if (!mm) return; mm.g = e.target.value === 'f' ? 'f' : 'm'; save(); });
  $('roster').addEventListener('input', function (e) {
    var card = e.target.closest('.mate'); if (!card) return;
    var m = C.roster.filter(function (x) { return x.id === card.dataset.id; })[0]; if (!m) return;
    var k = e.target.dataset.k; if (e.target.dataset.mg) return;
    if (k === 'name') { m.name = e.target.value.slice(0, 24) || 'Teammate'; renderMates(); }
    else if (k && DSL[k]) {
      DSUB.forEach(function (d) { if (m[d] == null) m[d] = dsubOf(m, d); });
      m[k] = +e.target.value; e.target.nextElementSibling.textContent = m[k];
      m.def = Math.round((m.rd + m.dg + m.ef) / 3); card.querySelector('[data-defv]').textContent = m.def;
      card.querySelector('.chip').textContent = mateChip(m); card.querySelector('.abauto').innerHTML = abAutoHtml(m); renderMates();
    }
    else if (k) { m[k] = +e.target.value; e.target.nextElementSibling.textContent = m[k]; card.querySelector('.chip').textContent = mateChip(m); var aa = card.querySelector('.abauto'); if (aa) aa.innerHTML = abAutoHtml(m); renderMates(); }
    save();
  });
  $('roster').addEventListener('click', function (e) {
    var ab = e.target.closest('button[data-atk]');
    if (ab) {
      var ca = ab.closest('.mate'), ma = C.roster.filter(function (x) { return x.id === ca.dataset.id; })[0]; if (!ma) return;
      if (atkApply(ma.atk, ab)) { ca.querySelector('.atkgrid').innerHTML = atkInner(ma.atk); renderMates(); save(); }
      return;
    }
    var sb = e.target.closest('button[data-sr]');
    if (sb) {
      var cd = sb.closest('.mate'), mm = C.roster.filter(function (x) { return x.id === cd.dataset.id; })[0]; if (!mm) return;
      if (srApply(mm.sr, sb)) { cd.querySelector('.srgrid:not(.atkgrid)').innerHTML = srInner(mm.sr); renderMates(); save(); }
      return;
    }
    var b = e.target.closest('[data-rm]'); if (!b) return;
    var card = b.closest('.mate'); var id = card.dataset.id;
    if (b.dataset.confirm !== '1') { b.dataset.confirm = '1'; b.textContent = 'Tap to confirm'; return; }
    C.roster = C.roster.filter(function (m) { return m.id !== id; });
    renderRoster(); renderMates(); save();
  });
  $('addMate').addEventListener('click', function () {
    var p = { id: 'm' + Date.now().toString(36), name: 'New teammate' };
    SK.forEach(function (k) { p[k] = 45; });
    p.look = Object.assign({}, BASE_LOOK);
    p.sr = cleanSR(p.sr); p.atk = cleanATK(p.atk); C.roster.push(p); renderRoster(); renderMates(); save();
  });


  /* ---------- opponent identities: real team types, each with a plan you can learn to beat ---------- */
  var OPP_ID = {
    sky: { n: 'Skyballers', min: 3.5, w: 1, d: 'Skyball whenever there is sun or wind, always at the weaker passer.', tip: 'Call it early and pass it high to the middle; a safe pass beats a perfect one. It is worst on the sun side, so expect it most there.' },
    wall: { n: 'Big Block + Fast Defender', min: 4, w: 1.2, d: 'One tall blocker who never leaves the net, one defender who covers everything behind.', tip: 'Do not swing into the block: roll or cut around it, and go high line when he takes angle. Serve the blocker so he has to pass, then get to the net. (Game plan: Offense = Place shots.)' },
    shot: { n: 'Shot Makers', min: 0, w: 1.2, d: 'Rarely swing hard. Rolls, pokes, cuts and high line into open sand.', tip: 'Defender stays home and reads the shoulder instead of guessing early. Pull off the net on their shots and let them hit soft into your defense. (Game plan: block call 5 · Pull first.)' },
    bang: { n: 'Bangers', min: 0, w: 1.2, d: 'Swing hard at everything and serve tough. Lots of kills, lots of errors.', tip: 'Stay up and block their favorite swing; never pull against hitters this hard. Dig deep and make them swing one more time, the errors pile up. (Game plan: keep block calls on Read or 1/2.)' },
    ace: { n: 'Ace Hunters', min: 3, w: 1, d: 'Tough serves at the weaker passer, every single time.', tip: 'Win the side-out battle: the targeted passer sets their feet early and passes to the middle, and the partner takes more court. This one is decided by your weaker passer.' },
    vet: { n: 'Old Pros', min: 3, w: 0.9, d: 'Steady veterans: safe serves to your weak spot, clean sets, the option on two. They never beat themselves.', tip: 'Swing hard: veterans read shots all day, so make them dig heat. They will not give you free points, so keep rallies alive. Watch the setter on tight passes. (Game plan: Offense = Swing hard.)' },
    head: { n: 'Talented Head Cases', min: 0, w: 0.8, d: 'Better on paper, but one of them falls apart when a run goes against them.', tip: 'Serve tough at the shakier head (named in the scouting) and start fast. A 3-0 run can flip the whole set. (Game plan: Serve = Go tough, target Shakiest head.)' }
  };
  function pickIdn(tv, styleOnly) {
    if (rnd() < 0.18) return null;   // some teams just play
    var ks = Object.keys(OPP_ID).filter(function (k) { return tv >= OPP_ID[k].min && !(styleOnly && k === 'head'); });   // head cases are a skill profile, not a style
    return ks.length ? ks[pick(ks, function (k) { return OPP_ID[k].w; })] : null;
  }
  // style changes always apply; skill shifts only when `skills` (Sim keeps the numbers on the cards true)
  function applyIdn(ps, k, skills) {
    if (!k || !OPP_ID[k] || ps.length !== 2) return ps;
    var bump = function (p, o) { if (skills) Object.keys(o).forEach(function (s2) { p[s2] = clamp(p[s2] + o[s2], 3, 97); }); };
    var srv = function (p, add, pref) { var can = (p.sr && p.sr.can) || ['basic', 'float']; if (add && can.indexOf(add) < 0) can = SVT.filter(function (t) { return can.indexOf(t) >= 0 || t === add; }); p.sr = Object.assign({}, p.sr, { can: can, pref: pref === 'top' ? can[can.length - 1] : pref || p.sr.pref }); delete p.sr.pri; };
    var atk = function (p, style, extra, pri) { var can = ((p.atk && p.atk.can) || DEF_ATK.can).slice(); (extra || []).forEach(function (t) { if (can.indexOf(t) < 0) can.push(t); }); can = ATT.filter(function (t) { return can.indexOf(t) >= 0; }); p.atk = { can: can, style: style, fav: (pri || []).filter(function (t) { return can.indexOf(t) >= 0; })[0] || p.atk.fav }; var pr = (pri || []).filter(function (t) { return can.indexOf(t) >= 0; }); if (pr.length) p.atk.pri = pr; };
    var tv = ps[0].tv || 5;
    if (k === 'sky') ps.forEach(function (p) { srv(p, 'sky', 'sky'); bump(p, { serve: 4, pass: -2 }); });
    else if (k === 'wall') { var b = ps[0].block + ps[0].hit >= ps[1].block + ps[1].hit ? 0 : 1, d = 1 - b; bump(ps[b], { block: 5, def: -6 }); bump(ps[d], { def: 6, block: -10 }); ps._blk = b; }
    else if (k === 'shot') ps.forEach(function (p) { atk(p, 'placement', ['roll', 'poke'].concat(p.hit >= 45 ? ['highline'] : []).concat(p.hit >= 58 ? ['cut'] : []), ['roll', 'highline', 'cut', 'poke']); bump(p, { hit: -2, set: 4, def: 3 }); });
    else if (k === 'bang') ps.forEach(function (p) { atk(p, 'power', p.hit >= 45 ? ['line'] : [], rnd() < 0.6 ? ['cross', 'line'] : ['line', 'cross']); srv(p, null, 'top'); bump(p, { hit: 4, pass: -4, mental: -5, serve: 1 }); });
    else if (k === 'ace') ps.forEach(function (p) { srv(p, null, 'top'); bump(p, { serve: 10, pass: -2 }); });
    else if (k === 'vet') ps.forEach(function (p) { bump(p, { set: 4, pass: 4, mental: 10, def: 4, hit: -2, serve: -3, block: -3 }); atk(p, 'balanced', ['roll', 'poke'], ['cross', 'roll']); });
    else if (k === 'head') { var hc = ps[0].mental <= ps[1].mental ? 0 : 1; ps.forEach(function (p, i) { bump(p, i === hc ? { serve: 4, pass: 4, set: 4, hit: 5, block: 4, def: 4, mental: -26 } : { serve: 2, pass: 2, set: 2, hit: 2, block: 2, def: 2, mental: -4 }); }); }
    return ps;
  }
  // the plan the other team plays to; read by the rally engine as plan.opp
  function idnPlan(k, ps) {
    if (!k || !OPP_ID[k]) return null;
    var P = { id: k };
    if (k === 'sky') { P.serve = 'weak'; P.tgs = ['pass']; }
    else if (k === 'wall') { P.blk = ps && ps._blk != null ? ps._blk : ps ? (ps[0].block >= ps[1].block ? 0 : 1) : 0; P.calls = ['angle', 'line']; }
    else if (k === 'shot') { P.off = 'place'; P.calls = ['pull', 'read']; }
    else if (k === 'bang') { P.off = 'power'; P.serve = 'tough'; }
    else if (k === 'ace') { P.serve = 'tough'; P.tgs = ['pass']; }
    else if (k === 'vet') { P.serve = 'safe'; P.tgs = ['pass']; P.opt = 'often'; }
    else if (k === 'head') { P.serve = 'tough'; P.tgs = ['mental', 'pass']; }
    return P;
  }
  function idnLine(k) { var I = OPP_ID[k]; return I ? I.n + ': ' + I.d : ''; }

