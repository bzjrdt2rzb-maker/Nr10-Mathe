/* Mathe-Arena – Rahmen: Menü, Runden, Punkte, Ton, Merksätze und gemeinsame Bausteine
   (Antwortkarten, Zahlenfelder mit Tastenfeld, Schritte, Feld-Paletten).
   Minispiele melden sich über MA.register({ id, ch, name, short, how, tip, par, make }) an. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Hilfen ---------- */
  var U = {
    $: $, $$: $$,
    rnd: function (n) { return Math.floor(Math.random() * n); },
    range: function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },
    nz: function (a, b) { var v; do { v = U.range(a, b); } while (v === 0); return v; },
    pick: function (a) { return a[Math.floor(Math.random() * a.length)]; },
    shuffle: function (a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
    seq: function (n, from) { var a = []; for (var i = 0; i < n; i++) a.push(i + (from || 0)); return a; },
    sample: function (a, k) { return U.shuffle(a.slice()).slice(0, k); },
    esc: function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); },
    icon: function (id, cls) { return '<svg class="i' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; },
    gcd: function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; },
    mod: function (a, n) { return ((a % n) + n) % n; },
    powmod: function (b, e, m) { var r = 1; b = U.mod(b, m); while (e > 0) { if (e & 1) r = (r * b) % m; b = (b * b) % m; e >>= 1; } return r; },
    el: function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  };

  /* ---------- Mathe-Formatierung ---------- */
  var M = {
    /* Minuszeichen typografisch */
    n: function (v) { return v < 0 ? '−' + Math.abs(v) : String(v); },
    frac: function (a, b) { return '<span class="fr"><span>' + a + '</span><span>' + b + '</span></span>'; },
    /* gekürzter Bruch als HTML (oder ganze Zahl) */
    q: function (p, q) {
      if (q < 0) { p = -p; q = -q; }
      var g = U.gcd(p, q) || 1; p /= g; q /= g;
      if (q === 1) return M.n(p);
      return (p < 0 ? '−' : '') + M.frac(Math.abs(p), q);
    },
    /* Koeffizient vor Term: 1 → '', −1 → '−' */
    co: function (c, first) {
      var s = c < 0 ? (first ? '−' : ' − ') : (first ? '' : ' + ');
      var a = Math.abs(c);
      return s + (a === 1 ? '' : a);
    },
    /* Polynom aus [[koeff, exponent], ...], Variable v */
    poly: function (terms, v) {
      v = v || 'x';
      var out = '', first = true;
      terms.forEach(function (t) {
        var c = t[0], e = t[1];
        if (!c) return;
        var a = Math.abs(c);
        var sign = c < 0 ? (first ? '−' : ' − ') : (first ? '' : ' + ');
        var body;
        if (e === 0) body = String(a);
        else body = (a === 1 ? '' : a) + v + (e === 1 ? '' : '<sup>' + e + '</sup>');
        out += sign + body; first = false;
      });
      return out || '0';
    },
    vec: function (arr) { return '<span class="mx vec"><span class="mx-b">' + arr.map(function (v) { return '<span>' + M.n(v) + '</span>'; }).join('') + '</span></span>'; },
    mat: function (rows) {
      var c = rows[0].length;
      return '<span class="mx" style="--cols:' + c + '"><span class="mx-b grid">' + rows.map(function (r) { return r.map(function (v) { return '<span>' + (typeof v === 'number' ? M.n(v) : v) + '</span>'; }).join(''); }).join('') + '</span></span>';
    },
    det: function (rows) {
      var c = rows[0].length;
      return '<span class="mx det" style="--cols:' + c + '"><span class="mx-b grid">' + rows.map(function (r) { return r.map(function (v) { return '<span>' + M.n(v) + '</span>'; }).join(''); }).join('') + '</span></span>';
    }
  };

  /* „3/4“, „−2“, „0,5“ → Zahl (NaN bei Unsinn) */
  function parseNum(s) {
    s = String(s || '').replace(/\s/g, '').replace(/[−–]/g, '-').replace(',', '.');
    if (!s || s === '-' || s === '.') return NaN;
    var m = s.match(/^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/);
    if (m) { var d = Number(m[2]); return d === 0 ? NaN : Number(m[1]) / d; }
    if (!/^-?\d*\.?\d+$/.test(s)) return NaN;
    return Number(s);
  }
  function near(a, b) { return Math.abs(a - b) < 1e-6; }
  U.parseNum = parseNum; U.near = near;

  /* ---------- Speicher ---------- */
  var KEY = 'mathe-arena-v1';
  var store = (function () {
    var d = {};
    try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { d = {}; }
    d.sound = d.sound !== false; d.reduce = !!d.reduce; d.best = d.best || {}; d.g = d.g || {}; d.plevel = d.plevel || 1;
    if (d.reduce === false && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches && d.reduceSet !== true) d.reduce = true;
    return { d: d, save: function () { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* privat */ } } };
  })();

  /* ---------- Ton ---------- */
  var actx = null;
  function tone(f, dur, type, vol, delay) {
    if (!store.d.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime + (delay || 0), o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.06, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* kein Ton */ }
  }
  var sfx = {
    tap: function () { tone(520 + Math.random() * 80, 0.06, 'triangle', 0.05); },
    ok: function () { tone(660, 0.09, 'sine', 0.07); tone(880, 0.12, 'sine', 0.06, 0.07); },
    err: function () { tone(180, 0.16, 'sawtooth', 0.035); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.07, i * 0.09); }); },
    big: function () { [392, 523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.07, i * 0.1); }); }
  };

  /* ---------- Register ---------- */
  var CHAPTERS = [
    { id: 'logik', no: 1, name: 'Aussagen, Logik & Beweise', short: 'Logik', c1: '#ffe08a', c2: '#f59e0b' },
    { id: 'mengen', no: 2, name: 'Mengen, Relationen & Abbildungen', short: 'Mengen', c1: '#5eead4', c2: '#0e9f9a' },
    { id: 'algebra', no: 3, name: 'Gruppen, Ringe & Kryptographie', short: 'Algebra', c1: '#ff9ad5', c2: '#c026d3' },
    { id: 'lina', no: 4, name: 'Vektoren & Matrizen', short: 'Lineare Algebra', c1: '#a5b4fc', c2: '#5b5bd6' },
    { id: 'analysis', no: 5, name: 'Analysis einer Veränderlichen', short: 'Analysis', c1: '#fdba74', c2: '#ea580c' },
    { id: 'bool', no: 6, name: 'Boolesche Algebra & Schaltungen', short: 'Boolesche Algebra', c1: '#86efac', c2: '#16a34a' }
  ];
  var GAMES = [];
  var TASKS = []; /* Original-Aufgaben aus Kapitel 7 des Skripts */
  function chap(id) { for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i]; return CHAPTERS[0]; }
  function gameById(id) { var all = GAMES.concat(TASKS); for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return null; }
  function gIcon(g) { return U.icon(g.icon || 'g-' + g.id); }

  /* ================= Bausteine (Widgets) ================= */
  var W = {};

  /* Antwortkarten. opts: [{ html, ok, note }] – cfg: { onOk, note, cols, cls } */
  W.choice = function (host, x, opts, cfg) {
    cfg = cfg || {};
    var wrap = U.el('div', 'choices' + (cfg.cols ? ' cols-' + cfg.cols : '') + (cfg.cls ? ' ' + cfg.cls : ''));
    /* nur ein Versuch: falsche Wahl deckt die Lösung auf (kein Durchprobieren) */
    x.budget(cfg.tries || 1);
    x.onReveal(function () { wrap.dataset.done = '1'; $$('.opt', wrap).forEach(function (n) { n.disabled = true; if (n._isOk) n.classList.add('reveal'); }); });
    opts.forEach(function (o, i) {
      var b = U.el('button', 'opt', '<span class="opt-k">' + 'ABCDEFGH'[i] + '</span><span class="opt-v">' + o.html + '</span>');
      b.type = 'button';
      b._isOk = !!o.ok;
      if (window.MA_TEST) b._ok = !!o.ok;
      b.addEventListener('click', function () {
        if (x.isDone() || b.disabled || wrap.dataset.done) return;
        if (o.ok) {
          wrap.dataset.done = '1';
          b.classList.add('good'); x.sfx.ok();
          $$('.opt', wrap).forEach(function (n) { n.disabled = true; });
          x.timeout(function () { cfg.onOk && cfg.onOk(); }, x.reduce() ? 150 : 450);
        } else {
          b.classList.add('bad'); b.disabled = true;
          x.miss(o.note || cfg.note); x.shake(b);
        }
      });
      wrap.appendChild(b);
    });
    host.appendChild(wrap);
    return wrap;
  };

  /* Zahlenfelder mit Tastenfeld. fields: [{ el, ans (Zahl) oder check(v) }] – cfg: { onOk, note, frac } */
  W.pad = function (host, x, fields, cfg) {
    cfg = cfg || {};
    var cur = 0, locked = false;
    x.budget(cfg.tries || 3);
    x.onReveal(function () {
      locked = true; kp.classList.add('done');
      var vals = [];
      fields.forEach(function (f) {
        var v = f.ok ? parseNum(f.val) : f.ans;
        if (v == null && f.check) { for (var t = -1000; t <= 10000; t++) { if (f.check(t, vals)) { v = t; break; } } }
        vals.push(v);
        if (f.ok) return;
        if (v != null) { f.val = fmtAns(v); render(f); }
        f.el.classList.remove('bad', 'cur'); f.el.classList.add('reveal');
      });
    });
    fields.forEach(function (f, i) {
      f.el.classList.add('nf'); f.el.tabIndex = 0; f.el.setAttribute('role', 'textbox');
      f.el.setAttribute('aria-label', f.label || ('Feld ' + (i + 1)));
      f.val = '';
      if (window.MA_TEST) f.el._f = f;
      f.el.innerHTML = '<span class="nf-v"></span>';
      f.el.addEventListener('click', function () { if (!f.ok) focus(i); });
      f.el.addEventListener('focus', function () { if (!f.ok) focus(i); });
    });
    function render(f) { $('.nf-v', f.el).textContent = f.val.replace(/-/g, '−'); f.el.classList.toggle('empty', !f.val); }
    function focus(i) {
      if (i < 0 || i >= fields.length) return;
      cur = i;
      fields.forEach(function (f, j) { f.el.classList.toggle('cur', j === i && !f.ok); });
      if (cfg.onFocus) cfg.onFocus(i);
    }
    function nextOpen(from) { for (var k = 1; k <= fields.length; k++) { var j = (from + k) % fields.length; if (!fields[j].ok) return j; } return -1; }
    function type(ch) {
      if (locked || x.isDone()) return;
      var f = fields[cur]; if (!f || f.ok) return;
      f.el.classList.remove('bad');
      if (ch === 'del') f.val = f.val.slice(0, -1);
      else if (ch === '-') f.val = f.val.charAt(0) === '-' ? f.val.slice(1) : '-' + f.val;
      else if (f.val.length < 9) {
        if ((ch === '/' && (f.val.indexOf('/') >= 0 || !f.val)) || (ch === ',' && /[,]/.test(f.val.split('/').pop()))) return;
        f.val += ch;
      }
      x.sfx.tap(); render(f);
    }
    function check() {
      if (locked || x.isDone()) return;
      var wrong = 0, empty = 0;
      fields.forEach(function (f) {
        if (f.ok) return;
        if (!f.val) { empty++; return; }
        var v = parseNum(f.val);
        var good = !isNaN(v) && (f.check ? f.check(v) : near(v, f.ans));
        if (good) { f.ok = true; f.el.classList.add('good'); f.el.classList.remove('cur', 'bad'); }
        else { wrong++; f.el.classList.add('bad'); }
      });
      if (empty && !wrong) { x.status('Bitte alle Felder ausfüllen.', 'warn'); focus(nextOpen(cur - 1)); return; }
      if (wrong) {
        x.miss(cfg.note); x.shake(host);
        x.status(wrong === 1 ? 'Ein Feld stimmt noch nicht.' : wrong + ' Felder stimmen noch nicht.', 'bad');
        var firstBad = -1; fields.forEach(function (f, i) { if (firstBad < 0 && !f.ok) firstBad = i; }); focus(firstBad);
        return;
      }
      if (empty) { focus(nextOpen(cur - 1)); return; }
      locked = true; x.sfx.ok(); x.status('');
      kp.classList.add('done');
      x.timeout(function () { cfg.onOk && cfg.onOk(); }, x.reduce() ? 150 : 450);
    }
    var keys = ['7', '8', '9', 'del', '4', '5', '6', '-', '1', '2', '3', cfg.frac === false ? 'none' : '/', '0', ',', 'next', 'ok'];
    var kp = U.el('div', 'keypad');
    keys.forEach(function (k) {
      var lab = { del: U.icon('i-del'), '-': '±', '/': 'a/b', ok: U.icon('i-check') + '<span>Prüfen</span>', next: U.icon('i-next') }[k] || k;
      var b = U.el('button', 'key' + (k === 'ok' ? ' ok' : '') + (/^\d$/.test(k) ? '' : ' fn'), lab);
      b.type = 'button';
      b.setAttribute('aria-label', { del: 'Löschen', '-': 'Vorzeichen', '/': 'Bruchstrich', ok: 'Prüfen', next: 'Nächstes Feld', ',': 'Komma' }[k] || k);
      if ((k === 'next' && fields.length < 2) || k === 'none') { b.style.visibility = 'hidden'; b.tabIndex = -1; }
      b.addEventListener('click', function () {
        if (k === 'ok') check(); else if (k === 'next') { var j = nextOpen(cur); if (j >= 0) focus(j); } else type(k);
      });
      kp.appendChild(b);
    });
    host.appendChild(kp);
    x.on(window, 'keydown', function (e) {
      if (locked || x.isDone() || !document.body.contains(kp) || $('#overlay').classList.contains('show')) return;
      var k = e.key;
      if (/^\d$/.test(k)) type(k);
      else if (k === 'Backspace') type('del');
      else if (k === '-' || k === '−') type('-');
      else if (k === '/') type('/');
      else if (k === ',' || k === '.') type(',');
      else if (k === 'Enter') check();
      else if (k === 'Tab' || k === 'ArrowRight' || k === 'ArrowDown') { var j = nextOpen(cur); if (j >= 0) focus(j); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp') { for (var s = 1; s <= fields.length; s++) { var q = (cur - s + fields.length) % fields.length; if (!fields[q].ok) { focus(q); break; } } }
      else return;
      e.preventDefault();
    });
    fields.forEach(render);
    focus(0);
    return { check: check, focus: focus };
  };

  /* Zahl als Eingabetext (Bruch, wenn nötig) */
  function fmtAns(v) {
    if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
    for (var d = 2; d < 400; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-9) return Math.round(v * d) + '/' + d;
    return String(v);
  }
  U.fmtAns = fmtAns;

  /* Ein einzelnes Zahlenfeld mit Beschriftung */
  W.num = function (host, x, label, ans, cfg) {
    var row = U.el('div', 'numrow', '<span class="numlab">' + label + '</span><span class="nfwrap"></span>');
    host.appendChild(row);
    var f = U.el('span', 'nf big'); $('.nfwrap', row).appendChild(f);
    return W.pad(host, x, [typeof ans === 'function' ? { el: f, check: ans } : { el: f, ans: ans }], cfg);
  };

  /* Schritte: steps = [function (host, next) {...}] → am Ende x.win() */
  W.steps = function (board, x, steps) {
    var dots = U.el('div', 'stepdots');
    steps.forEach(function () { dots.appendChild(U.el('i')); });
    if (steps.length > 1) board.appendChild(dots);
    var host = U.el('div', 'stephost'); board.appendChild(host);
    var i = -1;
    function next() {
      i++;
      $$('i', dots).forEach(function (d, j) { d.className = j < i ? 'done' : j === i ? 'cur' : ''; });
      if (i >= steps.length) { x.win(); return; }
      host.innerHTML = ''; x.status(''); x.newStep(next);
      host.classList.remove('enter'); void host.offsetWidth; host.classList.add('enter');
      steps[i](host, next);
    }
    board._next = next; /* für automatische Tests */
    next();
  };

  /* Frage-Kopf */
  W.q = function (host, html, cls) { var e = U.el('div', 'qtext' + (cls ? ' ' + cls : ''), html); host.appendChild(e); return e; };

  /* Prüfen-Knopf */
  W.checkBtn = function (host, label, fn) {
    var b = U.el('button', 'btn primary checkbtn', U.icon('i-check') + '<span>' + (label || 'Prüfen') + '</span>');
    b.type = 'button'; b.addEventListener('click', fn); host.appendChild(b); return b;
  };

  /* Ja/Nein */
  W.yesno = function (host, x, yes, cfg) {
    return W.choice(host, x, [{ html: cfg && cfg.yes || 'Ja', ok: yes }, { html: cfg && cfg.no || 'Nein', ok: !yes }], { onOk: cfg.onOk, note: cfg.note, cols: 2 });
  };

  /* Palette + Slots: slots = [{ el, ans? }] , values = [...] , cfg: { onChange, render(v) } */
  W.slots = function (host, x, slots, values, cfg) {
    cfg = cfg || {};
    var cur = 0;
    var pal = U.el('div', 'palette');
    slots.forEach(function (s, i) {
      s.el.classList.add('slot'); s.el.tabIndex = 0; s.v = null;
      s.el.addEventListener('click', function () { if (x.isDone() || s.lock) return; x.sfx.tap(); if (s.v != null && cur === i) { s.v = null; paint(s); } focus(i); });
    });
    function paint(s) { s.el.innerHTML = s.v == null ? '' : (cfg.render ? cfg.render(s.v) : U.esc(s.v)); s.el.classList.toggle('filled', s.v != null); s.el.classList.remove('bad'); }
    function focus(i) { cur = i; slots.forEach(function (s, j) { s.el.classList.toggle('cur', j === i); }); }
    function nextEmpty() { for (var k = 1; k <= slots.length; k++) { var j = (cur + k) % slots.length; if (slots[j].v == null && !slots[j].lock) return j; } return -1; }
    values.forEach(function (v) {
      var b = U.el('button', 'pal', cfg.render ? cfg.render(v) : U.esc(v)); b.type = 'button';
      b.addEventListener('click', function () {
        if (x.isDone()) return;
        var s = slots[cur]; if (!s || s.lock) { var j0 = nextEmpty(); if (j0 < 0) return; focus(j0); s = slots[j0]; }
        x.sfx.tap(); s.v = v; paint(s);
        var j = nextEmpty(); if (j >= 0) focus(j);
        if (cfg.onChange) cfg.onChange();
      });
      pal.appendChild(b);
    });
    host.appendChild(pal);
    x.on(window, 'keydown', function (e) {
      if (x.isDone() || !document.body.contains(pal) || $('#overlay').classList.contains('show')) return;
      var b = $$('.pal', pal).filter(function (p) { return p.textContent.trim().toLowerCase() === e.key.toLowerCase(); })[0];
      if (b) { b.click(); e.preventDefault(); return; }
      if (e.key === 'Backspace') { var s = slots[cur]; if (s && !s.lock) { s.v = null; paint(s); } e.preventDefault(); }
      else if (e.key === 'ArrowRight') { focus((cur + 1) % slots.length); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { focus((cur - 1 + slots.length) % slots.length); e.preventDefault(); }
    });
    var first = 0; while (first < slots.length && slots[first].lock) first++;
    focus(first < slots.length ? first : 0);
    return { focus: focus, paint: paint };
  };

  /* ================= Spielablauf ================= */
  var MODES = {
    mix5: { n: 5, label: 'Schnelltest' },
    mix10: { n: 10, label: 'Semester-Mix' },
    mixinf: { n: Infinity, label: 'Endlos' }
  };
  CHAPTERS.forEach(function (c) {
    MODES['ch-' + c.id] = { n: 5, ch: c.id, label: 'Kapitel ' + c.no };
    MODES['sk-' + c.id] = { sk: c.id, label: 'Skript-Aufgaben Kapitel ' + c.no };
  });

  var run = null, ctx = null, tick = null;

  function levelFor(i, n) {
    if (run.practice) return run.level;
    if (run.queue) return 2;
    if (n === Infinity) return i < 3 ? 1 : i < 8 ? 2 : 3;
    var k = i / Math.max(1, n - 1);
    return k < 0.34 ? 1 : k < 0.7 ? 2 : 3;
  }
  function nextGame() {
    if (run.queue) return run.queue[run.log.length];
    var pool = GAMES.filter(function (g) { return !run.ch || g.ch === run.ch; });
    if (run.practice) return run.practice;
    var recent = run.log.slice(-Math.min(pool.length - 1, 4)).map(function (l) { return l.id; });
    var cand = pool.filter(function (g) { return recent.indexOf(g.id) < 0; });
    /* im Mix: Kapitel möglichst abwechseln */
    if (!run.ch && run.log.length) {
      var lastCh = gameById(run.log[run.log.length - 1].id).ch;
      var c2 = cand.filter(function (g) { return g.ch !== lastCh; });
      if (c2.length) cand = c2;
    }
    return U.pick(cand.length ? cand : pool);
  }

  function show(id) {
    $$('.screen').forEach(function (s) { s.hidden = s.id !== id; });
    window.scrollTo(0, 0);
  }

  function overlay(html, opts) {
    opts = opts || {};
    var ov = $('#overlay'), box = $('#ovBox');
    box.className = 'ov-box ' + (opts.cls || '');
    box.innerHTML = html;
    ov.hidden = false;
    requestAnimationFrame(function () { ov.classList.add('show'); });
    var f = $('[data-focus]', box) || $('button', box);
    setTimeout(function () { if (f) f.focus(); }, 40);
    ov.onkeydown = function (e) { if (e.key === 'Escape' && opts.onEsc) { e.preventDefault(); opts.onEsc(); } };
    return box;
  }
  function closeOverlay() { var ov = $('#overlay'); ov.classList.remove('show'); ov.hidden = true; ov.onkeydown = null; }

  function makeCtx(level, g) {
    var timers = [], listeners = [], won = false, dead = false;
    var c = {
      level: level, sfx: sfx, U: U, M: M, W: W,
      misses: [], fails: 0, locked: false,
      reduce: function () { return store.d.reduce; },
      isDone: function () { return won || dead || c.locked; },
      miss: function (note) {
        c.misses.push(note || g.tip || ''); sfx.err(); updateMissBadge();
        step.miss++; step.note = note || g.tip || '';
        if (!c.locked && step.miss >= (step.budget || 2)) { c.locked = true; c.timeout(failStep, 40); }
      },
      /* Versuche pro Schritt: Auswahl 1, Tafeln 2, Zahlenfelder 3. Danach wird die Lösung aufgedeckt. */
      budget: function (n) { step.budget = step.budget ? Math.min(step.budget, n) : n; },
      onReveal: function (fn) { step.reveal.push(fn); },
      newStep: function (cont) { step = { miss: 0, budget: 0, reveal: [], cont: cont, note: '' }; },
      status: function (t, kind) { var s = $('#status'); s.innerHTML = t || ''; s.className = 'status' + (kind ? ' ' + kind : ''); },
      timeout: function (fn, ms) { var id = setTimeout(function () { if (!dead) fn(); }, ms); timers.push(id); return id; },
      on: function (t, ev, fn, o) { t.addEventListener(ev, fn, o); listeners.push([t, ev, fn, o]); },
      shake: function (node) { if (store.d.reduce) return; node = node || $('#board'); node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); },
      win: function () {
        if (won || dead) return;
        won = true; stopTick();
        if (c.fails) sfx.tap(); else { sfx.win(); if (!store.d.reduce) confetti(40); }
        setTimeout(function () { if (!dead) finishRound(false); }, store.d.reduce ? 300 : 700);
      },
      destroy: function () {
        dead = true;
        timers.forEach(function (id) { clearTimeout(id); });
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      }
    };
    var step = { miss: 0, budget: 0, reveal: [], cont: null, note: '' };
    function failStep() {
      if (dead || won) return;
      c.fails++;
      step.reveal.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
      var board = $('#board'), host = $('.stephost', board) || board;
      host.classList.add('revealed');
      var box = U.el('div', 'revealbox',
        '<p class="rv-h">' + U.icon('i-bulb') + '<b>' + (step.budget === 1 ? 'Leider falsch: nur ein Versuch' : 'Versuche aufgebraucht') + '</b></p>' +
        '<p>Die richtige Lösung ist jetzt markiert. Dieser Schritt zählt nicht als gelöst, Raten lohnt sich also nicht.</p>' +
        (step.note ? '<p class="rv-note">' + step.note + '</p>' : ''));
      var b = U.el('button', 'btn primary', U.icon('i-next') + '<span>Weiter</span>'); b.type = 'button';
      box.appendChild(b);
      if (host === board) board.appendChild(box); else host.parentNode.insertBefore(box, host.nextSibling);
      x0status('Lösung aufgedeckt.', 'warn');
      b.focus();
      b.addEventListener('click', function () {
        box.remove(); host.classList.remove('revealed'); c.locked = false;
        var cont = step.cont; c.newStep(cont);
        if (cont) cont(); else c.win();
      });
    }
    function x0status(t, k) { c.status(t, k); }
    return c;
  }
  function updateMissBadge() { /* Fehleranzeige im Status reicht */ }

  function mount(g, level) {
    if (ctx) ctx.destroy();
    var ch = chap(g.ch);
    ctx = makeCtx(level, g);
    $('#gIcon').innerHTML = '<span class="gico" style="--c1:' + ch.c1 + ';--c2:' + ch.c2 + '">' + gIcon(g) + '</span>';
    $('#gChap').textContent = 'Kapitel ' + ch.no + ' · ' + ch.short;
    $('#gName').textContent = g.name;
    $('#gHow').textContent = typeof g.how === 'function' ? g.how(level) : g.how;
    var lv = $('#gLevel'); lv.dataset.l = g.skript ? 'sk' : level; lv.textContent = g.skript ? 'Skript' : ['', 'Leicht', 'Mittel', 'Schwer'][level];
    $('#btnReroll').hidden = !!g.skript;
    var board = $('#board'); board.innerHTML = ''; board.className = 'board b-' + (g.skript ? 'skript' : g.id);
    ctx.status('');
    run.t0 = Date.now();
    startTick();
    try { g.make(board, level, ctx); }
    catch (e) { console.error(e); board.innerHTML = '<p class="qtext">Diese Aufgabe ließ sich nicht erzeugen. Tippe auf „Neue Aufgabe“.</p>'; }
  }

  function startRound() {
    var i = run.log.length;
    var g = nextGame(), level = levelFor(i, run.n);
    run.cur = { g: g, level: level };
    $('#roundNo').textContent = run.practice ? 'Üben' : run.queue ? g.nr : (i + 1) + (run.n === Infinity ? '' : ' / ' + run.n);
    renderProgress();
    show('play');
    mount(g, level);
  }

  function renderProgress() {
    var p = $('#progress'); p.innerHTML = '';
    if (run.practice || run.n === Infinity || run.n > 24) { p.hidden = true; return; }
    p.hidden = false;
    for (var i = 0; i < run.n; i++) {
      var d = U.el('i'), l = run.log[i];
      if (l) d.className = l.skipped ? 'skip' : 'done';
      else if (i === run.log.length) d.className = 'cur';
      p.appendChild(d);
    }
  }

  function startTick() {
    stopTick();
    var el = $('#tRound');
    el.textContent = '00:00';
    tick = setInterval(function () { el.textContent = fmt((Date.now() - run.t0) / 1000); }, 500);
  }
  function stopTick() { if (tick) clearInterval(tick); tick = null; }
  function fmt(sec) { sec = Math.max(0, Math.floor(sec)); var m = Math.floor(sec / 60), s = sec % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }

  function scoreFor(g, level, sec, misses, fails) {
    if (misses < 0) return { pts: 0, stars: 0 };
    if (fails) return { pts: 10, stars: 0 };
    var par = (g.par || 50) * (0.8 + 0.3 * level);
    var base = 60 + 40 * level;
    var speed = Math.max(0, Math.round(50 * (1 - sec / (par * 2))));
    var pts = Math.max(10, base + speed - 15 * misses);
    var stars = misses === 0 ? (sec <= par ? 3 : 2) : misses <= 2 ? 2 : 1;
    if (misses > 4) stars = 1;
    return { pts: pts, stars: stars };
  }

  function notesOf(list) {
    var seen = {}, out = [];
    list.forEach(function (n) { if (n && !seen[n]) { seen[n] = 1; out.push(n); } });
    return out;
  }
  function notesHtml(notes, max) {
    if (!notes.length) return '';
    return '<div class="notes"><h3>' + U.icon('i-book') + 'Zum Wiederholen</h3><ul>' +
      notes.slice(0, max || 8).map(function (n) { return '<li>' + n + '</li>'; }).join('') + '</ul></div>';
  }
  function starsSvg(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += '<span class="st' + (i < n ? ' on' : '') + '" style="--d:' + (i * 120) + 'ms">' + U.icon('i-star') + '</span>';
    return '<div class="stars">' + s + '</div>';
  }

  function remember(g, level, stars) {
    var r = store.d.g[g.id] || (store.d.g[g.id] = { n: 0, best: [0, 0, 0, 0] });
    r.n++;
    if (stars > (r.best[level] || 0)) r.best[level] = stars;
    store.save();
  }

  function finishRound(skipped) {
    if (!run || !run.cur) return;
    stopTick();
    var g = run.cur.g, level = run.cur.level, sec = (Date.now() - run.t0) / 1000;
    var misses = ctx ? ctx.misses.slice() : [];
    var fails = ctx ? ctx.fails : 0;
    if (ctx) ctx.destroy(); ctx = null;
    var sc = scoreFor(g, level, sec, skipped ? -1 : misses.length, fails);
    if (!skipped) remember(g, level, sc.stars);
    run.score += sc.pts;
    run.log.push({ id: g.id, level: level, pts: sc.pts, stars: sc.stars, skipped: skipped, fails: fails, sec: sec, misses: skipped ? [g.tip] : misses });
    $('#score').textContent = run.score;
    renderProgress();
    if (run.practice) return practiceDone(g, level, sec, sc, skipped, misses, fails);
    var last = run.log.length >= run.n;
    var box = overlay(
      '<div class="ov-ico ' + (skipped || fails ? 'skip' : 'win') + '">' + U.icon(skipped || fails ? 'i-skip' : 'i-check') + '</div>' +
      '<h2>' + (skipped ? 'Übersprungen' : fails ? 'Teilweise aufgedeckt' : U.pick(['Gelöst!', 'Stark!', 'Richtig!', 'Sauber gerechnet!'])) + '</h2>' +
      (skipped ? '' : starsSvg(sc.stars)) +
      '<p class="ov-sub">' + U.esc(g.name) + ' · ' + fmt(sec) + (skipped ? '' : ' · ' + (fails ? fails + (fails === 1 ? ' Schritt aufgedeckt' : ' Schritte aufgedeckt') : misses.length ? misses.length + ' Fehler' : 'fehlerfrei')) + '</p>' +
      '<p class="ov-pts"><b class="num">+' + sc.pts + '</b> Punkte</p>' +
      (g.skript ? '<div class="notes sol"><h3>' + U.icon('i-book') + 'Lösungsweg ' + g.nr + '</h3><div>' + g.tip + '</div></div>' : notesHtml(notesOf(skipped ? [g.tip] : misses), 3)) +
      '<div class="ov-actions">' +
      (run.n === Infinity ? '<button class="btn ghost" type="button" data-end>' + U.icon('i-flag') + '<span>Beenden</span></button>' : '') +
      (run.queue && !last ? '<button class="btn ghost" type="button" data-end>' + U.icon('i-flag') + '<span>Beenden</span></button>' : '') +
      '<button class="btn primary" type="button" data-focus data-next>' + U.icon(last ? 'i-flag' : 'i-next') + '<span>' + (last ? 'Zur Auswertung' : run.queue ? 'Weiter mit ' + run.queue[run.log.length].nr : 'Nächste Aufgabe') + '</span></button></div>',
      { cls: 'pop', onEsc: function () { next(); } });
    function next() { closeOverlay(); if (last) endRun(); else startRound(); }
    $('[data-next]', box).addEventListener('click', next);
    var e = $('[data-end]', box); if (e) e.addEventListener('click', function () { closeOverlay(); endRun(); });
  }

  function practiceDone(g, level, sec, sc, skipped, misses, fails) {
    var box = overlay(
      '<div class="ov-ico ' + (skipped || fails ? 'skip' : 'win') + '">' + U.icon(skipped || fails ? 'i-skip' : 'i-check') + '</div>' +
      '<h2>' + (skipped ? 'Übersprungen' : fails ? 'Teilweise aufgedeckt' : 'Geschafft!') + '</h2>' +
      (skipped ? '' : starsSvg(sc.stars)) +
      '<p class="ov-sub">' + U.esc(g.name) + ' · ' + ['', 'Leicht', 'Mittel', 'Schwer'][level] + ' · ' + fmt(sec) + '</p>' +
      notesHtml(notesOf(skipped ? [g.tip] : misses), 4) +
      '<div class="ov-actions"><button class="btn ghost" type="button" data-menu>' + U.icon('i-home') + '<span>Menü</span></button>' +
      (level < 3 && !skipped && !fails ? '<button class="btn ghost" type="button" data-up>' + U.icon('i-up') + '<span>Schwerer</span></button>' : '') +
      '<button class="btn primary" type="button" data-focus data-again>' + U.icon('i-restart') + '<span>Noch mal</span></button></div>',
      { cls: 'pop', onEsc: function () { closeOverlay(); toMenu(); } });
    $('[data-menu]', box).addEventListener('click', function () { closeOverlay(); toMenu(); });
    $('[data-again]', box).addEventListener('click', function () { closeOverlay(); practice(g.id, level); });
    var up = $('[data-up]', box); if (up) up.addEventListener('click', function () { closeOverlay(); practice(g.id, level + 1); });
  }

  function endRun() {
    stopTick();
    var r = run, best = store.d.best[r.mode] || 0, solved = r.log.filter(function (l) { return !l.skipped && !l.fails; }).length;
    var rec = r.score > best && solved > 0;
    if (rec) { store.d.best[r.mode] = r.score; store.save(); }
    var rows = r.log.map(function (l, i) {
      var g = gameById(l.id), ch = chap(g.ch);
      return '<li><span class="gico sm" style="--c1:' + ch.c1 + ';--c2:' + ch.c2 + '">' + gIcon(g) + '</span><span class="r-name">' + (g.skript ? '' : (i + 1) + '. ') + U.esc(g.name) + '</span>' +
        '<span class="r-st">' + (l.skipped ? '–' : '<span class="mini-stars">' + '★★★'.slice(0, l.stars).replace(/★/g, U.icon('i-star')) + '</span>') + '</span><b class="num">' + l.pts + '</b></li>';
    }).join('');
    var notes = notesOf([].concat.apply([], r.log.map(function (l) { return l.misses || []; })));
    var box = overlay(
      '<div class="ov-ico trophy">' + U.icon('i-cap') + '</div>' +
      '<h2>' + (rec ? 'Neuer Rekord!' : 'Runde geschafft') + '</h2>' +
      '<p class="ov-sub">' + U.esc(MODES[r.mode].label) + ' · ' + solved + ' von ' + r.log.length + ' gelöst</p>' +
      '<p class="ov-total"><b class="num" data-count="' + r.score + '">0</b><span>Punkte</span></p>' +
      (best && !rec ? '<p class="ov-sub">Rekord: ' + best + '</p>' : '') +
      '<ul class="results">' + rows + '</ul>' +
      notesHtml(notes, 10) +
      '<div class="ov-actions"><button class="btn ghost" type="button" data-menu>' + U.icon('i-home') + '<span>Menü</span></button>' +
      '<button class="btn primary" type="button" data-focus data-again>' + U.icon('i-restart') + '<span>Noch eine Runde</span></button></div>',
      { cls: 'pop wide', onEsc: function () { closeOverlay(); toMenu(); } });
    countUp($('[data-count]', box));
    if (rec) { sfx.big(); if (!store.d.reduce) confetti(120); }
    $('[data-menu]', box).addEventListener('click', function () { closeOverlay(); toMenu(); });
    $('[data-again]', box).addEventListener('click', function () { closeOverlay(); startMode(r.mode); });
  }

  function countUp(node) {
    var to = Number(node.dataset.count), t0 = performance.now();
    if (store.d.reduce) { node.textContent = to; return; }
    (function f(t) { var k = Math.min(1, (t - t0) / 800); node.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0);
  }

  function startTasks(ch, nr) {
    var list = TASKS.filter(function (t) { return t.ch === ch; }), from = 0;
    list.forEach(function (t, i) { if (t.nr === nr) from = i; });
    var q = list.slice(from);
    run = { mode: 'sk-' + ch, n: q.length, queue: q, ch: ch, log: [], score: 0 };
    $('#score').textContent = '0';
    $('#btnSkip').hidden = false;
    startRound();
  }
  function startMode(mode) {
    var m = MODES[mode];
    if (m.sk) return startTasks(m.sk, null);
    run = { mode: mode, n: m.n, ch: m.ch || null, log: [], score: 0 };
    $('#score').textContent = '0';
    $('#btnSkip').hidden = false;
    startRound();
  }
  function practice(id, level) {
    var g = gameById(id);
    run = { mode: 'practice', practice: g, level: level || store.d.plevel, n: 1, ch: null, log: [], score: 0 };
    $('#score').textContent = '0';
    startRound();
  }

  function toMenu() {
    if (ctx) ctx.destroy(); ctx = null; stopTick(); run = null;
    renderMenu();
    show('menu');
  }

  /* ---------- Menü ---------- */
  function starsOf(g) { var r = store.d.g[g.id]; if (!r) return 0; return Math.max(r.best[1] || 0, 0) + Math.max(r.best[2] || 0, 0) + Math.max(r.best[3] || 0, 0); }
  function renderMenu() {
    $('#gameCount').textContent = GAMES.length;
    var bm = store.d.best.mix10;
    $('#bestMix').textContent = bm ? 'Rekord Semester-Mix: ' + bm + ' Punkte' : '';
    var host = $('#chapters'); host.innerHTML = '';
    CHAPTERS.forEach(function (c) {
      var gs = GAMES.filter(function (g) { return g.ch === c.id; });
      var got = gs.reduce(function (s, g) { return s + starsOf(g); }, 0), max = gs.length * 9;
      var card = U.el('section', 'chapter');
      card.style.setProperty('--c1', c.c1); card.style.setProperty('--c2', c.c2);
      card.innerHTML =
        '<div class="ch-head"><span class="ch-ico">' + U.icon('c-' + c.id) + '</span>' +
        '<div class="ch-t"><span class="ch-no">Kapitel ' + c.no + '</span><h3>' + U.esc(c.name) + '</h3>' +
        '<div class="ch-bar" role="progressbar" aria-label="Sterne in Kapitel ' + c.no + '" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="' + got + '"><i style="width:' + (max ? Math.round(100 * got / max) : 0) + '%"></i></div>' +
        '<span class="ch-stars">' + U.icon('i-star') + got + ' / ' + max + ' Sterne</span></div></div>' +
        '<ul class="ch-games">' + gs.map(function (g) {
          var r = store.d.g[g.id], b = r ? r.best : [0, 0, 0, 0];
          return '<li><button type="button" class="gtile" data-game="' + g.id + '"><span class="gico sm">' + U.icon('g-' + g.id) + '</span>' +
            '<span class="gt-t"><b>' + U.esc(g.name) + '</b><small>' + U.esc(g.short) + '</small></span>' +
            '<span class="gt-lv" aria-label="Bestwerte">' + [1, 2, 3].map(function (l) { return '<i class="s' + (b[l] || 0) + '" title="' + ['', 'Leicht', 'Mittel', 'Schwer'][l] + ': ' + (b[l] || 0) + ' Sterne"></i>'; }).join('') + '</span></button></li>';
        }).join('') + '</ul>' +
        '<button class="btn primary ch-play" type="button" data-mode="ch-' + c.id + '">' + U.icon('i-play') + '<span>Kapitel ' + c.no + ' spielen</span></button>';
      host.appendChild(card);
    });
    renderTasks();
  }

  /* ---------- Skript-Aufgaben ---------- */
  function taskStars(t) { var r = store.d.g[t.id]; return r ? Math.max(r.best[1] || 0, r.best[2] || 0, r.best[3] || 0) : 0; }
  function renderTasks() {
    var host = $('#skript'); if (!host) return;
    host.innerHTML = '';
    var total = 0, done = 0;
    CHAPTERS.forEach(function (c) {
      var ts = TASKS.filter(function (t) { return t.ch === c.id; });
      if (!ts.length) return;
      var d = ts.filter(function (t) { return taskStars(t) > 0; }).length;
      total += ts.length; done += d;
      var card = U.el('section', 'chapter skcard');
      card.style.setProperty('--c1', c.c1); card.style.setProperty('--c2', c.c2);
      card.innerHTML =
        '<div class="ch-head"><span class="ch-ico">' + U.icon('c-' + c.id) + '</span>' +
        '<div class="ch-t"><span class="ch-no">Skript 7.' + c.no + ' · Kapitel ' + c.no + '</span><h3>' + U.esc(c.name) + '</h3>' +
        '<div class="ch-bar" role="progressbar" aria-label="Gelöste Skript-Aufgaben Kapitel ' + c.no + '" aria-valuemin="0" aria-valuemax="' + ts.length + '" aria-valuenow="' + d + '"><i style="width:' + Math.round(100 * d / ts.length) + '%"></i></div>' +
        '<span class="ch-stars">' + U.icon('i-check') + d + ' / ' + ts.length + ' gelöst</span></div></div>' +
        '<ul class="sk-list">' + ts.map(function (t) {
          var s = taskStars(t);
          return '<li><button type="button" class="sk-chip' + (s ? ' done s' + s : '') + '" data-task="' + t.nr + '" data-ch="' + c.id + '" title="' + U.esc(t.short) + '">' +
            '<b>' + t.nr + '</b><small>' + U.esc(t.short) + '</small>' + (s ? U.icon('i-check', 'sk-ok') : '') + '</button></li>';
        }).join('') + '</ul>' +
        '<button class="btn primary ch-play" type="button" data-mode="sk-' + c.id + '">' + U.icon('i-play') + '<span>Alle der Reihe nach</span></button>';
      host.appendChild(card);
    });
    var cnt = $('#skCount'); if (cnt) cnt.textContent = done + ' von ' + total + ' gelöst';
  }

  function confetti(n) {
    var cv = $('#fx'), g = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; g.scale(dpr, dpr);
    var cols = ['#ffe08a', '#5eead4', '#ff9ad5', '#a5b4fc', '#fdba74', '#86efac'];
    var ps = []; for (var i = 0; i < n; i++) ps.push({ x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.45, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 10 - 4, r: Math.random() * 6, c: U.pick(cols), s: 4 + Math.random() * 5, life: 0 });
    var t0 = performance.now();
    (function frame(t) {
      g.clearRect(0, 0, innerWidth, innerHeight);
      var alive = false;
      ps.forEach(function (p) {
        p.vy += 0.3; p.x += p.vx; p.y += p.vy; p.r += 0.12; p.life++;
        if (p.y < innerHeight + 20) alive = true;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - p.life / 110); g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
      });
      if (alive && t - t0 < 2200) requestAnimationFrame(frame); else g.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  function floaters() {
    var host = $('#floaters'); if (!host) return;
    var sy = ['∀', '∃', '∑', '∫', 'π', '√', '∞', '≡', '∈', '∪', '∩', '¬', '∧', '∨', 'λ', 'ℤ', 'ℝ', 'x²', 'f′', 'det'];
    for (var i = 0; i < 16; i++) {
      var s = U.el('i', '', sy[i % sy.length]);
      s.style.left = (Math.random() * 100) + '%'; s.style.top = (Math.random() * 100) + '%';
      s.style.fontSize = (18 + Math.random() * 30) + 'px';
      s.style.animationDelay = (-Math.random() * 30) + 's'; s.style.animationDuration = (22 + Math.random() * 20) + 's';
      host.appendChild(s);
    }
  }

  function syncSettings() {
    var s = store.d.sound;
    $('#btnSound').setAttribute('aria-pressed', s); $('#btnSound .lbl').textContent = s ? 'Ton an' : 'Ton aus';
    $('#btnSound use').setAttribute('href', s ? '#i-sound' : '#i-mute');
    $('#hudSound').setAttribute('aria-pressed', s); $('#hudSound use').setAttribute('href', s ? '#i-sound' : '#i-mute');
    $('#btnMotion').setAttribute('aria-pressed', store.d.reduce); $('#btnMotion .lbl').textContent = store.d.reduce ? 'Animationen aus' : 'Animationen an';
    document.documentElement.classList.toggle('reduce', store.d.reduce);
    $$('[data-plevel]').forEach(function (b) { b.setAttribute('aria-checked', String(Number(b.dataset.plevel) === store.d.plevel)); });
  }

  function showTip() {
    if (!run || !run.cur) return;
    var g = run.cur.g;
    /* Skript-Aufgaben: Der Merkzettel ist der komplette Lösungsweg. Vorher ansehen = Aufgabe gilt als aufgedeckt. */
    if (g.skript && ctx && !ctx.isDone() && !ctx.peeked) {
      var ask = overlay('<div class="ov-ico tip">' + U.icon('i-bulb') + '</div><h2>Lösungsweg ansehen?</h2>' +
        '<p class="ov-sub">Der Merkzettel zeigt bei Skript-Aufgaben die komplette Lösung. Wenn du ihn jetzt öffnest, gilt die Aufgabe als aufgedeckt und bekommt keinen Haken.</p>' +
        '<div class="ov-actions"><button class="btn ghost" type="button" data-peek>Trotzdem zeigen</button><button class="btn primary" type="button" data-focus data-close>' + U.icon('i-play') + '<span>Selbst lösen</span></button></div>', { cls: 'pop', onEsc: closeOverlay });
      $('[data-close]', ask).addEventListener('click', closeOverlay);
      $('[data-peek]', ask).addEventListener('click', function () { ctx.peeked = true; ctx.fails++; closeOverlay(); showTip(); });
      return;
    }
    var box = overlay('<div class="ov-ico tip">' + U.icon('i-bulb') + '</div><h2>' + (g.skript ? 'Lösungsweg ' + g.nr : 'Merkzettel') + '</h2><div class="tipbody">' + (g.tip || '') + '</div>' +
      '<div class="ov-actions"><button class="btn primary" type="button" data-focus data-close>' + U.icon('i-check') + '<span>Weiter</span></button></div>', { cls: 'pop', onEsc: closeOverlay });
    $('[data-close]', box).addEventListener('click', closeOverlay);
  }

  function start() {
    floaters();
    syncSettings();
    renderMenu();
    document.addEventListener('click', function (e) {
      var m = e.target.closest('[data-mode]'); if (m) { sfx.tap(); startMode(m.dataset.mode); return; }
      var t = e.target.closest('[data-game]'); if (t) { sfx.tap(); practice(t.dataset.game, store.d.plevel); return; }
      var tk = e.target.closest('[data-task]'); if (tk) { sfx.tap(); startTasks(tk.dataset.ch, tk.dataset.task); return; }
      var pl = e.target.closest('[data-plevel]'); if (pl) { store.d.plevel = Number(pl.dataset.plevel); store.save(); syncSettings(); }
    });
    $('#btnSound').addEventListener('click', function () { store.d.sound = !store.d.sound; store.save(); syncSettings(); sfx.tap(); });
    $('#hudSound').addEventListener('click', function () { store.d.sound = !store.d.sound; store.save(); syncSettings(); });
    $('#btnMotion').addEventListener('click', function () { store.d.reduce = !store.d.reduce; store.d.reduceSet = true; store.save(); syncSettings(); });
    $('#btnHome').addEventListener('click', function () {
      if (run && !run.practice && run.log.length) {
        var box = overlay('<h2>Runde beenden?</h2><p class="ov-sub">Deine bisherigen Punkte werden ausgewertet.</p><div class="ov-actions"><button class="btn ghost" type="button" data-stay>Weiterspielen</button><button class="btn primary" type="button" data-focus data-quit>' + U.icon('i-flag') + '<span>Beenden</span></button></div>', { cls: 'pop', onEsc: closeOverlay });
        $('[data-stay]', box).addEventListener('click', closeOverlay);
        $('[data-quit]', box).addEventListener('click', function () { closeOverlay(); if (ctx) ctx.destroy(); ctx = null; endRun(); });
      } else toMenu();
    });
    $('#btnSkip').addEventListener('click', function () { if (ctx && !ctx.isDone()) finishRound(true); });
    $('#btnReroll').addEventListener('click', function () { if (run && run.cur && ctx && !ctx.isDone()) { sfx.tap(); var m = ctx.misses.slice(), f = ctx.fails; mount(run.cur.g, run.cur.level); ctx.misses = m; ctx.fails = f; } });
    $('#btnTip').addEventListener('click', showTip);
  }

  window.MA = { U: U, M: M, W: W, chapters: CHAPTERS, games: GAMES, register: function (g) { GAMES.push(g); },
    task: function (t) { TASKS.push(t); }, start: start, store: store };
})();
