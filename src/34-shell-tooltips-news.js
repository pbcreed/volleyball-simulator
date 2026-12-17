  /* ================= v107: strategy-game layout (desktop and a separate phone layout) ================= */
  var LAYQ = matchMedia('(min-width: 900px)');
  function LAY() { return (LAYQ || matchMedia('(min-width: 900px)')).matches ? 'desk' : 'phone'; }
  function layApply() { document.documentElement.setAttribute('data-lay', LAY()); }
  layApply();
  function layRerender() { layApply(); tipCloseAll(); try { if (typeof tab !== 'undefined' && tab === 'cm') renderCM(); } catch (e) {} }
  if (LAYQ.addEventListener) LAYQ.addEventListener('change', layRerender); else if (LAYQ.addListener) LAYQ.addListener(layRerender);

  /* ---- glossary for nested tooltips: [[key]] or [[key|label]] inside any tooltip text opens its own tooltip ---- */
  var GLOSS = {
    hlnotable: { l: 'Notable play', d: 'Highlights only count Lily\'s own plays. A notable play is one of hers: a kill (including a joust she wins outright), an ace or service winner, a stuff block, or a great dig, a pancake, or a clean (OK or perfect) dig that is diving or on a hard-driven ball. A point her partner wins on her own never counts.' },
    energy: { l: 'Energy', d: 'How fresh she is, 0 to 100. Training costs energy, [[recovery]] gives some back. Low energy means less XP (x0.45 when drained, up to x1.1 fresh), worse play in matches, and three times the [[injury]] risk under 25.' },
    injury: { l: 'injury risk', d: 'The chance of getting hurt this week. Jumping work (plyos, blocking, hitting, sand) loads the knees; hitting and serving load the shoulder. It climbs steeply past the [[budget|hours budget]], when [[energy]] is under 25 and during growth spurts. [[recovery|Recovery]] lowers it.' },
    recovery: { l: 'Recovery', d: 'Sleep, mobility and easy days. Each hour (up to 3) cuts injury risk by 10% and gives back about 2.5 [[energy]]. In your Quest Log, sleep and mobility sessions count here.' },
    budget: { l: 'hours budget', d: 'How many hours a week she realistically has: about 8 in youth club, 12 in high school club, 20 in college (the college in-season limit), 25 as a pro. Going over is allowed but drains [[energy]] and raises [[injury]] risk steeply.' },
    load: { l: 'training load', d: 'Weighted hours: plyos count 1.6, blocking and hitting 0.9, serving 0.6, strength 0.5, sand speed and conditioning 0.4, defense 0.3, passing and setting 0.15. Compared with half the [[budget|hours budget]].' },
    xp: { l: 'XP', d: 'Skill experience. A skill point costs 24 + 2.6 x its level. The first hours in a skill each week count most, and a week only absorbs so much in total. XP is then scaled by [[energy]], age, distance from the [[ceiling]] and the [[practice|practice grade]].' },
    ceiling: { l: 'ceiling', d: 'The highest a skill can realistically go (the red tick). Growth slows as a skill gets close to it. A [[spec|specialization]] raises the ceiling of its skills by 4 per tier.' },
    practice: { l: 'practice grade', d: 'The first training week of each month plays a practice. A to D, it sets XP for the whole month (-5% to +15%) and how she starts matches until the next practice.' },
    spec: { l: 'specialization', d: 'An identity picked at 16, in college and as a pro. Each tier gives +20%/+28%/+36% XP in its skills, +4 [[ceiling]] per tier and a unique [[ability]] that gets stronger (x1, x1.5, x1.9).' },
    ability: { l: 'ability', d: 'A learned move: a serve, a shot, a block call or a special trick. New ones are shaky at first and get reliable with match reps.' },
    ovr: { l: 'OVR', d: 'Overall rating: the average of the seven skills (serve, pass, set, hit, block, defense, mental).' },
    tv: { l: 'CourtRating', d: 'A real-world style level rating (about 0 to 13). Rec B players sit around 3 to 4, Open players 6 to 7, top pros 10+.' },
    chem: { l: 'chemistry', d: 'How well the pair works together, 0 to 100: the average of [[com|Communication]], [[tru|Trust]] and [[rhy|Rhythm]]. Each part can rise and fall.' },
    com: { l: 'Communication', d: 'Talking on court, 0 to 100: cleaner block calls and seam calls, and a little better serve receive. Builds with every match and week together; rusts after six weeks without a match.' },
    tru: { l: 'Trust', d: 'Belief in each other, 0 to 100: morale, and how errors land. Wins build it most, losses a little; a losing run, a missed season goal and saying no to her cost some.' },
    rhy: { l: 'Rhythm', d: 'The set and the hit connecting, 0 to 100: better sets. Builds with matches and training days together (Train > Week); fades in a training week apart.' },
    steps: { l: 'named steps', d: 'Each part of chemistry has three steps, at 30, 60 and 90. A part gives nothing in a match below its first step, and each step gives more: Communication sharpens block and seam calls and adds to Pass, Trust adds to Mental, Rhythm adds to Set, for both players. A step is lost if the part falls back under it.' },
    friend: { l: 'friend on tour', d: 'A player on another team who gets along with Lily. A friendship starts from the record: two meetings with a player at her level whose personality does not clash with hers. Every third training week, while they play at the same level and Lily is fit, they train together: one skill Lily would have trained alone counts as trained with someone, and she passes on a scouting note about one of Lily\'s rivals. In a match she is an opponent like any other. One friend at a time; a friend never becomes a rival.' },
    fit: { l: 'click and clash', d: 'Every player has one of eight personalities. Two that click start a partnership with more chemistry, build it 30% faster and lose it 30% slower. Two that clash start lower, build 30% slower and lose it 30% faster. Everyone else is neutral. It changes nothing else in a match.' },
    cside: { l: 'court side', d: 'Each player prefers the left or the right side. On her off side a player passes and hits up to 3 points worse, less as comfort builds there (+4% a match). The pair chooses who plays where on the Team page.' },
    rank: { l: 'ranking points', d: 'Points from event finishes, scaled by how big the event is. A result counts for 365 days. Pro and college rank teams like the World Federation: a team\'s best 8 results together; entry lists and seeds add each player\'s best 3 of their last 4. Youth ranks each player on her own: her best 4 results in her age group.' },
    reach: { l: 'reach', d: 'Standing reach: about 1.33 x height. Add the vertical to get the touch, and compare it with the net to see how far above it she can hit and block.' },
    vert: { l: 'vertical', d: 'Jump height on a hard court. Sand takes about 15% off. Plyos and strength raise it toward a personal limit; heavy leg work right before an event lowers it that week.' },
    cond: { l: 'conditioning', d: 'Engine. Higher conditioning makes training hours cheaper in [[energy]] and slows fatigue late in long rallies and third sets.' },
    str: { l: 'strength', d: 'Raises hitting power and blocking, and supports the [[vert|vertical]]. Builds slowly and fades without upkeep.' },
    spd: { l: 'sand speed', d: 'First-step quickness in sand. Helps defense, chasing shanks and getting to the ball on time.' },
    fatigue: { l: 'fatigue', d: 'Builds with every rally in a match. Better [[cond|conditioning]] slows it; tired players hit, jump and move worse late.' },
    stress: { l: 'stress', d: 'If Family or Work drops under 30, Bare is stressed: x0.8 XP and slightly worse in matches. Keeping both at 50 or more gives +8% XP.' },
    realweek: { l: 'real week', d: 'A week Bare actually logged in his Quest Log. It plays out as logged: dates and counts only, never written notes.' },
    cont: { l: 'Continue', d: 'Advances week by week until something needs you: a decision, a match or event, an injury, a new ability ready to learn, a specialization pick or low energy.' }
  };
  function glRich(s) {
    return esc(s).replace(/\n/g, '<br>').replace(/\[\[([A-Za-z0-9_]+)(?:\|([^\]]+))?\]\]/g, function (m, k, l) { var G = GLOSS[k]; return G ? '<span class="gl" tabindex="0" data-g="' + k + '">' + (l || G.l) + '</span>' : (l || k); });
  }
  function glPlain(s) { return String(s || '').replace(/\[\[([A-Za-z0-9_]+)(?:\|([^\]]+))?\]\]/g, function (m, k, l) { return l || (GLOSS[k] ? GLOSS[k].l : k); }); }

  /* ---- tooltip stack (computer) and bottom-sheet stack (phone / touch) ---- */
  TIPS.stack = []; TIPS.sheet = []; TIPS.touch = false;
  // like Crusader Kings III (Eli, Dec 7): a tip waits before it opens, closes as soon as the pointer leaves what it explains,
  // and only after resting on that a while longer does it lock (the bar along its bottom fills): a locked tip stays open
  // while the pointer is on it, so its underlined words can open their own tips. An unlocked tip never catches the pointer.
  var TIP_WAIT = 650, TIP_NEXT = 350, TIP_LOCK = 1100;
  function tipSheetMode() { return LAY() === 'phone' || TIPS.touch; }
  function tipLevel(i) { while (TIPS.stack.length <= i) { var e = document.createElement('div'); e.className = 'tipbox'; e.setAttribute('role', 'tooltip'); e.hidden = true; e.dataset.lv = TIPS.stack.length; TIPS.stack.push(e); } var host = document.fullscreenElement || document.body; if (TIPS.stack[i].parentNode !== host) host.appendChild(TIPS.stack[i]); return TIPS.stack[i]; }
  function tipBox() { return tipLevel(0); }
  function tipPlace(e, r, side) {
    var w = e.offsetWidth, hh = e.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight, x, y;
    if (side) { x = r.right + 8; if (x + w > vw - 8) x = Math.max(8, r.left - w - 8); y = clamp(r.top - 6, 8, vh - hh - 8); }
    else { x = clamp(r.left + r.width / 2 - w / 2, 8, vw - w - 8); y = r.bottom + 12; if (y + hh > vh - 8) y = Math.max(8, r.top - hh - 12); }
    e.style.left = x + 'px'; e.style.top = y + 'px';
  }
  function tipShow(t, ask) {
    var s = t && t.getAttribute('data-tip'); if (!s) return;
    var h = t.getAttribute('data-tiph');
    if (tipZone(t) && (!tipOk(t, ask ? 'ask' : 'hover') || (tipSheetMode() && !TIPM.ex))) return;   // match screen rules (below)
    tipSeen(t);
    if (tipSheetMode()) { sheetOpen(h, s, true); return; }
    tipCloseFrom(1); var e = tipLevel(0);
    e.innerHTML = (h ? '<b>' + esc(h) + '</b>' : '') + glRich(s); e.classList.remove('lock'); e.hidden = false; TIPS.tgt = t;
    tipPlace(e, t.getBoundingClientRect(), false);
    clearTimeout(TIPS.lockT); TIPS.lockT = setTimeout(function () { if (TIPS.tgt === t && !e.hidden && t.matches(':hover')) e.classList.add('lock'); }, TIP_LOCK);
  }
  function tipOpenGl(g) {
    var G = GLOSS[g.dataset.g], box = g.closest('.tipbox'); if (!G || !box) return;
    var lv = +box.dataset.lv + 1; tipCloseFrom(lv + 1); var e = tipLevel(lv);
    e.innerHTML = '<b>' + esc(G.l.charAt(0).toUpperCase() + G.l.slice(1)) + '</b>' + glRich(G.d); e.classList.add('lock'); e.hidden = false;   // opened from a locked tip, so it is locked too
    tipPlace(e, box.getBoundingClientRect(), true);
  }
  function tipCloseFrom(i) { for (var k = i; k < TIPS.stack.length; k++) TIPS.stack[k].hidden = true; }
  function tipHovered() { return TIPS.stack.some(function (e) { return !e.hidden && e.matches(':hover'); }) || (TIPS.tgt && TIPS.tgt.isConnected && TIPS.tgt.matches(':hover')); }
  function tipHide() { clearTimeout(TIPS.timer); TIPS.pend = null; tipCharge(null); clearTimeout(TIPS.hideT); var lk = TIPS.stack[0] && TIPS.stack[0].classList.contains('lock'); TIPS.hideT = setTimeout(function () { if (tipHovered()) return; clearTimeout(TIPS.lockT); tipCloseFrom(0); TIPS.tgt = null; TIPS.lastHide = Date.now(); }, lk ? 260 : 40); }   // unlocked: gone almost at once
  function tipCloseAll() { clearTimeout(TIPS.timer); tipCloseFrom(0); TIPS.tgt = null; sheetClose(); }
  document.addEventListener('mouseover', function (e) {
    var g = e.target.closest && e.target.closest('.tipbox .gl'); clearTimeout(TIPS.glT);
    if (g) { TIPS.glT = setTimeout(function () { tipOpenGl(g); }, 160); return; }
    var bx = e.target.closest && e.target.closest('.tipbox'); if (bx) { clearTimeout(TIPS.hideT); tipCloseFrom(+bx.dataset.lv + 2); }
  });
  document.addEventListener('focusin', function (e) { var g = e.target.closest && e.target.closest('.tipbox .gl'); if (g) tipOpenGl(g); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && (TIPS.sheet.length || TIPS.stack.some(function (x) { return !x.hidden; }))) { if (TIPS.sheet.length) sheetBack(); else tipCloseAll(); e.stopPropagation(); } }, true);
  document.addEventListener('pointerdown', function (e) { TIPS.touch = e.pointerType === 'touch'; }, true);
  // phone: tapping something that only explains (not a button, link or field) opens its sheet; buttons keep press-and-hold
  document.addEventListener('click', function (e) {
    if (!tipSheetMode()) return;
    var t = e.target.closest && e.target.closest('[data-tip]'); if (!t || e.target.closest('#tipSheet')) return;
    if (tipZone(t) && (!TIPM.ex || !tipOk(t, 'ask'))) return;   // in the match a tap explains only in "?" mode
    if (e.target.closest('button, a, input, select, label, summary, [data-act], [data-ec]') && !t.matches('.infoc, .tt, .bchip')) return;
    e.preventDefault(); e.stopPropagation(); tipSeen(t); sheetOpen(t.getAttribute('data-tiph'), t.getAttribute('data-tip'), true);
  }, true);
  function sheetEl() { var s = $('tipSheet'); if (!s) { s = document.createElement('div'); s.id = 'tipSheet'; s.hidden = true; s.innerHTML = '<div class="tsBack" data-ts="close"></div><section class="tsCard" role="dialog" aria-modal="true"></section>'; document.body.appendChild(s); } var host = document.fullscreenElement || document.body; if (s.parentNode !== host) host.appendChild(s); return s; }
  function sheetOpen(h, s, reset) { if (reset) TIPS.sheet = []; TIPS.sheet.push({ h: h || '', s: s }); sheetDraw(); }
  function sheetBack() { TIPS.sheet.pop(); if (TIPS.sheet.length) sheetDraw(); else sheetClose(); }
  function sheetClose() { TIPS.sheet = []; var s = $('tipSheet'); if (s) s.hidden = true; }
  function sheetDraw() {
    var s = sheetEl(), top = TIPS.sheet[TIPS.sheet.length - 1], card = s.querySelector('.tsCard'), n = TIPS.sheet.length;
    card.setAttribute('aria-label', top.h || 'Details');
    card.innerHTML = '<div class="tsHd">' + (n > 1 ? '<button type="button" class="tsBtn" data-ts="back" aria-label="Back">&#8249;</button>' : '') + '<span class="tsCrumb">' + TIPS.sheet.map(function (x, i) { return i === n - 1 ? '<b>' + esc(x.h || 'Details') + '</b>' : esc(x.h || '...'); }).join(' &#8250; ') + '</span><button type="button" class="tsBtn" data-ts="close" aria-label="Close">&#10005;</button></div>' +
      '<div class="tsBody">' + glRich(top.s) + '</div>' + (/\[\[/.test(top.s) ? '<div class="tsHint">Tap an underlined word for its own explanation.</div>' : '');
    s.hidden = false; s.classList.remove('in'); void s.offsetWidth; s.classList.add('in');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ts]'); if (b) { e.preventDefault(); if (b.dataset.ts === 'back') sheetBack(); else sheetClose(); return; }
    var g = e.target.closest && e.target.closest('#tipSheet .gl, .tipbox .gl'); if (!g) return;
    var G = GLOSS[g.dataset.g]; if (!G) return; e.preventDefault();
    if (g.closest('#tipSheet')) sheetOpen(G.l.charAt(0).toUpperCase() + G.l.slice(1), G.d, false); else tipOpenGl(g);
  });

  /* ---- match screen tooltips (Eli, Dec 8: picks 1B, 2B, 3D, 4B, 5A, 5B, 5C, 6C) ----
     Only inside the match (#arena, Key Rallies included); the rest of the game keeps the tips above unchanged.
     - no tooltips while the ball is in play (paused, a key rally decision and the results screen still explain)
     - buttons never explain themselves: their words say what they do
     - a small "i" marks what explains itself; a sand line fills under it while its tip is on the way (longer wait)
     - "learn once" tips (data-tipo) stop opening on hover after TIPM.seen looks; a click (a tap in "?" mode) still opens them.
       The count is kept on this device only (localStorage 'eli-tipseen'), never in the save.
     - phone: taps explain only in "?" mode, which also outlines everything that explains itself */
  var TIPM = { wait: 1200, next: 700, seen: 3, key: 'eli-tipseen', n: null, ex: false, live: null };
  function tipZone(t) { return !!(t && t.closest && t.closest('#arena')); }
  function tipLive() { return !!(play && !play.done && !paused && !(play.kr && play.kr.d)); }   // the ball is in play (a key rally's step clips too)
  function tipSeenN() { if (!TIPM.n) { try { TIPM.n = JSON.parse(localStorage.getItem(TIPM.key) || '{}') || {}; } catch (e) { TIPM.n = {}; } } return TIPM.n; }
  function tipFaded(t) { var k = t.getAttribute('data-tipo'); return !!k && (tipSeenN()[k] || 0) >= TIPM.seen; }
  function tipSeen(t) {
    var k = t.getAttribute('data-tipo'), n = tipSeenN(); if (!k || (n[k] || 0) >= TIPM.seen) return;
    n[k] = (n[k] || 0) + 1; try { localStorage.setItem(TIPM.key, JSON.stringify(n)); } catch (e) {}
    if (n[k] >= TIPM.seen) tipFadeCss();
  }
  function tipFadeCss() {   // a faded tip loses its "i"
    var s = $('tipFadeCss'), n = tipSeenN(), ks = Object.keys(n).filter(function (k) { return n[k] >= TIPM.seen; });
    if (!s) { s = document.createElement('style'); s.id = 'tipFadeCss'; document.head.appendChild(s); }
    s.textContent = ks.length ? ks.map(function (k) { return '#arena [data-tipo="' + k.replace(/["\\]/g, '') + '"]::after'; }).join(',') + '{display:none}' : '';
  }
  // may this element's tip open? how: 'hover' (the pointer rests on it, or keyboard focus) or 'ask' (a click, a tap in "?" mode)
  function tipOk(t, how) {
    if (!tipZone(t)) return true;
    if (tipLive() || t.closest('button')) return false;
    return how === 'ask' || !tipFaded(t);
  }
  function tipCharge(t, ms) {
    var c = $('tipCharge'); if (!c) { c = document.createElement('div'); c.id = 'tipCharge'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<i></i>'; }
    var host = document.fullscreenElement || document.body; if (c.parentNode !== host) host.appendChild(c);
    if (!t) { c.hidden = true; return; }
    var r = t.getBoundingClientRect(), i = c.firstChild;
    c.style.left = r.left + 'px'; c.style.top = (r.bottom + 1) + 'px'; c.style.width = Math.max(12, r.width) + 'px'; c.hidden = false;
    i.style.transition = 'none'; i.style.width = '0'; void i.offsetWidth; i.style.transition = 'width ' + ms + 'ms linear'; i.style.width = '100%';
  }
  // the match screen's state for the "i" marks and "?" mode, checked a few times a second while a match is on screen
  function tipArenaTick() {
    var A = $('arena'); if (!A || A.hidden) return;
    var live = tipLive(); if (live === TIPM.live) return; TIPM.live = live;
    A.classList.toggle('tiplive', live);
    if (live && TIPM.ex) tipExplain(false);
  }
  setInterval(tipArenaTick, 200);
  function tipExplain(on) {
    TIPM.ex = !!on; var A = $('arena'); if (A) A.classList.toggle('tipex', TIPM.ex);
    Array.prototype.forEach.call(document.querySelectorAll('.tipQ'), function (b) { b.setAttribute('aria-pressed', String(TIPM.ex)); });
    if (!TIPM.ex) sheetClose();
  }
  document.addEventListener('click', function (e) {
    var q = e.target.closest && e.target.closest('.tipQ'); if (q) { e.preventDefault(); tipExplain(!TIPM.ex); return; }
    if (tipSheetMode()) return;
    // computer: a click on something that explains itself (not a button) opens its tip at once, faded "learn once" tips too
    var t = e.target.closest && e.target.closest('#arena [data-tip]'); if (!t || !tipOk(t, 'ask')) return;
    clearTimeout(TIPS.timer); TIPS.pend = null; tipCharge(null); tipShow(t, true);
  });
  tipFadeCss();

  /* ---- breakdown tooltips (Paradox style: every number says where it comes from) ---- */
  function riskParts(o, t, ctx) {
    var B = Math.max(1, ctx.B), L = trLoad(t), Lr = L / B, bd = o.bd, rec = Math.min(3, t.rec || 0);
    var wl = (t.plyo || 0) * 1.6 + (t.block || 0) * 0.9 + (t.hit || 0) * 0.9 + (t.serve || 0) * 0.6 + (t.str || 0) * 0.5 + (t.sand || 0) * 0.4 + (t.def || 0) * 0.3 + ((t.pass || 0) + (t.set || 0)) * 0.15 + (t.cond || 0) * 0.4;
    var mx = 0; TRK.forEach(function (k) { if (k !== 'rec' && (t[k] || 0) > mx) mx = t[k]; });
    var P = [['From the [[load|training load]] (' + (Math.round(wl * 10) / 10) + ' of ' + (0.5 * B) + ')', 0.0085 * wl / (0.5 * B), 1]];
    P.push(['Over the [[budget|hours budget]] (' + (Math.round(L * 2) / 2) + ' of ' + B + ' h)', Math.exp(2 * Math.max(0, Lr - 1))]);
    P.push(['[[energy|Energy]] ' + Math.round(ctx.energy != null ? ctx.energy : 70) + ' (x3 under 25)', (ctx.energy != null ? ctx.energy : 70) < 25 ? 3 : 1]);
    P.push(['[[recovery|Recovery]] ' + rec + ' h', 1 - 0.1 * rec]);
    if ((ctx.age || 20) >= 30) P.push(['Age 30+', 1.25]);
    if (bd && bd.spurt) P.push(['Growth spurt', 1.35]);
    if (L > 3 && mx > L * 0.4) P.push(['Piled into one area (over 40% of the hours)', 1.3]);
    if ((ctx.riskM || 1) !== 1) P.push(['Physio', ctx.riskM]);
    return P;
  }
  function riskTip(o, t, ctx, R) {
    var P = riskParts(o, t, ctx), rk = R.risk * 100;
    return P.map(function (p) { return p[0] + ': ' + (p[2] ? (p[1] * 100).toFixed(2) + '%' : 'x' + p[1].toFixed(2)); }).join('\n') + '\n= ' + (rk < 0.95 ? rk.toFixed(1) : Math.round(rk)) + '% this week. See [[injury]].';
  }
  function energyTip(o, t, ctx, R) {
    var B = Math.max(1, ctx.B), L = trLoad(t), Lr = L / B, cond = o.bd ? o.bd.cond : 50, rec = Math.min(3, t.rec || 0), base = ctx.base != null ? ctx.base : 20;
    var a = 22 * Lr * (1.22 - cond / 300), ov = Lr > 1 ? 40 * Math.pow(Lr - 1, 1.5) : 0;
    return 'Weekly bounce-back: +' + base + '\nTraining (' + (Math.round(L * 2) / 2) + ' of ' + B + ' h, [[cond|conditioning]] ' + Math.round(cond) + '): -' + a.toFixed(1) + (ov ? '\nOver the [[budget|hours budget]]: -' + ov.toFixed(1) : '') + (rec ? '\n[[recovery|Recovery]] ' + rec + ' h: +' + (2.5 * rec).toFixed(1) : '') + '\n= ' + (R.dE >= 0 ? '+' : '') + R.dE.toFixed(1) + ' this week. See [[energy]].';
  }

  /* ---- ticker: one line for big moments (replaces the pop-ups) ---- */
  var TICK = { cm: [], ec: [] };
  function tickPush(m, html, cls) { TICK[m].unshift({ h: html, c: cls || '', t: Date.now() }); if (TICK[m].length > 6) TICK[m].length = 6; tickDraw(m); }
  function tickDraw(m) {
    var el = $(m + 'Tick'); if (!el) return; var x = TICK[m][0], fresh = x && Date.now() - x.t < 20000;
    el.hidden = !fresh; if (!fresh) return;
    el.innerHTML = '<button type="button" class="tkl ' + x.c + '" data-tk="' + m + '">' + x.h + '</button>' + (TICK[m].filter(function (q) { return Date.now() - q.t < 20000; }).length > 1 ? '<span class="tkn">+' + (TICK[m].filter(function (q) { return Date.now() - q.t < 20000; }).length - 1) + ' more in the inbox</span>' : '');
    clearTimeout(el._t); el._t = setTimeout(function () { tickDraw(m); }, 20500);
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-tk]'); if (!b) return; var m = b.dataset.tk; if (LAY() === 'phone') { if (m === 'cm') { cmTab = 'inbox'; renderCM(); } } else { var ib = $(m + 'Inbox'); if (ib) { ib.classList.remove('flash'); void ib.offsetWidth; ib.classList.add('flash'); } } });

  /* ---- shell pieces shared by both careers ---- */
  function shEnsure(m) {
    var r = $(m + 'Root'); if (!r) return; r.classList.add('bsh');
    if (!$(m + 'Tick')) { var t = document.createElement('div'); t.id = m + 'Tick'; t.className = 'tick'; t.hidden = true; t.setAttribute('aria-live', 'polite'); r.insertBefore(t, $(m + 'Screen')); }
    if (!$(m + 'Inbox')) { var a = document.createElement('aside'); a.id = m + 'Inbox'; a.className = 'inbox'; a.setAttribute('aria-label', 'Inbox'); r.insertBefore(a, $(m + 'ArenaSlot')); }
  }
  shEnsure('cm');
  function bChip(lbl, val, h, tip, cls) { return '<span class="bchip' + (cls ? ' ' + cls : '') + '" tabindex="0"' + tipA(h, tip) + '>' + lbl + (val !== '' && val != null ? ' <b>' + val + '</b>' : '') + '</span>'; }
  function newsId(o) { o.nid = (o.nid || 0) + 1; return o.nid; }
  function unreadN(o) { var s = o.seenId || 0; return (o.news || []).filter(function (n) { return n.id && n.id > s; }).length; }
  var ibAll = false;   // Lily's inbox: newest five plus anything unread, the rest behind "See all" (not saved)
  function inboxHtml(o, fmt, m) {
    var s = o.seenId || 0, n = unreadN(o), all = (o.news || []).slice(0, 30), cut = m === 'cm' && all.length > 5;
    var show = cut && !ibAll ? all.filter(function (x, i) { return i < 5 || (x.id && x.id > s); }) : all;
    return '<div class="ibHd"><h2 class="ibT">Inbox</h2><span class="mini">' + (n ? n + ' new' : 'All read') + '</span></div><div class="ibList">' +
      show.map(function (x) { return '<div class="ibIt' + (x.id && x.id > s ? ' new' : '') + '">' + fmt(x) + '</div>'; }).join('') + (all.length ? '' : '<div class="mini">Nothing yet.</div>') +
      (cut && (ibAll || show.length < all.length) ? '<button type="button" class="btn ghost ibMore" data-ibmore aria-expanded="' + ibAll + '">' + (ibAll ? 'Show fewer' : 'See all (' + all.length + ')') + '</button>' : '') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ibmore]'); if (!b) return;
    ibAll = !ibAll; renderCM();
    var nb = Array.prototype.filter.call(document.querySelectorAll('[data-ibmore]'), function (x) { return x.offsetParent !== null; })[0]; if (nb) nb.focus();
  });
  function inboxSeen(o) { if (o && o.nid && o.seenId !== o.nid) { o.seenId = o.nid; save(); } }
  function contBtn(m, nd, ns) {
    var at = m === 'cm' ? 'data-act' : 'data-ec';
    return '<button type="button" class="contb' + (nd ? ' need' : '') + '" ' + at + '="cont"' + tipA('Continue', nd ? 'Something needs you first: ' + nd + '. Continue takes you to it.' : 'Skips ahead week by week and stops at: ' + ns + '. It also stops sooner if a decision, an injury, a new [[ability]] or low [[energy]] comes up.') + '><span>' + (nd ? 'Go to it' : 'Continue') + ' &#9656;</span><small>' + esc(nd ? 'Needs you: ' + nd : 'Stops at: ' + ns) + '</small></button>';
  }
  function wlItem(t, sub, at, v, cls) { return '<button type="button" class="wli' + (cls ? ' ' + cls : '') + '" ' + at + '="tab" data-v="' + v + '"><b>' + t + '</b><span>' + sub + '</span></button>'; }

  /* ---- news with ids (for the inbox), and the ticker instead of pop-ups ---- */
  function cmNews(t, big) { CM.news.unshift({ y: CM.year, w: CM.week, t: t, big: !!big, id: newsId(CM) }); if (CM.news.length > 60) CM.news.length = 60; }
  function cmToast(html, cls) { try { sfx(cls === 'lvl' ? 'lvl' : 'blip'); } catch (e) {} tickPush('cm', html, cls); }

  /* ---- Continue (Football Manager style) ---- */
  // the week can't move on while an event is under way or its result is showing, an event this week waits to be entered or skipped, or a decision waits
  function cmWeekHeld(c) { return !!(c && !c.retired && (cmNeedsYou(c) || cmEvWaits(c) || (c.ev && c.ev.done))); }
  function cmNeedsYou(c) {
    if (!c || c.retired) return '';
    var P = c.pending; if (P) return ({ partner: 'Partner draft', recruit: 'Offer letters', choice: 'A decision', spec: 'Specialization pick', retire: 'Retirement' })[P.type] || 'A decision';
    if (c.ev && !c.ev.done) return 'Match day: ' + c.ev.name;
    var N = cmEventNow(); if (N && N.q && !c.inj && cmDay(c) >= CM_EVDAY) return 'Event today: ' + N.name;   // before Saturday the days can still pass
    return '';
  }
  function cmNextStop(c) {
    var L = [], w = c.week, W = cmEvWaits(c);
    if (W && cmDay(c) < CM_EVDAY) return W.name + ' · Saturday';
    cmEvents().forEach(function (e) { if (e.w > w) L.push([e.w - w, e.name + (e.need ? ' (if she qualifies)' : '')]); });
    if (c.stage === 'youth') L.push([((CM_BDAY - w + 52) % 52) || 52, 'Birthday and partner draft']); else L.push([53 - w, 'New season']);
    if (c.stage === 'college' && w < 22) L.push([22 - w, c.collegeYr >= 3 ? 'Graduation' : 'End of the school year']);
    if (c.stage === 'pro' && w < 10) L.push([10 - w, 'Partner choice']);
    if (c.stage === 'youth' && c.age >= 17 && !c.recruited && w < 44) L.push([44 - w, 'College offers']);
    L.sort(function (a, b) { return a[0] - b[0]; }); var x = L[0];
    return x ? x[1] + ' · ' + x[0] + ' wk' + (x[0] > 1 ? 's' : '') : 'Next week';
  }
  function cmSpecDue(c) { return specOwed(c) > 0 && !(c.specLater && cmAbsW(c) < c.specLater); }
  // One week of Continue: plays it, then says why time should stop ('' = keep going). s0 is how things stood before
  // (cmStop0). on: which optional stops count (null = all of them, as Continue does; the clock in src/34a passes the player's list).
  function cmStop0(c) { return { inj: !!c.inj, ab: !c.proj && abReady(c).length > 0, e: c.energy >= 25, top: c.news[0] }; }
  function cmStepWeek(c, s0, on) {
    cmWeek(true, null, true);
    if (c.retired || c.pending || (c.ev && !c.ev.done) || cmSpecDue(c)) return 'need';
    if (!!c.inj !== s0.inj && (!on || on.inj)) return 'inj';
    if (s0.e && c.energy < 25 && (!on || on.energy)) return 'energy';
    if (!s0.ab && !c.proj && abReady(c).length && (!on || on.ab)) return 'ab';
    if (on && on.news) { for (var i = 0; i < c.news.length && c.news[i] !== s0.top; i++) if (c.news[i].big) return 'news'; }
    return '';
  }
  // One day of Continue or of the clock. Monday to Saturday the day's energy and injury rules run (cmDayRules, src/30) and the
  // day moves on (Saturday stops for an event she can enter); when Sunday ends the week is played (cmStepWeek).
  function cmStepDay(c, s0, on) {
    var d = cmDay(c); if (d >= 6) return cmStepWeek(c, s0, on);
    cmDayRules(c, d); c.day = d + 1;   // the day's energy and injury dice (step 5)
    if (c.day >= CM_EVDAY && cmEvWaits(c)) return 'need';
    if (!!c.inj !== s0.inj && (!on || on.inj)) return 'inj';
    if (s0.e && c.energy < 25 && (!on || on.energy)) return 'energy';
    return '';
  }
  // where a stop sends the player: something that needs her goes to Home, a new ability to Train > Abilities
  function cmStopTab(c, s0) {
    if (cmNeedsYou(c) || cmSpecDue(c)) cmTab = 'home';
    else if (!s0.ab && !c.proj && abReady(c).length) { cmTab = 'train'; cmSubV = 'abil'; }
  }
  function cmContinue() {
    var c = CM = C.cm; if (!c || c.retired || cmBusy) return;
    if (c.ev && c.ev.done) cmWeek(false);
    if (cmNeedsYou(c)) { cmTab = 'home'; return; }
    var s0 = cmStop0(c), n = 0, why = '';
    while (n++ < 420 && !why) why = cmStepDay(c, s0);
    cmStopTab(c, s0);
  }

  /* ---- Lily: top bar, nav and watch list ---- */
  // One header bar (Eli, Dec 15, layout pick 2B): Menu, music and Visuals fold into a menu button at the bar's left end.
  // The old top row (.tabs) stays in the page, hidden while the career bar shows; these items press its buttons.
  var BM_OPEN = false;
  function bmHtml() {
    var mus = $('musBtn') && $('musBtn').getAttribute('aria-pressed') === 'true';
    return '<span class="bmw"><button type="button" class="bmenu" data-bmenu aria-haspopup="true" aria-expanded="' + BM_OPEN + '" aria-label="Menu, music and visuals"><i></i><i></i><i></i></button>' +
      (BM_OPEN ? '<span class="bmpop" role="menu"><button type="button" role="menuitem" data-bmi="menu">&#9664; Main menu</button><button type="button" role="menuitemcheckbox" aria-checked="' + mus + '" data-bmi="mus">Music <b>' + (mus ? 'On' : 'Off') + '</b></button><button type="button" role="menuitem" data-bmi="vis">Visuals</button><button type="button" role="menuitem" data-bmi="gs">Game settings</button></span>' : '') + '</span>';
  }
  function bmClose() { if (!BM_OPEN) return; BM_OPEN = false; if (C.cm) renderCM(); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[data-bmenu]')) { BM_OPEN = !BM_OPEN; renderCM(); var b = document.querySelector('#cmHud [data-bmi]'); if (b) b.focus(); return; }
    var it = t.closest('[data-bmi]');
    if (it) { var k = it.dataset.bmi; if (k === 'mus') { $('musBtn').click(); renderCM(); var m2 = document.querySelector('#cmHud [data-bmi="mus"]'); if (m2) m2.focus(); return; } BM_OPEN = false; renderCM(); if (k === 'gs') { gsOpen(); return; } $(k === 'menu' ? 'menuBtn' : 'visBtn').click(); return; }
    if (BM_OPEN && !t.closest('.bmw')) bmClose();
  });
  document.addEventListener('keydown', function (e) { if (BM_OPEN && e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); bmClose(); var b = document.querySelector('#cmHud [data-bmenu]'); if (b) b.focus(); } }, true);
  // The Inbox drawer (Eli, Dec 15: "the inbox takes up the most unnecessary space"): on a computer the Inbox is a button in
  // the bar with the unread count; it slides the list over the right side of the screen. Open or shut is not saved.
  var IBX_OPEN = false;
  function ibxBtn(c) { var n = unreadN(c); return '<button type="button" class="bibx" data-ibx aria-expanded="' + IBX_OPEN + '" aria-controls="cmInbox"' + tipA('Inbox', (n ? n + ' new' : 'All read') + '. News, results and messages.') + '>' + icon('chat', 14) + '<span>Inbox</span>' + (n ? '<i class="nbn">' + n + '</i>' : '') + '</button>'; }
  function ibxSet(on) { if (IBX_OPEN === on) return; IBX_OPEN = on; renderCM(); var f = on ? document.querySelector('#cmInbox [data-ibx]') : document.querySelector('#cmHud [data-ibx]'); if (f) f.focus(); }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !CM) return;
    if (t.closest('[data-ibx]')) ibxSet(!IBX_OPEN);
  });
  document.addEventListener('click', function (e) {   // a click elsewhere shuts the drawer; capture phase, so the click still does its own job
    var t = e.target && e.target.closest ? e.target : null;
    if (!IBX_OPEN || !t || t.closest('#cmInbox') || t.closest('[data-ibx]')) return;
    IBX_OPEN = false; setTimeout(function () { var R = $('cmRoot'); if (CM && R && R.classList.contains('ibopen')) renderCM(); }, 0);
  }, true);
  document.addEventListener('keydown', function (e) { if (IBX_OPEN && e.key === 'Escape' && CM) { e.stopImmediatePropagation(); e.preventDefault(); ibxSet(false); } }, true);
  function cmHudHtml() {
    var c = CM, o = cmOvr(c.s), E = Math.round(c.energy), nd = cmNeedsYou(c), ns = c.retired ? '' : cmNextStop(c), S = cmShopCfg(c);
    var lk = cmLook(c);
    if (LAY() === 'phone') {
      var all = 'OVR ' + Math.round(o) + ' · ' + cmRankLbl() + '\nRecord ' + c.rec.w + '-' + c.rec.l + ' (this season ' + c.season.w + '-' + c.season.l + ')\n[[energy|Energy]] ' + E + (c.inj ? ' · injured, out ' + c.inj + ' wk' : ' · healthy') + '\n' + S.title.charAt(0) + S.title.slice(1).toLowerCase() + ': ' + money(S.bal) + '\nWeek ' + c.week + ' · ' + cmMon(c.week) + ' ' + c.year;
      return '<div class="phbar">' + bmHtml() + '<div class="pstrip tt" tabindex="0"' + tipA('Lily', all) + '>' + (lk === 'college' ? lookCrestHtml(c, true) : '') + sprC(c.look, tok('--leg'), 'idle', 'hudav', 1, 0) + '<span class="psm"><b>Lily</b> <span class="bovr">' + Math.round(o) + '</span><br><span>Wk ' + c.week + ' · ' + cmMon(c.week) + ' ' + c.year + ' · #' + cmRank() + '</span></span><span class="psr">Energy <b class="' + (E < 25 ? 'bad' : '') + '">' + E + '</b><br>' + (c.inj ? 'Out ' + c.inj + ' wk' : '<i class="hdot" aria-hidden="true"></i>Healthy') + '</span><span class="psv" aria-hidden="true">&#9662;</span></div></div>' + (c.retired || cmBusy ? '' : '<div class="phone-cont">' + clkHtml(c) + contBtn('cm', nd, ns) + '</div>');
    }
    return '<div class="bbar fp">' + bmHtml() + (lk === 'college' ? lookCrestHtml(c) : '') + cmHudWho(c, o) + cmHudStats(c, E, S) + '<span class="bsp"></span>' + (c.retired ? '' : ibxBtn(c) + clkHtml(c) + contBtn('cm', nd, ns)) + cmSeasonStrip(c) + '</div>';
  }
  /* the computer's top bar, Frostpunk style (Eli, Dec 16: "Icon, Number, small bar underneath"; picks 1C 2C 3A 4C, 5: "No
     portrait, that requires a real artist. Name, OVR, and age only"). Three readouts that run down (energy, health, money),
     each an icon (its name in the tooltip and for screen readers), a number and a small bar of this week's change: green to
     the right when it went up since the week began, red to the left when it went down. Rank and record live on Home and Career.
     The date is a strip of the season's 52 weeks along the bottom. The phone keeps its own strip (6B). */
  function cmHudWho(c, o) {
    var t = 'Age ' + c.age + ' · ' + cmStageLbl() + (c.spec && specTxt(c.spec) ? '\n' + specTxt(c.spec) : '') + '\n' + SK.map(function (k) { return SKL[k] + ' ' + c.s[k]; }).join(' · ') + '\nSee [[ovr|OVR]].';
    return '<div class="bwho fpw tt" tabindex="0"' + tipA('Lily', t) + '><span class="bnm">Lily</span> <span class="bovr">' + Math.round(o) + '</span> <span class="bage">Age ' + c.age + '</span></div>';
  }
  function cmHudTrend(d) {   // d: -1 (down a lot) to 1 (up a lot); 0 or no week-start record: an empty bar
    var w = Math.round(Math.min(1, Math.abs(d || 0)) * 100);
    return '<span class="htr" aria-hidden="true"><span>' + (d < 0 ? '<i class="dn" style="width:' + w + '%"></i>' : '') + '</span><span>' + (d > 0 ? '<i class="up" style="width:' + w + '%"></i>' : '') + '</span></span>';
  }
  function cmHudLevel(f, cls) {   // a bar that fills to the level, 0 to 1: the cap is the right end
    return '<span class="hlv' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><i style="width:' + Math.round(Math.max(0, Math.min(1, f)) * 100) + '%"></i></span>';
  }
  function cmHudStats(c, E, S) {
    var W = c.wk0 && c.wk0.w === cmAbsW(c) ? c.wk0 : null, sgn = function (x) { return x > 0 ? '+' + x : '' + x; };
    var dE = W ? E - W.e : 0, dM = W ? S.bal - W.m : 0, dI = W ? W.inj - (c.inj || 0) : 0;
    var st = function (ic, nm, val, tip, d, cls, lv) { return '<span class="hst' + (cls ? ' ' + cls : '') + ' tt" tabindex="0"' + tipA(nm, tip) + '>' + icon(ic, 16) + '<span class="hv"><span class="sr">' + nm + ' </span><b>' + val + '</b>' + (lv === undefined ? cmHudTrend(d) : cmHudLevel(lv, cls)) + '</span></span>'; };
    var wk = function (x, u) { return W ? (x ? ' This week: ' + x + u + '.' : ' No change this week.') : ''; };
    var mn = S.key === 'bud' ? 'Club budget' : S.key === 'nil' ? 'NIL' : 'Prize money';
    return '<div class="bstats">' +
      st('bolt', 'Energy', E, E + ' of 100 now.' + wk(dE ? sgn(dE) : 0, '') + ' See [[energy]].', 0, E < 25 ? 'bad' : E < 45 ? 'warn' : '', E / 100) +
      (c.inj ? st('heart', 'Health', c.inj + ' wk', 'Injured: ' + esc(cmInjName(c)) + '. Out ' + c.inj + ' more week' + (c.inj > 1 ? 's' : '') + '. Training turns into recovery until then.', 0, 'bad', 1 - c.inj / 5)
        : st('heart', 'Health', 'Fit', 'Healthy: no injuries.' + (W && W.inj ? ' Back from injury this week.' : '') + ' Keep the [[injury]] risk down with [[recovery]] hours and by staying near the [[budget|hours budget]].', 0, '', 1)) +
      st('coin', mn, money(S.bal), S.title.charAt(0) + S.title.slice(1).toLowerCase() + ': ' + money(S.bal) + '.' + (W && dM ? ' This week: ' + (dM > 0 ? '+' : '-') + money(Math.abs(dM)) + '.' : W ? ' No change this week.' : '') + ' ' + S.intro + ' ' + S.tip, dM ? (dM > 0 ? 1 : -1) * Math.min(1, Math.abs(dM) / Math.max(100, Math.abs(W.m) * 0.5)) : 0) +
      '</div>';
  }
  function cmSeasonStrip(c) {   // 4C: the season's weeks: played, this week, still to come; events marked in their tier's color
    var ev = {}; try { cmEvents().forEach(function (e) { ev[e.w] = e; }); } catch (x) {}
    var cells = '', e0 = ev[c.week];
    for (var w = 1; w <= 52; w++) { var e = ev[w]; cells += '<i class="' + (w < c.week ? 'd' : w === c.week ? 'n' : '') + (e ? ' e' : '') + (w === CM_BDAY ? ' b' : '') + '"' + (e ? ' style="--ec:var(' + (CM_TIERC[e.tier] || '--sand') + ')"' : '') + '></i>'; }
    var nx = Object.keys(ev).map(Number).filter(function (w) { return w > c.week; }).sort(function (a, b) { return a - b; })[0];
    var t = 'Week ' + c.week + ' of 52 · ' + cmMon(c.week) + ' ' + c.year + (e0 ? '\nThis week: ' + e0.name : '') + (nx ? '\nNext event: ' + ev[nx].name + ', in ' + (nx - c.week) + ' week' + (nx - c.week === 1 ? '' : 's') : '') + '\nHer birthday is week ' + CM_BDAY + '. Opens the calendar.';
    return '<button type="button" class="bseason" data-act="tab" data-v="cal"' + tipA('Week ' + c.week + ' · ' + cmMon(c.week) + ' ' + c.year, t) + ' aria-label="Week ' + c.week + ' of 52, ' + cmMon(c.week) + ' ' + c.year + '. Open the calendar"><span class="sr">Wk ' + c.week + ' </span>' + cells + '</button>';
  }
  function cmWatch(c) {
    var L = [], at = 'data-act', nd = cmNeedsYou(c);
    if (nd) L.push(wlItem(esc(nd), 'Needs you now', at, 'home', 'hot'));
    if (c.inj) L.push(wlItem('Injured', 'Out ' + c.inj + ' wk', at, 'train', 'hot'));
    if (c.energy < 30) L.push(wlItem('Low energy', Math.round(c.energy) + ' of 100', at, 'train', 'warn'));
    if (c.proj && ABIL[c.proj]) L.push(wlItem('Learning ' + esc(ABIL[c.proj].n), Math.round(((c.prog || {})[c.proj] || 0) / ABIL[c.proj].wk * 100) + '% learned', at, 'train'));
    else if (c.ab && abReady(c).length) L.push(wlItem('Ability ready', abReady(c).length + ' to choose from', at, 'train', 'warn'));
    if (cmSpecDue(c)) L.push(wlItem('Specialization', 'A pick is waiting', at, 'train', 'warn'));
    var nx = cmNextEvent(); if (nx) L.push(wlItem(esc(nx.name), 'in ' + nx.inW + ' wk' + (nx.inW > 1 ? 's' : ''), at, 'cal'));
    if (c.goals) L.push(wlItem('Season goals', c.goals.list.filter(function (x) { return x.done; }).length + ' / ' + c.goals.list.length + ' done', at, 'home'));
    var sp = specSlots(c) >= 3 ? '' : c.age < 16 ? 'At 16' : c.stage === 'youth' ? 'In college' : c.stage === 'college' ? 'As a pro' : '';
    if (sp && !cmSpecDue(c)) L.push(wlItem('Next spec pick', sp, at, 'train'));
    return L.join('');
  }
  function cmNavHtml() {
    var c = CM, ph = LAY() === 'phone', un = unreadN(c), N = [['home', 'Home', 'home'], ['train', 'Train', 'train'], ['cal', 'Calendar', 'cal'], ['team', 'Team', 'team'], ['career', 'Career', 'cup']];
    if (ph) N.push(['inbox', 'Inbox', 'chat']);
    var dot = c.pending || cmEventNow() || (c.ev && !c.ev.done) ? 'home' : '', tdot = (c.ab && !c.proj && abReady(c).length) || cmSpecDue(c);
    return N.map(function (n) { var on = (dot === n[0] || (tdot && n[0] === 'train')) && cmTab !== n[0]; return '<button type="button" class="nb' + (cmTab === n[0] ? ' on' : '') + '" data-act="tab" data-v="' + n[0] + '"' + (cmTab === n[0] ? ' aria-current="page"' : '') + '>' + icon(n[2], ph ? 18 : 14) + '<span>' + n[1] + '</span>' + (on ? '<em></em>' : '') + (n[0] === 'inbox' && un ? '<i class="nbn">' + un + '</i>' : '') + '</button>'; }).join('') +
      (ph ? '' : '<div class="wlT">Watch list</div>' + cmWatch(c));
  }

  /* ---- living layer: a court strip that shows the drill getting the most hours ---- */
  var STRIP = { raf: 0 };
  function trTopAll(t) { var b = 'rec', bv = 0; TRK.forEach(function (k) { if ((t[k] || 0) > bv) { bv = t[k]; b = k; } }); return { k: b, h: bv }; }
  function stripHtml(m, t, who, extra) {
    var T = trTopAll(t || {}), nm = SKL[T.k] || TRL[T.k] || 'Recovery';
    if (m === 'cm') { var S = trSandTop(t), sm = stripMostHtml(S); return '<div class="strip lkStrip"><div class="stripH"><span class="nowT" id="stripNow-cm" data-k="' + S.k + '">' + stripCapHtml(S) + '</span><span class="stripR"><span class="mostH" id="stripMost-cm"' + (sm ? '' : ' hidden') + '>' + sm + '</span>' + (extra || '') + '<span class="tcam" aria-hidden="true"><i></i>TRAINING CAM</span></span></div><canvas id="strip-' + m + '" width="720" height="120" role="img" aria-label="' + esc(who) + ': ' + esc(DRILL_N[S.k] || DRILL_N.rec) + '"></canvas></div>'; }
    return '<div class="strip"><canvas id="strip-' + m + '" width="720" height="120" role="img" aria-label="' + esc(who) + ' working on ' + esc(nm) + '"></canvas><div class="stripL"><span>Most hours: <b>' + esc(nm) + '</b> · ' + T.h + ' h</span>' + (extra || '') + '</div></div>';
  }
  function stripStart(m) {
    cancelAnimationFrame(STRIP.raf); var el = $('strip-' + m); if (!el) return;
    var o = C.cm; if (!o || m !== 'cm') return;
    var t = o.tr || {}, key = trSandTop(t).k, look = o.look;
    var mate = o.partner ? ptView(o).look : C.eliLook, g = el.getContext('2d'), J = tok('--leg'), J2 = tok('--up');
    var fr = function () {
      if (!el.isConnected) return;
      var now = performance.now(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 720, 120);
      g.setTransform(3, 0, 0, 3, -36 * 3, -44 * 3); g.imageSmoothingEnabled = false; g.drawImage(bgCanvas(false), 0, 0);
      try { stripDraw(g, key, now, look, mate, J, J2, m === 'cm'); } catch (e) {}
      g.setTransform(1, 0, 0, 1, 0, 0); STRIP.raf = requestAnimationFrame(fr);
    };
    fr();
  }
  function stripDraw(g, k, now, look, mate, J, J2, cm) {   // cm: Lily's strip uses the mannequins; Bare's stays classic
    var Y = 82, BB = ballPal(), ball = function (x, y) { px(g, Math.round(x) - 1, Math.round(y) - 1, 3, 3, BB.m); px(g, Math.round(x) - 1, Math.round(y) - 1, 2, 1, BB.a); };
    var sh = function (x, w) { g.globalAlpha = 0.22; px(g, Math.round(x - w / 2), Y, w, 2, tok('--line')); g.globalAlpha = 1; };
    var P = function (per) { return (now % per) / per; }, arc = function (x0, y0, x1, y1, h, u) { return { x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u - h * 4 * u * (1 - u) }; };
    var cx = 110, mx = 186, pose = 'ready', jh = 0, f = 1, b = null, mp = 'idle', withMate = true;
    // Dec 9 (Eli: 5C): every ball drill is a full loop. The ball always comes back to the partner's hands, and Lily walks
    // back to her mark, so a drill restarts with no jump. seg(u, a, b) is how far u is through the stretch a..b (0 to 1).
    var seg = function (u, a, b2) { return clamp((u - a) / (b2 - a), 0, 1); }, hx = mx - 5, hy = Y - 16;   // the partner's hands
    if (k === 'pass' || k === 'set') {
      var u = P(2300), st = k === 'set', lx = cx + (st ? 2 : 4), ly = st ? Y - 24 : Y - 10;
      mp = u < 0.1 ? 'serve' : u > 0.8 && u < 0.9 ? 'set' : 'idle';
      if (u < 0.08) b = { x: hx, y: hy }; else if (u < 0.45) b = arc(hx, hy, lx, ly, st ? 18 : 14, seg(u, 0.08, 0.45)); else if (u < 0.86) b = arc(lx, ly, hx, hy, st ? 24 : 20, seg(u, 0.45, 0.86)); else b = { x: hx, y: hy };
      pose = u > 0.36 && u < 0.47 ? (st ? 'set' : 'pass') : u >= 0.47 && u < 0.6 ? (st ? 'setx' : 'passx') : 'ready';
    }
    else if (k === 'hit') {
      var u3 = P(2800), x3 = cx - 22 + 26 * (u3 < 0.82 ? seg(u3, 0.1, 0.48) : 1 - seg(u3, 0.82, 1)); cx = x3;
      pose = u3 < 0.1 ? 'ready' : u3 < 0.48 ? (Math.floor(u3 * 10.5) % 2 ? 'astepB' : 'astepA') : u3 < 0.54 ? 'load' : u3 < 0.6 ? 'rise' : u3 < 0.66 ? 'whip' : u3 < 0.71 ? 'swing1' : u3 < 0.77 ? 'swing2' : u3 < 0.82 ? 'land' : 'shuffle';
      jh = u3 >= 0.54 && u3 < 0.77 ? 10 * Math.sin(Math.PI * seg(u3, 0.54, 0.77)) : 0; mp = u3 > 0.18 && u3 < 0.27 ? 'serve' : u3 > 0.84 && u3 < 0.92 ? 'set' : 'ready';
      var tx3 = 110 + 4 + 4, ty3 = Y - 32;
      if (u3 < 0.22) b = { x: hx, y: hy }; else if (u3 < 0.66) b = arc(hx, hy, tx3, ty3, 22, seg(u3, 0.22, 0.66)); else if (u3 < 0.75) b = arc(tx3, ty3, mx - 20, Y - 2, 0, seg(u3, 0.66, 0.75)); else if (u3 < 0.88) b = arc(mx - 20, Y - 2, hx, hy, 9, seg(u3, 0.75, 0.88)); else b = { x: hx, y: hy };
    }
    else if (k === 'serve') {
      var u4 = P(3000), sx = cx + 3, sy = Y - 22; mx = 236; hx = mx - 5;
      pose = u4 < 0.12 ? 'ready' : u4 < 0.42 ? 'cock' : u4 < 0.47 ? 'contact' : u4 < 0.56 ? 'swing1' : u4 < 0.66 ? 'swing2' : 'ready';
      mp = u4 > 0.58 && u4 < 0.68 ? 'set' : u4 >= 0.68 && u4 < 0.76 ? 'serve' : 'ready';
      if (u4 < 0.12) b = { x: sx, y: sy }; else if (u4 < 0.42) b = { x: sx, y: sy - 16 * Math.sin(Math.PI * seg(u4, 0.12, 0.42)) }; else if (u4 < 0.62) b = arc(sx, sy, hx, hy, 12, seg(u4, 0.42, 0.62)); else if (u4 < 0.7) b = { x: hx, y: hy }; else if (u4 < 0.96) b = arc(hx, hy, sx, sy, 22, seg(u4, 0.7, 0.96)); else b = { x: sx, y: sy };
    }
    else if (k === 'def') {
      var u6 = P(3000), dvx = 12 * seg(u6, 0.3, 0.6), back = seg(u6, 0.72, 0.94); cx += dvx * (1 - back);
      mp = u6 > 0.02 && u6 < 0.14 ? 'swing' : u6 > 0.74 && u6 < 0.84 ? 'set' : 'ready';
      pose = u6 < 0.3 ? 'ready' : u6 < 0.42 ? 'diveF' : u6 < 0.62 ? 'dive' : u6 < 0.72 ? 'kneel' : u6 < 0.94 ? 'shuffle' : 'ready';
      var dx6 = 110 + 20, dy6 = Y - 4;
      if (u6 < 0.08) b = { x: hx, y: hy - 8 }; else if (u6 < 0.4) b = arc(hx, hy - 8, dx6, dy6, 4, seg(u6, 0.08, 0.4)); else if (u6 < 0.8) b = arc(dx6, dy6, hx, hy, 24, seg(u6, 0.4, 0.8)); else b = { x: hx, y: hy + (u6 > 0.94 ? -8 * seg(u6, 0.94, 1) : 0) };
    }
    else if (k === 'block') { var u5 = P(1500); cx = 150; pose = 'block'; jh = u5 < 0.5 ? 12 * Math.sin(Math.PI * u5 / 0.5) : 0; mx = 200; mp = u5 < 0.25 ? 'swing' : 'ready'; }
    else if (k === 'def') { var u6 = P(2200); mp = u6 < 0.15 ? 'swing' : 'ready'; pose = u6 < 0.35 ? 'ready' : u6 < 0.5 ? 'diveF' : u6 < 0.75 ? 'dive' : u6 < 0.88 ? 'kneel' : 'ready'; if (u6 >= 0.35 && u6 < 0.75) cx += (u6 - 0.35) * 30; b = u6 < 0.45 ? arc(mx - 6, Y - 20, cx + 10, Y - 4, 4, u6 / 0.45) : arc(cx + 10, Y - 4, cx + 24, Y - 30, 20, Math.min(1, (u6 - 0.45) / 0.4)); }
    else if (k === 'str') { withMate = false; var u7 = P(1600); pose = u7 < 0.5 ? 'load' : 'rise'; jh = u7 < 0.5 ? -1 : 0; }
    else if (k === 'plyo') { withMate = false; var u8 = P(900); pose = u8 < 0.15 ? 'load' : u8 < 0.85 ? 'jump' : 'land'; jh = u8 >= 0.15 && u8 < 0.85 ? 14 * Math.sin(Math.PI * (u8 - 0.15) / 0.7) : 0; }
    else if (k === 'cond') { withMate = false; var u9 = P(3600), go = u9 < 0.5; cx = 70 + (go ? u9 / 0.5 : 1 - (u9 - 0.5) / 0.5) * 140; f = go ? 1 : -1; pose = 'run'; }
    else if (k === 'sand') { withMate = false; var ua = P(1400); cx = 110 + Math.sin(ua * Math.PI * 2) * 22; pose = 'shuffle'; }
    else if (k === 'mental') { var ub = P(2600); pose = ub < 0.8 ? 'idle' : 'five'; mp = ub < 0.8 ? 'idle' : 'five'; mx = 128; }
    else { withMate = false; var uc = P(3000); pose = uc < 0.6 ? 'kneel' : 'idle'; }
    if (withMate) { sh(mx, 9); player(cm ? 1 : null, g, mx, Y, mate, J2, null, mp, -1, false, now); }
    sh(cx, 9); player(cm ? 0 : null, g, Math.round(cx), Math.round(Y - jh), look, J, null, pose, f, false, now);
    if (b) { sh(b.x, 4); ball(b.x, b.y); }
  }

  /* ---- Lily: Train with sub-tabs ---- */
  var cmSubV = 'hours'; try { cmSubV = localStorage.getItem('eli-cm-sub') || 'hours'; } catch (e) {}

  /* ---- Lily's look follows her stage: beach club (youth), varsity (college), TV broadcast (pro). Options > Look can lock one. ----
     Only the skin changes (CSS in the "stage looks" block); every screen keeps the same layout and controls. */
  var LOOK_N = { youth: 'Beach club', college: 'Varsity', pro: 'Broadcast' }, LOOK_PREF = ['auto', 'youth', 'college', 'pro'];
  var cmLookPref = 'auto'; try { var lkp = localStorage.getItem('eli-look'); if (LOOK_N[lkp]) cmLookPref = lkp; } catch (e) {}
  // The stage whose look Lily wears now (CM.lk). It changes at season end, except that turning pro at graduation switches it at once (Eli, Dec 7).
  // Saves from before v108 have no CM.lk, and saves from before Dec 7 can be a pro still in varsity colors: both get the look of her stage.
  function cmLookGuess(c) { return c && (c.stage === 'college' || c.stage === 'pro') ? c.stage : 'youth'; }
  function cmLookStage(c) { return c && LOOK_N[c.lk] ? c.lk : cmLookGuess(c); }
  function cmLook(c) { return LOOK_N[cmLookPref] ? cmLookPref : cmLookStage(c); }
  function lookPrefTxt() { return LOOK_N[cmLookPref] || 'Follow Lily\'s stage'; }
  // school colors: [primary, secondary]. lookSchool() darkens either one until text on it (and it, as text) passes 4.5:1
  var SCHOOL_COL = { 'Pacific Tech': ['#12355B', '#1F8A8A'], 'Sunset State': ['#3A1E4D', '#C8551E'], 'Gulf Coast University': ['#0E5A44', '#C98A12'], 'Red River College': ['#8C1C26', '#3B5A78'], 'Prairie A&M': ['#5A1F2B', '#B8913A'], 'Lakeshore University': ['#1D4E89', '#4F8FBF'] };
  var SCHOOL_ALT = [['#1E2A4F', '#B8432F'], ['#0F4C3A', '#C9A227'], ['#4B1E5A', '#D27D2D'], ['#7A1F1F', '#5C6B7A'], ['#123E6B', '#E08A2E']];
  var LOOK_PAPER = '#FBF6EC', LOOK_CBG = '#F4EEE2', LOOK_GOLD = '#E3B23C';
  function hexRgb(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.replace(/(.)/g, '$1$1'); var n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgbHex(r) { return '#' + r.map(function (v) { v = clamp(Math.round(v), 0, 255); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function relLum(h) { var c = hexRgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function conRatio(a, b) { var x = relLum(a), y = relLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function conFit(bg, inks, min) { var c = hexRgb(bg), h = rgbHex(c), i = 0; while (i++ < 60 && inks.some(function (t) { return conRatio(h, t) < (min || 4.5); })) { c = c.map(function (v) { return v * 0.95; }); h = rgbHex(c); } return h; }
  function cmSchoolOf(c) { return c ? c.school || (c.committed && !c.committed.pro ? c.committed : null) : null; }
  function lookSchool(s) {
    var nm = s && s.n ? String(s.n) : '', col = SCHOOL_COL[nm] || SCHOOL_ALT[nm ? hashN(nm) % SCHOOL_ALT.length : 0];
    return { n: nm || 'Lily', ini: (nm || 'L').charAt(0).toUpperCase(), p: conFit(col[0], [LOOK_PAPER, LOOK_CBG, LOOK_GOLD]), s: conFit(col[1], [LOOK_PAPER, LOOK_CBG]), hi: LOOK_GOLD };
  }
  function lookApply() {
    var R = $('cmRoot'); if (!R) return; var c = C.cm, lk = cmLook(c);   // no career yet: the start screen wears the youth look (or the chosen one)
    ['cmHud', 'cmTick', 'cmNav', 'cmScreen', 'cmInbox'].forEach(function (id) { var el = $(id); if (el) el.classList.add('lkS'); });
    if (lk) R.setAttribute('data-look', lk); else R.removeAttribute('data-look');
    if (lk === 'college') { var S = lookSchool(cmSchoolOf(c)); R.style.setProperty('--sc-p', S.p); R.style.setProperty('--sc-s', S.s); R.style.setProperty('--sc-hi', S.hi); }
    lookSync();
  }
  // the page background and the mode bar follow the look only while Lily's career, or Coach Mode (src/36c), is on screen
  function lookSync() { var R = typeof tab === 'undefined' ? null : tab === 'cm' ? $('cmRoot') : tab === 'co' ? $('coRoot') : null, lk = R ? R.getAttribute('data-look') : ''; if (lk) document.documentElement.setAttribute('data-cmlook', lk); else document.documentElement.removeAttribute('data-cmlook'); }
  function lookCrestHtml(c, small) { var S = lookSchool(cmSchoolOf(c)); return '<div class="lkCrest"><span class="shield" aria-hidden="true">' + esc(S.ini) + '</span>' + (small ? '' : '<span class="sname">' + esc(S.n) + '</span>') + '</div>'; }

