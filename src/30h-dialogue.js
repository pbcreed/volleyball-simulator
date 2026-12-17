  /* ---------- dialogue (Eli, Dec 17, item 7: picks 3A, 3B, 3C, 3D, 4A and 4C) ----------
     People talk on cards Lily's career already shows: around matches (the match-day card, the result card, the event
     card), in training weeks, between other players, and from home and school. Not in the inbox (3E was not picked).
     4A: no line asks a question, waits for a press or stops the clock. Each is one line on a card that is there anyway.
     4C: every line here is AI-written until Eli rewrites it (the weekly swap, docs/human-text.md).
     Which line shows comes from the world's seed, a counter and the place, never from the career's dice, so nothing here
     can move a match, a career or the stats baseline. A place walks its list with a fixed stride: the same place never shows
     the same line twice in a row, and every line comes round before one repeats. The counter is the week for weekly cards,
     matches played for the match-day card and events finished for the result card, so a card's line holds still while the
     card is redrawn (the clock redraws Home often).
     The pure half (dlPick, dlFill, dlLine, dlPre, dlAfter, dlWeek, dlEvent) reads only the facts object it is given, and
     tests/dialogue.js runs it in plain Node. dlFacts and dlHtml build that object from a career and draw a line, on the page.
     Facts: seed, w (week), age, st (stage), p (partner's first name), pk (her type), coach (a coach to talk to), far (home is
     a phone call away), inj, en, top (last week's best-trained skill), nx (next event's name), inW, fr and frm (the friend on
     tour and her partner), ra and rb (a rival pair), rcr (colleges are calling), com (committed), rec, evn, and for a
     match: rd, big, last ('W' or 'L' in this event), dual, fin ('w', 'c' or 'o'). */
  var DL_NEEDS = ['hashN'];
  // who says it: a speaker code, its name (a fact key or a fixed label) and its color
  var DL_WHO = {
    P: ['p', null, 'var(--up)'], C: [null, 'Coach', '#2E9E5B'], M: [null, 'Mom', '#D9568A'], D: [null, 'Dad', '#3E7CC4'],
    T: [null, 'Teacher', '#B07A2A'], F: [null, 'School friend', '#8C6BC8'], R: [null, 'College recruiter', '#B07A2A'],
    RM: [null, 'Roommate', '#8C6BC8'], PR: [null, 'Professor', '#B07A2A'], TM: [null, 'Teammate', '#8C6BC8'], OC: [null, 'Her old club coach', '#2E9E5B'],
    X: [null, null, 'var(--mute)']   // overheard: the entry names who talks to whom
  };
  // ---- around matches (3A)
  // her partner before a match, in her personality's voice (the eight types, src/18a)
  var DL_PRE_PT = {
    fb: ['Let\'s be loud today. I want them to hear us.', 'Get me the ball. I\'m feeling it.', 'If they start chirping, we answer with points.', 'Big energy from the first serve, okay?'],
    ic: ['Same as practice. Side out, then serve tough.', 'One point at a time. Ignore the scoreboard.', 'Watch their hitter\'s shoulder on the first few swings.', 'Calm hands. Good things happen.'],
    ge: ['I\'ll call the block. Trust the call.', 'Serve the seam until they prove they can pass it.', 'We stick to the plan, whatever the score.', 'Talk on every ball. I want to hear "mine" early.'],
    wh: ['We put in the reps. Now we just play.', 'Nothing fancy. Pass, set, swing.', 'Legs feel good. Let\'s run them around.', 'Whatever happens, we keep working.'],
    pf: ['My sets have to be cleaner than last time.', 'If I shank one, call it and move on. Don\'t let me stew.', 'Let\'s be perfect on serve receive today.', 'I checked the flags twice. The wind is coming off the water.'],
    cp: ['I don\'t care how we look. I care about the score.', 'They looked good in warm-ups? Warm-ups don\'t count.', 'I want this one. Let\'s take it.', 'First to 21 wins. Let\'s be first.'],
    fs: ['Sun\'s out, sand\'s warm. Let\'s have some fun.', 'I have a feeling about a jump-float ace today.', 'Let\'s keep it loose. Smiles between points.', 'Whatever they throw at us, we adapt.'],
    gl: ['I\'ve got your back on every ball.', 'Bad pass? I\'ll make it work. Just swing.', 'We\'re a team today, whatever the score says.', 'Breathe, high five, next point. That\'s us.']
  };
  // the match in front of her: after a win or a loss in this event, a big round, a college dual
  var DL_PRE = {
    W: [['P', 'That\'s one. Same again.'], ['P', 'Good start. Don\'t let up now.'], ['C', 'Nice win. Same serving plan, same energy.'], ['P', 'We\'re rolling. Keep serving tough.'], ['C', 'Drink something and get out of the sun between matches.']],
    L: [['P', 'We\'re still alive. Shake off that last one.'], ['P', 'New match, new score. Let\'s go.'], ['C', 'We know what went wrong. Fix the first ball and the rest follows.'], ['P', 'Forget the last match. This one decides our weekend.'], ['C', 'Short memory. Eat something and reset.']],
    big: [['C', 'This is the round you trained for. Play your game, not the round.'], ['P', 'Win this and we keep playing. That\'s all I need to know.'], ['C', 'Big points go to the team that passes. Pass first.'], ['P', 'Nervous? Good. That means it matters.'], ['C', 'Serve tough at 18 and after. Don\'t give them free points.']],
    dual: [['C', 'Every court counts in a dual. Win yours and cheer for the rest.'], ['TM', 'Court one is loud today. Let\'s make court two louder.'], ['C', 'Conference points on the line. Play smart.'], ['TM', 'Bus leaves right after. Win fast so we can eat.']],
    first: [['C', 'First match of the weekend. Find your rhythm early.'], ['P', 'Let\'s get the sand-legs going. Early points matter.'], ['C', 'Check the sun before you serve. Don\'t pass into it blind.'], ['D', 'Have fun out there. And reapply the sunscreen.'], ['M', 'We found seats in the shade. Wave if you see us!']]
  };
  // after an event: a title or a dual won (w), a deep run (c), out early or a dual lost (o)
  var DL_AFT_PT = {
    fb: { w: 'That\'s what I\'m talking about! We need a bigger trophy shelf.', l: 'I\'m so mad right now. Give me ten minutes, then we talk.' },
    ic: { w: 'Good weekend. We did our jobs.', l: 'We\'ll watch the film. It\'s fixable.' },
    ge: { w: 'The plan worked because we stuck to it.', l: 'We drifted from the plan on the big points. That\'s on both of us.' },
    wh: { w: 'All those early mornings. That\'s what this was.', l: 'Back on the sand Monday. We fix it with reps.' },
    pf: { w: 'We won, and I still want three of my sets back.', l: 'I keep replaying the last point. I should have set it tighter.' },
    cp: { w: 'Winning never gets old. Never.', l: 'I hate this feeling. Good. Let\'s use it.' },
    fs: { w: 'Best weekend ever. Tacos to celebrate?', l: 'Eh, the sand\'s still warm. We\'ll get the next one.' },
    gl: { w: 'I\'m so proud of you. Of us.', l: 'Hey. We lost together, we bounce back together.' }
  };
  var DL_AFT = {
    w: [['C', 'That\'s a title. Enjoy tonight. Film on Monday.'], ['C', 'You won it in the long rallies, not the easy ones.'], ['M', 'Pizza\'s on us next time you\'re home, champ.'], ['D', 'I lost my voice watching the final. Worth it.'], ['OC', 'Saw the result. Told you that serve would win you things.'], ['C', 'Remember how this feels when training gets boring.']],
    c: [['C', 'A deep run. The last match showed us exactly what to train.'], ['C', 'Close hurts because you were close. Bring that feeling to Tuesday.'], ['M', 'So proud of you. That last match was so close.'], ['D', 'One more round next time. You\'re right there.'], ['C', 'You played the best teams here even. That\'s progress.']],
    o: [['C', 'Not our weekend. We\'ll find out why on film.'], ['C', 'Early exits happen to everyone. What you do this week matters more.'], ['D', 'Tough day. Call me if you want to not talk about it.'], ['M', 'You\'ll get them next time. Drink some water, okay?'], ['C', 'We lost the serve-receive battle. That\'s a fixable problem.']]
  };
  // the event card before she enters (3A)
  var DL_EVENT = [
    ['P', 'Brackets are out for {nx}. Let\'s see who we get.'], ['P', 'Pack two towels. Last time the wind put sand in everything.'], ['C', 'Light days before Saturday. Save the legs.'],
    ['C', 'Hydrate from Thursday, not Saturday morning.'], ['P', '{ra} and {rb} are in the field. Good.'], ['M', 'I booked the hotel by the courts. Early night Friday.'],
    ['C', 'Pool play is about not losing badly. Play clean.'], ['P', 'I\'ve been dreaming about {nx}. Weird dreams.']
  ];
  // ---- training weeks (3B)
  var DL_SKILL = {
    serve: [['C', 'Your toss is staying in front of you now. The float is moving.'], ['P', 'That jump float found the seam all week. Keep it.']],
    pass: [['C', 'Quieter platform. Your passes are landing where I want them.'], ['P', 'Fewer shanks in the wind this week. That\'s the work showing.']],
    set: [['C', 'Cleaner hands. Not one double-contact call this week.'], ['P', 'Your bump set is so much more hittable now. Thank you.']],
    hit: [['C', 'You\'re seeing the block now instead of swinging into it.'], ['P', 'Your cut shot is getting nasty. Keep hitting it in practice.']],
    block: [['C', 'Better timing at the net. You\'re not jumping early on the shots anymore.'], ['P', 'You took away the line all week. The hitters noticed.']],
    def: [['C', 'You read the hitter\'s shoulder sooner. That\'s why you reach the cut.'], ['P', 'Good pursuit this week. You chased balls you used to watch land.']],
    mental: [['C', 'You stayed even after mistakes this week. That\'s a skill too.'], ['P', 'I like your reset now. Breathe, look at me, next ball.']]
  };
  var DL_TRAIN = [
    ['C', 'Wind\'s up this week. Perfect for serve receive.'], ['C', 'Hot sand today. Short drills, lots of water.'], ['C', 'Footwork first. Ten minutes of shuffles, then we play.'],
    ['C', 'Good practice. Go home, eat, sleep.'], ['C', 'Queen of the court to finish. Losers rake the sand.'], ['P', 'Pepper before practice? I\'ll bring the ball.'],
    ['P', 'My calves are still sore from the sand sprints.'], ['P', 'I watched pro film last night. We should steal their block signals.'], ['P', 'I\'ll stay late if you want to work on the cut shot.'],
    ['C', 'Sand slows everybody down. The first step decides who gets there.'], ['P', 'Who moved the antenna? My line shot was in. I swear.']
  ];
  var DL_INJ = [['C', 'Ice, rest, and no sneaking in reps. I\'ll know.'], ['P', 'I\'m pairing with whoever is free while you\'re out. Hurry back.'], ['M', 'The doctor said rest means rest. Couch time.'], ['C', 'Rehab is training too. Do the boring exercises.'], ['D', 'I rented a movie. Doctor\'s orders.']];
  var DL_TIRED = [['C', 'Your legs look heavy. Pull back a little this week.'], ['P', 'You look wiped. Early night?'], ['M', 'You fell asleep at dinner. Maybe one less session?'], ['C', 'Tired players get hurt. Sleep is part of the plan.']];
  // ---- home and school (3D), by stage and age
  var DL_HOME = {
    y12: [['M', 'Homework first, then the beach.'], ['D', 'I put a net up in the backyard. It\'s a little crooked.'], ['T', 'Lily, is that you on the club poster in the hallway?'], ['F', 'Movies Friday, or is it a sand day again?'], ['M', 'New water bottle. Try not to leave this one at the courts.'], ['D', 'Your knee pads are in the wash. Sand everywhere. Everywhere.']],
    y14: [['T', 'Your report on how a jump float moves was really good.'], ['M', 'Report cards came. Nice job keeping up with all the travel.'], ['D', 'I added it up. We drove two thousand miles to tournaments this year.'], ['F', 'Saw the club rankings. You\'re kind of famous now.'], ['M', 'Your little cousins want to know if you\'re going to the Olympics.'], ['T', 'You can take the quiz Monday since you\'re away Friday.']],
    y16: [['M', 'The SAT is the same week as a tournament. We need a plan.'], ['D', 'Driving lessons in the beach parking lot. What could go wrong?'], ['T', 'Colleges will ask about grades too. Keep them up.'], ['F', 'Prom is the week before your big event. You coming?'], ['M', 'Your summer job can wait. Your coach called about extra sessions.'], ['D', 'Your old club shirt doesn\'t fit anymore. You\'re taller than your mom now.']],
    rcr: [['R', 'We watched your last event. Our head coach would love a call.'], ['D', 'Another college coach emailed. They want to see her serve receive in person.'], ['M', 'Another letter from a college today. It\'s on the fridge.'], ['C', 'College scouts will be at the next event. Don\'t change a thing.']],
    com: [['D', 'Still can\'t believe you\'re playing in college.'], ['M', 'We bought the sweatshirt. Already.'], ['T', 'Congratulations on committing. Don\'t check out of my class yet.']],
    col: [['RM', 'Practice at six again? I\'ll be asleep.'], ['PR', 'Your travel letter is fine. Just turn in the lab report.'], ['M', 'Are you eating vegetables? Real ones?'], ['TM', 'Study hall at seven. Bring snacks.'], ['RM', 'There\'s sand in the shower. Again.'], ['D', 'Watched your dual on the school stream. The camera guy loves you.'], ['PR', 'Office hours are open if road trips put you behind.']],
    pro: [['M', 'Which country are you in this week? I lost track.'], ['D', 'Found the stream at 3 a.m. It kept buffering, but I saw the last set.'], ['OC', 'Your picture is up at the club now. The kids stare at it.'], ['M', 'Call when you land. Doesn\'t matter what time.'], ['D', 'Your old backyard net is still up. Crooked as ever.'], ['OC', 'Saw you on the tour results. Proud of you.']]
  };
  // ---- between players (3C): what Lily overhears. 'X' entries name who talks to whom.
  var DL_TALK = [
    ['X', '{fr} to {frm}', 'Lily\'s team trains with us this week. Bring your A game.'], ['X', '{frm} to {fr}', 'Your friend serves way too tough for a friend.'],
    ['X', '{fr} to {frm}', 'Watch {p} at the net. She reads everything.'], ['X', '{p} to {fr}', 'You two are scary in practice. Save some for the tournament.'],
    ['X', '{ra} to {rb}', 'Lily has been serving the seam all year. Call it early.'], ['X', '{rb} to {ra}', 'Did you see their last score? They\'re getting better.'],
    ['X', '{ra} to {rb}', 'I want them in the bracket. I want them in the final.'], ['X', '{p} to {ra}', 'See you Saturday. Bring sunscreen. It\'ll be a long one.'],
    ['X', 'Two players on the next court', 'Who\'s that passer? Nothing hits the sand near her.'], ['X', 'A coach by the scorer\'s table', 'Lily\'s team keeps moving up. Watch them.'],
    ['X', 'Parents in the stands', 'That\'s Lily. Watch her serve.']
  ];
  // ---- the pure half
  function dlGcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  // the k-th line of list L at place key: consecutive k never give the same line, and any n in a row give all n
  function dlPick(L, key, k) {
    var n = L.length; if (!n) return null; if (n === 1) return L[0];
    var h = hashN(key), S = [], s, i;
    for (s = 1; s < n; s++) if (dlGcd(s, n) === 1) S.push(s);
    s = S[h % S.length]; i = ((h >>> 8) % n + ((Math.max(0, Math.floor(k || 0)) % n) * s) % n) % n;
    return L[i];
  }
  function dlFill(t, F) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return F[k] != null && F[k] !== '' ? F[k] : m; }); }
  // can entry e be said with these facts? its speaker exists and every name it uses is known
  function dlOk(e, F) {
    var W = DL_WHO[e[0]]; if (!W) return false;
    if (e[0] === 'P' && !F.p) return false;
    if (e[0] === 'C' && !F.coach) return false;
    if ((e[0] === 'F' || e[0] === 'T') && F.st !== 'youth') return false;
    return !/\{\w+\}/.test(dlFill(e.slice(1).join(' '), F));
  }
  // one line { who, t, s } from list L at place key, counter k
  function dlLine(L, F, key, k) {
    var ok = (L || []).filter(function (e) { return dlOk(e, F); }), e = dlPick(ok, F.seed + ':' + key, k); if (!e) return null;
    var W = DL_WHO[e[0]], x = e.length > 2;
    var who = x ? dlFill(e[1], F) : W[0] ? F[W[0]] : W[1];
    if (!x && F.far && (e[0] === 'M' || e[0] === 'D')) who += ', on the phone';
    return { who: who, t: dlFill(x ? e[2] : e[1], F), s: e[0] };
  }
  function dlPtOwn(T, F) { var L = (T[F.pk] || T.gl); return L.map ? L.map(function (t) { return ['P', t]; }) : []; }
  // before a match (the match-day card)
  function dlPre(F) {
    var L = F.dual ? DL_PRE.dual : F.big ? DL_PRE.big : F.last === 'W' ? DL_PRE.W : F.last === 'L' ? DL_PRE.L : DL_PRE.first;
    if (F.st !== 'youth') L = L.filter(function (e) { return e[0] !== 'M' && e[0] !== 'D'; });   // parents come to youth events, and call later on
    return dlLine(L.concat(F.dual ? [] : dlPtOwn(DL_PRE_PT, F)), F, 'pre', F.rec);
  }
  // after an event (the result card): her partner in her voice, and one more voice
  function dlAfter(F) {
    var V = DL_AFT_PT[F.pk] || DL_AFT_PT.gl, out = [];
    if (F.p && !F.dual) out.push({ who: F.p, t: F.fin === 'w' ? V.w : V.l, s: 'P' });
    var o = dlLine(DL_AFT[F.fin] || DL_AFT.o, F, 'aft' + F.fin, F.evn); if (o) out.push(o);
    return out;
  }
  // the event card before she enters
  function dlEvent(F) { return dlLine(DL_EVENT, F, 'ev', F.w); }
  // a training or recovery week: one line, taking turns between training, home and school, and the players around her
  function dlWeek(F) {
    var tr = F.inj ? DL_INJ : F.en != null && F.en < 35 ? DL_TIRED : (F.top && DL_SKILL[F.top] && F.w % 2 ? DL_SKILL[F.top] : DL_TRAIN);
    var hm = F.st === 'pro' ? DL_HOME.pro : F.st === 'college' ? DL_HOME.col : F.rcr && F.w % 2 ? DL_HOME.rcr : F.com && F.w % 3 === 0 ? DL_HOME.com : F.age >= 16 ? DL_HOME.y16 : F.age >= 14 ? DL_HOME.y14 : DL_HOME.y12;
    var K = [['tr', tr], ['hm', hm], ['tk', DL_TALK]], j = (F.w + hashN(F.seed + ':wk') % 3) % 3;
    if (F.inj || (F.en != null && F.en < 35)) j = 0;   // an injury or tired legs come first
    for (var i = 0; i < 3; i++) { var Q = K[(j + i) % 3], q = dlLine(Q[1], F, Q[0], Math.floor(F.w / 3)); if (q) return q; }
    return null;
  }
  // ---- the page half: facts from a career, and a line drawn
  function dlFacts(c) {
    var v = c.partner ? ptView(c) : null, rv = rvViews(c)[0], fv = frView(c), nx = cmNextEvent(), E = c.ev, lw = c.lastWk, top = null, best = 0, k;
    var first = function (n) { return n ? String(n).split(' ')[0] : ''; };
    if (lw && lw.xp) for (k in lw.xp) if (DL_SKILL[k] && lw.xp[k] > best) { best = lw.xp[k]; top = k; }
    var F = { seed: (c.world && c.world.seed) || 1, w: cmAbsW(c), age: c.age, st: c.stage, p: v ? first(v.name) : '', pk: c.partner ? ptPsK(c) : null,
      coach: c.stage !== 'pro' || cmHasCoach(c), far: c.stage !== 'youth', inj: c.inj || 0, en: c.energy, top: top, nx: nx ? nx.name : (cmEventNow() || {}).name || '',
      inW: nx ? nx.inW : 0, fr: fv ? fv.first : '', frm: fv ? first(fv.mate) : '', ra: rv ? first(rv.a) : '', rb: rv ? first(rv.b) : '',
      rcr: c.stage === 'youth' && c.age >= 15 && !c.committed, com: c.stage === 'youth' && !!c.committed, rec: (c.rec.w || 0) + (c.rec.l || 0), evn: Object.keys(c.evDone || {}).length };
    if (E) {
      var rd = evRd(E), lg = E.log && E.log.length ? E.log[E.log.length - 1] : null, f = E.finish || '';
      F.rd = rd; F.big = /Quarterfinal|Semifinal|Final/.test(rd); F.last = lg ? lg.res : ''; F.dual = E.kind === 'dual';
      F.fin = f === 'Champion' || f === 'Won the dual' ? 'w' : /Runner-up|Semifinalist|3rd place/.test(f) ? 'c' : 'o';
      if (E.sub) { F.p = first(E.sub.name); F.pk = null; }   // a stand-in partner this event
    }
    return F;
  }
  function dlHtml(q) { return q ? '<div class="dlq"><b style="color:' + DL_WHO[q.s][2] + '">' + esc(q.who) + '</b> "' + esc(q.t) + '"</div>' : ''; }
