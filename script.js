// Tamdrin · Open work
// The code field: a calm grid of code characters that drifts like weather.
// Near the pointer the characters wake up, light in Canberra time-of-day
// colours and rewrite themselves, with the mint cursor riding along.
// Hidden words wait in the grid for the pointer to find them.
// A click or tap sends a pulse. Reduced motion gets one still frame.
(function () {
  'use strict';

  /* ---------- Footer year ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- The index: floating preview and lighting ---------- */
  var preview = document.getElementById('preview');
  var previewImg = document.getElementById('previewImg');
  var list = document.querySelector('.index');
  var hoverable = matchMedia('(hover: hover) and (min-width: 1081px)'); // matches styles.css
  if (preview && previewImg && list) {
    var px = 0, py = 0, tx = 0, ty = 0, following = false;
    // The preview sits beside the list, following the pointer up and down
    var aim = function (e) {
      var right = list.getBoundingClientRect().right;
      // As wide as the room beside the list allows, from 280 to 440 pixels
      preview.style.width = Math.max(280, Math.min(440, window.innerWidth - right - 48 - 32)) + 'px';
      tx = right + 48;
      ty = Math.min(window.innerHeight - preview.offsetHeight - 16, Math.max(16, e.clientY - preview.offsetHeight / 2));
    };
    var follow = function () {
      px += (tx - px) * .16; py += (ty - py) * .16;
      preview.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
      if (following) requestAnimationFrame(follow);
    };
    list.querySelectorAll('.entry__link').forEach(function (link) {
      link.addEventListener('pointerenter', function (e) {
        if (!hoverable.matches) return;
        previewImg.src = link.getAttribute('data-preview');
        aim(e);
        if (!preview.classList.contains('is-on')) { px = tx; py = ty; }
        preview.classList.add('is-on', 'is-lit');
        if (!following) { following = true; requestAnimationFrame(follow); }
      });
      link.addEventListener('pointermove', aim);
      link.addEventListener('pointerleave', function () { preview.classList.remove('is-on'); following = false; });
    });
  }
  // Touch screens: a screenshot comes into colour as it passes the middle of the screen
  var thumbs = document.querySelectorAll('.entry__thumb');
  if (thumbs.length && 'IntersectionObserver' in window) {
    var lighter = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-lit', en.isIntersecting); });
    }, { rootMargin: '-30% 0px -30% 0px' });
    thumbs.forEach(function (t) { lighter.observe(t); });
  }

  var canvas = document.getElementById('field');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d', { alpha: false });
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Simplex noise 3D (after Stefan Gustavson, public domain) ---------- */
  var G = [[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
  var perm = new Uint8Array(512);
  (function () {
    var p = [], s = 7, i, j, t;
    for (i = 0; i < 256; i++) p[i] = i;
    for (i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; j = s % (i + 1); t = p[i]; p[i] = p[j]; p[j] = t; }
    for (i = 0; i < 512; i++) perm[i] = p[i & 255];
  })();
  function corner(gi, x, y, z) {
    var t = 0.6 - x * x - y * y - z * z;
    if (t < 0) return 0;
    var g = G[gi % 12]; t *= t;
    return t * t * (g[0] * x + g[1] * y + g[2] * z);
  }
  function noise(x, y, z) {
    var F3 = 1 / 3, G3 = 1 / 6;
    var s = (x + y + z) * F3, i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s);
    var t = (i + j + k) * G3, x0 = x - i + t, y0 = y - j + t, z0 = z - k + t;
    var i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
      else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
    } else {
      if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
      else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
      else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    }
    var ii = i & 255, jj = j & 255, kk = k & 255;
    return 32 * (
      corner(perm[ii + perm[jj + perm[kk]]], x0, y0, z0) +
      corner(perm[ii + i1 + perm[jj + j1 + perm[kk + k1]]], x0 - i1 + G3, y0 - j1 + G3, z0 - k1 + G3) +
      corner(perm[ii + i2 + perm[jj + j2 + perm[kk + k2]]], x0 - i2 + 2 * G3, y0 - j2 + 2 * G3, z0 - k2 + 2 * G3) +
      corner(perm[ii + 1 + perm[jj + 1 + perm[kk + 1]]], x0 - 0.5, y0 - 0.5, z0 - 0.5));
  }

  /* ---------- Colours: Canberra time of day, as on tamdrin.com.au ---------- */
  var hour = Number(new Intl.DateTimeFormat('en-AU', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Australia/Sydney' }).format(new Date()));
  var part = hour >= 5 && hour < 8 ? 'dawn' : hour >= 8 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night';
  var PALETTES = {
    dawn:  ['#3C4A7A', '#A86B84', '#E7A77F'],
    day:   ['#4F7FB8', '#3E9A8A', '#3DDC97'],
    dusk:  ['#5A3F6E', '#B4644F', '#F0A35E'],
    night: ['#26406A', '#1E6B63', '#3DDC97']
  };
  var P = PALETTES[part].map(function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); });
  var LEVELS = 16, LIT = [], DIM = [];
  for (var l = 0; l < LEVELS; l++) {
    var f = l / (LEVELS - 1), a = f < .5 ? P[0] : P[1], b = f < .5 ? P[1] : P[2], u = f < .5 ? f * 2 : (f - .5) * 2;
    var c = a.map(function (v, i) { return Math.round(v + (b[i] - v) * u); });
    LIT.push('rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (.25 + .75 * f).toFixed(3) + ')');
    DIM.push('rgba(154,167,180,' + (.05 + .17 * f).toFixed(3) + ')');
  }
  var MINT = '#3DDC97', WORD = [];
  for (var q = 1; q <= 4; q++) WORD.push('rgba(230,237,243,' + (q / 4 * .95).toFixed(3) + ')');

  /* ---------- Grid ---------- */
  var CHARS = '.:;-+=*/\\<>{}[]()01#$%&_~^|';
  var WORDS = ['simplicity', 'attention to detail', 'focus']; // our principles, and nothing more
  var W, H, dpr, cs, cols, rows, glow, word, buckets;
  var wordHeat = new Float32Array(WORDS.length), wordVis = new Float32Array(WORDS.length), WORD_LEVELS = 4;
  var ptr = { x: -1e4, y: -1e4, sx: 0, sy: 0, last: -1e9 };
  var pulses = [];

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cs = Math.max(W < 700 ? 17 : 19, Math.ceil(W / 110)); // caps the number of cells on big screens
    // On very small screens, shrink the cells so the longest principle still fits on one line
    var longest = WORDS.reduce(function (n, w) { return Math.max(n, w.length); }, 0);
    cs = Math.max(12, Math.min(cs, Math.floor(W / (longest + 3))));
    cols = Math.ceil(W / cs); rows = Math.ceil(H / cs);
    glow = new Float32Array(cols * rows);
    word = new Array(cols * rows);
    if (!ptr.sx) { ptr.sx = W * .72; ptr.sy = H * .45; }
    placeWords();
    buckets = [];
    for (var i = 0; i < LEVELS * 2 + WORD_LEVELS; i++) buckets.push([]);
    ctx.font = Math.round(cs * .68) + 'px ' + getComputedStyle(document.body).getPropertyValue('--font-mono');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  }

  // Scatter the hidden words where they don't overlap, mostly right of the content
  function placeWords() {
    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    // The box around the visible content (title and projects), in grid cells
    var top = Infinity, bottom = 0, right = 0;
    document.querySelectorAll('main > section').forEach(function (el) {
      var r = el.getBoundingClientRect();
      top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); right = Math.max(right, r.right);
    });
    var foot = document.querySelector('.footer');
    var last = Math.min(rows - 4, foot ? Math.floor(foot.getBoundingClientRect().top / cs) - 2 : rows - 4); // keep off the footer
    right = Math.ceil(right / cs) + 1;           // first column clear of the content
    var head = document.querySelector('.top');
    var first = Math.max(3, head ? Math.ceil(head.getBoundingClientRect().bottom / cs) : 3); // below the logo
    var above = Math.floor(top / cs) - 2;        // last row above it
    var below = Math.ceil(bottom / cs) + 1;      // first row below it

    // Try a region a number of times; true once the word is placed
    function tryIn(w, wi, r0, r1, c0min) {
      var span = cols - c0min - w.length - 1;
      if (span < 1 || r1 < r0) return false;
      for (var tries = 0; tries < 60; tries++) {
        var r = r0 + Math.floor(rnd() * (r1 - r0 + 1)), c0 = c0min + Math.floor(rnd() * span), ok = true;
        for (var k = -1; ok && k <= w.length; k++)
          if (word[r * cols + c0 + k] || word[(r - 1) * cols + c0 + k] || word[(r + 1) * cols + c0 + k]) ok = false;
        if (!ok) continue;
        for (k = 0; k < w.length; k++) word[r * cols + c0 + k] = { wi: wi, ch: w[k] };
        return true;
      }
      return false;
    }

    // Every principle always appears: right of the content first, then
    // above or below it, and only as a last resort anywhere
    WORDS.forEach(function (w, wi) {
      tryIn(w, wi, 3, last, Math.max(right, Math.floor(cols * .45))) ||
      tryIn(w, wi, first, Math.min(above, last), 1) ||
      tryIn(w, wi, Math.max(below, first), last, 1) ||
      tryIn(w, wi, first, last, 1);
    });
    // For the tests: how many principles found a place in the grid
    canvas.dataset.principles = String(new Set(word.filter(Boolean).map(function (x) { return x.wi; })).size);
  }


  /* ---------- Pointer ---------- */
  window.addEventListener('pointermove', function (e) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.last = performance.now(); }, { passive: true });
  window.addEventListener('pointerdown', function (e) {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.last = performance.now();
    if (!e.target.closest('a, button')) pulses.push({ x: e.clientX, y: e.clientY, r: 0 });
  }, { passive: true });

  // The spotlight follows the pointer, or wanders on its own when it's still (and on phones)
  function steer(t) {
    var idle = performance.now() - ptr.last > 3500;
    var tx = idle ? W * (.68 + .22 * Math.sin(t * .11)) : ptr.x;
    var ty = idle ? H * (.5 + .32 * Math.sin(t * .083 + 1.3)) : ptr.y;
    var k = idle ? .02 : .18;
    ptr.sx += (tx - ptr.sx) * k; ptr.sy += (ty - ptr.sy) * k;
  }

  /* ---------- Drawing ---------- */
  var R = 230;
  function draw(t, still) {
    var i, j, idx, n, x, y, dx, dy, d, heat, g, ch, b;
    for (i = 0; i < buckets.length; i++) buckets[i].length = 0;
    for (i = 0; i < pulses.length; i++) pulses[i].r += 15;
    pulses = pulses.filter(function (p) { return p.r < Math.hypot(W, H) + 60; });

    for (j = 0; j < rows; j++) {
      for (i = 0; i < cols; i++) {
        idx = j * cols + i; x = i * cs + cs / 2; y = j * cs + cs / 2;
        n = noise(i * .07, j * .07, t * .12) * .5 + .5;
        dx = x - ptr.sx; dy = y - ptr.sy; d = Math.sqrt(dx * dx + dy * dy);
        heat = still ? 0 : Math.max(0, 1 - d / R);
        for (var p = 0; p < pulses.length; p++) {
          var e = Math.abs(Math.hypot(x - pulses[p].x, y - pulses[p].y) - pulses[p].r);
          if (e < 44) heat = Math.max(heat, 1 - e / 44);
        }
        // Lights up quickly, fades slowly: the pointer leaves a trail
        g = glow[idx] = Math.max(heat, glow[idx] * .925);
        // A hidden word shows whole, once the pointer has warmed any of its letters
        var w = word[idx];
        if (w) {
          if (g > wordHeat[w.wi]) wordHeat[w.wi] = g;
          var v = wordVis[w.wi];
          if (v > .08) {
            if (w.ch !== ' ') buckets[LEVELS * 2 + Math.min(WORD_LEVELS - 1, Math.floor(v * WORD_LEVELS))].push(x, y, w.ch);
            continue;
          }
        }
        ch = CHARS[Math.floor(n * CHARS.length) % CHARS.length];
        if (heat > .15 && Math.random() < heat * .35) ch = CHARS[(Math.random() * CHARS.length) | 0];
        if (g > .03) b = LEVELS + Math.min(LEVELS - 1, Math.floor(g * LEVELS));
        else b = Math.min(LEVELS - 1, Math.floor(n * LEVELS));
        buckets[b].push(x, y, ch);
      }
    }

    // Words appear quickly and fade slowly
    for (i = 0; i < WORDS.length; i++) {
      var target = wordHeat[i] > .3 ? 1 : 0;
      wordVis[i] += (target - wordVis[i]) * (target ? .25 : .025);
      wordHeat[i] = 0;
    }

    ctx.fillStyle = '#0B0F14'; ctx.fillRect(0, 0, W, H);
    for (b = 0; b < buckets.length; b++) {
      var list = buckets[b];
      if (!list.length) continue;
      ctx.fillStyle = b < LEVELS ? DIM[b] : b < LEVELS * 2 ? LIT[b - LEVELS] : WORD[b - LEVELS * 2];
      for (i = 0; i < list.length; i += 3) ctx.fillText(list[i + 2], list[i], list[i + 1]);
    }
    // The mint cursor, snapped to the grid
    if (still || Math.floor(performance.now() / 530) % 2 === 0) {
      ctx.fillStyle = MINT;
      ctx.fillRect(Math.floor(ptr.sx / cs) * cs + cs * .2, Math.floor(ptr.sy / cs) * cs + cs * .1, cs * .6, cs * .8);
    }
  }

  /* ---------- Loop: about 30 frames a second, paused when hidden ---------- */
  layout();
  var t0 = performance.now(), last = 0, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 32) return;
    last = now;
    var t = (now - t0) / 1000;
    steer(t); draw(t, false);
  }
  function start() { if (!raf && !reduce) raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { layout(); if (reduce) draw(20, true); }, 120);
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });

  if (reduce) draw(20, true); else start();
})();
