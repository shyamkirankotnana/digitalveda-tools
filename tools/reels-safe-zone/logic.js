/* SAFE ZONE CHECK: pure logic. No DOM access. Exposed as window.Logic. MIT licence. */
(function (root) {
  'use strict';

  var FRAME_W = 1080;
  var FRAME_H = 1920;

  // Margins are stored as a share of the 1080 x 1920 frame, so they scale with any canvas.
  var PLACEMENTS = {
    'meta-reels': {
      id: 'meta-reels', name: 'Reels ads', group: 'Instagram & Facebook',
      top: 0.14, bottom: 0.35, left: 0.06, right: 0.06,
      labels: {
        top: 'covered by the top bar',
        bottom: 'covered by the caption & CTA',
        left: 'too close to the left edge',
        right: 'covered by the like & share buttons'
      },
      note: 'Meta Reels ad specs. Organic Reels have no official spec, so this is the safest working guide.'
    },
    'meta-stories': {
      id: 'meta-stories', name: 'Stories video', group: 'Instagram & Facebook',
      top: 0.14, bottom: 0.20, left: 0.06, right: 0.06,
      labels: {
        top: 'covered by the profile bar',
        bottom: 'covered by the reply bar & CTA',
        left: 'too close to the left edge',
        right: 'too close to the right edge'
      },
      note: 'Meta Stories ad specs. For Stories images with link stickers, Meta advises keeping the bottom 35% clear.'
    },
    'youtube-shorts': {
      id: 'youtube-shorts', name: 'YouTube Shorts', group: 'YouTube',
      top: 288 / 1920, bottom: 672 / 1920, left: 48 / 1080, right: 192 / 1080,
      labels: {
        top: 'covered by the search bar',
        bottom: 'covered by the title & channel name',
        left: 'too close to the left edge',
        right: 'covered by the like & comment buttons'
      },
      note: "Google's vertical video ad guide: 288 px top, 672 px bottom, 48 px left, 192 px right on 1080 x 1920."
    },
    'all': {
      id: 'all', name: 'All platforms', group: 'Everywhere',
      labels: {
        top: 'covered by a top bar somewhere',
        bottom: 'covered by a caption somewhere',
        left: 'too close to the left edge',
        right: 'covered by side buttons somewhere'
      },
      note: 'The union of every danger band: what stays visible on Reels, Stories and Shorts.'
    },
    'custom': {
      id: 'custom', name: 'Custom', group: 'Your rules',
      labels: {
        top: 'inside your top margin',
        bottom: 'inside your bottom margin',
        left: 'inside your left margin',
        right: 'inside your right margin'
      },
      note: 'Your own margins, set with the sliders.'
    }
  };

  var SIDES = ['top', 'bottom', 'left', 'right'];
  var REAL = ['meta-reels', 'meta-stories', 'youtube-shorts'];

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  /** Margin fractions for a placement. custom = {top,bottom,left,right} as fractions (0..0.5). */
  function fractions(placement, custom) {
    if (placement === 'all') {
      var out = { top: 0, bottom: 0, left: 0, right: 0 };
      REAL.forEach(function (id) {
        SIDES.forEach(function (s) { out[s] = Math.max(out[s], PLACEMENTS[id][s]); });
      });
      return out;
    }
    if (placement === 'custom') {
      var c = custom || { top: 0.14, bottom: 0.35, left: 0.06, right: 0.06 };
      return { top: clamp(+c.top || 0, 0, 0.5), bottom: clamp(+c.bottom || 0, 0, 0.5),
        left: clamp(+c.left || 0, 0, 0.5), right: clamp(+c.right || 0, 0, 0.5) };
    }
    var p = PLACEMENTS[placement];
    if (!p) throw new Error('Unknown placement: ' + placement);
    return { top: p.top, bottom: p.bottom, left: p.left, right: p.right };
  }

  /** Margins in pixels (unrounded) for a canvas of w x h. */
  function margins(placement, w, h, custom) {
    var f = fractions(placement, custom);
    return { top: f.top * h, bottom: f.bottom * h, left: f.left * w, right: f.right * w };
  }

  function safeRectRaw(placement, w, h, custom) {
    var m = margins(placement, w, h, custom);
    return { x: m.left, y: m.top, w: Math.max(0, w - m.left - m.right), h: Math.max(0, h - m.top - m.bottom) };
  }

  /** The safe rectangle, rounded to whole pixels. */
  function safeRect(placement, w, h, custom) {
    var r = safeRectRaw(placement, w, h, custom);
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) };
  }

  /** The four danger bands. Top and bottom run full width; left and right sit between them. */
  function bands(placement, w, h, custom) {
    var m = margins(placement, w, h, custom);
    var midH = Math.max(0, h - m.top - m.bottom);
    var labels = (PLACEMENTS[placement] || PLACEMENTS.custom).labels;
    return [
      { side: 'top', x: 0, y: 0, w: w, h: m.top, label: labels.top },
      { side: 'bottom', x: 0, y: h - m.bottom, w: w, h: m.bottom, label: labels.bottom },
      { side: 'left', x: 0, y: m.top, w: m.left, h: midH, label: labels.left },
      { side: 'right', x: w - m.right, y: m.top, w: m.right, h: midH, label: labels.right }
    ].filter(function (b) { return b.w > 0 && b.h > 0; });
  }

  function intersect(a, b) {
    var x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y);
    var x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
    if (x2 <= x1 || y2 <= y1) return null;
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }

  function area(r) { return r ? Math.max(0, r.w) * Math.max(0, r.h) : 0; }

  /**
   * Check one marked box against a placement.
   * Returns { status: 'inside' | 'covered', band: side touched most (or null), bands: [...], label, visible: 0..1 }
   */
  function checkBox(box, placement, w, h, custom) {
    var touched = bands(placement, w, h, custom).map(function (b) {
      return { side: b.side, label: b.label, overlap: area(intersect(box, b)) };
    }).filter(function (b) { return b.overlap > 0; });
    // Anything outside the frame counts as cropped.
    var frameVisible = area(intersect(box, { x: 0, y: 0, w: w, h: h }));
    var total = area(box);
    if (total > 0 && frameVisible < total - 0.5) {
      touched.push({ side: 'outside', label: 'cropped out of the frame', overlap: total - frameVisible });
    }
    touched.sort(function (a, b) { return b.overlap - a.overlap; });
    var safe = area(intersect(box, safeRectRaw(placement, w, h, custom)));
    return {
      status: touched.length ? 'covered' : 'inside',
      band: touched.length ? touched[0].side : null,
      label: touched.length ? touched[0].label : 'safe and visible',
      bands: touched.map(function (b) { return b.side; }),
      visible: total > 0 ? safe / total : 0
    };
  }

  /** Share (0..100, whole number) of the total marked area that sits inside the safe rectangle. null if nothing is marked. */
  function visibleScore(boxes, placement, w, h, custom) {
    if (!boxes || !boxes.length) return null;
    var safe = safeRectRaw(placement, w, h, custom);
    var total = 0, inside = 0;
    boxes.forEach(function (b) { total += area(b); inside += area(intersect(b, safe)); });
    if (total <= 0) return null;
    var pct = (inside / total) * 100;
    // Never round up to 100 unless it truly is 100.
    return inside >= total - 0.5 ? 100 : Math.min(99, Math.round(pct));
  }

  function isNineBySixteen(w, h) {
    if (!(w > 0 && h > 0)) return false;
    return Math.abs((w / h) - (9 / 16)) / (9 / 16) < 0.01;
  }

  var COMMON = [[9, 16], [3, 4], [4, 5], [2, 3], [1, 1], [5, 4], [4, 3], [3, 2], [16, 9], [21, 9]];
  function aspectLabel(w, h) {
    var r = w / h, best = null, bestErr = 1;
    COMMON.forEach(function (c) {
      var err = Math.abs(r - c[0] / c[1]) / (c[0] / c[1]);
      if (err < bestErr) { bestErr = err; best = c; }
    });
    return bestErr < 0.02 ? best[0] + ':' + best[1] : (r < 1 ? '1:' + (1 / r).toFixed(2) : r.toFixed(2) + ':1');
  }

  /** Describe the file against the 9:16 / 1080 x 1920 target. */
  function analyzeFile(w, h) {
    var nine = isNineBySixteen(w, h);
    var r = w / h;
    return {
      w: w, h: h,
      aspect: aspectLabel(w, h),
      isNineBySixteen: nine,
      shape: nine ? 'exact' : (r > 9 / 16 ? 'wider' : 'taller'),
      tooSmall: w < FRAME_W || h < FRAME_H
    };
  }

  /** Where a source of srcW x srcH lands inside a frame, for 'cover' (crop to fill) or 'contain' (letterbox). */
  function fitRect(srcW, srcH, frameW, frameH, mode) {
    var s = mode === 'contain' ? Math.min(frameW / srcW, frameH / srcH) : Math.max(frameW / srcW, frameH / srcH);
    var w = srcW * s, h = srcH * s;
    return { x: (frameW - w) / 2, y: (frameH - h) / 2, w: w, h: h, scale: s };
  }

  /** Map a rectangle in frame pixels back to source pixels (clipped to the source). */
  function frameToSource(rect, fit, srcW, srcH) {
    var r = {
      x: (rect.x - fit.x) / fit.scale, y: (rect.y - fit.y) / fit.scale,
      w: rect.w / fit.scale, h: rect.h / fit.scale
    };
    var c = intersect(r, { x: 0, y: 0, w: srcW, h: srcH }) || { x: 0, y: 0, w: 0, h: 0 };
    return { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.w), h: Math.round(c.h) };
  }

  /**
   * Best-effort "bright text" finder. luma: array of 0..255 values for a gw x gh grid.
   * Marks pixels that are bright AND sit on a sharp edge, groups them into cells,
   * joins neighbouring cells and returns boxes as fractions of the grid {x,y,w,h} in 0..1.
   */
  function detectTextBoxes(luma, gw, gh, opts) {
    opts = opts || {};
    var bright = opts.bright || 175, edge = opts.edge || 55, cell = opts.cell || 4;
    var cw = Math.ceil(gw / cell), ch = Math.ceil(gh / cell);
    var hits = new Array(cw * ch).fill(0);
    var x, y, i;
    for (y = 1; y < gh - 1; y++) {
      for (x = 1; x < gw - 1; x++) {
        i = y * gw + x;
        var v = luma[i];
        if (v < bright) continue;
        var gx = Math.abs(luma[i + 1] - luma[i - 1]);
        var gy = Math.abs(luma[i + gw] - luma[i - gw]);
        if (gx + gy > edge) hits[Math.floor(y / cell) * cw + Math.floor(x / cell)]++;
      }
    }
    var thresh = cell * cell * (opts.density || 0.18);
    var on = hits.map(function (n) { return n >= thresh ? 1 : 0; });
    // Horizontal dilation joins letters into words and lines.
    var dil = on.slice();
    for (y = 0; y < ch; y++) {
      for (x = 0; x < cw; x++) {
        if (!on[y * cw + x]) continue;
        for (var d = -2; d <= 2; d++) {
          var nx = x + d;
          if (nx >= 0 && nx < cw) dil[y * cw + nx] = 1;
        }
      }
    }
    var seen = new Array(cw * ch).fill(0), boxes = [];
    for (y = 0; y < ch; y++) {
      for (x = 0; x < cw; x++) {
        var start = y * cw + x;
        if (!dil[start] || seen[start]) continue;
        var stack = [start], minX = x, maxX = x, minY = y, maxY = y, count = 0;
        seen[start] = 1;
        while (stack.length) {
          var k = stack.pop(), kx = k % cw, ky = (k - kx) / cw;
          count++;
          if (kx < minX) minX = kx; if (kx > maxX) maxX = kx;
          if (ky < minY) minY = ky; if (ky > maxY) maxY = ky;
          var nb = [[kx + 1, ky], [kx - 1, ky], [kx, ky + 1], [kx, ky - 1]];
          for (var n = 0; n < 4; n++) {
            var px = nb[n][0], py = nb[n][1];
            if (px < 0 || py < 0 || px >= cw || py >= ch) continue;
            var j = py * cw + px;
            if (dil[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
          }
        }
        var bw = (maxX - minX + 1) / cw, bh = (maxY - minY + 1) / ch;
        if (count >= 3 && bw * bh < 0.35 && bw > 0.05) {
          boxes.push({ x: minX / cw, y: minY / ch, w: bw, h: bh, score: count });
        }
      }
    }
    boxes.sort(function (a, b) { return b.score - a.score; });
    return boxes.slice(0, opts.max || 6);
  }

  function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  /** Runs the self-test cases. Returns { pass, total, passed, failures: [string] }. */
  function selfTest() {
    var cases = [
      ['safeRect("meta-reels",1080,1920)', function () { return safeRect('meta-reels', 1080, 1920); }, { x: 65, y: 269, w: 950, h: 979 }],
      ['safeRect("youtube-shorts",1080,1920)', function () { return safeRect('youtube-shorts', 1080, 1920); }, { x: 48, y: 288, w: 840, h: 960 }],
      ['safeRect("youtube-shorts",720,1280)', function () { return safeRect('youtube-shorts', 720, 1280); }, { x: 32, y: 192, w: 560, h: 640 }],
      ['safeRect("all",1080,1920)', function () { return safeRect('all', 1080, 1920); }, { x: 65, y: 288, w: 823, h: 960 }],
      ['checkBox inside (meta-reels)', function () { return checkBox({ x: 100, y: 300, w: 200, h: 100 }, 'meta-reels', 1080, 1920).status; }, 'inside'],
      ['checkBox covered (meta-reels)', function () { return checkBox({ x: 100, y: 1500, w: 200, h: 100 }, 'meta-reels', 1080, 1920).status; }, 'covered'],
      ['checkBox covered band = bottom', function () { return checkBox({ x: 100, y: 1500, w: 200, h: 100 }, 'meta-reels', 1080, 1920).band; }, 'bottom'],
      ['isNineBySixteen(1080,1920)', function () { return isNineBySixteen(1080, 1920); }, true],
      ['isNineBySixteen(1080,1350)', function () { return isNineBySixteen(1080, 1350); }, false]
    ];
    var failures = [];
    cases.forEach(function (c) {
      var got;
      try { got = c[1](); } catch (e) { got = 'ERROR ' + e.message; }
      if (!eq(got, c[2])) failures.push(c[0] + ' expected ' + JSON.stringify(c[2]) + ' got ' + JSON.stringify(got));
    });
    return { pass: failures.length === 0, total: cases.length, passed: cases.length - failures.length, failures: failures };
  }

  root.Logic = {
    FRAME_W: FRAME_W, FRAME_H: FRAME_H, PLACEMENTS: PLACEMENTS,
    fractions: fractions, margins: margins, safeRect: safeRect, safeRectRaw: safeRectRaw,
    bands: bands, intersect: intersect, area: area, checkBox: checkBox, visibleScore: visibleScore,
    isNineBySixteen: isNineBySixteen, aspectLabel: aspectLabel, analyzeFile: analyzeFile,
    fitRect: fitRect, frameToSource: frameToSource, detectTextBoxes: detectTextBoxes, selfTest: selfTest
  };
})(typeof window !== 'undefined' ? window : globalThis);
