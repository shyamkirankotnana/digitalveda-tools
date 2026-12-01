/* SHOT BUILDER logic.js
 * Pure functions, no DOM. Exposed on window.Logic.
 * (c) 2026 Digital Veda. MIT. */
(function (root) {
  "use strict";

  /* ---------- Card decks ---------- */

  var MOVES = [
    { code: "M01", name: "Lock-off",        expand: "static locked-off shot" },
    { code: "M02", name: "Push-in",         expand: "slow push-in toward the subject" },
    { code: "M03", name: "Pull-back",       expand: "slow pull-back away from the subject" },
    { code: "M04", name: "Tracking",        expand: "tracking shot moving alongside the subject" },
    { code: "M05", name: "Orbit",           expand: "the camera orbits slowly around the subject" },
    { code: "M06", name: "Crane up",        expand: "crane up to reveal the scene" },
    { code: "M07", name: "Crane down",      expand: "crane down toward the subject" },
    { code: "M08", name: "Slow pan",        expand: "slow pan across the scene" },
    { code: "M09", name: "Tilt up",         expand: "slow tilt up" },
    { code: "M10", name: "Tilt down",       expand: "slow tilt down" },
    { code: "M11", name: "Handheld",        expand: "handheld follow with a subtle shake" },
    { code: "M12", name: "Steadicam back",  expand: "smooth steadicam walking backward ahead of the subject" },
    { code: "M13", name: "Drone sweep",     expand: "aerial drone sweep over the location" },
    { code: "M14", name: "POV",             expand: "first-person point of view" },
    { code: "M15", name: "Focus pull",      expand: "focus pull from foreground to subject" }
  ];

  var SHOTS = [
    { code: "S01", name: "ECU",             expand: "extreme close-up" },
    { code: "S02", name: "Close-up",        expand: "close-up on the face" },
    { code: "S03", name: "Medium",          expand: "medium shot from the waist up" },
    { code: "S04", name: "Full body",       expand: "full body" },
    { code: "S05", name: "Wide",            expand: "wide establishing shot" },
    { code: "S06", name: "Low angle",       expand: "low angle looking up" },
    { code: "S07", name: "High angle",      expand: "high angle looking down" },
    { code: "S08", name: "Top-down",        expand: "straight top-down overhead" },
    { code: "S09", name: "OTS",             expand: "over-the-shoulder" },
    { code: "S10", name: "Eye level",       expand: "eye level" }
  ];

  var LIGHTS = [
    { code: "L01", name: "Golden hour",     expand: "warm golden-hour sunlight with long soft shadows" },
    { code: "L02", name: "Blue hour",       expand: "cool blue-hour twilight" },
    { code: "L03", name: "Soft daylight",   expand: "soft diffused daylight" },
    { code: "L04", name: "Low-key",         expand: "low-key light with deep shadows" },
    { code: "L05", name: "High-key",        expand: "bright high-key light" },
    { code: "L06", name: "Backlight",       expand: "strong backlight with a glowing rim on the subject" },
    { code: "L07", name: "Sun rays",        expand: "visible sun rays through haze" },
    { code: "L08", name: "Neon night",      expand: "neon signs at night" },
    { code: "L09", name: "Spotlight",       expand: "single spotlight" },
    { code: "L10", name: "Diya glow",       expand: "candle or diya light" }
  ];

  var COLOURS = [
    { code: "C01", name: "Warm cosy",       expand: "warm and cosy" },
    { code: "C02", name: "Cool calm",       expand: "cool and calm" },
    { code: "C03", name: "Teal + orange",   expand: "teal and orange grade" },
    { code: "C04", name: "Muted",           expand: "muted, desaturated" },
    { code: "C05", name: "Saturated",       expand: "rich, saturated" },
    { code: "C06", name: "Black & white",   expand: "black and white" },
    { code: "C07", name: "Pastel",          expand: "soft pastel" },
    { code: "C08", name: "Vintage grain",   expand: "vintage film grain" }
  ];

  var FOCUS = [
    { code: "F01", name: "Shallow DoF",     expand: "shallow depth of field with soft bokeh" },
    { code: "F02", name: "Deep focus",      expand: "everything sharp front to back" },
    { code: "F03", name: "Macro",           expand: "macro detail" },
    { code: "F04", name: "Wide lens",       expand: "wide-angle lens" },
    { code: "F05", name: "Telephoto",       expand: "telephoto compression" }
  ];

  /* Cards flagged RISKY (AI video often gets wrong) */
  var RISKY_CARDS = { M05: true, M13: true, M12: true, M11: true };

  /* ---------- Risk words ---------- */

  var RISKY_WORDS = {
    "crowd": true, "crowds": true,
    "splash": true, "splashes": true, "splashing": true,
    "spark": true, "sparks": true, "sparking": true,
    "explosion": true, "explosions": true, "explode": true, "exploding": true, "explodes": true,
    "confetti": true,
    "throw": true, "throws": true, "throwing": true, "thrown": true,
    "catch": true, "catches": true, "catching": true, "caught": true,
    "flip": true, "flips": true, "flipping": true,
    "vehicle": true, "vehicles": true, "car": true, "cars": true,
    "hand": true, "hands": true
  };

  var RISK_ALT = {
    "crowd": "a few people in the background",
    "crowds": "a few people in the background",
    "splash": "water droplets at the edge of the frame",
    "splashes": "water droplets at the edge of the frame",
    "sparks": "a warm glowing light",
    "explosion": "a bright flash off-screen",
    "confetti": "soft paper petals falling slowly",
    "throwing": "holding the object toward the camera",
    "catching": "already holding the object",
    "flip": "a slow turn",
    "vehicles": "one vehicle, moving slowly in a straight line",
    "hands": "wide shot so hands are small in frame"
  };

  function riskWords(text) {
    if (!text) return [];
    var tokens = String(text).toLowerCase().match(/[a-z]+/g) || [];
    var out = [];
    for (var i = 0; i < tokens.length; i++) {
      if (RISKY_WORDS[tokens[i]]) out.push(tokens[i]);
    }
    return out;
  }

  function riskSuggestions(text) {
    var words = riskWords(text);
    var seen = {};
    var out = [];
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (seen[w]) continue;
      seen[w] = true;
      if (RISK_ALT[w]) out.push({ word: w, alt: RISK_ALT[w] });
    }
    return out;
  }

  /* ---------- Lookup helpers ---------- */

  function findCard(deck, code) {
    for (var i = 0; i < deck.length; i++) if (deck[i].code === code) return deck[i];
    return null;
  }
  function expand(code) {
    if (!code) return "";
    var p = code.charAt(0);
    var deck = p === "M" ? MOVES : p === "S" ? SHOTS : p === "L" ? LIGHTS : p === "C" ? COLOURS : p === "F" ? FOCUS : null;
    if (!deck) return "";
    var c = findCard(deck, code);
    return c ? c.expand : "";
  }

  /* ---------- Normalize selection ---------- */

  function normalize(opts) {
    opts = opts || {};
    var warnings = [];
    var isImage = opts.mode === "image";

    var move = opts.move || null;
    if (opts.moves && opts.moves.length) {
      if (opts.moves.length > 1) {
        move = opts.moves[opts.moves.length - 1];
        warnings.push("Only one camera move per video clip - kept " + move + ".");
      } else {
        move = opts.moves[0];
      }
    }
    if (isImage) move = null; // images drop camera move

    var looks = (opts.looks || []).slice();
    if (looks.length > 2) {
      looks = looks.slice(0, 2);
      warnings.push("At most two cards from light, colour and focus - kept " + looks.join(", ") + ".");
    }

    return {
      mode: isImage ? "image" : "video",
      subject: opts.subject || "",
      shot: opts.shot || null,
      move: move,
      looks: looks,
      location: opts.location || "",
      style: opts.style || "",
      sound: isImage ? "" : (opts.sound || ""),
      duration: opts.duration || 8,
      warnings: warnings
    };
  }

  /* ---------- Build prompt text ---------- */

  function joinList(arr) {
    arr = arr.filter(function (x) { return !!x; });
    if (arr.length === 0) return "";
    if (arr.length === 1) return arr[0];
    if (arr.length === 2) return arr[0] + " and " + arr[1];
    return arr.slice(0, -1).join(", ") + " and " + arr[arr.length - 1];
  }

  function buildPrompt(opts) {
    var n = normalize(opts);
    var parts = [];

    // 1. subject and action
    if (n.subject) parts.push(n.subject.trim().replace(/\.$/, "") + ".");

    // 2. shot size
    var shotExp = expand(n.shot);
    if (shotExp) parts.push("Framed as a " + shotExp + ".");

    // 3. camera move spelled out over time (video only)
    if (n.mode === "video") {
      var moveExp = expand(n.move);
      if (moveExp) {
        var dur = n.duration || 8;
        parts.push("For the whole " + dur + "-second shot, " + moveExp + ".");
      }
    }

    // 4. location
    if (n.location) parts.push("The scene is set in " + n.location.trim().replace(/\.$/, "") + ".");

    // 5. style
    if (n.style) parts.push("The overall style is " + n.style.trim().replace(/\.$/, "") + ".");

    // 6. light / colour / focus
    var lookExps = n.looks.map(function (c) { return expand(c); }).filter(function (x) { return !!x; });
    if (lookExps.length) parts.push("Light and look: " + joinList(lookExps) + ".");

    // 7. sound (video only)
    if (n.mode === "video" && n.sound) {
      parts.push("Sound: " + n.sound.trim().replace(/\.$/, "") + ".");
    }

    var text = parts.join(" ");
    return {
      text: text,
      recipe: recipe(n),
      warnings: n.warnings,
      power: powerMeter(n),
      toString: function () { return text; }
    };
  }

  /* ---------- Recipe (short code string) ---------- */

  function recipe(opts) {
    var n = (opts && opts.warnings) ? opts : normalize(opts);
    var parts = [];
    if (n.shot) parts.push(n.shot);
    if (n.mode !== "image" && n.move) parts.push(n.move);
    for (var i = 0; i < n.looks.length; i++) parts.push(n.looks[i]);
    return parts.join(" + ");
  }

  /* ---------- Power meter ---------- */

  function powerMeter(opts) {
    var n = (opts && opts.warnings) ? opts : normalize(opts);
    var score = 0;
    if (n.subject && n.subject.length > 3) score += 20;
    if (n.shot) score += 15;
    if (n.mode === "video") {
      if (n.move) score += 20;
      if (n.sound) score += 10;
    } else {
      score += 20; // image doesn't need move
      score += 10;
    }
    if (n.looks.length >= 1) score += 15;
    if (n.looks.length >= 2) score += 5;
    if (n.location) score += 10;
    if (n.style) score += 5;
    return Math.min(100, score);
  }

  /* ---------- Starter recipes ---------- */

  var STARTERS = [
    { id: "chai",    label: "Chai stall reel",     mode: "video", subject: "a chai seller pours tea into a kulhad", shot: "S02", move: "M02", looks: ["L01", "F01"], location: "a busy Mumbai street stall at dawn", style: "cinematic, realistic, 35mm film", sound: "street ambience, kettle hiss, no music", duration: 8 },
    { id: "clinic",  label: "Clinic welcome",      mode: "video", subject: "a smiling doctor welcomes a patient into a clean clinic",          shot: "S05", move: "M06", looks: ["L03", "C01"], location: "a bright modern clinic reception", style: "warm documentary, realistic", sound: "soft ambience, no music", duration: 6 },
    { id: "product", label: "Product on a table",  mode: "image", subject: "a hand-poured soy candle in a glass jar on a wooden table",        shot: "S03", move: null,  looks: ["L03", "F01"], location: "a minimal studio tabletop with linen cloth", style: "clean product photography, soft natural light", sound: "", duration: 4 },
    { id: "wedding", label: "Wedding moment",      mode: "video", subject: "a bride laughs as her sister adjusts her dupatta",                 shot: "S03", move: "M05", looks: ["L01", "F01"], location: "a sunlit haveli courtyard in Jaipur", style: "cinematic wedding film, 35mm", sound: "distant shehnai, laughter, no music", duration: 8 },
    { id: "food",    label: "Food close-up",       mode: "image", subject: "a bowl of steaming biryani with crisp onions and a wedge of lemon", shot: "S01", move: null,  looks: ["L10", "F03"], location: "a dim wooden dining table lit by a single candle", style: "food magazine photography, rich and warm", sound: "", duration: 4 },
    { id: "shop",    label: "Shop opening at dawn", mode: "video", subject: "a shopkeeper lifts the shutter of a small kirana store",           shot: "S05", move: "M06", looks: ["L01", "F02"], location: "a quiet neighbourhood street at sunrise", style: "cinematic, documentary", sound: "shutter clatter, birds, distant traffic", duration: 6 }
  ];

  /* ---------- Shuffle (compatible random) ---------- */

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function shuffle(mode) {
    var isImage = mode === "image";
    var out = {
      mode: isImage ? "image" : "video",
      shot: pick(SHOTS).code,
      move: isImage ? null : pick(MOVES).code,
      looks: [pick(LIGHTS).code, pick(Math.random() < 0.5 ? COLOURS : FOCUS).code]
    };
    return out;
  }

  /* ---------- Share URL ---------- */

  function encodeState(n) {
    var q = {};
    q.m = (n.mode === "image") ? "i" : "v";
    if (n.subject) q.sub = n.subject;
    if (n.shot) q.s = n.shot;
    if (n.move && q.m !== "i") q.mv = n.move;
    if (n.looks && n.looks.length) q.lk = n.looks.join(",");
    if (n.location) q.loc = n.location;
    if (n.style) q.st = n.style;
    if (n.sound && q.m !== "i") q.snd = n.sound;
    if (n.duration) q.d = n.duration;
    var parts = [];
    for (var k in q) if (q.hasOwnProperty(k)) parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(q[k]));
    return parts.join("&");
  }

  function decodeState(qs) {
    if (!qs) return null;
    qs = qs.replace(/^\?/, "");
    var out = {};
    var pairs = qs.split("&");
    for (var i = 0; i < pairs.length; i++) {
      var p = pairs[i].split("=");
      if (!p[0]) continue;
      out[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
    }
    var state = {
      mode: out.m === "i" ? "image" : "video",
      subject: out.sub || "",
      shot: out.s || null,
      move: out.mv || null,
      looks: out.lk ? out.lk.split(",").filter(Boolean) : [],
      location: out.loc || "",
      style: out.st || "",
      sound: out.snd || "",
      duration: out.d ? parseInt(out.d, 10) || 8 : 8
    };
    return state;
  }

  /* ---------- Expose ---------- */

  root.Logic = {
    MOVES: MOVES,
    SHOTS: SHOTS,
    LIGHTS: LIGHTS,
    COLOURS: COLOURS,
    FOCUS: FOCUS,
    RISKY_CARDS: RISKY_CARDS,
    STARTERS: STARTERS,
    buildPrompt: buildPrompt,
    recipe: recipe,
    riskWords: riskWords,
    riskSuggestions: riskSuggestions,
    normalize: normalize,
    powerMeter: powerMeter,
    shuffle: shuffle,
    encodeState: encodeState,
    decodeState: decodeState,
    expand: expand,
    findCard: findCard
  };

  /* ---------- Self-tests ---------- */

  function _eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  function runSelfTests() {
    var results = [];

    // Test 1: core order
    var r1 = buildPrompt({
      mode: "video",
      subject: "a chai seller pours tea",
      shot: "S02", move: "M02",
      looks: ["L01", "F01"],
      location: "a Mumbai street stall at dawn",
      style: "cinematic",
      sound: "street ambience",
      duration: 8
    });
    var needles = [
      "a chai seller pours tea",
      "close-up on the face",
      "slow push-in toward the subject",
      "a Mumbai street stall at dawn",
      "warm golden-hour sunlight",
      "shallow depth of field",
      "street ambience"
    ];
    var ok1 = true, lastIdx = -1, failAt = null;
    for (var i = 0; i < needles.length; i++) {
      var idx = r1.text.indexOf(needles[i]);
      if (idx === -1 || idx < lastIdx) { ok1 = false; failAt = needles[i]; break; }
      lastIdx = idx;
    }
    results.push({ name: "1. video prompt contains all parts in order", pass: ok1, detail: ok1 ? r1.text : ("missing/out-of-order: " + failAt) });

    // Test 2: two camera moves → kept last + warning
    var r2 = buildPrompt({
      mode: "video", subject: "x", shot: "S01",
      moves: ["M01", "M02"], looks: ["L01"], duration: 4
    });
    var ok2a = r2.text.indexOf("slow push-in toward the subject") !== -1;
    var ok2b = r2.text.indexOf("static locked-off shot") === -1;
    var ok2c = r2.warnings.length >= 1 && /camera move/i.test(r2.warnings[0]);
    results.push({ name: "2. two camera moves → keep last + warning", pass: ok2a && ok2b && ok2c, detail: "warnings: " + r2.warnings.join(" | ") });

    // Test 3: three looks → keep 2 + warning
    var r3 = buildPrompt({
      mode: "video", subject: "x", shot: "S01", move: "M01",
      looks: ["L01", "C01", "F01"], duration: 4
    });
    var ok3a = r3.warnings.some(function (w) { return /two cards/i.test(w) || /look/i.test(w); });
    // Should not contain F01 expansion since kept first 2 (L01, C01)
    var ok3b = r3.text.indexOf("shallow depth of field") === -1;
    var ok3c = r3.text.indexOf("warm golden-hour sunlight") !== -1;
    results.push({ name: "3. three look cards → keep two + warning", pass: ok3a && ok3b && ok3c, detail: "warnings: " + r3.warnings.join(" | ") });

    // Test 4: image mode drops move + sound
    var r4 = buildPrompt({
      mode: "image", subject: "a cup on a table",
      shot: "S03", move: "M02", looks: ["L01"],
      location: "a wooden table", style: "clean", sound: "ambience"
    });
    var ok4a = r4.text.indexOf("push-in") === -1;
    var ok4b = r4.text.indexOf("ambience") === -1;
    results.push({ name: "4. image mode drops camera move and sound", pass: ok4a && ok4b, detail: r4.text });

    // Test 5: recipe for case 1
    var rec = recipe({
      mode: "video", shot: "S02", move: "M02", looks: ["L01", "F01"]
    });
    var ok5 = rec === "S02 + M02 + L01 + F01";
    results.push({ name: "5. recipe returns 'S02 + M02 + L01 + F01'", pass: ok5, detail: rec });

    // Test 6: riskWords
    var rw = riskWords("kids throwing confetti in a crowd");
    var ok6 = _eq(rw, ["throwing", "confetti", "crowd"]);
    results.push({ name: "6. riskWords(kids throwing confetti in a crowd)", pass: ok6, detail: JSON.stringify(rw) });

    var passed = 0;
    for (var j = 0; j < results.length; j++) if (results[j].pass) passed++;
    return { total: results.length, passed: passed, results: results };
  }

  root.Logic.runSelfTests = runSelfTests;

})(typeof window !== "undefined" ? window : this);
