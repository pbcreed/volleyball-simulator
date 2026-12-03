  // This file is inserted only into the experimental offline copy.
  // A height is the neutral standing body on the native 640 x 320 court canvas.
  var mannequinHeight = Number(new URLSearchParams(location.search).get('atlas') || 0);
  var mannequinImage = null, mannequinOutline = {};
  var mannequinFrames = /*FRAME_INDEX*/{};
  var mannequinPose = {
    pass: 'pass', passx: 'pass-finish', set: 'set', setx: 'set-finish', lunge: 'lunge',
    astepA: 'approach-step-a', astepB: 'approach-step-b', load: 'approach-penultimate', plant: 'approach-plant',
    rise: 'jump-rise', cock: 'arm-cock', bow: 'wind-up', whip: 'swing-whip', contact: 'swing-contact',
    swing1: 'follow-through-1', swing1b: 'follow-through-2', swing2: 'follow-through-3',
    land: 'landing', poke: 'poke', rollh: 'roll-shot', cutp: 'cut-shot', block: 'block',
    jump: 'jump', serve: 'serve', kneel: 'kneel', diveF: 'dive-flight', dive: 'dive-sand',
    flex: 'fists-up', five: 'high-five', knees: 'hands-on-knees', hips: 'hands-on-hips',
    point: 'point', hold: 'hold-sign', stand: 'stand'
  };
  if ([20, 24, 32].indexOf(mannequinHeight) >= 0) {
    mannequinImage = new Image(); mannequinImage.src = 'data:image/png;base64,__PNG__';
  }
  function drawMatchMannequin(g, X, Y, look, J, so, pose, face, eli, clock, outline) {
    var frame = mannequinPose[pose], phase;
    if (pose === 'idle') {
      phase = Math.floor(clock % 2400);
      frame = 'idle-' + (phase < 1050 ? 1 : phase < 2020 ? 2 : phase < 2120 ? 3 : 4);
    }
    if (pose === 'ready' || pose === 'brush' || pose === 'shuffle' || pose === 'run') {
      var cycle = pose === 'run' ? 6 : pose === 'shuffle' ? 4 : 2;
      var step = pose === 'run' ? 60 : pose === 'shuffle' ? 85 : pose === 'ready' ? 310 : 210;
      frame = (pose === 'brush' ? 'brush-sand' : pose) + '-' + (1 + Math.floor(clock / step) % cycle);
    }
    if (!mannequinImage || !mannequinImage.complete || !mannequinImage.naturalWidth || mannequinFrames[frame] == null) {
      return sprite(g, X, Y, look, J, so, pose, face, eli, clock, outline);
    }
    var index = mannequinFrames[frame], sx = (index % 8) * 48, sy = Math.floor(index / 8) * 48;
    var scale = mannequinHeight / 64, side = 48 * scale;
    // Snap to the court backing pixels. The pilot's foot origin is (25,37).
    var left = -Math.round(25 * scale * 2) / 2, top = -Math.round(37 * scale * 2) / 2;
    g.save(); g.translate(X, Y); g.scale(face < 0 ? -1 : 1, 1); g.imageSmoothingEnabled = false;
    if (outline) {
      if (!mannequinOutline[outline]) {
        var mask = document.createElement('canvas'); mask.width = mask.height = 384;
        var m = mask.getContext('2d'); m.drawImage(mannequinImage, 0, 0);
        m.globalCompositeOperation = 'source-in'; m.fillStyle = outline; m.fillRect(0, 0, 384, 384);
        mannequinOutline[outline] = mask;
      }
      var edge = mannequinOutline[outline];
      g.drawImage(edge, sx, sy, 48, 48, left - 1, top, side, side);
      g.drawImage(edge, sx, sy, 48, 48, left + 1, top, side, side);
      g.drawImage(edge, sx, sy, 48, 48, left, top - 1, side, side);
      g.drawImage(edge, sx, sy, 48, 48, left, top + 1, side, side);
    }
    g.drawImage(mannequinImage, sx, sy, 48, 48, left, top, side, side); g.restore();
  }
