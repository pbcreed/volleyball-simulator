  /* ---------- the partner as a person (docs/rivals.md, Stage 2): her scenes and her own story ----------
     The words and the questions. The rules (when one is due) are in src/30a. A scene comes at each chemistry level
     (PT_LV) and is written for her personality type (src/18a); her own story comes once a season. Both are asked
     through the weekly story question (cmChoiceMaybe, src/31), each with two fair answers whose effects show on the buttons. */
  // her type's key: a world player's own, otherwise fixed by her name
  function cmPtPsK(c) { var v = ptView(c), T = c.partner ? rvPs(c, c.partner.wid) : null; return T ? T.k : PS_TYPES[hashN((v && v.name) || 'x') % PS_TYPES.length].k; }
  // what she says, by type, at each level: 1 how she plays, 2 something she doesn't tell people, 3 what the team is to her
  var PT_SCENE = {
    fb: ['I yell out there. You\'ve seen it. It\'s never at you, okay? It\'s just how a bad point leaves my body.',
      'When we lose I replay every ball I shanked until the middle of the night. Nobody knows that.',
      'I\'ve had partners who wanted me quieter. You never asked. That\'s why this works.'],
    ic: ['I don\'t say much out there. It doesn\'t mean I\'m not with you. If I need something, I\'ll say it once.',
      'People think nothing gets to me. It does. I just don\'t know where to put it.',
      'I don\'t say this kind of thing. You\'re the best partner I\'ve had. That\'s all.'],
    ge: ['I call a lot of plays. If one\'s wrong, tell me right then, not after. I\'d rather argue than guess.',
      'I run everything because I\'m scared of what happens when I don\'t. You should know that.',
      'I let you call the last set point and didn\'t even notice. I don\'t do that for anyone.'],
    wh: ['I\'m at the courts an hour early most days. No pressure. But the net\'s up if you want it.',
      'I\'m not the talented one. I never was. I just decided nobody would outwork me.',
      'All those early mornings. I used to do them alone. It\'s better with you there.'],
    pf: ['If I go quiet after a bad pass, I\'m mad at me, not you. Give me one point and I\'m back.',
      'I keep a notebook of every match. Mostly the mistakes. I\'m trying to write down the good ones too.',
      'I wrote about us last night. First page in a long time with nothing to fix.'],
    cp: ['I hate losing. Drills, warm-ups, card games, all of it. If that gets old, say so.',
      'I still think about a final I lost years ago. I\'m not over it. I might never be.',
      'I\'d rather lose with you than win with most people. Don\'t tell anyone I said that.'],
    fs: ['Some days I show up and it\'s all there. Some days it isn\'t. Bear with me on the weird ones.',
      'I nearly quit a while back. It had stopped being fun. With you it\'s fun again.',
      'I don\'t plan much. But I catch myself planning next season, and you\'re in all of it.'],
    gl: ['Tell me what you need on a bad day. Space? Jokes? A snack? I\'ll remember.',
      'I\'m good at looking after a partner. I\'m not good at saying what I want. I\'m working on it.',
      'I\'ve always made my teams feel like home. This is the first one that feels like mine.']
  };
  // Lily's two answers at each level: more Trust, or a little less with something for Lily
  var PT_SCENE_O = [
    [['Thank her for saying it', { ch: 4 }, 'Good to know. The next bad point will be easier.'], ['Tell her how Lily plays, too', { ch: 2, x: { mental: 4 } }, 'They traded notes on each other. Fewer surprises now.']],
    [['Just listen', { ch: 5 }, 'Lily listened. Nothing needed fixing.'], ['Tell her one of Lily\'s own', { ch: 3, e: 5 }, 'Lily told one of her own. A long, good talk.']],
    [['Say it back', { ch: 5 }, 'Lily said it back. It was true.'], ['Laugh about it together', { ch: 3, e: 6 }, 'They laughed until it stopped being awkward.']]
  ];
  function cmSceneQ(c, lvl) { var L = PT_SCENE[cmPtPsK(c)] || PT_SCENE.gl; return { w: 'Partner', k: 30 + lvl, ng: 1, t: L[lvl - 1], o: PT_SCENE_O[lvl - 1] }; }
  // her own story (one a season): what she says, Lily's two answers, and how it ends for each answer (told PT_OWN.end weeks later)
  var PT_OWN_T = {
    slump: { n: 'a passing slump', t: 'I\'m in a hole. My passing is gone and I can feel you covering for me. I don\'t know how to get out.',
      o: [['Extra reps together', { ch: 4, e: -6, own: 0 }, 'They stayed late all week. Ball after ball.'], ['Tell her it will come back', { ch: 2, e: 3, own: 1 }, 'Lily told her every player has these stretches.']],
      end: ['{n} is passing like herself again. She says the extra reps with Lily did it.', '{n}\'s slump is over. It came back in its own time, like Lily said.'] },
    scare: { n: 'a sore shoulder', t: 'My shoulder has been sore for two weeks. I\'m getting it checked on Friday. I\'m a little scared.',
      o: [['Go with her', { ch: 5, e: -4, own: 0 }, 'Lily sat in the waiting room with her.'], ['Lighten the week for both', { ch: 2, e: 10, own: 1 }, 'An easy week while she waits.']],
      end: ['{n}\'s shoulder check came back clean. She was glad Lily sat with her.', '{n}\'s shoulder check came back clean. The easy week helped.'] },
    offer: { n: 'an offer from another player', t: 'Someone asked if I\'d play with her next season. I haven\'t answered. What do you think?',
      o: [['Say Lily wants to keep building', { ch: 5, own: 0 }, 'Lily said it plainly: she wants this team.'], ['Tell her to do what is right for her', { ch: 2, x: { mental: 5 }, own: 1 }, 'No pressure from Lily. She will think about it.']],
      end: ['{n} turned the other offer down. "We\'re not done," she told Lily.', '{n} thought it over and turned the other offer down.'], wait: '{n} still hasn\'t answered the other offer.' },
    goal: { n: 'a serving goal', t: 'I set myself a goal this season: tougher serves. I\'m tired of being the safe server. Will you chart them for me?',
      o: [['Chart every serve', { ch: 4, e: -4, own: 0 }, 'Lily kept a chart of every serve, in and out.'], ['Cheer her on', { ch: 2, e: 2, own: 1 }, 'Lily let her know when one had some bite.']],
      end: ['{n} hit her serving goal. She kept every one of Lily\'s charts.', '{n} hit her serving goal and bought Lily lunch.'] }
  };
  function cmOwnQ(c, k) { var T = PT_OWN_T[k]; return T ? { w: 'Partner', k: 40 + PT_OWN.k.indexOf(k), t: T.t, o: T.o } : null; }
  // the ending's line (while she is thinking of leaving, the offer is still open)
  function cmOwnEndT(c, o) { var T = PT_OWN_T[o.k]; if (!T) return ''; return (o.k === 'offer' && c.partner.lv ? T.wait : T.end[o.a ? 1 : 0]).replace('{n}', ptFirst(c)); }
  // Team: her scenes so far and this season's story, as one line with tooltips
  function cmPtStoryHtml(c) {
    var r = ptReal(c); if (!r) return '';
    var n = r.sc || 0, o = r.own && r.own.y === c.year ? r.own : null, T = o && PT_OWN_T[o.k];
    var dots = PT_LV.map(function (lv, i) { return '<i class="' + (i < n ? 'on' : '') + '"></i>'; }).join('');
    return '<div class="mini ptstory"><span class="tt" tabindex="0"' + tipA('Scenes', 'A scene with her at chemistry ' + PT_LV.join(', ') + ', in place of a weekly question. One Lily has already had with a partner of the same type is not told again.') + '>Scenes <span class="ptdots">' + dots + '</span></span>' +
      (T ? ' · <span class="tt" tabindex="0"' + tipA('Her season', o.a == null ? 'She is waiting for Lily\'s answer.' : 'Lily: ' + T.o[o.a][0].toLowerCase() + '.' + (o.done ? ' It is settled.' : '')) + '>Her season: ' + esc(T.n) + '</span>' : '') + '</div>';
  }
