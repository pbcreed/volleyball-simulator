  /* ---------- first-five-minutes guide (Eli picked option A, Dec 8 2026) ----------
     Five short steps shown once, when a new Lily career starts. Skippable at any step. "Seen" is kept on this device
     (localStorage 'volley-guide'), never in a save, so an imported or old career never triggers it. Tab names are highlighted,
     nothing is forced: the player keeps full control while it shows. */
  var GUIDE_KEY = 'volley-guide';
  var GUIDE = { i: -1 };
  var GUIDE_STEPS = [
    { t: 'Welcome to Lily\'s career', b: 'Lily is 12 and wants to go pro. You [[budget|train her]], enter events and watch her play. Underlined words and ? chips explain themselves: hover or tap them.', hi: '' },
    { t: 'The clock: let the days run', b: 'Press \u25b6 at the top to run her days, and 1 to 3 to set the speed. It waits by itself when something needs you. The big Continue (or Go to it) button jumps straight to the next stop.', hi: 'clock' },
    { t: 'Home: answer what is waiting', b: 'A dot on Home means something needs you, like choosing her first partner. Settle it before the week can move on.', hi: 'home' },
    { t: 'Train: spend her weekly hours', b: 'Hours are limited by her [[budget]]. Pick a plan in one tap, or set hours by hand. A tired player learns slower, so watch her [[energy]].', hi: 'train' },
    { t: 'Calendar: events and matches', b: 'Tournaments appear here. Enter ones near her level. Matches play out on the stadium screen, and you can watch or skip.', hi: 'cal' },
    { t: 'That is enough to start', b: 'Options on the main menu has a Copy report button: tell us what confused you or broke. Have fun.', hi: '' }
  ];
  function guideSeen() { try { return localStorage.getItem(GUIDE_KEY) === '1'; } catch (e) { return false; } }
  function guideMaybe() {   // called when a career starts; the birthday splash opens right after, so look once the press is done
    if (navigator.webdriver || guideSeen() || GUIDE.i >= 0) return;
    setTimeout(function () {
      if (guideSeen() || GUIDE.i >= 0) return;
      var ov = $('cmOverlay'); if (ov && !ov.hidden) { GUIDE.wait = 1; return; }   // a splash is up: src/32 calls back when it closes
      GUIDE.wait = 0; guideShow(0);
    }, 0);
  }   // automated test browsers never see it (tests/first-guide.js turns that off)
  function guideShow(i) {
    var box = $('guideBox'), S = GUIDE_STEPS[i];
    if (!S) { guideEnd(); return; }
    GUIDE.i = i;
    if (!box) { box = document.createElement('div'); box.id = 'guideBox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Getting started'); document.body.appendChild(box); }
    box.innerHTML = '<div class="gdT px">' + esc(S.t) + '</div><div class="gdB">' + glRich(S.b) + '</div><div class="gdF"><span class="mini">' + (i + 1) + ' of ' + GUIDE_STEPS.length + '</span>' +
      '<button type="button" class="btn ghost" data-gd="skip">Skip</button>' + (i ? '<button type="button" class="btn ghost" data-gd="back">Back</button>' : '') + '<button type="button" class="btn" data-gd="next">' + (i === GUIDE_STEPS.length - 1 ? 'Done' : 'Next') + '</button></div>';
    box.hidden = false; guideMark(S.hi);
  }
  function guideMark(v) {
    Array.prototype.forEach.call(document.querySelectorAll('.guideHi'), function (e) { e.classList.remove('guideHi'); });
    if (v) { var b = document.querySelector(v === 'clock' ? '.clkgo' : '#cmNav [data-v="' + v + '"]'); if (b) b.classList.add('guideHi'); }
    var box = $('guideBox'); if (box) box.classList.toggle('gdLow', v === 'clock');   // phone: the clock is at the top, so the box moves down
  }
  function guideEnd() {
    GUIDE.i = -1; var box = $('guideBox'); if (box) box.hidden = true; guideMark('');
    try { localStorage.setItem(GUIDE_KEY, '1'); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-gd]') : null; if (!b || GUIDE.i < 0) return;
    if (b.dataset.gd === 'skip') guideEnd(); else if (b.dataset.gd === 'back') guideShow(Math.max(0, GUIDE.i - 1)); else guideShow(GUIDE.i + 1);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && GUIDE.i >= 0) guideEnd(); });
  // the nav is redrawn on every screen change: keep the highlight on it
  function guideRefresh() { if (GUIDE && GUIDE.i >= 0 && GUIDE_STEPS[GUIDE.i])   // renderAll() runs at load, before this part sets its variables
     guideMark(GUIDE_STEPS[GUIDE.i].hi); }
