  function passQ(v, top, scr) { if (rnd() < sig(v) * top) return 2; return rnd() < scr ? 0 : 1; }
  function tagScramble(res) {
    var sc = res.ev.filter(function (e) { return e.q === 0 || e.shot === 'free' || e.a === 'over' || e.dive; }).length;
    var dv = res.ev.filter(function (e) { return e.dive; }).map(function (e) { return e.who; });
    if (sc) res.text = (sc >= 3 ? 'Wild scramble! ' : 'Scramble! ') + res.text + (dv.length ? ' (' + dv[dv.length - 1] + ' dove for one.)' : '');
    var gdg = res.ev.filter(function (e) { return e.a === 'dig' && e.great && e.s === res.win; });
    if (gdg.length) { var lg2 = gdg[gdg.length - 1]; res.text += ' Started with a ' + (lg2.dive ? 'diving ' : lg2.hard ? 'hard-driven ' : '') + 'dig by ' + lg2.who + '.'; }
    return res;
  }
  var SETQ = {
    perfect: { a: 8, err: 0.9, blk: 1, shot: 0.05 }, good: { a: 4, err: 1, blk: 1, shot: 0.12 }, option: { a: -5, err: 1.7, blk: 0.5, shot: 0.3 },
    tight: { a: -3, err: 1.1, blk: 2.2, shot: 0.55 }, off: { a: -10, err: 1.5, blk: 0.7, shot: 0.6 }, over: { a: 14, err: 0.9, blk: 0.8, shot: 0 }
  };
  var KILL_T = {
    line: [' rips it down the line.', ' hits it straight down the line.', ' pounds it down the line.', ' turns and burns it down the line.', ' finds the line before the defender can get there.'],
    middle: [' hammers it deep middle.', ' puts it in the seam.', ' swings through the middle.', ' splits the defense.', ' hits it right between them.'],
    cross: [' hits it cross.', ' rips it cross-court.', ' swings hard cross.', ' crushes it to the angle.', ' sends a heater cross.', ' tees off cross-court.'],
    roll: [' rolls it deep to the open spot.', ' rolls it over the block.', ' lifts a roll shot to the corner.', ' rainbows it deep.'],
    cut: [' slices a cut shot cross.', ' carves a sharp cut along the net.', ' cuts it so tight it lands inside the 10-foot line.'],
    poke: [' pokes it just over the block.', ' cobras it short.', ' knuckles it into the open spot.', ' pokes it into the hole behind the block.'],
    highline: [' drops a high line shot in.', ' lofts it over the block, down the line.', ' sneaks a high line over the outstretched hands.']
  };
  var SOFT_T = [' gets a soft swing over and it finds the sand.', ' sneaks an easy swing past them.', ' puts a gentle swing in an open spot.'];
  var AERR_T = {
    line: [' hits it wide of the line.', ' misses the line by a foot.'], middle: [' hits it long.', ' sails it past the end line.'], cross: [' hits it wide cross.', ' sends the cross swing long.', ' over-cuts the angle and it lands wide.'],
    roll: [' rolls it long.', ' puts too much on the roll shot. Long.'], cut: [' cuts it too sharp, out.', ' cuts it into the net.'], poke: [' pokes it into the net.', ' pokes it into the tape.'], highline: [' puts the high line wide.', ' floats the high line long.']
  };
  // Block calls as hand signals: 1 line, 2 angle, 3 fake angle -> block line, 4 fake line -> block angle, 5 pull.
  var CALLS = ['line', 'angle', 'fake3', 'fake4', 'pull'];
  var CALLL = { line: '1 · Block line', angle: '2 · Block angle', fake3: '3 · Fake cross, block line', fake4: '4 · Fake line, block cross', pull: '5 · Pull' };
  var CALLTAG = { line: 'BLOCK 1', angle: 'BLOCK 2', fake3: 'BLOCK 3', fake4: 'BLOCK 4', pull: 'PULL 5' };
  var CALLSET = { line: ['line', 'cross'], angle: ['angle', 'line'], fake3: ['line', 'cross'], fake4: ['angle', 'line'], pull: ['none', 'split'] };
  var CALLMISS = { line: 0.03, angle: 0.05, fake3: 0.15, fake4: 0.15, pull: 0.09 };   // how often the signal gets lost
  // what the block takes away (b = stuff multiplier) and what the digger covers (d = dig bonus)
  var BLK = {
    line:  { cross: 0.5, line: 2.6, middle: 1, roll: 0.4, cut: 0.3, poke: 0.8, highline: 0.3 },
    angle: { cross: 2.8, line: 0.5, middle: 1, roll: 0.4, cut: 0.3, poke: 0.8, highline: 0.3 },
    none:  { cross: 0, line: 0, middle: 0, roll: 0, cut: 0, poke: 0, highline: 0 }
  };
  var DIG = {
    cross: { cross: 4, line: -2, middle: 0, roll: -2, cut: 5, poke: -3, highline: -7 },
    line:  { cross: -1, line: 4, middle: 0, roll: 0, cut: -7, poke: -3, highline: 5 },
    split: { cross: 3, line: 3, middle: 3, roll: 6, cut: 5, poke: 7, highline: 5 },
    lineHole:  { cross: -9, line: 5, middle: -3, roll: -3, cut: -7, poke: -3, highline: 5 },     // mix-up: both on the line, angle wide open
    crossHole: { cross: 5, line: -9, middle: -3, roll: -3, cut: 5, poke: -3, highline: -9 }      // mix-up: both cross, line wide open
  };
  function cover(bz, dz, dir, half) {
    var b = BLK[bz][dir];
    if (half) b = 0.6 + (b - 0.6) * 0.3;            // blocker caught between: a soft block on everything
    return { b: b, d: DIG[dz][dir], a: bz === 'none' && SWINGS.indexOf(dir) >= 0 ? 3 : 0 };
  }
  // 1 and 2 are the easy calls; 3-5 only come out when the blocker trusts the read
  function chooseCall(mode, hitter, blocker, sq) {
    var okC = function (c) { return abM(blocker, CALLAB[c]) > 0; };
    if (Array.isArray(mode)) mode = priPick(mode);
    if (mode && mode !== 'read' && okC(mode) && rnd() < 0.85) return mode;
    var AK = hitter._atk || hitter.atk || DEF_ATK, w = { line: 2.2, angle: 2.6, fake3: 0.35, fake4: 0.35, pull: 0.3 };
    if (AK.fav === 'cross') w.angle += 2; else if (AK.fav === 'line' || AK.fav === 'highline') w.line += 2;
    if (AK.style === 'placement') w.pull += 0.8;
    if (sq === 'off') w.pull += 1.8; else if (sq === 'tight') { w.line += 0.6; w.angle += 0.6; }
    if (blocker.block < 40) w.pull += 0.8;
    var savvy = clamp((blocker.block + blocker.mental) / 2 - 45, 0, 40) / 20;   // good, calm blockers mix in fakes
    w.fake3 *= 1 + savvy; w.fake4 *= 1 + savvy;
    var ok = CALLS.filter(okC);
    return ok[pick(ok, function (c) { return w[c] * (0.5 + 0.5 * abM(blocker, CALLAB[c])); })];
  }
  // the ball hangs over the tape: a player from each side goes up and they fight for it
  function joust(T, side, iA, fmt, plan, streak, line, ev, depth, manual) {
    var A2 = T[side].ps, B2 = T[1 - side].ps, nm = function (p) { return p.name || 'Bare'; };
    var iB = B2.reduce(function (b, p, i, arr) { return p.block > arr[b].block ? i : b; }, 0), pa = A2[iA], pb = B2[iB];
    var str = function (p, s2) { return (eff(p, 'block', s2, streak) + eff(p, 'hit', s2, streak)) / 2 + (p.mor || 0) * 3; };
    var w = rnd() < sig((str(pa, side) - str(pb, 1 - side)) / 8) ? side : 1 - side, up = rnd() < 0.3 ? (rnd() < 0.5 ? side : 1 - side) : -1;
    var wp = w === side ? pa : pb, lp = w === side ? pb : pa;
    ev.push({ a: 'joust', s: side, i: iA, bi: iB, w: w, up: up });
    if (up < 0) {
      wp.st.k++; if (wp.isEli) line.kills++;
      return { win: w, ev: ev, text: 'Joust at the net! ' + nm(wp) + oneOf([' overpowers ' + nm(lp) + ' and shoves it down.', ' wins the battle with ' + nm(lp) + ' and the ball drops on their side.', ' outmuscles ' + nm(lp) + ' over the tape.']) };
    }
    var dI = up === side ? 1 - iA : 1 - iB, dq = rnd() < 0.5 ? 1 : 0;
    ev.push({ a: 'dig', s: up, i: dI, q: dq, joust: true, who: nm(T[up].ps[dI]) });
    return afterDecision(attack(T, up, dI, dq, fmt, plan, streak, line, ev, depth + 1, false, false, manual), function (rj) {
      rj.text = 'Joust at the net between ' + nm(pa) + ' and ' + nm(pb) + '! It pops loose and the rally lives. ' + rj.text;
      return rj;
    });
  }
  function handlingRisk(wet, hand, sk, q, mastery) {
    if (!hand) return 0.004;
    return (wet ? 1.6 : 1) * (0.02 * Math.exp((45 - sk) / 18) * (q === 0 ? 2.6 : q === 1 ? 1.3 : 1) * (1 + (1 - mastery) * 1.5));
  }
  function goodSetChance(sk, q, tight, wet, hand, hm, jump, bump, qb) {
    var strength = (wet ? -0.12 : 0) + (sk - 35) / 14 - (tight ? 0.6 * (1 - 0.6 * jump) : 0) + (q === 2 ? 0.9 : q === 1 ? -0.1 : -1.1 + 0.45 * bump) + (hand ? (q === 0 ? -0.3 : 0.4 * (0.4 + 0.6 * hm)) : (q === 0 ? 0.3 : -0.2));
    return sig(strength + 0.12 * qb);
  }
  function attack(T, side, fromI, q, fmt, plan, streak, line, ev, depth, over, tightP, manual) {
    var Tm = T[side], D = T[1 - side], ps = Tm.ps, nm = function (p) { return p.name || 'Bare'; };
    if (depth > 11) { var w = rnd() < 0.5 ? side : 1 - side; ev.push({ a: 'floor', s: 1 - w }); return { win: w, ev: ev, text: 'Long rally, finally a ball drops.' }; }
    var dps = D.ps, blI = blkPick(dps, 1 - side, plan);   // who blocks: one rule, shared with the spatial model (src/14)
    var noBlock = side === 1 && plan.blocker === 'none';
    var bestHit = function (arr) { return arr.reduce(function (b, p, i, a2) { return p.hit > a2[b].hit ? i : b; }, 0); };
    // shanked dig or pass that drifts straight over the net
    var hndO = ps.filter(function (q2, i2) { return i2 !== fromI && spk(q2, 'hound'); })[0];
    if (!over && q === 0 && rnd() < (depth === 0 ? 0.08 : 0.15) && !(hndO && rnd() < 0.6 * spk(hndO, 'hound') && spUse(ev, side, ps.indexOf(hndO), 'hound'))) {
      if (ps.length === 2 && fmt !== 6 && rnd() < 0.45) return joust(T, side, 1 - fromI, fmt, plan, streak, line, ev, depth, manual);
      var oi = bestHit(T[1 - side].ps);
      ev.push({ a: 'over', s: side, i: fromI });
      return attack(T, 1 - side, oi, 2, fmt, plan, streak, line, ev, depth + 1, true, false, manual);
    }
    var setterI = -1, setter = null, sq = 'over', sk = 0, optFake = false;
    if (!over) {
      if (ps.length === 2) setterI = 1 - fromI;
      else {
        var order = ps.map(function (p, i) { return i; }).sort(function (a, b) { return ps[b].set - ps[a].set; });
        setterI = order[0] === fromI ? order[1] : order[0];
      }
      setter = ps[setterI];
    }
    var opM = setter ? abM(setter, 'opt') : 0;
    var optB = side === 0 ? ({ never: -9, sometimes: 0, often: 0.3 })[plan.opt || 'sometimes'] : (({ never: -9, often: 0.3 })[(plan.opp && plan.opp.opt) || ''] || 0);
    var optionChance = tightP && optB > -1 && opM > 0 ?
      (0.45 + 0.55 * opM) * clamp(0.4 + (setter.hit - 45) / 90 + optB + (side === 0 && plan.off === 'power' ? 0.1 : side === 0 && plan.off === 'place' ? -0.05 : 0), 0.12, 0.95) : 0;
    // K4b (Eli, Dec 7, choices 4A and 5A): off a good pass a setter who can attack on two may show the attack, then hand set.
    // A blocker who honours it is late to the hitter. How often comes from her stats (volleyball IQ and Hit), never a free bonus.
    var fakeOk = !over && setter && !tightP && q >= 1 && ps.length === 2 && fmt !== 6 && iqOn(plan) && opM > 0 && abM(setter, 'hand') > 0;
    var pFake = fakeOk ? clamp(0.03 + (aiIQ(setter, plan) - 55) / 250 + (setter.hit - 50) / 400, 0, 0.1) * (0.5 + 0.5 * opM) : 0;
    // Key Rallies K2: her set. The AI's option call is drawn here with the automatic rally's dice; her technique replaces it.
    if (side === 0 && setter && !over && ps.length === 2 && krMine(manual, 0, setterI)) {
      var krOpt = optionChance > 0 && rnd() < optionChance, krFake = fakeOk && rnd() < pFake;
      var hm0 = abM(setter, 'hand'), st0 = plan.setStyle || 'auto', wet0 = ENV.wx === 'drizzle';
      var aiHand = !hm0 ? false : st0 === 'hand' ? true : st0 === 'bump' ? false : wet0 ? (q === 2 && setter.set >= 50) : (q === 2 || (q === 1 && setter.set >= 50));
      var sOpts = [{ id: 'bump', label: 'Bump set', m: 1 }];
      if (hm0) sOpts.push({ id: 'hand', label: tightP && abM(setter, 'jset') ? 'Jump set' : 'Hand set', m: hm0 });
      if (tightP && opM) sOpts.push({ id: 'option', label: 'Attack on two', m: opM });
      if (fakeOk) sOpts.push({ id: 'fake', label: 'Fake on two, set', m: opM });
      return krAsk(manual, 'set', ev, {
        player: setter, opponent: dps[blI], options: sOpts, now: krNow(manual, ev, T, plan), press: krPressK(setter, ['qb']),
        facts: { q: q, tight: !!tightP, hitter: fromI, wet: wet0 },
        ai: { tech: krOpt ? 'option' : aiHand ? (krFake ? 'fake' : 'hand') : 'bump' }
      }, function (ch) { return resolveSet(ch.tech, true); });
    }
    return resolveSet(null);

    function resolveSet(setChoice, krSet) {
      if (!over) {
        // tight to the net: the setter may attack it on two (an option) instead of setting (a key rally drew the AI's call already)
        var optGo = krSet ? setChoice === 'option' : setChoice === 'option' || (!setChoice && optionChance > 0 && rnd() < optionChance);
        optFake = krSet ? setChoice === 'fake' : !optGo && fakeOk && rnd() < pFake;   // the same die as the key rally's (K4b)
        if (optGo) abU(setter, 'opt');
        if (!optGo && tightP && ps.length === 2 && fmt !== 6 && rnd() < 0.14) {
          var atJoust = ev.length, j = joust(T, side, setterI, fmt, plan, streak, line, ev, depth, manual);
          if (setChoice) { ev[atJoust].coached = 'set'; ev[atJoust].choice = setChoice; }
          return j;
        }
        if (!optGo) {
          var style = setChoice ? (setChoice === 'bump' ? 'bump' : 'hand') : side === 0 ? (plan.setStyle || 'auto') : 'auto';
          var wetB = ENV.wx === 'drizzle', hm = abM(setter, 'hand'), hand = !hm ? false : style === 'hand' ? true : style === 'bump' ? false : wetB ? (q === 2 && setter.set >= 50) : (q === 2 || (q === 1 && setter.set >= 50));
          if (hand) abU(setter, 'hand');
          optFake = optFake && hand;   // the fake needs her hands up
          sk = eff(setter, 'set', side, streak) - (ENV.sun && Tm.cs === 0 ? 2 : 0);
          setter.st.sa++; if (setter.isEli) line.sets++;
          // ball-handling call (doubles, lifts) on hand sets, worse off bad passes
          var pBhe = handlingRisk(wetB, hand, sk, q, hm);
          var jsm = tightP ? abM(setter, 'jset') : 0, bsm = q === 0 ? abM(setter, 'bset') : 0; if (jsm) abU(setter, 'jset'); if (bsm) abU(setter, 'bset');
          if (rnd() < pBhe) {
            recordSet('bhe'); ev.push({ a: 'whistle', s: side });
            setter.st.bhe++; if (setter.isEli) line.bhe = (line.bhe || 0) + 1;
            return { win: 1 - side, ev: ev, text: 'Whistle: ' + oneOf(['double contact on ', 'lift called on ', 'ball-handling call on ']) + nm(setter) + (q === 0 ? ' trying to hand set a scramble.' : '.') };
          }
          var pg = goodSetChance(sk, q, tightP, wetB, hand, hm, jsm, bsm, spk(setter, 'qb')) * (optFake ? 0.96 : 1), rq = rnd();   // selling the attack costs a little precision
          if (rq < pg * 0.6) sq = 'perfect'; else if (rq < pg) sq = 'good';
          else { var b2 = rnd(); sq = b2 < 0.36 ? 'tight' : b2 < 0.9 ? 'off' : 'overset'; }
          if (sq === 'perfect' || sq === 'good') setter.st.sg++;
          if (sq === 'overset') {
            var oh = bestHit(dps);
            recordSet('overset').oi = oh;
            return afterDecision(attack(T, 1 - side, oh, 2, fmt, plan, streak, line, ev, depth + 1, true, false, manual), function (ro) {
              ro.text = nm(setter) + ' oversets it. ' + ro.text;
              return ro;
            });
          }
        } else sq = 'option';
      }
      var hitI;
      if (sq === 'option') hitI = setterI;
      else if (over || ps.length === 2) hitI = fromI;
      else {
        // a clean set lets a good setter feed the best hitter; off sets go to whoever is closest
        var cand = ps.map(function (p, i) { return i; }).filter(function (i) { return i !== setterI; });
        if (sq === 'off' || sq === 'tight') hitI = cand[Math.floor(rnd() * cand.length)];
        else {
          var pw = (side === 0 && plan.off === 'power' ? 3 : 2) + (sq === 'perfect' && sk > 50 ? 1 : 0);
          hitI = cand[pick(cand, function (i) { return Math.pow(ps[i].hit, pw); })];
        }
      }
      // jump set: a setter who has learned it rises to save tight passes, and good setters sometimes jump a clean pass to set it higher and faster
      var jsGo = !over && sq !== 'option' && hand && fmt !== 6 && (setChoice === 'jump' ||
        ((!setChoice || (krSet && (setChoice === 'hand' || setChoice === 'fake'))) && jsm > 0 && (tightP || (q === 2 && setter.set >= 62 && rnd() < 0.18 + 0.4 * jsm))));
      if (!over && sq !== 'option') recordSet(sq).js = jsGo || undefined;
      function recordSet(quality) {
        var e = { a: 'set', s: side, i: setterI, sq: quality, hand: hand };
        if (setChoice) { e.coached = 'set'; e.choice = setChoice; }
        if (optFake) e.fake = true;
        ev.push(e);
        return e;
      }
      var hitter = ps[hitI];
      // who digs: in doubles the blocker only gets a touch now and then; bigger lineups never use the blocker
      // scramble with an off-the-net set: just send a free ball over
      if (!over && q === 0 && sq === 'off' && rnd() < 0.6 && !spk(ps[hitI], 'bruiser')) {
        var fi = Math.floor(rnd() * dps.length), fq = rnd() < 0.75 ? 2 : 1, fseam;
        // K4b (choice 6A): a free ball between the two is a seam ball too. Called cleanly it is an easy pass; both going
        // for it gives a playable ball at best, and neither going leaves a scramble.
        if (iqOn(plan) && dps.length === 2 && rnd() < 0.25) { var rF = rnd(), pF = seamP(dps, 1 - side, plan); fseam = rF < pF ? 'ok' : rF < pF + (1 - pF) / 2 ? 'both' : 'none'; if (fseam !== 'ok') fq = fseam === 'both' ? 1 : 0; }
        ev.push({ a: 'attack', s: side, i: hitI, shot: 'free', bi: blI }); if (fseam) ev[ev.length - 1].seam = fseam;
        ev.push({ a: 'dig', s: 1 - side, i: fi, q: fq, free: true });
        return attack(T, 1 - side, fi, ev[ev.length - 1].q, fmt, plan, streak, line, ev, depth + 1, false, false, manual);
      }
      var Q, brz; bruiserQ();
      function bruiserQ() { Q = SETQ[sq]; brz = spk(hitter, 'bruiser'); if (brz && (sq === 'off' || sq === 'tight')) Q = { a: Math.max(Q.a, 1 + 2 * brz), err: Math.min(Q.err, 1.05), blk: Math.min(Q.blk, 1.2), shot: Q.shot * 0.3 }; }   // again after a pressed Trouble Ball (Eli, Dec 16, 6B)
      var qbF = setter && setter !== hitter && sq !== 'option' ? spk(setter, 'qb') : 0;
      var offP = side === 0 ? plan.off : ((plan.opp && plan.opp.off) || 'balanced');
      // style + team plan + set quality decide swing vs placed shot; then they pick from the shots they actually have
      var AK = hitter._atk || hitter.atk || DEF_ATK, style = AK.style;
      var pShot = over ? 0.05 : clamp(({ power: 0.06, balanced: 0.2, placement: 0.45 })[style] + Q.shot + (offP === 'place' ? 0.3 : offP === 'power' ? -0.2 : 0), 0.02, 0.95);
      var swings = AK.can.filter(function (t) { return SWINGS.indexOf(t) >= 0; }), shots = AK.can.filter(function (t) { return SWINGS.indexOf(t) < 0; });
      if (PRESS.on) pShot = clamp(pShot + 0.08, 0.02, 0.95);
      // Eli, Dec 10 (1C): habits by level and volleyball IQ. A hitter with little volleyball IQ leans on her favourite
      // shots; a smart one mixes. habG stretches her shot weights (and her swing-or-shot split) toward the favourites.
      var habG = iqOn(plan) && !over && dps.length === 2 ? 1 + KR_HAB.k * (1 - iqW(hitter, plan)) : 1;
      var habT = habG;   // her read trusts a strong habit more (the honest read, KR_TAU)
      if (habG > 1) { var hS = Math.pow(pShot, habG); pShot = hS / (hS + Math.pow(1 - pShot, habG)); }
      var BW = { cross: 5, middle: 3, line: 2, roll: 4, poke: 3, highline: 2, cut: 1.5 };
      var hes = false, iqTilt = null;   // hes: K4b hesitation; Key Rallies K4: set below for a hitter who reads the block
      function shotWeight(t) { var w0 = BW[t] * shotMul(AK, t); return (habG > 1 ? Math.pow(w0, habG) : w0) * (iqTilt ? iqTilt[t] || 1 : 1); }
      var blockSkill = eff(dps[blI], 'block', 1 - side, streak), hs = eff(hitter, 'hit', side, streak);
      var pPow = Math.max(0.03, Math.pow(clamp((hitter.hit + (hitter._bm ? hitter._bm.pw : 0) - 18) / 32, 0, 1), 2));
      var shortPen = depth === 0 && !over && ps.length === 2 && ev.some(function (x) { return x.a === 'pass' && x.short && x.i === hitI; }) ? 4 : 0;
      var sj2 = 0; if (depth > 0 && !over && ps.length === 2) for (var zz = ev.length - 1; zz >= 0; zz--) if (ev[zz].a === 'attack') { if (ev[zz].s !== side && ev[zz].bi === hitI && ev[zz].call !== 'pull' && !ev[zz].over) sj2 = 1; break; }
      var pgo = sj2 ? spk(hitter, 'pogo') : 0, sjPen = sj2 ? (pgo ? -2.5 * pgo : 2.5) : 0;
      var ldd = hitter._ld || [], eraser = spk(dps[blI], 'eraser'), seal = abM(dps[blI], 'seal');
      function hitStrength(dq, coverage, swing, soft, dm, heavy) {
        return -shortPen - sjPen + 0.8 * qbF + hs + Q.a + dq.k + coverage.a + (offP === 'power' && swing && !soft ? 4 : 0) + (style === 'power' && swing && !soft ? 3 : 0) + (soft ? -6 : 0) + (depth === 0 && !over ? 7 : 0) - (1 - dm) * 5 + heavy * 3 + (swing && !soft ? 1.5 * brz : 0) - (sq === 'option' ? (1 - opM) * 4 : 0);
      }
      function blockChance(dir, strength, coverage, atNet) {
        var chance = 0.15 * realBlk(plan, blockSkill) * Math.exp((blockSkill - strength) / 22) * Q.blk * DIRQ[dir].b * coverage.b * (1 + 0.25 * (atNet ? seal : 0));
        var er = spPressed(dps[blI], 'eraser') ? spk(dps[blI], 'eraser') : eraser;   // a Read & Erase she pressed at her block call counts (Eli, Dec 16, 6B)
        return atNet && er && ldd[0] === dir && ldd[1] === dir ? chance * (1 + 1.6 * er) : chance;
      }
      function hitError(dq, swing, soft, dm) {
        return 0.095 * Math.exp((50 - hs) / 36) * (offP === 'power' ? 1.4 : offP === 'place' ? 0.7 : 1) * Q.err * dq.e * (style === 'power' && swing && !soft ? 1.15 : 1) * (style === 'placement' && !swing ? 0.85 : 1) * (soft ? 0.7 : 1) * (1 + (1 - dm) * 1.1) * (1 - 0.07 * qbF);
      }
      function shotChance(dir, call, scoring) {
        var cs = CALLSET[call], coverage = cover(cs[0], cs[1], dir, false), swing = SWINGS.indexOf(dir) >= 0;
        var dm = abM(hitter, dir) || 0.5;
        function chance(soft) {
          var hard = swing && !soft, a = hitStrength(DIRQ[dir], coverage, swing, soft, dm, hard ? abM(hitter, 'heavy') : 0);
          var budget = 1 - hitError(DIRQ[dir], swing, soft, dm), block = blockChance(dir, a, coverage, cs[0] !== 'none');
          if (!scoring) return Math.max(0, Math.min(block, budget));
          var defender = dps[1 - blI], raw = 0.45 * defender._rd + (hard ? 0.4 * defender._dg + 0.15 * defender._ef : 0.15 * defender._dg + 0.4 * defender._ef);
          var defense = eff(defender, '_dv', 1 - side, streak, raw) + coverage.d + (raw - 50) * 0.12 - realDig(plan, raw);
          return Math.max(0, Math.min(budget - block, sig((a - defense) / 10 - 0.5) * (swing ? 1 : 0.9)));
        }
        return swing ? pPow * chance(false) + (1 - pPow) * chance(true) : chance(false);
      }
      // the hitter's shot mix: what the other side reads (her tendencies, no dice)
      function shotMix() {
        var mx = {}, tw = 0, th = 0;
        swings.forEach(function (t) { tw += shotWeight(t); }); shots.forEach(function (t) { th += shotWeight(t); });
        AK.can.forEach(function (t) { mx[t] = SWINGS.indexOf(t) >= 0 ? (shots.length ? 1 - pShot : 1) * shotWeight(t) / (tw || 1) : (swings.length ? pShot : 1) * shotWeight(t) / (th || 1); });
        return mx;
      }
      // Key Rallies K4 (plan.iq). What a shot is worth against a call: kills minus stuffs minus errors, from the usual tables.
      var blMode = over ? 'line' : side === 1 ? planCalls(plan) : ((plan.opp && plan.opp.calls) || 'read'), iqAI = iqOn(plan) && !over && dps.length === 2, iqErr = {};
      function errChance(t) {
        if (iqErr[t] == null) { var sw = SWINGS.indexOf(t) >= 0, dm = abM(hitter, t) || 0.5; iqErr[t] = sw ? pPow * hitError(DIRQ[t], true, false, dm) + (1 - pPow) * hitError(DIRQ[t], true, true, dm) : hitError(DIRQ[t], false, false, dm); }
        return iqErr[t];
      }
      // K4b (choices 4A and 5A): a hitter may hold her swing a beat to watch the defenders commit. Off a good set only;
      // how often comes from her volleyball IQ and Hit. The defender can't read her early, but the swing loses a little.
      var pHes = iqAI && (sq === 'perfect' || sq === 'good') ? clamp(0.03 + (aiIQ(hitter, plan) - 50) / 250 + (hitter.hit - 50) / 400, 0, 0.18) * (sq === 'perfect' ? 1 : 0.7) : 0;
      function iqVal(t, c) { return shotChance(t, c, true) - shotChance(t, c, false) - errChance(t); }
      // the hitter leans toward the shots the calls she expects leave open: her scouting of this blocker, then what he has called
      if (iqAI && iqPart(plan, 'tilt') && AK.can.length > 1) {
        var wH = iqW(hitter, plan), cmH = iqMix(callMix(blMode, hitter, dps[blI], sq), iqSeen(plan, 'call', 1 - side, blI), wH), vH = {}, mH = -1e9;
        AK.can.forEach(function (t) { var v = 0; Object.keys(cmH).forEach(function (c) { if (cmH[c] > 0) v += cmH[c] * iqVal(t, c); }); vH[t] = v; mH = Math.max(mH, v); });
        iqTilt = {}; AK.can.forEach(function (t) { iqTilt[t] = Math.exp(wH * (vH[t] - mH) / IQ.tauH); });
      }
      // the blocker's call on the read: what takes away the shots she reads (never the shot itself, which isn't hit yet)
      function iqCallVals(bl, mix) {
        var vals = {};
        CALLS.filter(function (c) { return abM(bl, CALLAB[c]) > 0; }).forEach(function (c) {
          var v = 0; Object.keys(mix).forEach(function (t) { if (mix[t] > 0) v -= mix[t] * iqVal(t, c); });
          vals[c] = v - 0.2 * CALLMISS[c];
        });
        return vals;
      }
      function iqCall(bl) {
        var wB = iqW(bl, plan), sg = krSigma(bl._rd || 50, spkC(hitter, 'magician', 1.2));
        return iqPick(iqCallVals(bl, iqMix(krBlur(rnd, shotMix(), sg), iqSeen(plan, 'shot', side, hitI), wB)), IQ.tau, rnd);
      }
      // the calls the hitter faces, as a mix (no dice): her read of the blocker in a key rally
      function iqCallMix(bl) {
        var base = callMix(blMode, hitter, bl, sq); if (!iqAI || !iqPart(plan, 'call') || (Array.isArray(blMode) ? blMode.indexOf('read') < 0 : blMode !== 'read')) return base;
        var wB = iqW(bl, plan), vals = iqCallVals(bl, iqMix(shotMix(), iqSeen(plan, 'shot', side, hitI), wB)), mx = -1e9, tot = 0, sm = {}, out = {};
        Object.keys(vals).forEach(function (c) { mx = Math.max(mx, vals[c]); });
        Object.keys(vals).forEach(function (c) { sm[c] = Math.exp((vals[c] - mx) / IQ.tau); tot += sm[c]; });
        var rd = Array.isArray(blMode) ? priShare(blMode.length, blMode.indexOf('read')) : 1;
        Object.keys(base).forEach(function (c) { out[c] = (1 - rd * wB) * base[c] + rd * wB * (sm[c] || 0) / (tot || 1); });
        return out;
      }
      // the defender (not the blocker) shades toward the shots she reads, within IQ.near metres of her usual spot for the call.
      // Her dice are drawn before the call is known to her; the spot then follows the call her team makes.
      function iqDefPrep() {
        if (!iqAI || !iqPart(plan, 'def') || !ev.sp) return null;
        var di = 1 - blI, dp = dps[di], wD = iqW(dp, plan);
        if (rnd() >= wD * IQ.def) return null;   // IQ.def: how often a reader acts on it (0.5 from the Dec 6 re-tune; 1 from Eli's Dec 11 pick 5C, stronger adapting, with IQ.near 1 to 1.5; 0.5 again since Dec 15: no computer player should pick the right answer by rote)
        var sg = krSigma(dp._rd || 50, spkC(hitter, 'magician', 1.2)), mix = krTellRead(iqMix(krBlur(rnd, shotMix(), sg), iqSeen(plan, 'shot', side, hitI), wD), krTell, krTellSee(dp, hitter, plan));
        return function (call) {
          var ds = 1 - side, dcs = T[ds].cs, hp = spHitPt(Tm.cs, hitI, sq === 'option' ? 'tight' : over ? 'off' : sq), hB = spBody(hitter, plan), B = spBody(dp, plan), net = (plan.net || NETS.f) / 100;
          hp.z = hB.touch * 0.97;
          var std = spDefPt(dcs, hp.y, CALLSET[call][1], false), tp = {}, Tf = {}, g0 = {}, R = function (t) { return SWINGS.indexOf(t) >= 0 ? 0.9 : 1.6; };
          Object.keys(mix).forEach(function (t) { tp[t] = spShotPt(dcs, hp.y, t); Tf[t] = spShotT(hp, tp[t], t, false, net, hB); g0[t] = spGain(spDigSlack(B, std, hp, tp[t], Tf[t], R(t), SWINGS.indexOf(t) >= 0), 6, 14); });
          var sp = iqSpot(spLoc(dcs, std), function (c) { var g = 0, pc = spP(dcs, c.u, c.v); Object.keys(mix).forEach(function (t) { if (mix[t] > 0) g += mix[t] * (spGain(spDigSlack(B, pc, hp, tp[t], Tf[t], R(t), SWINGS.indexOf(t) >= 0), 6, 14) - g0[t]); }); return g; });
          return { k: 'd' + ds + di, at: sp.gain > 0 ? { u: sp.u, v: sp.v } : null, cl: krCallAI(mix), i: di };   // cl: the shot she calls (9B), if her read is sure enough
        };
      }
      // how often this hitter sees the block in time to change her shot (no dice); K4: a smart hitter sees it more often
      // Eli, Dec 14 (5B, see the block before she swings): on the volleyball IQ engine blockers show their move a beat earlier,
      // so every hitter sees it more often (KR_SEEB.early, up to KR_SEEB.hi); her Vision still decides how much of it she uses.
      function adjP(open) { var hsk = eff(hitter, 'hit', side, streak), sb = iqAI && iqPart(plan, 'adj'); return clamp(0.08 + (sb ? KR_SEEB.early : 0) + ((sb ? (hsk + aiIQ(hitter, plan)) / 2 : hsk) - 50) / 70 + (sq === 'perfect' ? 0.08 : 0), 0.04, sb ? KR_SEEB.hi : 0.45) * (0.3 + 0.7 * abM(hitter, 'vision')) * (sb && !open ? KR_SEEB.k : 1); }   // open: a net with no blocker at it is no split-second read
      // Eli, Dec 14 (2D): each defender's late second move on a switched shot, seconds of head start (a blocker who is up: none)
      function lateOf(bz) { return [0, 1].map(function (i) { return i === blI && bz !== 'none' ? 0 : KR_LATE.t * krTellSee(dps[i], hitter, plan); }); }
      // The chances finishAttack rolls, one home each (Eli, Dec 14, 3B): the rally draws its dice against these, and the
      // odds a player sees (atkOdds) are worked out from the very same functions, so the two can't drift apart.
      function missP(call, cam) {   // the call gets lost in transition (a mix-up between the two defenders)
        var defMental = dps.reduce(function (s2, p2) { return s2 + p2.mental + (p2.mor || 0) * 20; }, 0) / dps.length;
        var p = CALLMISS[call] * (depth > 0 ? 1.8 : 1) * clamp(1.4 - defMental / 100, 0.6, 1.3) * (side === 1 && plan.chem ? 1 - plan.chem / 160 : 1);
        var ldr = Math.max.apply(null, dps.map(function (p2) { return abM(p2, 'leader'); }));
        return p * ((1 + (1 - cam) * 0.8) * (1 - 0.25 * ldr));
      }
      function fakeP(cam) { return clamp(0.45 + (eff(dps[blI], 'block', 1 - side, streak) - 50) / 60, 0.2, 0.8) * (0.55 + 0.45 * cam); }   // the blocker sells her fake
      function optOkP() { return clamp(0.35 + (aiIQ(dps[blI], plan) - 50) / 150, 0.1, 0.8); }   // the blocker reads the setter's fake attack
      function dvRaw(dP, hardB) { return hardB ? 0.45 * dP._rd + 0.4 * dP._dg + 0.15 * dP._ef : 0.45 * dP._rd + 0.15 * dP._dg + 0.4 * dP._ef; }
      function readP(dP, hardB) { return clamp((dP._rd - 45) / 70 + (!hardB ? abM(dP, 'sniff') : 0) * 0.08, 0, 0.48); }   // she reads the shot off the hitter's arm
      function digPts(dP, dRaw, cqd, readIt, hardB, soft, dir, mgc) {   // the digger's number against this ball, before where she stands
        var Rd = dP._rd, Fd = dP._ef, lob = dir === 'roll' || dir === 'highline' || soft;
        return eff(dP, '_dv', 1 - side, streak, dRaw) - (sq === 'option' ? 5 : 0) - (ENV.sun && D.cs === 0 ? 2 : 0) + (cqd < 0 ? cqd * (1 - clamp((Rd - 45) / 80, 0, 0.5)) : cqd) + (readIt ? 5 : 0) + (!hardB ? Math.max(0, Fd - 45) * (lob ? 0.2 : 0) + Math.max(0, Rd - 45) * (lob ? 0.06 : 0) : 0) + (dRaw - 50) * 0.12 - 4 * mgc - realDig(plan, dRaw);
      }
      function killP(a, dig, shot, digQ) { return sig((a - dig) / 10 - 0.5) * (shot === 'shot' ? 0.9 : 1) * digQ; }
      function cleanP(dP, tomahawk, readIt, hv, pw) {   // a hard ball she got to comes off her arms clean (else a shank)
        var pow = hitter.hit + (hitter._bm ? hitter._bm.pw : 0) + hv * 8 + brz * 6 + (pw ? 3 : 0) + (sq === 'perfect' ? 2 : 0);
        return sig((dP._dg + tomahawk * 5 + (readIt ? 4 : 0) - pow) / 12 + 1.1);
      }
      function saveP(Sv, cqd, hv) { return clamp(0.62 + 0.3 * spk(Sv, 'hound') + (Sv._ef - 50) / 90 + (Sv._rd - 50) / 200 - (hitter.hit - 50) / 120 + (cqd >= 5 ? 0.05 : 0) - hv * 0.06, 0.15, 0.9); }   // a partner runs down a shank
      function tipP(dm) { return clamp(0.08 * Math.exp((30 - hitter.hit) / 15) * (1 + (1 - dm) * 1.5), 0.004, 0.3); }   // beach: an open-hand tip is a fault
      function netP(bz, late, faked) {   // net faults: b the blocker, u under the net, h the hitter
        var jumps = bz !== 'none', blkr0 = dps[blI];
        return { b: jumps ? 0.012 * Math.exp((45 - blkr0.block) / 18) * (late ? 2.2 : faked ? 1.5 : 1) * (sq === 'tight' ? 1.8 : 1) : 0, u: jumps ? (fmt !== 6 ? 0.003 : 0.005) : 0, h: 0.006 * Math.exp((45 - hitter.hit) / 18) * (sq === 'tight' ? 3 : 1) };
      }
      function toolP() { var tlm = abM(hitter, 'tool'); return clamp(0.1 + (hs - 50) / 160, 0.04, 0.22) * (tlm ? 0.7 + 0.6 * tlm : 0.3); }   // a kill wiped off the block
      function pancakeP(dP) { var pkm = abM(dP, 'pancake'); return pkm ? 0.045 * pkm * clamp(dP._ef / 65, 0.5, 1.3) : 0; }
      function tchP(dP, hardB) { return clamp((dP._ef - 42) / 60, 0, 0.6) * (hardB ? 0.7 : 1.1); }   // a hand on a kill...
      function chaseP(dP) { return clamp((dP._ef - 58) / 160, 0, 0.12); }   // ...that a partner can run down
      // Eli, Dec 14 (3B, XCOM-style odds): how this attack ends if the hitter hits dir against call, from the formulas above
      // and the same tables and spatial model the rally uses, every die of finishAttack summed over (no dice drawn). The
      // shot is given, so the hitter's late change of shot doesn't enter. o.spot: a defender's own spot ({ k, at }), as in
      // ev.sp; o.hes: the hitter holds her swing (null: as often as she does); o.aim: her aim (null: her own, krAimAI).
      // Returns shares that add up to 1: err (the hitter's error or fault), blk (stuffed), fault (the defense's net
      // fault), kill, up (the defense keeps it up, shanks run down included); who: how often each defender plays it.
      function atkOdds(dir, call, o) {
        o = o || {};
        var out = { err: 0, blk: 0, fault: 0, kill: 0, up: 0, who: [0, 0] }, sp0 = ev.sp || null;
        var at = Object.assign({}, (sp0 && sp0.at) || {}, (sp0 && sp0.once) || {}); if (o.spot) at[o.spot.k] = o.spot.at;
        var spX = sp0 || o.spot ? { plan: (sp0 && sp0.plan) || plan, at: at } : null, sqS = sq === 'option' ? 'tight' : over ? 'off' : sq;
        var isSw = SWINGS.indexOf(dir) >= 0, shot = isSw ? 'swing' : 'shot', CS0 = CALLSET[call], cam = abM(dps[blI], CALLAB[call]) || 0.5;
        var pM = !over && !noBlock ? missP(call, cam) : 0, isFake = call === 'fake3' || call === 'fake4', pFk = isFake ? fakeP(cam) : 0;
        var DQ = DIRQ[dir], dm = abM(hitter, dir) || 0.5;
        var add = function (k, w) { out[k] += w; };
        [[true, pM], [false, 1 - pM]].forEach(function (M) { if (!M[1]) return;
          var bz0 = CS0[0], dz0 = CS0[1];
          if (M[0]) { if (call === 'pull') { bz0 = 'line'; dz0 = 'lineHole'; } else dz0 = bz0 === 'line' ? 'lineHole' : 'crossHole'; }
          (isFake ? [[1, 0, pFk], [0, 1, (1 - pFk) / 2], [0, 0, (1 - pFk) / 2]] : [[0, 0, 1]]).forEach(function (F) { if (!F[2]) return;
            var bz = bz0, dz = dz0, faked = !!F[0], late = !!F[1];
            if (spX && spAway(spX, 1 - side, blI)) { bz = 'none'; faked = late = false; }
            var pOL = optFake && bz !== 'none' && !over ? 1 - optOkP() : 0;
            [[true, pOL], [false, 1 - pOL]].forEach(function (OL) { if (!OL[1]) return;
              (o.hes == null ? [[true, pHes], [false, 1 - pHes]] : [[!!o.hes, 1]]).forEach(function (H) { if (!H[1]) return;
                var hes = H[0], pFull = isSw ? pPow * (hes ? 0.85 : 1) : 1;
                [[false, pFull], [true, 1 - pFull]].forEach(function (S) { if (!S[1]) return;
                  var soft = S[0], w0 = M[1] * F[2] * OL[1] * H[1] * S[1];
                  odds1(bz, dz, late, faked, late || OL[0], hes, soft, w0);
                });
              });
            });
          });
        });
        return out;
        function odds1(bz, dz, late, faked, half, hes, soft, w0) {
          var CQ = cover(bz, dz, dir, half), hardB = shot === 'swing' && isSw && !soft, aimA = null, aim = o.aim || null, digWho = null, dI = [];
          if (dps.length === 2) {
            if (spX && iqOn(plan)) {
              var hpA = spHitPt(Tm.cs, hitI, sqS); aimA = krAimArea(D.cs, hpA.y, dir);
              if (aim) aim = krAimClamp(aimA, aim); else if (iqAI && iqPart(plan, 'aim')) aim = krAimAI(aimA, spLoc(D.cs, spDefAt(spX, T, 1 - side, 1 - blI, blI, bz, dz, hpA)), iqW(hitter, plan));
              if (aim) spX.aim = aim; else delete spX.aim;
              if (o.late && !over) spX.late = lateOf(bz);   // o.late: a shot she switched to, so the defenders make their late second move (2D)
              digWho = spDigAdj(spX, T, side, hitI, blI, bz, dz, dir, hardB, soft, sqS);
              delete spX.aim; delete spX.late;
            }
            // the same die as finishAttack's rD: a blocker gets a hand on 12% of the hard swings she blocks; then the spatial
            // model's digger, or the classic split
            var pB = bz !== 'none' && hardB ? 0.12 : 0, q = dir === 'roll' || dir === 'highline' || dir === 'cut' ? 0 : 0.12;
            if (digWho) dI = [[blI, pB], [digWho.i, 1 - pB]];
            else if (pB) dI = [[blI, pB], [1 - blI, 1 - pB]];
            else if (bz === 'none') dI = [[blI, 0.5], [1 - blI, 0.5]];
            else dI = [[blI, q], [1 - blI, 1 - q]];
          } else { var dc = dps.map(function (p2, i) { return i; }).filter(function (i) { return bz === 'none' || i !== blI; }); dc.forEach(function (i) { dI.push([i, 1 / dc.length]); }); }
          dI.forEach(function (X) { if (!X[1]) return;
            var digI = X[0], seamL = [[null, 1]];
            if (digWho && digWho.gap < SEAM.gap && digWho.best > SEAM.reach && digI === digWho.i) { var pS = seamP(dps, 1 - side, plan); seamL = [[null, pS], ['both', (1 - pS) / 2], ['none', (1 - pS) / 2]]; }
            seamL.forEach(function (SM) { if (!SM[1]) return;
              var seamRes = SM[0], dP = dps[digI], dRaw = dvRaw(dP, hardB), hv = hardB ? abM(hitter, 'heavy') : 0, pw = style === 'power' && shot === 'swing' && !soft;
              var a = hitStrength(DQ, CQ, shot === 'swing', soft, dm, hv) - (hes ? 3 : 0);
              var mgc = shot === 'shot' || soft ? spk(hitter, 'magician') : 0, pR = hes ? 0 : readP(dP, hardB) * (mgc ? 1 - 0.7 * spkC(hitter, 'magician', 1.2) : 1);
              var pErr = hitError(DQ, shot === 'swing', soft, dm) * (hes ? 1.3 : 1) * (aim ? krAimErr(aimA, aim) : 1);
              var spA = spX ? spCoverAdj(spX, T, side, hitI, digI, blI, bz, dz, dir, hardB, soft, sqS) : null, blAway = spA ? spAway(spX, 1 - side, blI) : false;
              var digQ = digWho && digI === digWho.i && !seamRes ? 1 - spDigQ(digWho.s[digI], hardB, dRaw) : 1;
              [[true, pR], [false, 1 - pR]].forEach(function (RD) { if (!RD[1]) return;
                var w = w0 * X[1] * SM[1] * RD[1], readIt = RD[0];
                var dig = digPts(dP, dRaw, CQ.d, readIt, hardB, soft, dir, mgc);
                if (digWho && digI === digWho.i) dig += digWho.d;
                if (seamRes) dig -= seamRes === 'both' ? SEAM.both : SEAM.none; else if (spA && spA.d) dig += spA.d;
                var pBlk = blockChance(dir, a, CQ, bz !== 'none') * (spA && spA.b !== 1 ? spA.b : 1), pKill = killP(a, dig, shot, digQ);
                out.who[digI] += w;
                var pT = fmt !== 6 && dir === 'poke' && !over ? tipP(dm) : 0, N = !over ? netP(bz, late, faked) : { b: 0, u: 0, h: 0 }, w1 = w * (1 - pT);
                add('err', w * pT); add('fault', w1 * Math.min(1, N.b + N.u)); add('err', w1 * Math.max(0, Math.min(1, N.b + N.u + N.h) - Math.min(1, N.b + N.u)));
                var w2 = w1 * Math.max(0, 1 - N.b - N.u - N.h);
                var e = Math.min(1, pErr), b = Math.min(1, pErr + pBlk) - e, k = Math.min(1, pErr + pBlk + pKill) - e - b, r = 1 - e - b - k;
                add('err', w2 * e); add('blk', w2 * b);
                var Sv = dps.length === 2 ? dps[1 - digI] : dP, pSv = saveP(Sv, CQ.d, hv);
                var pTool = bz !== 'none' && !blAway && !over && shot === 'swing' && !soft && isSw ? toolP() : 0;
                var pPan = !hardB ? pancakeP(dP) : 0, pTc = tchP(dP, hardB) * (dps.length === 2 ? chaseP(dP) : 0);
                var upK = (1 - pTool) * (pPan + (1 - pPan) * pTc * pSv);
                add('up', w2 * k * upK); add('kill', w2 * k * (1 - upK));
                var touch = digI === blI && bz !== 'none' && !blAway, pSh = !touch && hardB ? 1 - cleanP(dP, abM(dP, 'tomahawk'), readIt, hv, pw) : 0;
                add('up', w2 * r * (1 - pSh + pSh * pSv)); add('kill', w2 * r * pSh * (1 - pSv));
              });
            });
          });
        }
      }
      // how often her shot changes after the block is up: she sees it herself, or hears her partner's call (7B)
      function pcCan() { return !over && sq !== 'option' && ps.length === 2 && dps.length === 2 && iqAI && iqPart(plan, 'pcall'); }
      function adjAll() { var a = adjP(); if (!pcCan()) return a; a *= 1 - KR_PCALL.take; return a + (1 - a) * krPcallP(ps[1 - hitI], side, plan); }
      // Key Rallies K2: her attack. The AI's shot is drawn here with the automatic rally's dice; her shot and aim replace it.
      var krTell = null;   // Eli, Dec 11 (1B): what this hitter's approach and arm show of the shot she has chosen (krTellDraw)
      var krPc = null;   // Eli, Dec 11 (7B): her partner's call of the open shot, when the hitter heard it ({ i, t }; t 'no': none)
      var krCall = null;   // Eli, Dec 11 (9B): her own call of their shot in a key rally ({ i, t }; t null: as she would on her own, 'no': none)
      var krFocus = false;   // Eli, Dec 10 (12C): she used What if on this attack
      var krAlt = null;   // Eli, Dec 10 (8B): her backup shot if she sees the block move ('stay': keep her shot; null: her own call)
      var krGhost = false;   // Eli, Dec 17 (*2): What if's ghost forced her read's shot: it is hit as read (no change on seeing the block, a swing at full power). Copies only (m.pred)
      if (side === 0 && dps.length === 2 && krMine(manual, 0, hitI)) {
        var kShot = rnd() < pShot ? 'shot' : 'swing';
        if (kShot === 'shot' && !shots.length) kShot = 'swing'; else if (kShot === 'swing' && !swings.length) kShot = 'shot';
        var kPool = kShot === 'swing' ? swings : shots, kDir = kPool[pick(kPool, shotWeight)], kHes = pHes > 0 && rnd() < pHes;
        var hyA = spHitPt(Tm.cs, hitI, sq === 'over' ? 'off' : sq).y, kAreas = {};
        AK.can.forEach(function (t) { kAreas[t] = krAimArea(D.cs, hyA, t); });
        var kBl = dps[blI], kMode = (plan.opp && plan.opp.calls) || 'read';
        return krAsk(manual, 'attack', ev, {
          player: hitter, opponent: kBl, now: krNow(manual, ev, T, plan),
          options: AK.can.map(function (t) { return { id: t, label: ATL[t], m: abM(hitter, t) || 0.5, swing: SWINGS.indexOf(t) >= 0 }; }),
          aims: kAreas, facts: { sq: sq, over: !!over, power: Math.round(pPow * 100) / 100, hitter: hitI },
          aimOk: function (a) { return a && isFinite(+a.u) && isFinite(+a.v) ? { u: +a.u, v: +a.v } : null; },
          ai: { tech: kDir, aim: null, hes: pHes > 0 ? kHes : undefined }, hesOk: pHes > 0, altOk: !!(manual.auto && manual.auto.adjust),
          focusOk: true, press: krPressK(hitter, ['magician']) || (sq === 'off' || sq === 'tight' ? krPressK(hitter, ['bruiser']) : null),
          // Eli, Dec 14 (3B): her odds on this swing against the block calls she reads (calls: call -> share), from atkOdds
          odds: function (t, hs2, aim, calls) {
            var o = { err: 0, blk: 0, fault: 0, kill: 0, up: 0 }, tot = 0, am = aim && kAreas[t] ? krAimClamp(kAreas[t], aim) : null;
            Object.keys(calls || {}).forEach(function (c) { var w = calls[c]; if (!(w > 0) || !CALLSET[c]) return; var r = atkOdds(t, over ? 'line' : c, { hes: pHes > 0 && !!hs2, aim: am }); tot += w; Object.keys(o).forEach(function (k) { o[k] += w * r[k]; }); });
            if (tot) Object.keys(o).forEach(function (k) { o[k] /= tot; });
            return tot ? o : null;
          },
          own: function (t, hs2, aim) {   // 4B: her own chance to hit this shot out or into the net off this set (4C: at this aim), and how often she gets a full swing at it
            var sw = SWINGS.indexOf(t) >= 0, dm = abM(hitter, t) || 0.5, e = sw ? pPow * hitError(DIRQ[t], true, false, dm) + (1 - pPow) * hitError(DIRQ[t], true, true, dm) : hitError(DIRQ[t], false, false, dm);
            return { err: e * (hs2 ? 1.3 : 1) * (aim && kAreas[t] ? krAimErr(kAreas[t], krAimClamp(kAreas[t], aim)) : 1), full: sw ? pPow : null };
          },
          see: function (R, fk) {   // the block call she expects, as she reads the blocker (fk: What if, a longer look; 2B: sharper with every call this blocker has made)
            var L = krLearn(krSigma(((hitter._rd || 50) + hitter.hit) / 2 + 10 * abM(hitter, 'vision'), (abM(kBl, 'fake3') || abM(kBl, 'fake4')) ? 0.3 : 0) * (fk || 1), iqSeen(plan, 'call', 1 - side, blI), hitter, plan, krNote(plan, 1 - side, blI, 'c')), sg = L.sigma;
            return { sigma: Math.round(sg * 100) / 100, calls: krHonest(krBlur(R, iqAI ? iqCallMix(kBl) : callMix(over ? 'line' : kMode, hitter, kBl, sq), sg), sg, KR_TAU.calls), sd: { calls: krDoubt(sg, KR_TAU.calls) }, seen: L.n };
          }
        }, function (ch) { krAlt = ch.alt || null; krFocus = !!ch.focus; if (spPressed(hitter, 'bruiser')) bruiserQ(); return resolveShot(ch.tech, ch.aim ? krAimClamp(kAreas[ch.tech], ch.aim) : null, pHes > 0 ? !!ch.hes : false); });
      }
      return resolveShot(null);

      function resolveShot(chosenDir, krAim, krHes) {
        var shot = chosenDir ? (SWINGS.indexOf(chosenDir) >= 0 ? 'swing' : 'shot') : rnd() < pShot ? 'shot' : 'swing';
        if (shot === 'shot' && !shots.length) shot = 'swing'; else if (shot === 'swing' && !swings.length) shot = 'shot';
        var pool = shot === 'swing' ? swings : shots;
        var dir = chosenDir || pool[pick(pool, shotWeight)];
        hes = krHes != null ? krHes : pHes > 0 && rnd() < pHes;   // the same die as the key rally's (K4b)
        // The defense makes its call; it can get lost in transition.
        var autoCall = function () {
          if (over) return 'line';
          if (noBlock) return 'pull';   // "No one blocks": her team never goes up, both defend
          var pC = krPredPick(manual, 'calls');   // K5: in a prediction of her attack, their call as she reads it
          if (pC) return pC;
          var md = blMode;
          if (iqAI && iqPart(plan, 'call')) { if (Array.isArray(md)) md = priPick(md); if ((!md || md === 'read') && rnd() < iqW(dps[blI], plan)) return iqCall(dps[blI]); }   // Key Rallies K4: a call on the read
          return chooseCall(md, hitter, dps[blI], sq);
        };
        if (iqAI && iqPart(plan, 'tell')) krTell = krTellDraw(rnd, dir, shot === 'swing', hitter, plan);   // 1B: her tells, before anyone answers them
        // Key Rallies K2: the opponents' set is up. The AI's block call is drawn here with the automatic rally's dice;
        // as the blocker she may make another call, and wherever she plays she may move to another spot she can reach in time.
        if (side === 1 && !over && dps.length === 2 && krOn(manual) && ev.sp) {
          var dme = manual.i, dsd = 1 - side, ac = autoCall(), isBl = dme === blI, okCalls = CALLS.filter(function (c) { return abM(dps[blI], CALLAB[c]) > 0; });
          var nowD = krNow(manual, ev, T, plan), Bme = spBody(dps[dme], plan), HBd = spBody(hitter, plan), la = nowD.tl && nowD.tl.acts[nowD.tl.acts.length - 1];
          var areaD = null, basesD = {};
          if (la) {   // a typical set flight for its quality (Eli, Dec 7: she can move further; was the shortest), to the hitter's contact
            var tsD = la.a === 'set' ? spTh(la.z, HBd.touch * 0.97, sq === 'perfect' ? 5.3 : sq === 'good' ? 4.75 : 4.1) : spTh(la.z, HBd.touch * 0.95, 4.2);
            areaD = spReach(nowD.tl, dsd, dme, Bme, la.t + Bme.react, la.t + tsD - (isBl ? 0.3 : 0), T[dsd].cs);
          }
          var hpD = spHitPt(Tm.cs, hitI, sq === 'option' ? 'tight' : sq); hpD.z = HBd.touch * 0.97;
          (isBl ? okCalls : [ac]).forEach(function (c) { var CSd = CALLSET[c]; basesD[c] = spLoc(T[dsd].cs, isBl ? (CSd[0] === 'none' ? spDefPt(T[dsd].cs, hpD.y, 'split', true) : spBlockPt(T[dsd].cs, hpD, CSd[0])) : spDefPt(T[dsd].cs, hpD.y, CSd[0] === 'none' ? 'split' : CSd[1], false)); });
          return krAsk(manual, 'defend', ev, {
            player: dps[dme], opponent: hitter, now: nowD, area: areaD, press: isBl && ldd[0] && ldd[0] === ldd[1] ? krPressK(dps[dme], ['eraser']) : null, pressOn: isBl && ldd[0] === ldd[1] ? ldd[0] : null,
            options: (isBl ? okCalls : [ac]).map(function (c) { return { id: c, label: CALLL[c], m: abM(dps[blI], CALLAB[c]) }; }),
            callOk: !isBl && iqOn(plan) ? AK.can.slice() : null,
            facts: { role: isBl ? 'block' : 'defend', sq: sq, hitter: hitI, call: ac, bases: basesD }, seamOk: iqOn(plan),
            ai: { tech: ac, spot: null },
            // Eli, Dec 14 (3B): how each of the hitter's shots ends for call c with her at spot (atkOdds; no dice). The
            // hitter's hidden hold and her own aim are summed over as she does them.
            odds: function (c, spot) { var o = {}; AK.can.forEach(function (t) { o[t] = atkOdds(t, c, spot ? { spot: { k: 'd' + dsd + dme, at: spot } } : null); }); return o; },
            cover: function (c, spot) {   // the coverage view: what each of the hitter's shots meets for call c with her at spot (the tables and her spot, no dice)
              var CSc = CALLSET[c], o = {}, spC = { plan: plan, at: {} }; if (spot) spC.at['d' + dsd + dme] = spot;
              var bzC = isBl && spAway(spC, dsd, dme) ? 'none' : CSc[0];   // a blocker away from the net blocks nothing
              AK.can.forEach(function (t) {
                var sw = SWINGS.indexOf(t) >= 0, sqC = sq === 'option' ? 'tight' : sq;
                var W = spot && iqOn(plan) ? spDigAdj(spC, T, side, hitI, blI, bzC, CSc[1], t, sw, false, sqC) : null, digC = W ? W.i : bzC === 'none' ? dme : 1 - blI;   // K4b: whoever gets there first digs
                var A = spot ? spCoverAdj(spC, T, side, hitI, digC, blI, bzC, CSc[1], t, sw, false, sqC) : { d: 0, b: 1 };
                if (W) A.d = W.d; else if (bzC === 'none') A.d *= 0.5;   // classic: after a pull either of them may dig
                o[t] = { b: BLK[bzC][t] * A.b, d: DIG[CSc[1]][t] + A.d, a: bzC === 'none' && sw ? 3 : 0 };
              });
              return o;
            },
            // Eli, Dec 10 (3B): where a hitter who sees the block goes, for call c with her at spot: the shot the block and
            // defense she sees leave most open (the hitter's own rule in resolveAttack, the hole her spot leaves included).
            // A fake that works shows her the other block. No dice: shares by how often her blocker sells a fake.
            open: function (c, spot) {
              var CSc = CALLSET[c], o = {}, spC = { plan: plan, at: {} }; if (spot) spC.at['d' + dsd + dme] = spot;
              var bzC = isBl && spAway(spC, dsd, dme) ? 'none' : CSc[0], dzC = CSc[1], fk = (c === 'fake3' || c === 'fake4') && bzC !== 'none';
              var pFk = fk ? fakeP(abM(dps[blI], CALLAB[c]) || 0.5) : 0;
              var sqC = sq === 'option' ? 'tight' : sq, hole = iqAI && iqPart(plan, 'adj') ? function (t) { return spDigAdj(spC, T, side, hitI, blI, bzC, dzC, t, SWINGS.indexOf(t) >= 0, false, sqC).d; } : null;
              var best = function (sb, sd) { var bv = -99, bt = null; AK.can.forEach(function (t) { var cv = cover(sb, sd, t, false), v = -(cv.b - 1) * 0.6 - (cv.d + (hole ? hole(t) : 0)) / 8 + cv.a / 8 + DIRQ[t].k / 10; if (v > bv) { bv = v; bt = t; } }); return bt; };
              AK.can.forEach(function (t) { o[t] = 0; });
              o[best(bzC, dzC)] += 1 - pFk;
              if (pFk) o[best(bzC === 'line' ? 'angle' : 'line', dzC === 'cross' ? 'line' : 'cross')] += pFk;
              return o;
            },
            see: function (R, fk) {   // the hitter's shot mix, as she reads it; disguise blurs it; 2B: sharper with every shot this hitter has hit
              var mx = shotMix(), L = krLearn(krSigma(dps[dme]._rd || 50, spkC(hitter, 'magician', 1.2)) * (fk || 1), iqSeen(plan, 'shot', side, hitI), dps[dme], plan, krNote(plan, side, hitI, 's')), sg = L.sigma;
              // adj: how often this hitter changes her shot when she sees the block (a trait she shows all match, not a read of this ball)
              return { sigma: Math.round(sg * 100) / 100, shots: krTellRead(krHonest(krBlur(R, mx, sg), sg, KR_TAU.shots * habT), krTell, krTellSee(dps[dme], hitter, plan)), tell: krTell ? { ap: krTell.ap, arm: krTell.arm } : null, sd: { shots: krDoubt(sg, KR_TAU.shots * habT) }, seen: L.n, adj: Math.round(adjAll() * 20) / 20 };
            }
          }, function (ch) {
            var pS = krPredPick(manual, 'shots', AK.can);   // K5: in a prediction, the shot she can't see yet is drawn from her read
            if (pS) { dir = pS; shot = SWINGS.indexOf(dir) >= 0 ? 'swing' : 'shot'; if (pHes > 0) hes = rnd() < pHes; krGhost = !!(manual.pred.force && manual.pred.force.shots === pS); }
            var call = isBl ? ch.tech : ac;
            if (ch.spot) { ev.sp.once = ev.sp.once || {}; ev.sp.once['d' + dsd + dme] = ch.spot; }
            if (ch.seam) ev.sp.seam = { k: dsd, i: dme, call: ch.seam };
            if (!isBl) krCall = { i: dme, t: ch.callIt || null };
            return resolveAttack(call, shot, dir, call !== ac ? 'block' : null);
          });
        }
        return resolveAttack(autoCall(), shot, dir, chosenDir ? 'attack' : sq === 'option' && setChoice ? 'set' : null, chosenDir, krAim);
      }

      function resolveAttack(call, shot, dir, coached, chosenAttack, krAim) {
        var iqD = iqDefPrep(), iqDs = iqD && iqD(call);   // Key Rallies K4: the defender's spot on her read (a spot the career character chose stays)
        if (iqDs && iqDs.at && !(ev.sp.once && ev.sp.once[iqDs.k]) && !(ev.sp.at && ev.sp.at[iqDs.k])) { ev.sp.once = ev.sp.once || {}; ev.sp.once[iqDs.k] = iqDs.at; }
        var cam = abM(dps[blI], CALLAB[call]) || 0.5, pMiss = missP(call, cam); if (!over) abU(dps[blI], CALLAB[call]);
        var miss = !over && !noBlock && rnd() < pMiss, CS = CALLSET[call], bz = CS[0], dz = CS[1];
        if (miss) { if (call === 'pull') { bz = 'line'; dz = 'lineHole'; } else dz = bz === 'line' ? 'lineHole' : 'crossHole'; }   // both end up covering the same side
        // fakes: did the blocker sell it and still get there in time?
        var isFake = call === 'fake3' || call === 'fake4', faked = isFake && rnd() < fakeP(cam), late = isFake && !faked && rnd() < 0.5;
        // a blocker who chose a spot away from the net (key rally) isn't blocking: the attack is played with no block up, as after a pull (the dice are drawn as before)
        if (ev.sp && spAway(ev.sp, 1 - side, blI)) { bz = 'none'; faked = late = false; }
        // a sharp hitter may read the block and go to the open spot (a good fake makes them read it wrong)
        var vsm = abM(hitter, 'vision'), pAdj = adjP();   // K4: a smart hitter sees the block more often
        var awayB = !over && ev.sp && spAway(ev.sp, 1 - side, blI);
        if (awayB && iqAI) pAdj = Math.min(0.9, adjP(true) * 2 + 0.25);   // K4b (choice 2A): a blocker who has left the net is easy to see: an open net
        if (hes) pAdj = Math.min(0.9, pAdj + 0.08);   // K4b: holding the swing gives her longer to see them
        if (krFocus && krMine(manual, side, hitI)) pAdj = Math.min(0.9, pAdj + KR_FOCUS.adj);   // 12C: a longer look at the block (What if) finds it moving a little more often
        // K4b: the setter showed the attack on two. A blocker who doesn't read the fake honours her and is late to the hitter.
        var optLate = optFake && bz !== 'none' && !over && rnd() >= optOkP();
        var adjusted = false, fooled = false;
        if (pcCan() && (!chosenAttack || krMine(manual, side, hitI))) pAdj *= 1 - KR_PCALL.take;   // 7B: part of her seeing is her partner's call
        var seeIt = !over && rnd() < pAdj, krHit = krMine(manual, side, hitI) && dps.length === 2;
        // Eli, Dec 11 (7B): her partner calls the open shot as she goes up. A hitter who hasn't seen the block herself
        // hears it with the chance krPcallP (Communication) and hits the called shot. The caller sees what a hitter who
        // looks sees, so a good fake fools her too. In a key rally, Lily makes the call for her partner.
        var pcOn = !seeIt && pcCan() && (!chosenAttack || krHit);
        var heard = pcOn && rnd() < krPcallP(ps[1 - hitI], side, plan), krCaller = heard && krMine(manual, side, 1 - hitI);
        if ((seeIt || heard) && (!chosenAttack || krHit) && !krGhost) {   // the ghost's shot is her read's final shot: the read already counts the hitters who see the block   // a shot the player picked is the shot that is hit, unless she sees the block and changes it (key rally)
          var seenB = faked ? (bz === 'line' ? 'angle' : 'line') : bz, seenD = faked ? (dz === 'cross' ? 'line' : 'cross') : dz;
          var bestV = -99, bestT = dir;
          // K4b (choice 2A): a smart hitter also sees where the defenders stand (at her approach, before the hit) and goes for the hole
          var sqH = sq === 'option' ? 'tight' : over ? 'off' : sq, holeF = iqAI && iqPart(plan, 'adj') && ev.sp ? function (t) { return spDigAdj(ev.sp, T, side, hitI, blI, bz, dz, t, SWINGS.indexOf(t) >= 0, false, sqH).d; } : null;
          AK.can.forEach(function (t) { var c = cover(seenB, seenD, t, false), v = -(c.b - 1) * 0.6 - (c.d + (holeF ? holeF(t) : 0)) / 8 + c.a / 8 + DIRQ[t].k / 10; if (v > bestV) { bestV = v; bestT = t; } });
          var hyJ = spHitPt(Tm.cs, hitI, sq === 'over' ? 'off' : sq).y, jAreas = {};
          if (krHit) AK.can.forEach(function (t) { jAreas[t] = krAimArea(D.cs, hyJ, t); });
          // Eli, Dec 10 (8B): no pause for it. With no backup she adjusts as she would on her own (bestT); "stay" keeps her
          // shot; a backup shot is hit when, against the block and defense she sees, it is the better of the two.
          var adjVal = function (t) { var c = cover(seenB, seenD, t, false); return -(c.b - 1) * 0.6 - (c.d + (holeF ? holeF(t) : 0)) / 8 + c.a / 8 + DIRQ[t].k / 10; };
          if (krCaller) {
            AK.can.forEach(function (t) { jAreas[t] = krAimArea(D.cs, hyJ, t); });
            return krAsk(manual, 'call', ev, {
              player: ps[1 - hitI], opponent: dps[blI], now: krNow(manual, ev, T, plan), aims: jAreas,
              options: AK.can.map(function (t) { return { id: t, label: ATL[t], swing: SWINGS.indexOf(t) >= 0 }; }).concat([{ id: 'no', label: 'No call' }]),
              facts: { block: seenB, def: seenD, hitter: hitI, sq: sq === 'over' ? 'off' : sq, pcall: true }, ai: { tech: bestT }
            }, function (ch) { return krPcDone(ch.tech); });
          }
          if (heard && !krHit) return krPcDone(bestT);
          if (krHit && manual.auto && manual.auto.adjust) return krAdjDone({ tech: krAlt == null ? bestT : krAlt === 'stay' || AK.can.indexOf(krAlt) < 0 || adjVal(krAlt) <= adjVal(dir) ? dir : krAlt, aim: krAim || null });
          if (krHit) return krAsk(manual, 'adjust', ev, {
            player: hitter, opponent: dps[blI], now: krNow(manual, ev, T, plan), aims: jAreas,
            options: AK.can.map(function (t) { return { id: t, label: ATL[t], m: abM(hitter, t) || 0.5, swing: SWINGS.indexOf(t) >= 0 }; }),
            facts: { block: seenB, def: seenD, dir: dir, hitter: hitI, sq: sq === 'over' ? 'off' : sq }, ai: { tech: bestT, aim: krAim || null },
            // Eli, Dec 14 (5B with 3B): her odds on each shot against the block she sees (taken as it looks: a fake that
            // works fools her odds too), with the defenders' late second move when she changes her shot (2D). No dice.
            odds: function (t, aim) {
              var cS = faked ? CALLS.filter(function (c) { return CALLSET[c][0] === seenB && c !== 'fake3' && c !== 'fake4'; })[0] || call : call;
              return atkOdds(t, cS, { hes: hes, aim: aim && jAreas[t] ? krAimClamp(jAreas[t], aim) : null, late: t !== dir });
            },
            aimOk: function (a) { return a && isFinite(+a.u) && isFinite(+a.v) ? { u: +a.u, v: +a.v } : null; }
          }, krAdjDone);
          if (bestT !== dir) { dir = bestT; shot = SWINGS.indexOf(dir) >= 0 ? 'swing' : 'shot'; adjusted = true; fooled = faked; if (vsm) abU(hitter, 'vision'); }
        }
        return finishAttack();
        // 7B: the hitter takes her partner's call ('no': no call was made, so she hits her own shot)
        // K5: in a prediction, the block is as she sees it, unless the what-if says it's a fake
        function krPredFake() {
          var pF = krPredPick(manual, 'fake');
          if (pF && (seenB === 'line' || seenB === 'angle')) { faked = pF === 'fake'; bz = faked ? (seenB === 'line' ? 'angle' : 'line') : seenB; dz = faked ? (seenD === 'cross' ? 'line' : 'cross') : seenD; }
        }
        function krPcDone(t) {
          if (krCaller) krPredFake();
          krPc = { i: 1 - hitI, t: t };
          if (t !== 'no' && t !== dir) { dir = t; shot = SWINGS.indexOf(dir) >= 0 ? 'swing' : 'shot'; adjusted = true; fooled = faked; }
          return finishAttack();
        }
        // her answer when she sees the block move: asked (every touch) or her backup (Eli, Dec 10, 8B)
        function krAdjDone(ch) {
          krPredFake();
          var hyA2 = spHitPt(Tm.cs, hitI, sq === 'over' ? 'off' : sq).y, d0 = dir, newAim = ch.aim && (!krAim || ch.aim.u !== krAim.u || ch.aim.v !== krAim.v);
          if (!seeIt) krPc = { i: 1 - hitI, t: bestT };   // 7B: she heard her partner's call (and may still keep her shot)
          if (ch.tech !== dir) { dir = ch.tech; shot = SWINGS.indexOf(dir) >= 0 ? 'swing' : 'shot'; adjusted = true; fooled = faked; if (vsm && seeIt) abU(hitter, 'vision'); }
          if (dir !== d0) krAim = newAim ? krAimClamp(krAimArea(D.cs, hyA2, dir), ch.aim) : null;   // a new shot drops the old aim
          else if (newAim) krAim = krAimClamp(krAimArea(D.cs, hyA2, dir), ch.aim);
          return finishAttack();
        }
        function finishAttack() {
        // shank (or a fingertip touch) flies off; a teammate sprints after it. Effort and reading decide if they get there.
        function shankChase(byTouch) {
          var oth = dps.map(function (p2, i) { return i; }).filter(function (i) { return i !== digI; }), sI = oth.length ? oth[Math.floor(rnd() * oth.length)] : digI, Sv = dps[sI];
          var pSave = saveP(Sv, CQ.d, hv);
          if (rnd() > pSave) {
            ev.push({ a: 'dig', s: 1 - side, i: digI, q: 0, shank: true, lost: true, tch: byTouch, sv: sI, hard: hardB, who: nm(dP) });
            ev.push({ a: 'kill', s: 1 - side, ti: sI, shankLost: true });
            if (cs) cs.kill++; hitter.st.k++; if (setter && sq !== 'option') setter.st.ast++; if (hitter.isEli) line.kills++;
            return { win: side, ev: ev, text: byTouch ? nm(dP) + ' lays out and gets a hand on ' + nm(hitter) + "'s shot, but it squirts away and " + nm(Sv) + " can't reach it." : nm(dP) + ' reads ' + nm(hitter) + "'s swing but it's too heavy: " + oneOf(['shanked off the arms', 'it rockets off the platform', 'it caroms into the crowd']) + ' and ' + nm(Sv) + oneOf([" can't run it down.", ' dives, just short.', ' never gets there.']) };
          }
          dP.st.dig++; if (cs) cs.dig++; if (dP.isEli) line.digs++;
          ev.push({ a: 'dig', s: 1 - side, i: digI, q: 0, shank: true, tch: byTouch, sv: sI, hard: hardB, who: nm(dP) });
          return afterDecision(attack(T, 1 - side, digI, 0, fmt, plan, streak, line, ev, depth + 1, false, false, manual), function (rs) {
            rs.text = (byTouch ? nm(dP) + ' gets a fingertip on it and ' : nm(dP) + ' shanks the heater but ') + nm(Sv) + oneOf([' runs it down! ', ' chases it into the crowd and keeps it alive! ', ' sprints and saves it! ']) + rs.text;
            return rs;
          });
        }
        // power has to be earned: weak arms mostly get the ball over with a soft swing. A real spike is rare until Hit is about 40, routine from about 50.
        var soft = shot === 'swing' && SWINGS.indexOf(dir) >= 0 && rnd() > pPow * (hes ? 0.85 : 1) && !krGhost;   // the ghost's read swing is a full swing (Eli, Dec 17)
        var CQ = cover(bz, dz, dir, late || optLate);
        // who digs depends on the call
        var digI, digWho = null, aimA = null;
        if (dps.length === 2) {
          var rD = rnd(), hardD = shot === 'swing' && SWINGS.indexOf(dir) >= 0 && !soft;
          // K4b (choice 3A): on the spatial model, whoever gets to the ball with more time to spare plays it. A blocker still
          // gets a hand on 12% of the swings she blocks (a touch off the block), as before.
          // Eli, Dec 11 (4C): the aim counts. Hers if she gave one, otherwise the hitter's own (krAimAI), for every IQ hitter.
          if (ev.sp && iqOn(plan)) {
            var sqA = sq === 'option' ? 'tight' : over ? 'off' : sq, hpA = spHitPt(Tm.cs, hitI, sqA);
            aimA = krAimArea(D.cs, hpA.y, dir);
            if (!krAim && iqAI && iqPart(plan, 'aim')) krAim = krAimAI(aimA, spLoc(D.cs, spDefAt(ev.sp, T, 1 - side, 1 - blI, blI, bz, dz, hpA)), iqW(hitter, plan));
            if (krAim) ev.sp.aim = krAim; else delete ev.sp.aim;
          }
          // Eli, Dec 14 (2D, card: only when the hitter switches): a hitter who changes her shot after seeing the block (or
          // hearing her partner) shows the new shot as she commits, and every defender who reads it makes a late second move:
          // KR_LATE.t seconds of head start toward the real shot, times how well she sees through this hitter (krTellSee).
          // A blocker who is up has no second move. No dice.
          var lateW = adjusted && ev.sp && iqOn(plan) && !over ? lateOf(bz) : null;
          if (ev.sp) { if (lateW) ev.sp.late = lateW; else delete ev.sp.late; }
          digWho = ev.sp && iqOn(plan) ? spDigAdj(ev.sp, T, side, hitI, blI, bz, dz, dir, hardD, soft, sq === 'option' ? 'tight' : over ? 'off' : sq) : null;
          if (bz !== 'none' && hardD && rD < 0.12) digI = blI;
          else if (digWho) digI = digWho.i;
          else if (bz === 'none') digI = rD < 0.5 ? blI : 1 - blI;
          else digI = rD < (dir === 'roll' || dir === 'highline' || dir === 'cut' ? 0 : 0.12) ? blI : 1 - blI;   // rolls, high lines and cuts go over or around the block: the defender plays them
        } else { var dc = dps.map(function (p2, i) { return i; }).filter(function (i) { return bz === 'none' || i !== blI; }); digI = dc[Math.floor(rnd() * dc.length)]; }
        // K4b (choice 6A): a seam ball, when the two are about as close: her call (key rally) or the one with more time, if they
        // communicate; otherwise both go for it (a collision) or neither does
        var seamRes = null, seamBall = false, seamPick = digWho && ev.sp.seam && ev.sp.seam.k === 1 - side ? ev.sp.seam : null;
        if (digWho && digWho.gap < SEAM.gap && digWho.best > SEAM.reach && digI === digWho.i) {
          seamBall = true; var rS = rnd(), pS = seamP(dps, 1 - side, plan), want = seamPick ? (seamPick.call === 'mine' ? seamPick.i : 1 - seamPick.i) : digWho.i;
          if (rS < pS) { if (want !== digI) { digI = want; digWho.i = want; digWho.d = spGain(digWho.s[want], 6, 14) - spGain(digWho.b0, 6, 14); } }
          else seamRes = rS < pS + (1 - pS) / 2 ? 'both' : 'none';
        }
        var DQ = DIRQ[dir], pw = style === 'power' && shot === 'swing' && !soft;
        var dm = abM(hitter, dir) || 0.5; abU(hitter, dir);   // a shot you just learned is shaky until it has reps
        var hardB = shot === 'swing' && SWINGS.indexOf(dir) >= 0 && !soft, hv = hardB ? abM(hitter, 'heavy') : 0; if (hv) abU(hitter, 'heavy');
        var a = hitStrength(DQ, CQ, shot === 'swing', soft, dm, hv) - (hes ? 3 : 0);
        // defense: good defenders read the shot, cover holes from mix-ups, and track down slow shots
        // defense: Reading gets you to the spot, Digging controls hard balls, Effort runs down everything else
        var dP = dps[digI], Rd = dP._rd, Gd = dP._dg, Fd = dP._ef, snm = !hardB ? abM(dP, 'sniff') : 0;
        var readIt = rnd() < readP(dP, hardB);
        if (snm) abU(dP, 'sniff');
        if (hes) readIt = false;   // K4b: she can't read a swing that hasn't started
        var mgc = shot === 'shot' || soft ? spk(hitter, 'magician') : 0; if (mgc && readIt && rnd() < 0.7 * spkC(hitter, 'magician', 1.2)) readIt = false;
        dP._dv = dvRaw(dP, hardB);
        var dRaw = dP._dv;
        var dig = digPts(dP, dRaw, CQ.d, readIt, hardB, soft, dir, mgc);
        var pErr = hitError(DQ, shot === 'swing', soft, dm) * (hes ? 1.3 : 1) * (krAim ? krAimErr(aimA, krAim) : 1);
        if (seal && bz !== 'none') abU(dps[blI], 'seal');
        var pBlk = blockChance(dir, a, CQ, bz !== 'none');
        var spA = ev.sp ? spCoverAdj(ev.sp, T, side, hitI, digI, blI, bz, dz, dir, hardB, soft, sq === 'option' ? 'tight' : over ? 'off' : sq) : null;
        if (ev.sp) { delete ev.sp.aim; delete ev.sp.late; }
        if (digWho && digI === digWho.i) dig += digWho.d;   // K4b: where everyone stands, against the AI's spots
        if (seamRes) dig -= seamRes === 'both' ? SEAM.both : SEAM.none;
        else if (spA && spA.d) dig += spA.d;
        if (spA && spA.b !== 1) pBlk *= spA.b;
        var blAway = spA ? spAway(ev.sp, 1 - side, blI) : false;
        hitter._ld = [dir, ldd[0]];
        var digQ = digWho && digI === digWho.i && !seamRes ? 1 - spDigQ(digWho.s[digI], hardB, dRaw) : 1;   // Dec 9 (1B): a well-placed digger, as far as she controls the ball
        var pKill = killP(a, dig, shot, digQ);
        var r = rnd(), pre = sq === 'option' ? 'Option off a tight pass: ' : sq === 'tight' ? 'Tight set, ' : sq === 'off' ? 'Set off the net, ' : '';
        ev.push({ a: 'attack', s: side, i: hitI, shot: shot, soft: soft, dir: dir, bi: blI, over: !!over, call: call, adj: adjusted, miss: miss, faked: faked, late: late, opt: sq === 'option', hes: hes || undefined, optFake: optFake || undefined, optLate: optLate || undefined });
        var attackEvent = ev[ev.length - 1];
        if (ev.sp && ev.sp.once) { attackEvent.spAt = ev.sp.once; ev.sp.once = null; }   // her spot for this attack (key rally), for the timeline
        if (seamBall) attackEvent.seam = seamRes || 'ok';   // a seam ball: 'ok' (called cleanly), 'both' or 'none'
        if (ev.sp && ev.sp.seam) { if (seamPick) attackEvent.seamCall = seamPick.call; ev.sp.seam = null; }
        if (krAim) attackEvent.aim = krAim;
        if (lateW && lateW[digI] > 0) attackEvent.lt = { i: digI, w: Math.round(lateW[digI] * 100) / 100 };   // 2D: the digger's late second move (seconds of head start)
        if (krPc) attackEvent.pc = { i: krPc.i, t: krPc.t };   // 7B: her partner's call, heard
        if (krTell) attackEvent.tl = krTell.ap + ':' + krTell.arm;   // 1B: what her approach and arm showed
        if (coached) {
          attackEvent.coached = coached;
          if (coached === 'set') attackEvent.choice = setChoice;
          if (coached === 'attack') attackEvent.choice = chosenAttack;
        }
        // 9B: the defender's call of the shot, settled now that the shot is hit. Her own call in a key rally replaces her instinct's.
        var clT = iqDs ? iqDs.cl : null, clI = iqDs ? iqDs.i : 1 - blI;
        if (krCall && krCall.i === clI && krCall.t) clT = krCall.t === 'no' ? null : krCall.t;
        if (clT && !over && dps.length === 2) { var clOk = dir === clT, clP = dps[clI]; clP.mor = clamp((clP.mor || 0) + (clOk ? KR_CALL.up : -KR_CALL.down), -1, 1); attackEvent.cl = { i: clI, t: clT, ok: clOk }; }
        hitter.st.att++;
        var cs = null;
        if (side === 1) { line.calls = line.calls || {}; cs = line.calls[call] = line.calls[call] || { n: 0, stuff: 0, dig: 0, kill: 0, err: 0, miss: 0, nf: 0 }; cs.n++; if (miss) cs.miss++; }
        var beach = fmt !== 6, blkr0 = dps[blI];
        // beach: an open-hand tip is a fault (knuckle pokes and rigid-finger cobras are legal)
        if (beach && dir === 'poke' && !over && rnd() < tipP(dm)) {
          if (cs) cs.err++; ev.push({ a: 'whistle', s: side, i: hitI, call: 'tip' }); hitter.st.ae++; hitter.st.oht++; if (hitter.isEli) line.tips++;
          return { win: 1 - side, ev: ev, text: 'Whistle: open-hand tip on ' + nm(hitter) + '. On sand it has to be a poke or a cobra.' };
        }
        // net faults: blockers who commit hard (or scramble on a fake), hitters chasing a tight set; indoor adds the center line
        if (!over) {
          var NP = netP(bz, late, faked), pNetB = NP.b, pUnder = NP.u, pNetH = NP.h, rn = rnd();
          if (rn < pNetB + pUnder) {
            var under = rn >= pNetB;
            if (cs) cs.nf++; ev.push({ a: 'net', s: 1 - side, i: blI, under: under }); blkr0.st.nf++; if (blkr0.isEli) line.netf++;
            return { win: side, ev: ev, text: !under ? 'Net! ' + nm(blkr0) + ' touches the net' + (late ? ' scrambling back from the fake.' : faked ? ' selling the fake.' : ' on the block.') : beach ? 'Interference: ' + nm(blkr0) + ' lands under the net into ' + nm(hitter) + "'s space. (No center line on sand, but you can't get in the way.)" : 'Center line: ' + nm(blkr0) + ' lands over the line.' };
          }
          if (rn < pNetB + pUnder + pNetH) {
            if (cs) cs.err++; ev.push({ a: 'net', s: side, i: hitI, hitter: true }); hitter.st.nf++; if (hitter.isEli) line.netf++;
            return { win: 1 - side, ev: ev, text: 'Net! ' + nm(hitter) + ' swings into the net' + (sq === 'tight' ? ' chasing a tight set.' : '.') };
          }
        }
        var cnm = bz === 'none' ? 'the pull' : 'the ' + bz + ' block', blkr = nm(dps[blI]), dgr = nm(dps[1 - blI] || dps[0]);
        var missTxt = miss && DIG[dz][dir] < 0 ? (bz === 'line' ? ' Mix-up on the call: ' + blkr + ' took line and ' + dgr + ' stayed line too.' : bz === 'angle' ? ' Mix-up on the call: ' + blkr + ' took angle and ' + dgr + ' slid cross too.' : ' Mix-up on the pull: ' + blkr + ' stayed up.') : '';
        if (r < pErr) {
          if (cs) cs.err++; hitter.st.ae++; if (hitter.isEli) line.aerr++;
          var ant = beach && (dir === 'cross' || dir === 'cut') && rnd() < 0.15, hair = !ant && dir !== 'poke' && rnd() < 0.2;
          ev.push({ a: 'aerr', ant: ant, close: hair });
          return { win: 1 - side, ev: ev, text: pre + nm(hitter) + (ant ? oneOf([' clips the antenna.', ' catches the antenna on the cut.']) : hair ? oneOf([' just misses: out by a hair.', ' paints the sand an inch outside the line.', ' lands it just long. So close.']) : oneOf(AERR_T[dir])) + (fooled ? ' The fake got them.' : '') };
        }
        if (r < pErr + pBlk && ps.length === 2 && rnd() < clamp(0.14 + (ps[1 - hitI].def - 50) / 250, 0.06, 0.26)) {
          var cvI = 1 - hitI, cvq = rnd() < 0.35 ? 1 : 0;
          ev.push({ a: 'block', s: 1 - side, i: blI, cover: true }); ev.push({ a: 'dig', s: side, i: cvI, q: cvq, cover: true, who: nm(ps[cvI]), dive: cvq === 0 && rnd() < 0.5 });
          dps[blI].st.blkt = (dps[blI].st.blkt || 0) + 1; ps[cvI].st.dig++;
          return afterDecision(attack(T, side, cvI, cvq, fmt, plan, streak, line, ev, depth + 1, false, false, manual), function (rc) {
            rc.text = nm(dps[blI]) + ' blocks ' + nm(hitter) + ' but ' + nm(ps[cvI]) + ' covers it! ' + rc.text;
            return rc;
          });
        }
        if (r < pErr + pBlk) { if (cs) cs.stuff++; if (eraser && ldd[0] === dir && ldd[1] === dir) spUse(ev, 1 - side, blI, 'eraser'); ev.push({ a: 'block', s: 1 - side, i: blI }); hitter.st.ae++; dps[blI].st.blk++; if (dps[blI].isEli) line.blocks++; return { win: 1 - side, ev: ev, text: pre + nm(dps[blI]) + oneOf([' stuffs ', ' roofs ', ' blocks ']) + nm(hitter) + ' at the net!' + (fooled ? ' Sold the fake perfectly.' : '') }; }
        return resolveDig(null);

        function coveredDig(coverage) {
          var ease = 1 - clamp((Rd - 45) / 80, 0, 0.5);
          var modifier = function (v) { return v < 0 ? v * ease : v; };
          return dig + (modifier(coverage) - modifier(CQ.d));
        }

        function resolveDig(digChoice) {
          var shift = digChoice && DIG[digChoice];
          if (digChoice) { attackEvent.coached = 'dig'; attackEvent.choice = digChoice; }
          if (shift) {
            dig = coveredDig(shift[dir]);
            CQ.d = shift[dir];
            pKill = killP(a, dig, shot, digQ);
          }
          if (r < pErr + pBlk + pKill) {
            if (cs) cs.kill++;
            var tlm = abM(hitter, 'tool'), tool = bz !== 'none' && !blAway && !over && shot === 'swing' && !soft && SWINGS.indexOf(dir) >= 0 && rnd() < toolP();
            if (tool && tlm) abU(hitter, 'tool');
            // effort: a pancake under a ball that was already down, or at least a hand on it
            var pkm = !tool && !hardB ? abM(dP, 'pancake') : 0;
            if (pkm && rnd() < pancakeP(dP)) {
              abU(dP, 'pancake'); dP.st.dig++; if (cs) cs.dig++; if (dP.isEli) line.digs++; dP.st.gd++;
              ev.push({ a: 'dig', s: 1 - side, i: digI, q: 1, dive: true, great: true, pancake: true, who: nm(dP) });
              return afterDecision(attack(T, 1 - side, digI, 1, fmt, plan, streak, line, ev, depth + 1, false, false, manual), function (rpk) {
                rpk.text = 'Pancake! ' + nm(dP) + ' gets a flat hand under ' + nm(hitter) + "'s " + ATL[dir].toLowerCase() + '. ' + rpk.text;
                return rpk;
              });
            }
            var tch = !tool && rnd() < tchP(dP, hardB);
            if (tch && dps.length === 2 && rnd() < chaseP(dP)) return shankChase(true);
            var onLine = !tool && (dir === 'line' || dir === 'cross' || dir === 'highline' || dir === 'cut') && rnd() < 0.12;
            if ((shot === 'shot' || soft) && spk(hitter, 'magician')) spUse(ev, side, hitI, 'magician'); else if (brz && (sq === 'off' || sq === 'tight') && shot === 'swing' && !soft) spUse(ev, side, hitI, 'bruiser'); else if (qbF > 0) spUse(ev, side, setterI, 'qb');   // the kill a specialization made (Dec 15)
            ev.push({ a: 'kill', s: 1 - side, ti: digI, tool: tool, close: onLine, tch: tch }); hitter.st.k++; if (setter && sq !== 'option') setter.st.ast++; if (hitter.isEli) line.kills++;
            var kt = (tch ? nm(dP) + ' gets a hand on it, but ' : '') + nm(hitter) + (tool ? oneOf([' wipes it off ' + blkr + "'s hands and out.", ' tools the block. Off ' + blkr + "'s fingers, into the stands.", ' swings off the block on purpose and it sails out.']) : soft ? oneOf(SOFT_T) : oneOf(KILL_T[dir])) + (onLine ? oneOf([' Right on the line.', ' Kicks up chalk... well, sand. In.', ' The line judge says in.']) : '') + (over ? ' Free swing on a ball that came over.' : missTxt ? missTxt : late ? ' ' + blkr + ' was late off the fake.' : adjusted && !fooled ? ' Saw ' + cnm + ' and went around it.' : '');
            if (sq === 'perfect' && rnd() < 0.35) kt += ' Perfect set from ' + nm(setter) + '.';
            else if (sq === 'off' || sq === 'tight') kt = nm(hitter) + ' saves a ' + (sq === 'tight' ? 'tight' : 'bad') + ' set and' + kt.slice(nm(hitter).length).replace(/^ /, ' ');
            if (sq === 'option') kt = 'Option! ' + kt + ' ' + oneOf(['Caught them off guard.', 'Nobody was home.', 'Straight off the tight pass.']);
            if (seamRes) kt = (seamRes === 'none' ? 'Seam ball: ' + nm(dps[0]) + ' and ' + nm(dps[1]) + ' both leave it. ' : 'Seam ball: ' + nm(dps[0]) + ' and ' + nm(dps[1]) + ' both go for it. ') + kt;
            return { win: side, ev: ev, text: kt };
          }
          var touch = digI === blI && bz !== 'none' && !blAway;
          // got there, but a heavy ball and soft hands = a shank, and the partner has to run it down
          var shank = false;
          if (!touch && hardB) {
            var tmk = !digChoice || digChoice === 'tomahawk' ? abM(dP, 'tomahawk') : 0;
            if (tmk) abU(dP, 'tomahawk');
            shank = rnd() > cleanP(dP, tmk, readIt, hv, pw);
            if (shank) return shankChase(false);
          }
          dps[digI].st.dig++; if (cs) cs.dig++;
          if (dps[digI].isEli) line.digs++;
          var nq = touch ? (rnd() < 0.5 ? 2 : 1) : hardB ? (rnd() < sig((dig - a) / 15 + (Gd - 50) / 25) * 0.85 ? 2 : rnd() < 0.2 ? 0 : 1) : rnd() < sig((dig - a) / 15 + (dRaw - 50) / 25) * 0.66 ? 2 : (rnd() < 0.6 - clamp((dRaw - 50) / 100, -0.1, 0.25) ? 0 : 1);
          if (!touch && CQ.d >= 5 && nq === 0) nq = 1;   // the defender was already there
          if (readIt && nq === 0) nq = 1;
          var dDive = !touch && (nq === 0 ? rnd() < 0.6 : rnd() < ((dir === 'roll' || dir === 'cut' || dir === 'poke' || dir === 'highline') ? clamp(0.2 + (dRaw - 45) / 150, 0.1, 0.5) : 0.08));
          var great = !touch && nq >= 1 && (hardB || dDive);
          if (great) dps[digI].st.gd++;
          var digTight = nq >= 1 && !touch && rnd() < 0.07;
          ev.push({ a: 'dig', s: 1 - side, i: digI, q: nq, touch: touch, dive: dDive, hard: hardB && !touch, great: great, read: readIt, who: nm(dps[digI]), tight: digTight });
          return attack(T, 1 - side, digI, nq, fmt, plan, streak, line, ev, depth + 1, false, digTight, manual);
        }
        }
      }
    }
  }

