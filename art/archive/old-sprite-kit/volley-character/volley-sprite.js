// volley-sprite.js — load, recolor and layer the 16-bit volleyball player.
// Works with plain <canvas>; no libraries. Sheets are 512x768: 8 columns x 12 rows of 64x64 frames.
(function (root) {
  var SLOTS = ['clear','outline','skin_hi','skin','skin_sh','hair_hi','hair','hair_sh','top_hi','top','top_sh',
               'shorts_hi','shorts','shorts_sh','gear','gear_sh','white','eye'];
  function rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function shade(c, k) { return c.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }); }
  function mix(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  function ramp(h) { var m = rgb(h); return [mix(m, [255, 250, 235], 0.32), m, shade(m, 0.72)]; }

  // Build the 18-slot palette from five base colors (the same math that drew the sheets).
  function makePalette(o) {
    o = Object.assign({ skin: '#E3B48A', hair: '#2A2630', top: '#E2574A', shorts: '#1F8FC4', gear: '#E2A93B', outline: '#1B1424', eye: '#1B1424' }, o || {});
    var p = [[0, 0, 0], rgb(o.outline)], s = ramp(o.skin), h = ramp(o.hair), t = ramp(o.top), b = ramp(o.shorts), hr = rgb(o.hair);
    p.push(s[0], s[1], mix(shade(rgb(o.skin), 0.78), [150, 60, 60], 0.12));
    p.push(hr[0] + hr[1] + hr[2] < 200 ? mix(hr, [255, 255, 255], 0.22) : h[0], h[1], h[2]);
    p.push(t[0], t[1], t[2], b[0], b[1], b[2], rgb(o.gear), shade(rgb(o.gear), 0.72), [247, 243, 232], rgb(o.eye));
    return p;
  }
  // exact colors baked into the PNGs (slot order above)
  var DEFAULT = [[0, 0, 0], [27, 20, 36], [236, 202, 169], [227, 180, 138], [174, 130, 102], [89, 86, 94], [42, 38, 48], [30, 27, 35], [235, 139, 126], [226, 87, 74], [163, 63, 53], [103, 177, 208], [31, 143, 196], [22, 103, 141], [226, 169, 59], [163, 122, 42], [247, 243, 232], [27, 20, 36]];
  function key(c) { return (c[0] << 16) | (c[1] << 8) | c[2]; }

  // Recolor one sheet image: every pixel that matches a default slot color takes the new palette's color.
  function recolor(img, pal, from) {
    from = from || DEFAULT;
    var cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    var g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    var d = g.getImageData(0, 0, cv.width, cv.height), px = d.data, map = {};
    for (var i = 1; i < from.length; i++) map[key(from[i])] = pal[i];
    for (var j = 0; j < px.length; j += 4) {
      if (!px[j + 3]) continue;
      var c = map[(px[j] << 16) | (px[j + 1] << 8) | px[j + 2]];
      if (c) { px[j] = c[0]; px[j + 1] = c[1]; px[j + 2] = c[2]; }
    }
    g.putImageData(d, 0, 0); return cv;
  }

  // Stack the layers into one sheet: base, hair, headwear (optional), near arm.
  function buildSheet(layers, look) {
    var pal = makePalette(look.colors);
    var order = [layers.base, layers['hair_' + look.hair], look.gear && look.gear !== 'none' ? layers['gear_' + look.gear] : null, layers.arm];
    var cv = document.createElement('canvas'); cv.width = layers.base.width; cv.height = layers.base.height;
    var g = cv.getContext('2d');
    order.forEach(function (im) { if (im) g.drawImage(recolor(im, pal), 0, 0); });
    return cv;
  }

  // Draw one frame with its pivot (feet centre) at x,y. flip = face left. scale = whole numbers keep pixels crisp.
  function drawFrame(g, sheet, atlas, anim, i, x, y, scale, flip) {
    var tag = atlas.meta.frameTags.filter(function (t) { return t.name === anim; })[0];
    var f = atlas.frames[tag.from + (i % (tag.to - tag.from + 1))], r = f.frame;
    scale = scale || 1; g.imageSmoothingEnabled = false;
    g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1);
    g.drawImage(sheet, r.x, r.y, r.w, r.h, -f.pivot.x * scale, -f.pivot.y * scale, r.w * scale, r.h * scale);
    g.restore();
    return f;   // f.contact (if set) is where the ball meets the body, in frame pixels
  }
  function frameCount(atlas, anim) { var t = atlas.meta.frameTags.filter(function (t) { return t.name === anim; })[0]; return t.to - t.from + 1; }

  root.VolleySprite = { SLOTS: SLOTS, makePalette: makePalette, recolor: recolor, buildSheet: buildSheet, drawFrame: drawFrame, frameCount: frameCount, DEFAULT: DEFAULT };
})(typeof window !== 'undefined' ? window : this);
