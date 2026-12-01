/* set3d.js: the camera monitor for Shot Builder.
 * A tiny three.js film set (a chai stall, an actor, a street) shot the way your cards say:
 * shot size and angle place the camera, the camera move plays as a loop, light cards set the
 * lighting, colour cards grade the picture, lens cards change the focal length.
 * Clapperboard snaps when you copy the prompt. Flat storyboard frame without WebGL.
 * Classic script. Exposes window.ShotSet. MIT, Digital Veda. */
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var noGL = /[?&]nowebgl=1/.test(window.location.search);
  var LOOP = 5200;

  var host, label, mode = null, s = null, want = null, t0 = performance.now(), visible = true, raf = null;

  function webglOK() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); }
    catch (e) { return false; }
  }
  var ease = function (x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };

  /* ---------- the set ---------- */
  function build() {
    var T = window.THREE;
    var renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    host.insertBefore(renderer.domElement, host.firstChild);
    var scene = new T.Scene();
    scene.fog = new T.Fog(0x2b0f4c, 18, 46);
    var camera = new T.PerspectiveCamera(35, 16 / 9, 0.05, 200);
    var M = function (c) { return new T.MeshLambertMaterial({ color: c }); };
    var add = function (geo, mat, x, y, z, parent) { var m = new T.Mesh(geo, mat); m.position.set(x, y, z); (parent || scene).add(m); return m; };

    // street and pavement
    add(new T.PlaneGeometry(80, 60), M(0xe9d7b5), 0, 0, 0).rotation.x = -Math.PI / 2;
    add(new T.PlaneGeometry(80, 4), M(0x00a88c), 0, 0.01, 5).rotation.x = -Math.PI / 2;
    // buildings behind
    var cols = [0x5b2a86, 0xff7a1a, 0x3fa9f5, 0xff3d81, 0x00c9a7, 0xffc93c];
    var windows = [];
    for (var b = 0; b < 9; b++) {
      var w = 2.6 + (b % 3) * 0.8, h = 4 + ((b * 7) % 5) * 1.3;
      var bx = -12 + b * 3.1;
      add(new T.BoxGeometry(w, h, 2), M(cols[b % cols.length]), bx, h / 2, -6 - (b % 2) * 1.5);
      for (var r = 0; r < 3; r++) {
        var win = add(new T.PlaneGeometry(0.5, 0.6), new T.MeshBasicMaterial({ color: 0xfff3dc }), bx - 0.5 + (r % 2) * 1.0, 1.6 + r * 1.2, -4.99 - (b % 2) * 1.5);
        windows.push(win);
      }
    }
    // chai stall: counter, awning, kettle, kulhad
    var stall = new T.Group(); stall.position.set(0.9, 0, -0.9); scene.add(stall);
    add(new T.BoxGeometry(1.8, 0.95, 0.7), M(0xff7a1a), 0, 0.475, 0, stall);
    add(new T.BoxGeometry(1.86, 0.06, 0.76), M(0x170b26), 0, 0.98, 0, stall);
    for (var a = 0; a < 6; a++) add(new T.BoxGeometry(0.33, 0.05, 1.0), M(a % 2 ? 0xfff3dc : 0xff3d81), -0.83 + a * 0.33, 2.15, 0.15, stall).rotation.x = 0.35;
    add(new T.CylinderGeometry(0.03, 0.03, 2.2, 8), M(0x170b26), -0.88, 1.1, 0.5, stall);
    add(new T.CylinderGeometry(0.03, 0.03, 2.2, 8), M(0x170b26), 0.88, 1.1, 0.5, stall);
    var kettle = add(new T.CylinderGeometry(0.12, 0.15, 0.22, 16), M(0xc0c4cc), -0.45, 1.12, 0.1, stall);
    var cup = add(new T.CylinderGeometry(0.045, 0.035, 0.08, 14), M(0xb8542a), -0.15, 1.05, 0.18, stall);
    // actor
    var actor = new T.Group(); actor.position.set(-0.2, 0, -0.2); scene.add(actor);
    add(new T.CapsuleGeometry(0.22, 0.75, 6, 14), M(0x3fa9f5), 0, 0.95, 0, actor);
    add(new T.CylinderGeometry(0.09, 0.09, 0.55, 10), M(0x170b26), -0.1, 0.27, 0, actor);
    add(new T.CylinderGeometry(0.09, 0.09, 0.55, 10), M(0x170b26), 0.1, 0.27, 0, actor);
    var head = add(new T.SphereGeometry(0.17, 24, 18), M(0xc98b5e), 0, 1.62, 0, actor);
    add(new T.SphereGeometry(0.18, 24, 12, 0, Math.PI * 2, 0, 1.2), M(0x170b26), 0, 1.66, -0.01, actor);
    add(new T.SphereGeometry(0.022, 10, 8), M(0x170b26), -0.06, 1.64, 0.155, actor);
    add(new T.SphereGeometry(0.022, 10, 8), M(0x170b26), 0.06, 1.64, 0.155, actor);
    var armL = add(new T.CapsuleGeometry(0.06, 0.42, 4, 8), M(0x3fa9f5), -0.3, 1.08, 0.02, actor);
    var armR = add(new T.CapsuleGeometry(0.06, 0.42, 4, 8), M(0x3fa9f5), 0.3, 1.12, 0.1, actor);
    armR.rotation.x = -0.9;
    // over-the-shoulder stand-in and foreground plant
    var ots = new T.Group(); scene.add(ots);
    add(new T.CapsuleGeometry(0.24, 0.7, 6, 12), M(0xff3d81), 0, 0.95, 0, ots);
    add(new T.SphereGeometry(0.17, 20, 14), M(0x170b26), 0, 1.6, 0, ots);
    var plant = new T.Group(); scene.add(plant);
    for (var l = 0; l < 7; l++) {
      var leaf = add(new T.SphereGeometry(0.16, 10, 8), M(0x00a88c), 0, 0, 0, plant);
      leaf.scale.set(0.5, 1.6, 0.25); leaf.rotation.z = -1 + l * 0.33; leaf.position.set(Math.sin(l) * 0.08, 0.2, 0);
    }
    // lights
    var hemi = new T.HemisphereLight(0xfff3dc, 0x5b2a86, 0.8); scene.add(hemi);
    var key = new T.DirectionalLight(0xffffff, 0.8); key.position.set(4, 6, 5); scene.add(key);
    var rim = new T.DirectionalLight(0xffc93c, 0); rim.position.set(-2, 3, -6); scene.add(rim);
    var lamp = new T.PointLight(0xffb040, 0, 4); lamp.position.set(0.5, 1.2, -0.3); scene.add(lamp);
    var neonA = new T.PointLight(0xff3d81, 0, 9); neonA.position.set(-3, 3, -3); scene.add(neonA);
    var neonB = new T.PointLight(0x3fa9f5, 0, 9); neonB.position.set(3, 3, -3); scene.add(neonB);

    s = { T: T, renderer: renderer, scene: scene, camera: camera, actor: actor, head: head, armR: armR, ots: ots, plant: plant, cup: cup, kettle: kettle,
          windows: windows, hemi: hemi, key: key, rim: rim, lamp: lamp, neonA: neonA, neonB: neonB,
          tgt: new T.Vector3(), pos: new T.Vector3(), look: new T.Vector3() };
    resize();
  }

  /* ---------- cards -> camera, light, grade ---------- */
  var SHOT = { S01: [1.64, 0.42], S02: [1.6, 0.85], S03: [1.25, 1.9], S04: [0.9, 3.9], S05: [1.0, 8.5], S06: [1.3, 2.6], S07: [1.2, 2.8], S08: [1.0, 3.2], S09: [1.45, 1.9], S10: [1.5, 2.4] };
  var LIGHT = {
    L01: { sky: 0xff9a4a, hemi: [0xffd9a0, 0x7a3b22, 0.7], key: [0xffb060, 1.0, [6, 2.2, 3]], rim: 0.5 },
    L02: { sky: 0x2a3f8f, hemi: [0x8fb4ff, 0x1b1446, 0.75], key: [0x9db8ff, 0.35, [3, 6, 4]], rim: 0.2, windows: true },
    L03: { sky: 0xbfe3ff, hemi: [0xffffff, 0xb9a9d6, 1.0], key: [0xffffff, 0.45, [2, 8, 4]], rim: 0 },
    L04: { sky: 0x120818, hemi: [0x3a2850, 0x05020a, 0.25], key: [0xfff3dc, 1.1, [-4, 3, 2]], rim: 0, fog: 0x120818 },
    L05: { sky: 0xfff8ea, hemi: [0xffffff, 0xfff3dc, 1.25], key: [0xffffff, 0.5, [2, 8, 5]], rim: 0 },
    L06: { sky: 0xffc27a, hemi: [0xffe2b8, 0x3d1f3a, 0.45], key: [0xffffff, 0.2, [2, 4, 5]], rim: 1.6 },
    L07: { sky: 0xffb766, hemi: [0xffe0a0, 0x6a3a28, 0.75], key: [0xffd27a, 1.1, [-5, 6, 1]], rim: 0.6, fog: 0xffc58a },
    L08: { sky: 0x14072a, hemi: [0x3b2a6b, 0x0a0418, 0.35], key: [0x8fb4ff, 0.15, [3, 6, 4]], rim: 0, neon: true, windows: true, fog: 0x14072a },
    L09: { sky: 0x0c0612, hemi: [0x2a1d3a, 0x000000, 0.15], key: [0xfff3dc, 1.6, [0, 8, 1]], rim: 0, fog: 0x0c0612 },
    L10: { sky: 0x1a0c08, hemi: [0x40261a, 0x080302, 0.2], key: [0xffb050, 0.1, [2, 3, 3]], rim: 0, lamp: true, fog: 0x1a0c08 },
  };
  var GRADE = { C01: "sepia(.25) saturate(1.2)", C02: "hue-rotate(-14deg) saturate(.9) brightness(1.03)", C03: "contrast(1.12) saturate(1.35)", C04: "saturate(.5)", C05: "saturate(1.55)",
                C06: "grayscale(1) contrast(1.12)", C07: "saturate(.7) brightness(1.1)", C08: "sepia(.45) contrast(.95) brightness(.97)" };

  function applyLight(codes) {
    var code = (codes || []).filter(function (c) { return LIGHT[c]; })[0] || "L03";
    var p = LIGHT[code];
    s.scene.background = new s.T.Color(p.sky);
    s.scene.fog.color = new s.T.Color(p.fog || p.sky);
    s.hemi.color.setHex(p.hemi[0]); s.hemi.groundColor.setHex(p.hemi[1]); s.hemi.intensity = p.hemi[2];
    s.key.color.setHex(p.key[0]); s.key.intensity = p.key[1]; s.key.position.set(p.key[2][0], p.key[2][1], p.key[2][2]);
    s.rim.intensity = p.rim;
    s.neonA.intensity = s.neonB.intensity = p.neon ? 2.2 : 0;
    s.lamp.intensity = p.lamp ? 2.6 : 0;
    s.windows.forEach(function (w) { w.material.color.setHex(p.windows ? 0xffd27a : 0xfff3dc); });
    var grade = (codes || []).filter(function (c) { return GRADE[c]; })[0];
    s.renderer.domElement.style.filter = grade ? GRADE[grade] : "";
  }

  function frame(now) {
    var st = want || {};
    var shot = SHOT[st.shot] || SHOT.S03;
    var looks = st.looks || [];
    var lens = looks.indexOf("F04") >= 0 ? 68 : looks.indexOf("F05") >= 0 ? 16 : 35;
    var macro = looks.indexOf("F03") >= 0;
    var move = st.mode === "image" ? "M01" : st.move || "M01";
    var t = reduced ? 0.5 : ((now - t0) % LOOP) / LOOP;
    var e = ease(Math.min(1, t / 0.85));
    var dist = (macro ? 0.32 : shot[1]) * (Math.tan(35 * Math.PI / 360) / Math.tan(lens * Math.PI / 360));
    var ty = macro ? 1.05 : shot[0];
    var az = -0.45, h = 0, walk = 0, lookShift = 0, lookDrop = 0, shake = 0;
    var actor = s.actor, cam = s.camera;
    actor.position.set(-0.2, 0, -0.2);
    actor.visible = true; s.ots.visible = st.shot === "S09"; s.plant.visible = move === "M15";
    switch (move) {
      case "M02": dist *= 1.35 - 0.55 * e; break;
      case "M03": dist *= 0.8 + 0.8 * e; break;
      case "M04": walk = -1.2 + 2.4 * e; actor.position.x += walk; break;
      case "M05": az = -1.1 + 2.2 * e; break;
      case "M06": h = -0.6 + 3.0 * e; break;
      case "M07": h = 2.4 - 3.0 * e; break;
      case "M08": lookShift = -2.2 + 4.4 * e; break;
      case "M09": lookDrop = -1.2 + 1.8 * e; break;
      case "M10": lookDrop = 0.6 - 1.8 * e; break;
      case "M11": shake = 1; break;
      case "M12": actor.position.z += 1.6 * e; break;
      case "M13": if (st.shot !== "S08") { dist = 11; h = 7 - 2.5 * e; } az = -1.4 + 1.6 * e; break;
      case "M14": break;
      case "M15": break;
    }
    s.armR.rotation.x = -0.9 + Math.sin(now / 600) * 0.12;
    var target = s.tgt.set(actor.position.x, ty, actor.position.z);
    if (macro) target.set(s.cup.getWorldPosition(s.pos).x, 1.05, s.cup.getWorldPosition(s.pos).z);
    if (move === "M14") {
      actor.visible = false;
      cam.position.set(actor.position.x - 0.1, 1.6 + Math.sin(now / 180) * 0.015, actor.position.z + 0.15);
      s.look.set(0.6, 1.0, -1.2);
    } else {
      var y = target.y + h;
      if (st.shot === "S06") y = Math.max(0.12, target.y - dist * 0.55);
      if (st.shot === "S07") y = target.y + dist * 0.75;
      var horiz = dist;
      if (st.shot === "S08") { y = target.y + Math.max(dist, 3); horiz = 0.01; }
      cam.position.set(target.x + Math.sin(az) * horiz, y, target.z + Math.cos(az) * horiz);
      if (st.shot === "S09") {
        s.ots.position.set(target.x + Math.sin(az) * horiz * 0.55 + 0.28, 0, target.z + Math.cos(az) * horiz * 0.55);
        s.ots.lookAt(target.x, 0, target.z);
      }
      if (move === "M12") cam.position.z += 1.6 * e;
      if (move === "M04") cam.position.x = target.x + Math.sin(az) * horiz;
      s.look.set(target.x + lookShift, target.y + lookDrop, target.z);
      if (move === "M15") s.plant.position.set(cam.position.x + (target.x - cam.position.x) * 0.25 - 0.15, cam.position.y - 0.35, cam.position.z + (target.z - cam.position.z) * 0.25);
    }
    if (shake) { cam.position.x += Math.sin(now / 97) * 0.02; cam.position.y += Math.sin(now / 131) * 0.02; }
    cam.fov = lens; cam.updateProjectionMatrix();
    cam.lookAt(s.look);
    if (shake) cam.rotation.z += Math.sin(now / 173) * 0.01;
    s.renderer.render(s.scene, cam);
  }

  function loop(now) {
    raf = null;
    if (!s || !visible) return;
    frame(now);
    if (!reduced) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && s && visible) raf = requestAnimationFrame(loop); }

  function resize() {
    var w = host.clientWidth, h = host.clientHeight;
    if (!w || !h || !s) return;
    s.renderer.setSize(w, h, false);
    s.camera.aspect = w / h;
    s.camera.updateProjectionMatrix();
    kick();
  }

  /* ---------- flat storyboard frame ---------- */
  var SCALE = { S01: 4.2, S02: 2.6, S03: 1.5, S04: 0.85, S05: 0.4, S06: 1.2, S07: 1.1, S08: 0.9, S09: 1.4, S10: 1.2 };
  function drawFlat() {
    var st = want || {}, k = SCALE[st.shot] || 1.2;
    var svg = host.querySelector("svg.flat");
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "flat"); svg.setAttribute("viewBox", "0 0 320 180");
      host.insertBefore(svg, host.firstChild);
    }
    svg.innerHTML = '<rect width="320" height="180" fill="#2B0F4C"/><rect y="120" width="320" height="60" fill="#E9D7B5"/>' +
      '<g transform="translate(160 ' + (150 - 10 * k) + ') scale(' + k + ') translate(-160 -150)">' +
      '<rect x="182" y="96" width="70" height="38" fill="#FF7A1A" stroke="#170B26" stroke-width="2"/>' +
      '<rect x="146" y="88" width="28" height="52" rx="12" fill="#3FA9F5" stroke="#170B26" stroke-width="2"/>' +
      '<circle cx="160" cy="76" r="12" fill="#C98B5E" stroke="#170B26" stroke-width="2"/></g>';
  }

  function init() {
    if (mode) return true;
    host = document.getElementById("monitor-stage");
    label = document.getElementById("monitor-label");
    if (!host) return false;
    mode = window.THREE && webglOK() && !noGL ? "3d" : "flat";
    try { if (mode === "3d") build(); } catch (e) { mode = "flat"; s = null; }
    host.setAttribute("data-mode", mode);
    if ("ResizeObserver" in window) new ResizeObserver(function () { if (mode === "3d") resize(); }).observe(host);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }).observe(host);
    var copy = document.getElementById("btn-copy-prompt");
    if (copy) copy.addEventListener("click", clap);
    return true;
  }

  function clap() {
    var c = document.getElementById("monitor-clap");
    if (!c || reduced || !window.gsap) return;
    var arm = c.querySelector(".arm");
    window.gsap.killTweensOf([c, arm]);
    window.gsap.timeline()
      .set(c, { opacity: 1, y: 0, scale: 0.9 })
      .set(arm, { rotation: -28, transformOrigin: "6% 100%" })
      .to(c, { scale: 1, duration: 0.18, ease: "back.out(2)" })
      .to(arm, { rotation: 0, duration: 0.14, ease: "power4.in" })
      .to(c, { y: -6, duration: 0.08, yoyo: true, repeat: 1 })
      .to(c, { opacity: 0, duration: 0.35, delay: 0.5 });
  }

  function names(st) {
    var L = window.Logic, out = [];
    var nm = function (code) {
      if (!L || !L.findCard) return code;
      var deck = { M: L.MOVES, S: L.SHOTS, L: L.LIGHTS, C: L.COLOURS, F: L.FOCUS }[code.charAt(0)];
      var c = deck ? L.findCard(deck, code) : null;
      return c ? c.name : code;
    };
    if (st.shot) out.push(nm(st.shot));
    if (st.mode !== "image" && st.move) out.push(nm(st.move));
    (st.looks || []).forEach(function (c) { out.push(nm(c)); });
    return out.join(" · ") || "Pick cards to set up the shot";
  }

  window.ShotSet = {
    update: function (st) {
      if (!init()) return;
      want = { mode: st.mode, shot: st.shot, move: st.move, looks: (st.looks || []).slice() };
      if (label) label.textContent = names(want);
      if (mode === "3d") { applyLight(want.looks); t0 = performance.now(); kick(); }
      else drawFlat();
    },
  };
  function heroClap() {
    var arm = document.querySelector(".hero-clap .arm");
    if (!arm || reduced || !window.gsap) return;
    window.gsap.timeline({ delay: 0.6 })
      .set(arm, { rotation: -24, transformOrigin: "2% 100%" })
      .to(arm, { rotation: 0, duration: 0.16, ease: "power4.in" })
      .to(".hero-clap", { y: -6, duration: 0.08, yoyo: true, repeat: 1 });
  }
  function boot() { if (window.ShotState) window.ShotSet.update(window.ShotState); heroClap(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
