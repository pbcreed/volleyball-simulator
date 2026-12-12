
  /* ================= Career extras, stage 4 (docs/career-extras.md, 7C, Eli's Q3 a+b+c): reputation and the feed =================
     Reputation (c.rep, 0 to 100) grows with her finishes (more for big events) and wins over stronger teams, and fades a little
     every week, but never below what her ranking alone earns (REP.floor: the top of the pro ranking is known, a kid's isn't). No dice: it follows from her results, so it is as repeatable as the career. It drives:
       a. sponsor money as a pro and NIL money in college, every week (cmRepWeek);
       b. one wildcard a season into an event she missed by ranking or wins (cmWcCan; the pro tour gives her the last
          qualifier place, like her federation's place in Futures, so the world's draw stays pure);
       c. partner interest: better-known players say yes more often when she asks (cmRepAsk).
     The feed: short posts from fans, her partner and rivals after results, in the inbox (cmFeed). */
  var REP = {
    start: 5, fade: 0.985,              // a new 12-year-old; ×0.985 a week (about half a year to halve)
    fin: { champ: 10, final: 6, kob2: 5, semi: 4, third: 4, kob3: 3, fourth: 3, qf: 2, r9: 1.5, dualW: 1 },   // anything else 0.5
    tier: { local: 1, regional: 1.6, nationals: 3, dual: 1, conference: 1.6, ncaa: 3, open: 1.5, pro: 2, futures: 1.2, challenge: 2, elite: 3, worlds: 4, finals: 3.5, olympics: 5 },
    upset: 1.2,                          // a win over a team 3+ OVR above her
    stage: 0.7,                          // a new level, a new audience: ×0.7 when she starts college or turns pro
    floor: { youth: 25, college: 40, pro: 70 },   // × (1 − her ranking fraction): #1 of the pros keeps 70
    wc: 50,                              // a wildcard needs this much, one a season
    ask: 250,                            // partner odds + (rep − 40) / 250
    pro: 0.45, nil: 3                    // money a week: pro (rep − 25)² × 0.45 (rep 60 about $25K a year, rep 90 about $90K), college (rep − 25) × 3
  };
  function cmRep(c) { return c && typeof c.rep === 'number' ? c.rep : REP.start; }
  function cmRepAdd(c, v) { if (v > 0) c.rep = Math.round(clamp(cmRep(c) + v * (1 - cmRep(c) / 120), 0, 100) * 10) / 10; }
  function cmRepFin(c, E, fin) { cmRepAdd(c, (REP.fin[fin] || 0.5) * (REP.tier[E.tier] || 1)); }
  function cmRepWin(c, base) { if (base >= cmOvr(c.s) + 3) cmRepAdd(c, REP.upset); }
  // an older save: a start from her ranking and recent titles (once, in migrate)
  function cmRepGuess(c) { var fr = cmRankFrac(), t = (c.titles || []).filter(function (x) { return x.y >= c.year - 1; }).length; return Math.round(clamp(10 + 40 * (1 - fr) + t * 4, 0, 90)); }
  function cmRepMoney(c) { var r = cmRep(c); return c.stage === 'pro' ? Math.round(Math.pow(Math.max(0, r - 25), 2) * REP.pro) : c.stage === 'college' ? Math.round(Math.max(0, r - 25) * REP.nil) : 0; }
  // once a week (cmWeekRun): the fade and the money
  function cmRepWeek(c) {
    var m = cmRepMoney(c), r0 = cmRep(c);
    if (m) { if (c.stage === 'pro') c.money = (c.money || 0) + m; else c.nil = (c.nil || 0) + m; }
    c.rep = Math.round(Math.max(r0 * REP.fade, (REP.floor[c.stage] || 0) * (1 - cmRankFrac())) * 10) / 10;
    var lv = function (r) { return r >= 80 ? 3 : r >= 60 ? 2 : r >= 40 ? 1 : 0; };
    if (c.stage !== 'youth' && lv(r0) > (c.repLv || 0)) { c.repLv = lv(r0); cmNews('Sponsor: ' + (c.stage === 'pro' ? 'a bigger deal for a name like hers' : 'a new NIL deal') + ', now ' + money(m) + ' a week.', true); }
  }
  function cmRepStage(c) { c.rep = Math.round(cmRep(c) * REP.stage * 10) / 10; c.repLv = 0; }
  // b. wildcards: one a season, from REP.wc
  function cmWcCan(c) { return cmRep(c) >= REP.wc && !(c.wc && c.wc.y === c.year); }
  function cmWcUse(c) { c.wc = { y: c.year, n: 1 }; }
  // c. partner interest
  function cmRepAsk(c, A) {
    if (!A || A.p >= 1) return A;
    var d = (cmRep(c) - 40) / REP.ask, p = Math.round(clamp(A.p + d, PT_ASK.lo, PT_ASK.hi) * 100) / 100;
    if (Math.round(d * 100)) A.why.push((d > 0 ? '+' : '') + Math.round(d * 100) + '% Lily\'s reputation (' + Math.round(cmRep(c)) + ')');
    A.p = p; return A;
  }
  function cmRepTip(c) {
    var m = cmRepMoney(c);
    return 'How well known Lily is. Titles and deep runs raise it, big events most; beating stronger teams helps; it fades a little every week, but never below what her ranking earns.\n\n' +
      (c.stage === 'pro' ? 'Sponsors: ' + money(m) + ' a week.' : c.stage === 'college' ? 'NIL deals: ' + money(m) + ' a week.' : 'Sponsors and NIL deals come in college and the pros.') +
      '\nWildcard: ' + (cmWcCan(c) ? 'one available this season, for an event she misses by ranking.' : c.wc && c.wc.y === c.year ? 'used this season.' : 'from ' + REP.wc + '.') +
      '\nPlayers she asks to partner: ' + ((cmRep(c) - 40) / REP.ask >= 0 ? '+' : '') + Math.round((cmRep(c) - 40) / REP.ask * 100) + '% to say yes.';
  }
  // the feed: short posts after results. Each post comes from a fixed list by a hash of the event, so it is repeatable,
  // and the next one in the list is taken when it would repeat the last post.
  var FEED = {
    champ: ['Fans: "Champions! What a run."', 'Fans: "Nobody could stop Lily this weekend."', 'Fans: "Trophy secured. Who\'s next?"', 'Fans: "That final was unreal."'],
    deep: ['Fans: "So close. Next time."', 'Fans: "Great run this weekend, proud of you."', 'Fans: "That semifinal was a battle."'],
    early: ['Fans: "Tough weekend. Bounce back."', 'Fans: "Shake it off, Lily."', 'Fans: "Off day. It happens to everyone."'],
    mate: ['"Best partner on the beach. Love this team."', '"We did it! Couldn\'t ask for a better partner."', '"That one is going on the wall."'],
    rivW: ['"Enjoy it. We\'ll see you again."', '"Good match. Not over yet."', '"You got us this time."'],
    rivL: ['"Same result next time."', '"That\'s how it\'s done."', '"Better luck next time."']
  };
  function cmFeedPick(c, L, key) {
    var i = hashN(key) % L.length, last = c.news && c.news[0] && c.news[0].t;
    return L.indexOf(last) >= 0 && L[i] === last ? L[(i + 1) % L.length] : L[i];
  }
  function cmFeed(c, E, fin) {
    if (E.kind === 'dual') return;
    var k = c.year + ':' + E.w + ':' + E.name, deep = /^(final|semi|third|fourth|kob2|kob3)$/.test(fin);
    var L = fin === 'champ' ? FEED.champ : deep ? FEED.deep : FEED.early, t = cmFeedPick(c, L, k);
    cmNews(t);
    if (fin === 'champ' && !E.sub && c.partner) cmNews(ptFirst(c) + ': ' + cmFeedPick(c, FEED.mate, k + ':m'));
  }
  function cmFeedRival(c, R2, win) { cmNews(R2.a.split(' ')[0] + ' (rival): ' + cmFeedPick(c, win ? FEED.rivW : FEED.rivL, c.year + ':' + c.week + ':' + R2.id)); }
