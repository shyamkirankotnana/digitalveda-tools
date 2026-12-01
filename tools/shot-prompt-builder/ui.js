/* SHOT BUILDER ui.js
 * Wires DOM to window.Logic. (c) 2026 Digital Veda. MIT. */

(function () {
  "use strict";

  var L = window.Logic;
  if (!L) return;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- State ---------- */
  var state = {
    mode: "video",
    subject: "a chai seller pours tea into a kulhad",
    shot: "S02",
    move: "M02",
    looks: ["L01", "F01"],
    location: "a busy Mumbai street stall at dawn",
    style: "cinematic, realistic, 35mm film",
    sound: "street ambience, kettle hiss, no music",
    duration: 8
  };
  window.ShotState = state;

  function save() { try { localStorage.setItem("shot-builder:state", JSON.stringify(state)); } catch (e) {} }
  function restore() {
    try {
      var s = localStorage.getItem("shot-builder:state");
      if (s) Object.assign(state, JSON.parse(s));
    } catch (e) {}
  }

  /* URL state takes precedence — but only if it actually carries state keys */
  function applyUrlState() {
    var qs = window.location.search;
    if (!qs || qs.length < 2) return;
    // Only treat as prompt state if the URL has one of our keys
    if (!/(?:^|[?&])(m|sub|s|mv|lk|loc|st|snd|d)=/.test(qs)) return;
    var s = L.decodeState(qs);
    if (s) Object.assign(state, s);
  }

  /* ---------- Toast ---------- */
  var toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove("show"); }, 1800);
  }

  /* ---------- Build card markup ---------- */

  function renderDeck(containerId, deck, kind) {
    var el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = "";
    deck.forEach(function (c) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "card";
      btn.setAttribute("data-code", c.code);
      btn.setAttribute("data-kind", kind);
      btn.setAttribute("data-testid", "card-" + c.code);
      btn.setAttribute("aria-label", c.name + " — " + c.expand);
      btn.innerHTML =
        '<span class="code">' + c.code + '</span>' +
        '<div class="name">' + c.name + '</div>' +
        '<div class="expand-txt">' + c.expand + '</div>' +
        (L.RISKY_CARDS[c.code] ? '<span class="risky-badge">RISKY</span>' : "");
      btn.addEventListener("click", function () { toggleCard(c.code, kind, btn); });
      el.appendChild(btn);
    });
  }

  function toggleCard(code, kind, btnEl) {
    if (btnEl) squash(btnEl);
    if (kind === "move") {
      if (state.mode === "image") { toast("Stills don't use camera moves"); return; }
      state.move = (state.move === code) ? null : code;
    } else if (kind === "shot") {
      state.shot = (state.shot === code) ? null : code;
    } else if (kind === "look") {
      var idx = state.looks.indexOf(code);
      if (idx !== -1) {
        state.looks.splice(idx, 1);
      } else {
        if (state.looks.length >= 2) {
          toast("Max 2 look cards — swapped the oldest");
          state.looks.shift();
        }
        state.looks.push(code);
      }
    }
    syncUI();
  }

  /* ---------- Sync UI from state ---------- */

  function syncUI() {
    // mode toggle buttons
    $$(".mode-toggle button").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-mode") === state.mode);
    });

    // text inputs
    $("#inp-subject").value = state.subject || "";
    $("#inp-location").value = state.location || "";
    $("#inp-style").value = state.style || "";
    var sndRow = $("#sound-row");
    var durRow = $("#duration-row");
    if (state.mode === "image") {
      sndRow.style.display = "none";
      durRow.style.display = "none";
      state.move = null;
    } else {
      sndRow.style.display = "";
      durRow.style.display = "";
      $("#inp-sound").value = state.sound || "";
      $("#inp-duration").value = String(state.duration || 8);
    }

    // move deck visibility
    var moveDeck = $("#deck-move-wrap");
    if (moveDeck) moveDeck.style.display = state.mode === "image" ? "none" : "";

    // active cards
    $$(".card").forEach(function (c) {
      var code = c.getAttribute("data-code");
      var kind = c.getAttribute("data-kind");
      var active = false;
      if (kind === "move") active = state.move === code;
      else if (kind === "shot") active = state.shot === code;
      else if (kind === "look") active = state.looks.indexOf(code) !== -1;
      c.classList.toggle("active", active);
      c.classList.toggle("move", kind === "move");
      c.classList.toggle("shot", kind === "shot");
      c.classList.toggle("look", kind === "look");
    });

    renderPrompt();
    renderSlots();
    save();
  }

  /* ---------- Slots (filmstrip) ---------- */
  function renderSlots() {
    var slots = [
      { id: "slot-subject", filled: !!(state.subject && state.subject.length > 3), val: state.subject ? truncate(state.subject, 28) : "empty" },
      { id: "slot-shot", filled: !!state.shot, val: state.shot ? state.shot + " · " + labelOf(L.SHOTS, state.shot) : "empty" },
      { id: "slot-move", filled: state.mode === "image" ? true : !!state.move, val: state.mode === "image" ? "n/a (still)" : (state.move ? state.move + " · " + labelOf(L.MOVES, state.move) : "empty") },
      { id: "slot-look1", filled: !!state.looks[0], val: state.looks[0] ? state.looks[0] + " · " + labelOfAny(state.looks[0]) : "empty" },
      { id: "slot-look2", filled: !!state.looks[1], val: state.looks[1] ? state.looks[1] + " · " + labelOfAny(state.looks[1]) : "empty" }
    ];
    slots.forEach(function (s) {
      var el = document.getElementById(s.id);
      if (!el) return;
      el.classList.toggle("filled", s.filled);
      var v = el.querySelector(".slot-val");
      if (v) v.textContent = s.val;
    });
  }
  function truncate(s, n) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function labelOf(deck, code) { var c = L.findCard(deck, code); return c ? c.name : ""; }
  function labelOfAny(code) {
    var p = code.charAt(0);
    var deck = p === "L" ? L.LIGHTS : p === "C" ? L.COLOURS : p === "F" ? L.FOCUS : null;
    return deck ? labelOf(deck, code) : "";
  }

  /* ---------- Render prompt ---------- */
  function renderPrompt() {
    var res = L.buildPrompt(state);
    $("#prompt-text").textContent = res.text || "Pick cards and fill in your scene above to see your prompt build itself here.";
    $("#recipe-line").textContent = res.recipe || "—";
    // power
    $("#power-fill").style.width = res.power + "%";
    $("#power-pct").textContent = res.power + "%";
    // warnings
    var warnEl = $("#warn-list");
    warnEl.innerHTML = "";
    res.warnings.forEach(function (w) {
      var li = document.createElement("li");
      li.className = "warn";
      li.innerHTML = "<strong>Heads up:</strong> " + w;
      warnEl.appendChild(li);
    });
    // risk suggestions
    var risks = L.riskSuggestions(state.subject);
    risks.forEach(function (r) {
      var li = document.createElement("li");
      li.className = "warn risk";
      li.innerHTML = '<strong>RISKY word "' + r.word + '":</strong> AI video often gets this wrong. Try: <em>' + r.alt + '</em>';
      warnEl.appendChild(li);
    });
    if (window.ShotSet) window.ShotSet.update(state);
  }

  /* ---------- Micro-anim: button squash ---------- */
  function squash(el) {
    if (window.anime) {
      window.anime.remove(el);
      window.anime({ targets: el, scale: [1, 0.94, 1], duration: 260, easing: "easeOutBack" });
    } else {
      el.classList.add("pressed");
      setTimeout(function () { el.classList.remove("pressed"); }, 140);
    }
  }

  /* ---------- Copy helpers ---------- */
  function copyText(txt) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(txt).catch(function () { return fallbackCopy(txt); });
    }
    return fallbackCopy(txt);
  }
  function fallbackCopy(txt) {
    var ta = document.createElement("textarea");
    ta.value = txt; ta.style.position = "fixed"; ta.style.left = "-9999px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return Promise.resolve();
  }

  /* ---------- Favourites ---------- */
  function getFavs() {
    try { return JSON.parse(localStorage.getItem("shot-builder:favs") || "[]"); } catch (e) { return []; }
  }
  function setFavs(arr) { try { localStorage.setItem("shot-builder:favs", JSON.stringify(arr)); } catch (e) {} }
  function renderFavs() {
    var favs = getFavs();
    var ul = $("#favs-list");
    ul.innerHTML = "";
    if (favs.length === 0) { ul.innerHTML = '<li style="font-size:13px;opacity:0.7;">No favourites yet. Hit "Save to favourites" to pin a combo.</li>'; return; }
    favs.forEach(function (f, i) {
      var li = document.createElement("li");
      li.className = "fav-chip";
      li.setAttribute("data-testid", "fav-" + i);
      li.innerHTML = '<span>' + (f.recipe || "—") + '</span><span class="x" title="Remove">✕</span>';
      li.addEventListener("click", function (e) {
        if (e.target.classList.contains("x")) {
          favs.splice(i, 1); setFavs(favs); renderFavs();
        } else {
          Object.assign(state, f.state);
          syncUI();
          toast("Loaded: " + (f.recipe || "combo"));
        }
      });
      ul.appendChild(li);
    });
  }

  /* ---------- Starters ---------- */
  function renderStarters() {
    var el = $("#starter-row");
    el.innerHTML = "";
    L.STARTERS.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "starter-btn";
      b.setAttribute("data-testid", "starter-" + s.id);
      b.textContent = s.label;
      b.addEventListener("click", function () {
        state.mode = s.mode;
        state.subject = s.subject;
        state.shot = s.shot;
        state.move = s.move;
        state.looks = s.looks.slice();
        state.location = s.location;
        state.style = s.style;
        state.sound = s.sound || "";
        state.duration = s.duration;
        squash(b);
        syncUI();
        burstConfetti(b);
        toast("Loaded: " + s.label);
      });
      el.appendChild(b);
    });
  }

  /* ---------- Confetti burst ---------- */
  function burstConfetti(anchor) {
    if (!anchor) return;
    var rect = anchor.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var colors = ["#FF3D81", "#FF7A1A", "#FFC93C", "#00C9A7", "#3FA9F5"];
    var pieces = [];
    for (var i = 0; i < 18; i++) {
      var p = document.createElement("div");
      p.className = "confetti-piece";
      p.style.background = colors[i % colors.length];
      p.style.left = cx + "px";
      p.style.top = cy + "px";
      p.style.transform = "rotate(" + (Math.random() * 360) + "deg)";
      document.body.appendChild(p);
      pieces.push(p);
    }
    if (window.anime) {
      window.anime({
        targets: pieces,
        translateX: function () { return (Math.random() - 0.5) * 300; },
        translateY: function () { return -Math.random() * 220 - 20; },
        rotate: function () { return Math.random() * 540; },
        opacity: [1, 0],
        duration: 900,
        easing: "easeOutQuad",
        complete: function () { pieces.forEach(function (p) { p.remove(); }); }
      });
    } else {
      setTimeout(function () { pieces.forEach(function (p) { p.remove(); }); }, 600);
    }
  }

  /* ---------- Shuffle (slot-machine) ---------- */
  function doShuffle() {
    var pool = {
      shot: L.SHOTS.map(function (c) { return c.code; }),
      move: L.MOVES.map(function (c) { return c.code; }),
      look: L.LIGHTS.concat(L.COLOURS).concat(L.FOCUS).map(function (c) { return c.code; })
    };
    var reelS = $("#reel-shot"), reelM = $("#reel-move"), reelL = $("#reel-look");
    var picked = L.shuffle(state.mode);

    // Animated reel using anime.js if present
    function spin(reelEl, codes, finalCode, delay) {
      if (!window.anime) { if (reelEl) reelEl.textContent = finalCode; return; }
      var ticks = 14;
      var i = 0;
      var timer = setInterval(function () {
        if (reelEl) reelEl.textContent = codes[Math.floor(Math.random() * codes.length)];
        i++;
        if (i >= ticks) { clearInterval(timer); if (reelEl) reelEl.textContent = finalCode; }
      }, 55);
    }

    spin(reelS, pool.shot, picked.shot, 0);
    spin(reelM, pool.move, picked.move || "—", 0);
    spin(reelL, pool.look, picked.looks[0], 0);

    setTimeout(function () {
      state.shot = picked.shot;
      state.move = picked.move;
      state.looks = picked.looks;
      syncUI();
      burstConfetti($("#btn-shuffle"));
    }, 900);
  }

  /* ---------- Share link ---------- */
  function shareLink() {
    var qs = L.encodeState(L.normalize(state));
    var base = window.location.href.split("?")[0].split("#")[0];
    var url = base + "?" + qs;
    copyText(url).then(function () { toast("Share link copied"); });
    try { history.replaceState({}, "", "?" + qs); } catch (e) {}
  }

  /* ---------- Hook up DOM ---------- */
  function wire() {
    // mode toggle
    $$(".mode-toggle button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.mode = b.getAttribute("data-mode");
        if (state.mode === "image") state.move = null;
        syncUI();
      });
    });

    // text inputs
    $("#inp-subject").addEventListener("input", function (e) { state.subject = e.target.value; renderPrompt(); renderSlots(); save(); });
    $("#inp-location").addEventListener("input", function (e) { state.location = e.target.value; renderPrompt(); renderSlots(); save(); });
    $("#inp-style").addEventListener("input", function (e) { state.style = e.target.value; renderPrompt(); save(); });
    $("#inp-sound").addEventListener("input", function (e) { state.sound = e.target.value; renderPrompt(); save(); });
    $("#inp-duration").addEventListener("change", function (e) { state.duration = parseInt(e.target.value, 10) || 8; renderPrompt(); save(); });

    // buttons
    $("#btn-copy-prompt").addEventListener("click", function (ev) {
      var txt = $("#prompt-text").textContent;
      copyText(txt).then(function () { toast("Prompt copied"); squash(ev.currentTarget); burstConfetti(ev.currentTarget); });
    });
    $("#btn-copy-recipe").addEventListener("click", function (ev) {
      copyText($("#recipe-line").textContent).then(function () { toast("Recipe copied"); squash(ev.currentTarget); });
    });
    $("#btn-fav").addEventListener("click", function (ev) {
      var favs = getFavs();
      var res = L.buildPrompt(state);
      favs.unshift({ recipe: res.recipe, state: JSON.parse(JSON.stringify(state)), text: res.text, ts: Date.now() });
      favs = favs.slice(0, 24);
      setFavs(favs);
      renderFavs();
      squash(ev.currentTarget);
      toast("Saved to favourites");
    });
    $("#btn-share").addEventListener("click", function (ev) { shareLink(); squash(ev.currentTarget); });
    $("#btn-shuffle").addEventListener("click", function (ev) { squash(ev.currentTarget); doShuffle(); });
  }

  /* ---------- Selftest runner ---------- */
  function runSelfTest() {
    var box = $("#selftest");
    if (!box) return;
    var res = L.runSelfTests();
    var passed = res.passed, total = res.total;
    box.className = "selftest-box " + (passed === total ? "pass" : "fail");
    var html = '<h3>SELFTEST ' + (passed === total ? "PASS" : "FAIL") + ' ' + passed + '/' + total + '</h3><ul>';
    res.results.forEach(function (r) {
      html += '<li class="' + (r.pass ? "pass" : "fail") + '">' + r.name + (r.pass ? "" : " — " + (r.detail || "")) + "</li>";
    });
    html += "</ul>";
    box.innerHTML = html;
    try { console.log("SELFTEST " + (passed === total ? "PASS" : "FAIL") + " " + passed + "/" + total, res); } catch (e) {}
  }

  /* ---------- Init ---------- */
  function init() {
    restore();
    applyUrlState();

    // Render static deck markup
    renderDeck("deck-move", L.MOVES, "move");
    renderDeck("deck-shot", L.SHOTS, "shot");
    renderDeck("deck-light", L.LIGHTS, "look");
    renderDeck("deck-colour", L.COLOURS, "look");
    renderDeck("deck-focus", L.FOCUS, "look");

    renderStarters();
    renderFavs();
    wire();
    syncUI();

    // Selftest from query string
    var qs = window.location.search;
    if (qs && /(?:^|[?&])selftest=1(?:&|$)/.test(qs)) {
      runSelfTest();
      var el = document.getElementById("selftest");
      if (el) el.scrollIntoView({ behavior: "auto", block: "start" });
    }

    // Scroll reveal via GSAP if present
    if (window.gsap && window.ScrollTrigger) {
      try {
        window.gsap.registerPlugin(window.ScrollTrigger);
        $$(".reveal").forEach(function (el) {
          window.gsap.from(el, {
            opacity: 0, y: 30, duration: 0.6, ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 85%" }
          });
        });
        // Parallax hero
        window.gsap.to(".sun", { y: 40, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
        window.gsap.to(".cloud.c1", { x: 80, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
        window.gsap.to(".cloud.c3", { x: -80, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      } catch (e) {}
    }
    // Lenis smooth scroll
    if (window.Lenis && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      try {
        var lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
        if (window.gsap) {
          window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
          window.gsap.ticker.lagSmoothing(0);
        } else {
          function raf(time) { lenis.raf(time); requestAnimationFrame(raf); } requestAnimationFrame(raf);
        }
      } catch (e) {}
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
