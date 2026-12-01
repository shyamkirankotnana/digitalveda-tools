/* SAFE ZONE CHECK: interface. Vanilla JS, everything stays on the device. MIT. */
(function () {
  'use strict';
  var L = window.Logic;
  var FX = window.FX || {};
  var FW = 1080, FH = 1920;
  var $ = function (id) { return document.getElementById(id); };

  var IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  var VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];
  var VIDEO_EXT = /\.(mp4|mov|webm|m4v)$/i;
  var IMAGE_EXT = /\.(jpe?g|png|webp)$/i;

  var QUIPS = {
    'meta-reels': 'Reels ads: the caption eats the bottom 35%.',
    'meta-stories': 'Stories: lighter at the bottom, but mind the reply bar.',
    'youtube-shorts': 'Shorts: stay clear of the 192 px button column.',
    'all': 'Everywhere: the strictest box. Safe on every app.',
    'custom': 'Custom: slide the margins to match your own rules.'
  };
  var STAMPABLE = ['meta-reels', 'meta-stories', 'youtube-shorts', 'all'];

  var state = {
    placement: 'meta-reels',
    mode: 'danger',
    fit: 'cover',
    custom: { top: 0.14, bottom: 0.35, left: 0.06, right: 0.06 },
    media: null,          // { type, url, w, h, el, demo }
    boxes: [],            // frame coords { id, x, y, w, h, auto }
    nextId: 1,
    marking: false,
    lastScore: null,
    checks: 0,
    won: {}
  };

  var el = {};

  /* ---------- helpers ---------- */
  var toastTimer = null;
  function toast(msg, kind) {
    var t = el.toast;
    t.textContent = msg;
    t.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 2600);
  }
  function pct(v) { return (v * 100).toFixed(3) + '%'; }
  function px(n) { return Math.round(n).toLocaleString('en-IN'); }
  function bump(n) { state.checks += n || 1; if (FX.count) FX.count(el.checks, state.checks); else el.checks.textContent = state.checks; }
  function shortLabel(label) { return label.replace(/^covered by (the )?/, '').replace(/^too close to the /, '').replace(/^inside your /, '').toUpperCase(); }
  function fmtTime(s) { s = Math.max(0, s || 0); var m = Math.floor(s / 60); var r = Math.floor(s % 60); return m + ':' + (r < 10 ? '0' : '') + r; }

  /* ---------- placement & overlay ---------- */
  function setPlacement(id, quiet) {
    state.placement = id;
    document.querySelectorAll('#placement-tabs .tab').forEach(function (b) {
      b.setAttribute('aria-selected', b.dataset.placement === id ? 'true' : 'false');
    });
    el.note.textContent = L.PLACEMENTS[id].note;
    el.customPanel.hidden = id !== 'custom';
    renderBands(!quiet);
    renderMock();
    refresh();
    if (!quiet) { bump(); toast(QUIPS[id]); }
  }

  function renderBands(animate) {
    var bands = L.bands(state.placement, FW, FH, state.custom);
    var safe = L.safeRect(state.placement, FW, FH, state.custom);
    var f = L.fractions(state.placement, state.custom);
    var html = bands.map(function (b) {
      var share = Math.round((b.side === 'top' || b.side === 'bottom' ? f[b.side] : f[b.side]) * 100);
      return '<div class="band band-' + b.side + '" data-side="' + b.side + '" style="left:' + pct(b.x / FW) + ';top:' + pct(b.y / FH) +
        ';width:' + pct(b.w / FW) + ';height:' + pct(b.h / FH) + '"><span class="band-label">' + shortLabel(b.label) + ' · ' + share + '%</span></div>';
    }).join('');
    html += '<div class="safe-outline" data-testid="safe-outline" style="left:' + pct(safe.x / FW) + ';top:' + pct(safe.y / FH) + ';width:' + pct(safe.w / FW) +
      ';height:' + pct(safe.h / FH) + '"><span>SAFE ' + safe.w + '×' + safe.h + '</span></div>';
    el.danger.innerHTML = html;
    if (animate && FX.shutters && state.mode === 'danger') FX.shutters(el.danger);
  }

  function mockSVG(placement) {
    var S = 'fill="#FFF3DC" fill-opacity="0.94" stroke="#170B26" stroke-width="5"';
    var O = 'fill="none" stroke="#FFF3DC" stroke-width="6"';
    function pill(x, y, w, h, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + Math.min(h / 2, 28) + '" ' + (extra || S) + '/>'; }
    function circ(cx, cy, r, extra) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' + (extra || S) + '/>'; }
    function heart(cx, cy) { return '<path d="M' + cx + ' ' + (cy + 34) + 'l-42-40a26 26 0 0 1 42-34a26 26 0 0 1 42 34z" ' + S + '/>'; }
    function bubble(cx, cy) { return '<path d="M' + (cx - 30) + ' ' + (cy + 40) + 'l8-22a38 38 0 1 1 18 14z" ' + S + '/>'; }
    function send(cx, cy) { return '<path d="M' + (cx - 40) + ' ' + (cy - 10) + 'l84-30-30 84-14-38z" ' + S + ' stroke-linejoin="round"/>'; }
    function count(cx, cy) { return pill(cx - 24, cy, 48, 16, 'fill="#FFF3DC" fill-opacity="0.85"'); }
    var defs = '<defs><linearGradient id="mkTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#170B26" stop-opacity="0.55"/><stop offset="1" stop-color="#170B26" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="mkBot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#170B26" stop-opacity="0"/><stop offset="1" stop-color="#170B26" stop-opacity="0.7"/></linearGradient></defs>';
    var g = defs;
    if (placement === 'meta-stories') {
      g += '<rect width="1080" height="260" fill="url(#mkTop)"/><rect y="1560" width="1080" height="360" fill="url(#mkBot)"/>';
      for (var i = 0; i < 4; i++) g += pill(40 + i * 252, 34, 236, 12, i === 0 ? 'fill="#FFF3DC"' : 'fill="#FFF3DC" fill-opacity="0.45"');
      g += circ(96, 122, 42) + pill(152, 98, 220, 38) + pill(152, 146, 150, 22, 'fill="#FFF3DC" fill-opacity="0.75"');
      g += '<path d="M972 96l52 52M1024 96l-52 52" stroke="#FFF3DC" stroke-width="10" stroke-linecap="round"/>';
      g += circ(890, 122, 8, 'fill="#FFF3DC"') + circ(860, 122, 8, 'fill="#FFF3DC"') + circ(920, 122, 8, 'fill="#FFF3DC"');
      g += '<path d="M510 1610l30-28 30 28" ' + O + ' stroke-linecap="round" stroke-linejoin="round"/>';
      g += pill(380, 1640, 320, 72, 'fill="#FFC93C" stroke="#170B26" stroke-width="5"');
      g += pill(40, 1780, 780, 92, O) + heart(900, 1822) + send(1000, 1830);
    } else if (placement === 'youtube-shorts') {
      g += '<rect width="1080" height="300" fill="url(#mkTop)"/><rect y="1380" width="1080" height="540" fill="url(#mkBot)"/>';
      g += circ(870, 100, 30, O) + '<path d="M892 122l26 26" stroke="#FFF3DC" stroke-width="10" stroke-linecap="round"/>';
      g += circ(1010, 76, 8, 'fill="#FFF3DC"') + circ(1010, 100, 8, 'fill="#FFF3DC"') + circ(1010, 124, 8, 'fill="#FFF3DC"');
      g += pill(740, 76, 80, 50, O);
      var ys = [960, 1110, 1260, 1410, 1560];
      ys.forEach(function (y) { g += circ(990, y, 48) + count(990, y + 62); });
      g += pill(950, 1680, 80, 80, 'fill="#FF3D81" stroke="#170B26" stroke-width="5"');
      g += circ(96, 1470, 40) + pill(150, 1450, 240, 40) + pill(410, 1442, 200, 56, 'fill="#FFF3DC" stroke="#170B26" stroke-width="5"');
      g += pill(56, 1534, 720, 32) + pill(56, 1584, 520, 32) + pill(56, 1646, 400, 26, 'fill="#FFF3DC" fill-opacity="0.75"');
      g += pill(40, 1706, 820, 88, 'fill="#FFC93C" stroke="#170B26" stroke-width="5"');
      g += '<rect y="1820" width="1080" height="100" fill="#170B26" fill-opacity="0.88"/>';
      [108, 324, 540, 756, 972].forEach(function (x) { g += circ(x, 1870, 24, 'fill="#FFF3DC" fill-opacity="0.85"'); });
    } else {
      g += '<rect width="1080" height="280" fill="url(#mkTop)"/><rect y="1360" width="1080" height="560" fill="url(#mkBot)"/>';
      g += pill(56, 84, 230, 58) + '<rect x="944" y="80" width="80" height="62" rx="16" ' + O + '/>' + circ(984, 111, 16, O);
      g += heart(990, 1000) + count(990, 1050) + bubble(990, 1160) + count(990, 1214) + send(990, 1320) + count(990, 1372);
      g += circ(990, 1440, 8, 'fill="#FFF3DC"') + circ(966, 1440, 8, 'fill="#FFF3DC"') + circ(1014, 1440, 8, 'fill="#FFF3DC"');
      g += '<rect x="954" y="1500" width="72" height="72" rx="16" ' + S + '/>';
      g += circ(96, 1500, 42) + pill(152, 1478, 220, 42) + pill(392, 1474, 150, 50, O);
      g += pill(152, 1528, 130, 22, 'fill="#FFF3DC" fill-opacity="0.7"');
      g += pill(56, 1576, 760, 30) + pill(56, 1622, 560, 30) + circ(76, 1690, 16, 'fill="#FFF3DC"') + pill(104, 1676, 380, 28, 'fill="#FFF3DC" fill-opacity="0.75"');
      g += pill(40, 1748, 1000, 100, 'fill="#FFC93C" stroke="#170B26" stroke-width="5"');
      g += '<path d="M960 1778l22 20-22 20" fill="none" stroke="#170B26" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920" preserveAspectRatio="none">' + g + '</svg>';
  }

  function renderMock() {
    var s = mockSVG(state.placement);
    el.mock.innerHTML = s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  }

  function setMode(mode) {
    state.mode = mode;
    el.screen.dataset.mode = mode;
    document.querySelectorAll('#mode-switch .seg').forEach(function (b) {
      b.setAttribute('aria-checked', b.dataset.mode === mode ? 'true' : 'false');
    });
    if (mode === 'danger' && FX.shutters) FX.shutters(el.danger);
    if (mode === 'mock' && FX.wiggle) FX.wiggle(el.mock);
    toast(mode === 'danger' ? 'Pink stripes = the app covers this.' : mode === 'mock' ? 'Roughly how the app will sit on top.' : 'Clean view. Just your creative.');
  }

  /* ---------- boxes ---------- */
  function boxName(b, i) { return (b.auto ? 'Text ' : 'Box ') + (i + 1); }

  function boxHTML(b, i) {
    var r = L.checkBox(b, state.placement, FW, FH, state.custom);
    var bad = r.status === 'covered';
    var tag = boxName(b, i) + ' · ' + (bad ? r.label : 'safe');
    return { r: r, html: '<div class="mbox' + (bad ? ' bad' : '') + (b.y < 70 ? ' tag-below' : '') + '" data-id="' + b.id + '" data-testid="marked-box-' + (i + 1) + '" style="left:' + pct(b.x / FW) + ';top:' + pct(b.y / FH) +
      ';width:' + pct(b.w / FW) + ';height:' + pct(b.h / FH) + '"><span class="mbox-tag">' + tag + '</span>' +
      '<button class="mbox-del" type="button" aria-label="Remove ' + boxName(b, i) + '" data-del="' + b.id + '">×</button>' +
      '<span class="mbox-handle" data-handle="' + b.id + '" aria-hidden="true"></span></div>' };
  }

  function renderBoxes() {
    var list = [];
    el.boxLayer.innerHTML = state.boxes.map(function (b, i) {
      var o = boxHTML(b, i);
      list.push('<li class="' + (o.r.status === 'covered' ? 'bad' : '') + '" data-testid="box-result-' + (i + 1) + '"><b>' + boxName(b, i).toUpperCase() + '</b> ' +
        (o.r.status === 'covered' ? o.r.label + ' (' + Math.round(o.r.visible * 100) + '% visible)' : 'fully inside the safe zone') + '</li>');
      return o.html;
    }).join('');
    el.boxList.innerHTML = list.join('');
  }

  function updateScore() {
    var s = L.visibleScore(state.boxes, state.placement, FW, FH, state.custom);
    var C = 314.16;
    el.ring.classList.toggle('full', s === 100);
    el.ring.classList.toggle('low', s !== null && s < 50);
    el.ring.style.strokeDashoffset = s === null ? C : C * (1 - s / 100);
    if (s === null) { el.score.textContent = '--'; }
    else if (FX.count) FX.count(el.score, s, '%'); else el.score.textContent = s + '%';
    var msg = s === null ? 'Mark your text and logos to get a score.'
      : s === 100 ? 'ALL CLEAR! Everything you marked stays visible.'
      : s >= 80 ? 'So close. Nudge the red boxes into the green zone.'
      : s >= 50 ? 'Half the story is hidden. Move it up!'
      : 'Ouch. The app is eating your message.';
    el.scoreMsg.textContent = msg;
    if (s === 100 && state.lastScore !== 100) {
      if (FX.stamp) FX.stamp(el.stamp); else el.stamp.classList.add('show');
      if (FX.confetti) FX.confetti(el.stamp);
      award(state.placement);
    } else if (s !== 100) {
      if (FX.unstamp) FX.unstamp(el.stamp); else el.stamp.classList.remove('show');
    }
    state.lastScore = s;
  }

  function award(id) {
    var ids = id === 'all' ? STAMPABLE : STAMPABLE.indexOf(id) >= 0 ? [id] : [];
    var fresh = false;
    ids.forEach(function (k) { if (!state.won[k]) { state.won[k] = true; fresh = true; } });
    document.querySelectorAll('.mini-stamp').forEach(function (s) {
      if (state.won[s.dataset.stamp] && !s.classList.contains('won')) { s.classList.add('won'); if (FX.wiggle) FX.wiggle(s); }
    });
    var n = Object.keys(state.won).length;
    if (FX.count) FX.count(el.cleared, n); else el.cleared.textContent = n;
    if (fresh) toast(n === 4 ? 'Full stamp card! Safe on every app.' : 'Stamp earned! ' + n + '/4 placements cleared.', 'good');
  }

  /* ---------- stats & warnings ---------- */
  function renderStats() {
    var safe = L.safeRect(state.placement, FW, FH, state.custom);
    var rows = [['Frame', '1080 × 1920'], ['Safe box', safe.w + ' × ' + safe.h + ' px'], ['Starts at', 'x ' + safe.x + ', y ' + safe.y]];
    var warns = [];
    var m = state.media;
    if (m && m.w) {
      var info = L.analyzeFile(m.w, m.h);
      rows.unshift([m.demo ? 'Demo file' : 'Your file', px(m.w) + ' × ' + px(m.h) + ' · ' + info.aspect]);
      if (!m.demo) {
        var fit = L.fitRect(m.w, m.h, FW, FH, info.isNineBySixteen ? 'cover' : state.fit);
        var src = L.frameToSource(L.safeRectRaw(state.placement, FW, FH, state.custom), fit, m.w, m.h);
        rows.push(['Safe on your file', src.w + ' × ' + src.h + ' px']);
        rows.push(['On your file at', 'x ' + src.x + ', y ' + src.y]);
      }
      if (!info.isNineBySixteen) {
        warns.push('<div class="warn" data-testid="warning-aspect"><strong>Not 9:16 (yours is ' + info.aspect + ')</strong>' +
          (info.shape === 'wider' ? 'It is wider than a phone screen. The app crops the sides to fill, or adds bars at the top and bottom.' : 'It is taller than 9:16. The app crops the top and bottom, or adds bars at the sides.') +
          ' Use the toggle under the phone to see both.</div>');
      }
      if (info.tooSmall) {
        warns.push('<div class="warn" data-testid="warning-size"><strong>Smaller than 1080 × 1920</strong>It will play, but may look soft once the app compresses it.</div>');
      }
      if (info.isNineBySixteen && !info.tooSmall && !m.demo) {
        warns.push('<div class="warn ok" data-testid="warning-ok"><strong>Perfect fit</strong>9:16 at full size. Ship it.</div>');
      }
      el.fitToggle.hidden = info.isNineBySixteen;
    }
    el.stats.innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    el.warnings.innerHTML = warns.join('');
  }

  function refresh() { renderBoxes(); renderStats(); updateScore(); }

  /* ---------- media ---------- */
  function clearMedia() {
    var m = state.media;
    if (m && m.url && !m.demo) URL.revokeObjectURL(m.url);
    if (m && m.el && m.type === 'video') { m.el.pause(); m.el.removeAttribute('src'); m.el.load(); }
    el.mediaWrap.innerHTML = '';
    el.videoControls.hidden = true;
    el.fitToggle.hidden = true;
    state.media = null;
  }

  function loadFile(file) {
    if (!file) return;
    var isVideo = VIDEO_TYPES.indexOf(file.type) >= 0 || VIDEO_EXT.test(file.name);
    var isImage = !isVideo && (IMAGE_TYPES.indexOf(file.type) >= 0 || (!file.type && IMAGE_EXT.test(file.name)));
    if (!isVideo && !isImage) { toast('That file type is not supported. Try JPG, PNG, WebP, MP4, MOV or WebM.', 'bad'); return; }
    clearMedia();
    var url = URL.createObjectURL(file);
    state.boxes = [];
    state.fit = 'cover';
    setFit('cover', true);
    el.demoBadge.hidden = true;
    if (isImage) {
      var img = new Image();
      img.alt = 'Your creative';
      img.onload = function () {
        state.media = { type: 'image', url: url, w: img.naturalWidth, h: img.naturalHeight, el: img };
        el.mediaWrap.appendChild(img);
        afterLoad(file.name);
      };
      img.onerror = function () { URL.revokeObjectURL(url); toast('Could not open that image. Try another file.', 'bad'); };
      img.src = url;
    } else {
      var v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      v.setAttribute('data-testid', 'preview-video');
      v.onloadedmetadata = function () {
        state.media = { type: 'video', url: url, w: v.videoWidth, h: v.videoHeight, el: v };
        el.scrubber.max = isFinite(v.duration) ? v.duration : 0;
        el.scrubber.value = 0;
        el.videoControls.hidden = false;
        setPlaying(false);
        afterLoad(file.name);
      };
      v.ondurationchange = function () { if (isFinite(v.duration)) el.scrubber.max = v.duration; };
      v.ontimeupdate = function () {
        if (!scrubbing) el.scrubber.value = v.currentTime;
        el.timeLabel.textContent = fmtTime(v.currentTime);
      };
      v.onerror = function () { URL.revokeObjectURL(url); toast('This browser cannot play that video. Try an MP4 (H.264) export.', 'bad'); };
      el.mediaWrap.appendChild(v);
      v.src = url;
    }
  }

  function afterLoad(name) {
    bump();
    refresh();
    if (FX.wiggle) FX.wiggle(el.phone);
    toast('Loaded ' + (name.length > 28 ? name.slice(0, 26) + '…' : name) + '. Now mark your text!', 'good');
    if (window.innerWidth < 1100) el.phone.scrollIntoView({ behavior: FX.reduced ? 'auto' : 'smooth', block: 'center' });
  }

  function setFit(fit, quiet) {
    state.fit = fit;
    el.mediaWrap.classList.toggle('fit-contain', fit === 'contain');
    el.fitToggle.querySelectorAll('.seg').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.fit === fit ? 'true' : 'false'); });
    if (!quiet) { renderStats(); toast(fit === 'contain' ? 'Letterbox: the whole file shows, with bars.' : 'Crop to fill: the edges get trimmed.'); }
  }

  var scrubbing = false;
  function setPlaying(on) {
    var v = state.media && state.media.el;
    if (!v || state.media.type !== 'video') return;
    if (on) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    el.playBtn.classList.toggle('playing', on);
    el.playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
  }

  function drawDemo() {
    var c = document.createElement('canvas');
    c.width = FW; c.height = FH;
    var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, FH);
    g.addColorStop(0, '#3FA9F5'); g.addColorStop(0.45, '#FFC93C'); g.addColorStop(0.75, '#FF7A1A'); g.addColorStop(1, '#FF3D81');
    x.fillStyle = g; x.fillRect(0, 0, FW, FH);
    // sun
    x.save(); x.beginPath(); x.arc(540, 900, 330, 0, Math.PI * 2); x.clip();
    x.fillStyle = '#FF3D81'; x.fillRect(0, 0, FW, FH);
    x.fillStyle = '#FFC93C';
    for (var i = 0; i < 6; i++) x.fillRect(0, 960 + i * 50, FW, 10 + i * 4);
    x.restore();
    x.lineWidth = 10; x.strokeStyle = '#170B26'; x.beginPath(); x.arc(540, 900, 330, 0, Math.PI * 2); x.stroke();
    // gift box
    x.fillStyle = '#00C9A7'; x.fillRect(360, 820, 360, 300); x.strokeRect(360, 820, 360, 300);
    x.fillStyle = '#FFF3DC'; x.fillRect(510, 820, 60, 300); x.strokeRect(510, 820, 60, 300);
    x.fillStyle = '#5B2A86'; x.fillRect(330, 760, 420, 80); x.strokeRect(330, 760, 420, 80);
    var disp = '"Bungee", Impact, "Arial Black", sans-serif';
    function label(text, cx, cy, size, fill, bg, w, h) {
      if (bg) { x.fillStyle = bg; roundRect(x, cx - w / 2, cy - h / 2, w, h, 28); x.fill(); x.lineWidth = 8; x.strokeStyle = '#170B26'; x.stroke(); }
      x.font = size + 'px ' + disp; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = 12; x.strokeStyle = '#170B26'; x.lineJoin = 'round';
      if (!bg) x.strokeText(text, cx, cy);
      x.fillStyle = fill; x.fillText(text, cx, cy);
    }
    label('YOUR LOGO', 210, 125, 40, '#170B26', '#FFF3DC', 300, 110);
    label('DIWALI SALE', 540, 400, 118, '#FFF3DC');
    label('3 DAYS ONLY', 540, 500, 52, '#170B26', null);
    label('₹499', 810, 1075, 84, '#170B26', '#FFC93C', 340, 150);
    label('SHOP NOW · LINK IN BIO', 540, 1630, 50, '#170B26', '#FFF3DC', 840, 140);
    return c.toDataURL('image/png');
  }

  function roundRect(x, l, t, w, h, r) {
    x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r);
    x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath();
  }

  function loadDemo() {
    var go = function () {
      var url = drawDemo();
      var img = new Image();
      img.alt = 'Demo creative: a Diwali sale Reel';
      img.onload = function () {
        if (state.media) return; // the user already dropped a file
        state.media = { type: 'image', url: url, w: FW, h: FH, el: img, demo: true };
        el.mediaWrap.appendChild(img);
        state.boxes = [
          { id: state.nextId++, x: 60, y: 70, w: 300, h: 110 },
          { id: state.nextId++, x: 110, y: 330, w: 860, h: 210 },
          { id: state.nextId++, x: 640, y: 1000, w: 340, h: 150 },
          { id: state.nextId++, x: 120, y: 1560, w: 840, h: 140 }
        ];
        refresh();
      };
      img.src = url;
    };
    if (document.fonts && document.fonts.load) {
      Promise.race([document.fonts.load('60px "Bungee"'), new Promise(function (r) { setTimeout(r, 1500); })]).then(go, go);
    } else go();
  }

  /* ---------- pointer: draw, move, resize boxes ---------- */
  var drag = null;
  function toFrame(e) {
    var r = el.screen.getBoundingClientRect();
    return {
      x: Math.min(FW, Math.max(0, (e.clientX - r.left) / r.width * FW)),
      y: Math.min(FH, Math.max(0, (e.clientY - r.top) / r.height * FH))
    };
  }
  function findBox(id) { for (var i = 0; i < state.boxes.length; i++) if (state.boxes[i].id === id) return state.boxes[i]; return null; }

  function onDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    var t = e.target;
    if (t.closest('.mbox-del')) return;
    var p = toFrame(e);
    var handle = t.closest('.mbox-handle');
    var boxEl = t.closest('.mbox');
    if (handle) {
      drag = { kind: 'resize', box: findBox(+handle.dataset.handle), start: p };
    } else if (boxEl) {
      var b = findBox(+boxEl.dataset.id);
      drag = { kind: 'move', box: b, start: p, ox: b.x, oy: b.y };
    } else if (state.marking) {
      var nb = { id: state.nextId++, x: p.x, y: p.y, w: 0, h: 0 };
      state.boxes.push(nb);
      drag = { kind: 'new', box: nb, start: p };
    } else return;
    e.preventDefault();
    try { el.screen.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  }

  function onMove(e) {
    if (!drag || !drag.box) return;
    var p = toFrame(e), b = drag.box;
    if (drag.kind === 'new') {
      b.x = Math.min(drag.start.x, p.x); b.y = Math.min(drag.start.y, p.y);
      b.w = Math.abs(p.x - drag.start.x); b.h = Math.abs(p.y - drag.start.y);
    } else if (drag.kind === 'move') {
      b.x = Math.min(FW - b.w, Math.max(0, drag.ox + p.x - drag.start.x));
      b.y = Math.min(FH - b.h, Math.max(0, drag.oy + p.y - drag.start.y));
    } else {
      b.w = Math.max(30, p.x - b.x); b.h = Math.max(30, p.y - b.y);
    }
    liveUpdate(b);
  }

  function liveUpdate(b) {
    var idx = state.boxes.indexOf(b);
    var node = el.boxLayer.querySelector('[data-id="' + b.id + '"]');
    var o = boxHTML(b, idx);
    if (node) node.outerHTML = o.html; else el.boxLayer.insertAdjacentHTML('beforeend', o.html);
  }

  function onUp() {
    if (!drag) return;
    var b = drag.box, kind = drag.kind;
    drag = null;
    if (kind === 'new' && (b.w < 24 || b.h < 24)) {
      state.boxes.splice(state.boxes.indexOf(b), 1);
      refresh();
      toast('Drag a bit further to make a box.');
      return;
    }
    refresh();
    var r = L.checkBox(b, state.placement, FW, FH, state.custom);
    if (kind !== 'resize' && state.lastScore !== 100) toast(r.status === 'inside' ? 'Nice, that one is safe.' : 'Careful: ' + r.label + '.', r.status === 'inside' ? 'good' : 'bad');
  }

  /* ---------- auto-detect ---------- */
  function drawMediaTo(ctx, w, h) {
    var m = state.media;
    if (!m) return false;
    var src = m.el, sw = m.w, sh = m.h;
    var info = L.analyzeFile(sw, sh);
    var fit = L.fitRect(sw, sh, w, h, info.isNineBySixteen ? 'cover' : state.fit);
    ctx.drawImage(src, fit.x, fit.y, fit.w, fit.h);
    return true;
  }

  function autoDetect() {
    var c = el.work, ctx = c.getContext('2d', { willReadFrequently: true });
    var gw = c.width, gh = c.height;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, gw, gh);
    var data;
    try {
      if (!drawMediaTo(ctx, gw, gh)) { toast('Drop a file first.', 'bad'); return; }
      data = ctx.getImageData(0, 0, gw, gh).data;
    } catch (err) { toast('Could not read this frame. Mark it by hand.', 'bad'); return; }
    var luma = new Array(gw * gh);
    for (var i = 0, j = 0; i < data.length; i += 4, j++) luma[j] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    var found = L.detectTextBoxes(luma, gw, gh);
    state.boxes = state.boxes.filter(function (b) { return !b.auto; });
    found.forEach(function (f) {
      var pad = 12;
      var x = Math.max(0, f.x * FW - pad), y = Math.max(0, f.y * FH - pad);
      state.boxes.push({ id: state.nextId++, auto: true, x: x, y: y, w: Math.min(FW - x, f.w * FW + pad * 2), h: Math.min(FH - y, f.h * FH + pad * 2) });
    });
    refresh();
    toast(found.length ? 'Found ' + found.length + ' bright text blob' + (found.length > 1 ? 's' : '') + '. Nudge them if needed.' : 'Nothing bright found. Mark it by hand.', found.length ? 'good' : '');
  }

  /* ---------- export ---------- */
  function drawOverlay(ctx) {
    var bands = L.bands(state.placement, FW, FH, state.custom);
    var safe = L.safeRect(state.placement, FW, FH, state.custom);
    var f = L.fractions(state.placement, state.custom);
    bands.forEach(function (b) {
      ctx.save();
      ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
      ctx.fillStyle = 'rgba(255,61,129,0.40)'; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = 'rgba(255,61,129,0.45)'; ctx.lineWidth = 22;
      for (var d = -FH; d < FW + FH; d += 64) { ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + FH, FH); ctx.stroke(); }
      ctx.restore();
    });
    ctx.save();
    ctx.strokeStyle = '#00C9A7'; ctx.lineWidth = 8; ctx.setLineDash([36, 18]);
    ctx.strokeRect(safe.x + 4, safe.y + 4, safe.w - 8, safe.h - 8);
    ctx.restore();
    var disp = '"Bungee", Impact, "Arial Black", sans-serif';
    function tag(text, x, y, bg) {
      ctx.font = '30px ' + disp; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      var w = ctx.measureText(text).width + 32;
      ctx.fillStyle = bg; roundRect(ctx, x, y, w, 52, 14); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#170B26'; ctx.stroke();
      ctx.fillStyle = '#170B26'; ctx.fillText(text, x + 16, y + 28);
    }
    bands.forEach(function (b) {
      if (b.side === 'top' && b.h > 70) tag(shortLabel(b.label) + ' · ' + Math.round(f.top * 100) + '%', 40, b.h - 70, '#FFF3DC');
      if (b.side === 'bottom' && b.h > 70) tag(shortLabel(b.label) + ' · ' + Math.round(f.bottom * 100) + '%', 40, b.y + 20, '#FFF3DC');
    });
    if (safe.w > 300 && safe.h > 80) tag('SAFE ' + safe.w + ' × ' + safe.h, safe.x + 20, safe.y + 20, '#00C9A7');
  }

  function download(canvas, name) {
    var finish = function (url, isBlob) {
      var a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      if (isBlob) setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    };
    if (canvas.toBlob) canvas.toBlob(function (b) { if (b) finish(URL.createObjectURL(b), true); else finish(canvas.toDataURL('image/png')); }, 'image/png');
    else finish(canvas.toDataURL('image/png'));
  }

  function ensureFont() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.race([document.fonts.load('30px "Bungee"'), new Promise(function (r) { setTimeout(r, 1200); })]).catch(function () {});
  }

  function exportOverlay() {
    ensureFont().then(function () {
      var c = document.createElement('canvas'); c.width = FW; c.height = FH;
      drawOverlay(c.getContext('2d'));
      download(c, 'safe-zone-overlay-' + state.placement + '-1080x1920.png');
      bump();
      toast('Overlay saved. Put it on the top track in CapCut or Canva.', 'good');
    });
  }

  function exportShot() {
    ensureFont().then(function () {
      var c = document.createElement('canvas'); c.width = FW; c.height = FH;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#170B26'; ctx.fillRect(0, 0, FW, FH);
      try { drawMediaTo(ctx, FW, FH); } catch (err) { /* keep going */ }
      var done = function () {
        state.boxes.forEach(function (b, i) {
          var r = L.checkBox(b, state.placement, FW, FH, state.custom);
          var col = r.status === 'covered' ? '#FF3D81' : '#00C9A7';
          ctx.lineWidth = 8; ctx.strokeStyle = col; ctx.setLineDash([]); ctx.strokeRect(b.x, b.y, b.w, b.h);
          ctx.font = '26px "Bungee", Impact, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
          var t = boxName(b, i).toUpperCase() + (r.status === 'covered' ? ' · COVERED' : ' · SAFE');
          var w = ctx.measureText(t).width + 24, ty = b.y > 60 ? b.y - 48 : b.y + b.h + 6;
          ctx.fillStyle = col; ctx.fillRect(b.x, ty, w, 42); ctx.fillStyle = '#170B26'; ctx.fillText(t, b.x + 12, ty + 22);
        });
        var s = L.visibleScore(state.boxes, state.placement, FW, FH, state.custom);
        if (s !== null) {
          ctx.font = '40px "Bungee", Impact, sans-serif'; ctx.textAlign = 'right';
          var label = 'VISIBLE: ' + s + '%';
          var w2 = ctx.measureText(label).width + 40;
          ctx.fillStyle = '#FFC93C'; roundRect(ctx, FW - 30 - w2, FH - 100, w2, 70, 18); ctx.fill();
          ctx.lineWidth = 5; ctx.strokeStyle = '#170B26'; ctx.stroke();
          ctx.fillStyle = '#170B26'; ctx.textBaseline = 'middle'; ctx.fillText(label, FW - 50, FH - 64);
        }
        download(c, 'safe-zone-preview-' + state.placement + '.png');
        bump();
        toast('Preview saved. Send it to your editor or client.', 'good');
      };
      if (state.mode === 'danger') { drawOverlay(ctx); done(); }
      else if (state.mode === 'mock') {
        var img = new Image();
        var url = URL.createObjectURL(new Blob([mockSVG(state.placement)], { type: 'image/svg+xml' }));
        img.onload = function () { ctx.drawImage(img, 0, 0, FW, FH); URL.revokeObjectURL(url); done(); };
        img.onerror = function () { URL.revokeObjectURL(url); done(); };
        img.src = url;
      } else done();
    });
  }

  /* ---------- self-test ---------- */
  function runSelfTest() {
    if (!/[?&]selftest=1(&|$)/.test(location.search)) return;
    var box = $('selftest');
    var res;
    try { res = L.selfTest(); } catch (e) { res = { pass: false, total: 0, passed: 0, failures: ['Logic missing: ' + e.message] }; }
    var head = res.pass ? 'SELFTEST PASS ' + res.passed + '/' + res.total : 'SELFTEST FAIL ' + res.passed + '/' + res.total;
    box.hidden = false;
    box.className = 'selftest' + (res.pass ? '' : ' fail');
    box.innerHTML = head + (res.failures.length ? '<ul>' + res.failures.map(function (f) { return '<li>' + f.replace(/</g, '&lt;') + '</li>'; }).join('') + '</ul>' : '');
    if (res.pass) console.log(head); else console.error(head, res.failures);
  }

  /* ---------- wire up ---------- */
  function bind() {
    document.querySelectorAll('#placement-tabs .tab').forEach(function (b) {
      b.addEventListener('click', function () { if (state.placement !== b.dataset.placement) setPlacement(b.dataset.placement); });
    });
    document.querySelectorAll('#mode-switch .seg').forEach(function (b) {
      b.addEventListener('click', function () { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); });
    });
    el.fitToggle.querySelectorAll('.seg').forEach(function (b) {
      b.addEventListener('click', function () { setFit(b.dataset.fit); });
    });
    el.customPanel.querySelectorAll('input[type="range"]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        state.custom[inp.dataset.side] = inp.value / 100;
        inp.nextElementSibling.textContent = inp.value + '%';
        renderBands(false); refresh();
      });
    });
    el.file.addEventListener('change', function () { loadFile(el.file.files[0]); el.file.value = ''; });

    var dragDepth = 0;
    function over(on) { el.dropzone.classList.toggle('is-over', on); el.screen.classList.toggle('is-over', on); }
    document.addEventListener('dragenter', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { dragDepth++; over(true); } });
    document.addEventListener('dragleave', function () { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) over(false); });
    document.addEventListener('dragover', function (e) { e.preventDefault(); });
    document.addEventListener('drop', function (e) {
      e.preventDefault(); dragDepth = 0; over(false);
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) loadFile(f);
    });

    el.playBtn.addEventListener('click', function () { var v = state.media && state.media.el; if (v) setPlaying(v.paused); });
    el.scrubber.addEventListener('input', function () {
      var v = state.media && state.media.el; if (!v) return;
      scrubbing = true; setPlaying(false);
      v.currentTime = parseFloat(el.scrubber.value) || 0;
      el.timeLabel.textContent = fmtTime(v.currentTime);
    });
    el.scrubber.addEventListener('change', function () { scrubbing = false; });

    el.markBtn.addEventListener('click', function () {
      state.marking = !state.marking;
      el.markBtn.setAttribute('aria-pressed', state.marking ? 'true' : 'false');
      el.markBtn.textContent = state.marking ? 'Done marking' : 'Mark text / logo';
      el.screen.classList.toggle('marking', state.marking);
      toast(state.marking ? 'Drag a box over each caption, face or logo.' : 'Marking off. Drag boxes to move them.');
    });
    el.autoBtn.addEventListener('click', autoDetect);
    el.clearBtn.addEventListener('click', function () {
      if (!state.boxes.length) { toast('No boxes yet. Tap Mark text / logo first.'); return; }
      state.boxes = []; refresh(); toast('Boxes cleared. Fresh start.');
    });
    el.boxLayer.addEventListener('click', function (e) {
      var d = e.target.closest('.mbox-del');
      if (!d) return;
      e.stopPropagation();
      state.boxes = state.boxes.filter(function (b) { return b.id !== +d.dataset.del; });
      refresh();
    });
    el.screen.addEventListener('pointerdown', onDown);
    el.screen.addEventListener('pointermove', onMove);
    el.screen.addEventListener('pointerup', onUp);
    el.screen.addEventListener('pointercancel', onUp);
    el.exportOverlay.addEventListener('click', exportOverlay);
    el.exportShot.addEventListener('click', exportShot);
  }

  function init() {
    runSelfTest();
    if (!L) return;
    el = {
      toast: $('toast'), note: $('placement-note'), customPanel: $('custom-panel'), screen: $('screen'),
      danger: $('danger-layer'), mock: $('mock-layer'), boxLayer: $('box-layer'), boxList: $('box-list'),
      ring: $('ring-fill'), score: $('score-num'), scoreMsg: $('score-msg'), stamp: $('stamp'),
      checks: $('checks-count'), cleared: $('cleared-count'), stats: $('stats'), warnings: $('warnings'),
      mediaWrap: $('media-wrap'), videoControls: $('video-controls'), fitToggle: $('fit-toggle'),
      file: $('file-input'), dropzone: $('dropzone'), phone: $('phone'), demoBadge: $('demo-badge'),
      playBtn: $('play-btn'), scrubber: $('scrubber'), timeLabel: $('time-label'),
      markBtn: $('mark-btn'), autoBtn: $('auto-btn'), clearBtn: $('clear-btn'),
      exportOverlay: $('export-overlay-btn'), exportShot: $('export-shot-btn'), work: $('work-canvas')
    };
    bind();
    setPlacement('meta-reels', true);
    loadDemo();
    if (FX.init) FX.init();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
