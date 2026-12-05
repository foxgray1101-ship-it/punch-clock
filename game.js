/* ===========================================================================
 *  NES17 engine prelude — shared by every game at build time.
 *  Vanilla JS, one canvas, no dependencies, no network.
 * ========================================================================= */
var NES = (function () {
  "use strict";

  var cvs = document.getElementById("game");
  var ctx = cvs.getContext("2d", { alpha: false });
  var W = 256, H = 240;
  ctx.imageSmoothingEnabled = false;

  var C = {
    black: "#0b0b10", white: "#f4f4f4", gray: "#8b8b93", dark: "#2a2a33",
    red: "#e04040", green: "#5ac45a", blue: "#4a6ee0", yellow: "#f2d24b",
    cyan: "#59d6d6", magenta: "#d05ad0", orange: "#e08a3c", brown: "#8a5a2b",
    navy: "#1a2340", sky: "#5c94fc", grass: "#4a9a3a", dirt: "#a06a3a"
  };

  /* ---------- input ---------- */
  var keymap = {
    ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
    KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down",
    KeyZ: "a", KeyX: "b", KeyJ: "a", KeyK: "b",
    Enter: "start", Space: "a"
  };
  var keys = { left: false, right: false, up: false, down: false, a: false, b: false, start: false };
  var pressed = {};

  function setKey(name, v) {
    if (!name) return;
    if (v && !keys[name]) pressed[name] = true;
    keys[name] = v;
  }

  function onDown(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    unlock();
    setKey(k, true);
  }
  function onUp(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    setKey(k, false);
  }
  addEventListener("keydown", onDown);
  addEventListener("keyup", onUp);
  addEventListener("blur", function () {
    for (var k in keys) keys[k] = false;
  });

  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) {
    var k = b.getAttribute("data-key");
    var down = function (e) { e.preventDefault(); unlock(); setKey(k, true); b.classList.add("on"); };
    var up = function (e) { e.preventDefault(); setKey(k, false); b.classList.remove("on"); };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("pointerleave", up);
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });

  function just(k) { return !!pressed[k]; }

  /* ---------- audio ---------- */
  var ac = null;
  function unlock() {
    if (ac) {
      try { if (ac.state === "suspended") ac.resume(); } catch (e) {}
      return;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    } catch (e) {}
  }
  function tone(freq, dur, type, vol) {
    if (!ac) return;
    try {
      var t0 = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol == null ? 0.045 : vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ac.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function noise(dur, vol) {
    if (!ac) return;
    try {
      var n = Math.max(1, Math.floor(ac.sampleRate * dur));
      var buf = ac.createBuffer(1, n, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = ac.createBufferSource(), g = ac.createGain();
      g.gain.value = vol == null ? 0.05 : vol;
      src.buffer = buf;
      src.connect(g).connect(ac.destination);
      src.start();
    } catch (e) {}
  }
  function jingle(kind) {
    var seqs = {
      start: [[523, 0.07], [659, 0.07], [784, 0.1], [1047, 0.14]],
      win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25], [784, 0.1], [1047, 0.3]],
      lose: [[392, 0.12], [330, 0.12], [262, 0.2], [196, 0.3]],
      hit: [[180, 0.05], [120, 0.08]]
    };
    var seq = seqs[kind] || seqs.start;
    seq.forEach(function (s, i) {
      setTimeout(function () { tone(s[0], s[1], "square", 0.05); }, i * 90);
    });
  }

  /* ---------- drawing helpers ---------- */
  function text(str, x, y, color, size, align) {
    ctx.fillStyle = color || C.white;
    ctx.font = "bold " + (size || 8) + "px monospace";
    ctx.textAlign = align || "left";
    ctx.textBaseline = "top";
    ctx.fillText(String(str), Math.round(x), Math.round(y));
  }
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color || C.white;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function strokeRect(x, y, w, h, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
  }
  function circle(x, y, r, color) {
    ctx.fillStyle = color || C.white;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(x1, y1, x2, y2, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
    ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
    ctx.stroke();
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randi(a, b) { return Math.floor(rand(a, b + 1)); }
  function dist(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* ---------- lifecycle ---------- */
  var mode = "title";
  var score = 0, lives = 3, t = 0, frameN = 0;
  var overMsg = "";
  var game = null;

  function startGame() {
    mode = "play";
    score = 0;
    lives = 3;
    t = 0;
    overMsg = "";
    if (game && game.start) game.start();
    jingle("start");
  }
  function end(win, msg) {
    if (mode !== "play") return;
    mode = win ? "win" : "over";
    overMsg = msg || (win ? "YOU WIN" : "GAME OVER");
    jingle(win ? "win" : "lose");
  }
  function addScore(n) { score += n | 0; }

  function drawHUD() {
    var label = "SCORE " + String(score).padStart(6, "0");
    text(label, 6, 5, C.white, 8);
    for (var i = 0; i < lives; i++) {
      rect(W - 10 - i * 10, 6, 6, 6, C.red);
    }
  }

  function drawTitle() {
    rect(0, 0, W, H, C.black);
    for (var i = 0; i < 60; i++) {
      var x = (i * 73 + frameN * (0.2 + (i % 3) * 0.1)) % W;
      var y = (i * 37) % H;
      rect(x, y, 1, 1, i % 4 ? "#23233a" : "#3c3c5a");
    }
    if (game && game.titleDraw) game.titleDraw(frameN);
    // title plate
    rect(10, 74, W - 20, 66, "rgba(8,8,14,0.86)");
    strokeRect(10, 74, W - 20, 66, C.gray, 1);
    text(game.title || "GAME", W / 2, 86, C.yellow, 18, "center");
    text(game.tagline || "", W / 2, 110, C.cyan, 8, "center");
    var blink = Math.floor(frameN / 24) % 2 === 0;
    if (blink) text("PRESS ENTER / TAP START", W / 2, 126, C.white, 8, "center");
    text(game.controls || "", W / 2, 162, C.gray, 8, "center");
    text("ORIGINAL 8-BIT HOMAGE", W / 2, 190, "#4a4a5e", 8, "center");
  }

  function drawOverlay() {
    rect(0, 0, W, H, "rgba(4,4,8,0.72)");
    var win = mode === "win";
    text(win ? "YOU WIN" : "GAME OVER", W / 2, 78, win ? C.yellow : C.red, 20, "center");
    if (overMsg) text(overMsg, W / 2, 108, C.white, 8, "center");
    text("SCORE " + String(score).padStart(6, "0"), W / 2, 126, C.cyan, 10, "center");
    if (Math.floor(frameN / 24) % 2 === 0) {
      text("PRESS ENTER TO PLAY AGAIN", W / 2, 156, C.white, 8, "center");
    }
  }

  function snapshot() {
    try {
      var d = ctx.getImageData(0, 0, W, H).data;
      var sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 4 * 89) {
        sum += d[i] + d[i + 1] + d[i + 2];
        n++;
      }
      return n ? sum / n : 0;
    } catch (e) { return 0; }
  }

  function tick(dt) {
    frameN++;
    if (mode === "title") {
      if (pressed.start || pressed.a || pressed.b) startGame();
    } else if (mode === "play") {
      t += dt;
      if (game.update) game.update(dt);
    } else {
      if (pressed.start || pressed.a || pressed.b) startGame();
    }
    pressed = {};
  }

  function render() {
    if (mode === "title") {
      drawTitle();
      return;
    }
    rect(0, 0, W, H, C.black);
    if (game.draw) game.draw();
    drawHUD();
    if (mode === "over" || mode === "win") drawOverlay();
  }

  var last = 0, acc = 0;
  function loop(ts) {
    if (!last) last = ts;
    var elapsed = Math.min(120, ts - last);
    last = ts;
    acc += elapsed;
    var step = 1000 / 60;
    var guard = 0;
    while (acc >= step && guard++ < 5) {
      tick(step / 1000);
      acc -= step;
    }
    render();
    requestAnimationFrame(loop);
  }

  function boot(cfg) {
    game = cfg || {};
    requestAnimationFrame(loop);
  }

  var api = {
    W: W, H: H, ctx: ctx, cvs: cvs, C: C, keys: keys, just: just,
    sfx: tone, noise: noise, jingle: jingle,
    text: text, rect: rect, strokeRect: strokeRect, circle: circle, line: line,
    clamp: clamp, lerp: lerp, rand: rand, randi: randi, dist: dist, overlap: overlap,
    boot: boot, end: end, addScore: addScore,
    get score() { return score; }, set score(v) { score = v | 0; },
    get lives() { return lives; }, set lives(v) { lives = v | 0; },
    get time() { return t; },
    get frame() { return frameN; },
    get state() { return mode; },
    snapshot: snapshot,
    step: tick,
    paint: render
  };
  window.__NES = api;
  window.NES = api;
  return api;
})();


/* ===== game: punch-clock ===== */
/* Punch Clock — read the wind-up, counter the clock. */
(function () {
  var round, exchange, php, ohp, phase, timer, side, dodged, msg, flashP, flashO, dodgeDir, won, dead;

  function reset() {
    round = 1; exchange = 0; php = 6; ohp = 6;
    phase = "telegraph"; timer = 0.8; side = Math.random() < 0.5 ? -1 : 1;
    dodged = false; msg = "ROUND 1"; flashP = 0; flashO = 0; dodgeDir = 0; won = false; dead = false;
    NES.lives = 0;
  }

  function nextExchange() {
    if (php <= 0 || ohp <= 0) return finish();
    exchange++;
    if (exchange >= 6) {
      exchange = 0;
      round++;
      if (round > 3) return finish();
      msg = "ROUND " + round;
    } else {
      msg = "";
    }
    phase = "telegraph"; timer = 0.75; side = Math.random() < 0.5 ? -1 : 1;
    dodged = false; dodgeDir = 0;
    NES.sfx(330, 0.05);
  }

  function finish() {
    NES.lives = 0;
    if (ohp <= 0 || (php > 0 && php >= ohp)) {
      won = true;
      NES.addScore(php * 100 + Math.max(0, 6 - ohp) * 50);
      NES.end(true, "DECISION");
    } else {
      dead = true;
      NES.end(false, "COUNTED OUT");
    }
  }

  function update(dt) {
    if (won || dead) return;
    flashP = Math.max(0, flashP - dt);
    flashO = Math.max(0, flashO - dt);

    if (phase === "telegraph") {
      timer -= dt;
      if (timer <= 0) { phase = "window"; timer = 0.46; dodged = false; }
    } else if (phase === "window") {
      var dir = (NES.keys.left ? -1 : 0) + (NES.keys.right ? 1 : 0);
      if (dir && !dodged) {
        dodgeDir = dir;
        if (dir === -side) { dodged = true; NES.sfx(700, 0.05); }
        else { dodged = false; }
      }
      timer -= dt;
      if (timer <= 0) {
        if (!dodged) {
          php--; flashP = 0.2;
          msg = "TOOK IT";
          NES.noise(0.1, 0.06);
          if (php <= 0) return finish();
        } else {
          msg = "SLIPPED IT";
        }
        phase = "open"; timer = 0.5;
      }
    } else if (phase === "open") {
      if (NES.just("a")) {
        ohp--; flashO = 0.2; NES.addScore(60);
        NES.sfx(180, 0.07); NES.sfx(90, 0.1, "sine", 0.04);
        msg = "COUNTER!";
        if (ohp <= 0) return finish();
        phase = "pause"; timer = 0.45;
        return;
      }
      timer -= dt;
      if (timer <= 0) nextExchange();
    } else if (phase === "pause") {
      timer -= dt;
      if (timer <= 0) nextExchange();
    }
  }

  function boxer(x, y, col, skin, flash, armOut) {
    NES.rect(x - 9, y - 34, 18, 26, flash > 0 ? "#ffffff" : col);
    NES.circle(x, y - 40, 8, skin);
    NES.rect(x - 8, y - 44, 16, 4, "#20202a");
    NES.rect(x - 12, y - 30, 4, 12, skin);
    if (armOut) NES.rect(x, y - 26, 18, 4, skin);
    else NES.rect(x + 8, y - 30, 4, 12, skin);
    NES.rect(x - 8, y - 8, 7, 10, "#20202a");
    NES.rect(x + 1, y - 8, 7, 10, "#20202a");
  }

  function draw() {
    NES.rect(0, 0, 256, 240, "#141020");
    for (var r = 0; r < 6; r++) NES.rect(20 + r * 40, 10, 3, 200, "#1e1a2e");
    NES.rect(0, 210, 256, 30, "#241a2a");
    for (var s = 0; s < 8; s++) NES.rect(0, 210 + s * 4, 256, 1, "#2e2238");
    NES.circle(128, 70, 44, "#1a1628");
    NES.circle(128, 70, 40, "#241e34");
    NES.text("PUNCH CLOCK", 128, 64, "#5a4a6a", 8, "center");

    var shake = flashP > 0 ? Math.sin(NES.time * 60) * 3 : 0;
    var pShift = dodged && phase === "open" ? -side * 10 : 0;
    boxer(74 + shake + pShift, 196, "#3a5a9a", "#e0b080", flashP, phase === "open" && NES.just("a"));
    boxer(182 - shake, 196, "#8a3a3a", "#d8a070", flashO, phase === "window" || phase === "open");

    if (phase === "telegraph" || phase === "window") {
      var need = side === 1 ? "LEFT" : "RIGHT";
      var arrow = side === 1 ? "←" : "→";
      if (Math.floor(NES.time * 10) % 2 === 0) {
        NES.text("DODGE " + need + " " + arrow, 128, 116, "#f2d24b", 10, "center");
      }
      NES.text("INCOMING", 128, 132, "#e06a4a", 8, "center");
    } else if (phase === "open") {
      NES.text("NOW — PRESS A", 128, 116, "#59d6d6", 10, "center");
    }

    // health
    NES.rect(10, 20, 90, 8, "#201828");
    NES.rect(10, 20, 90 * Math.max(0, php) / 6, 8, "#59d6d6");
    NES.rect(156, 20, 90, 8, "#201828");
    NES.rect(156, 20, 90 * Math.max(0, ohp) / 6, 8, "#e04040");
    NES.text("YOU", 10, 30, "#9ac8d8", 7);
    NES.text("THE CLOCK", 246, 30, "#e0a0a0", 7, "right");
    NES.text("ROUND " + Math.min(3, round) + "/3", 128, 6, "#f2d24b", 8, "center");
    if (msg) NES.text(msg, 128, 46, "#e8e8f0", 8, "center");
  }

  NES.boot({
    title: "PUNCH CLOCK",
    tagline: "READ THE WIND-UP, COUNTER THE CLOCK.",
    controls: "LEFT/RIGHT DODGE · A COUNTER",
    start: reset,
    update: update,
    draw: draw
  });
})();
