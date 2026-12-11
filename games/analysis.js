/* Kapitel 5 – Analysis einer Veränderlichen
   Ableitungs-Duell, Grenzwert-Rennen, Kurven-Detektiv, Stammfunktions-Puzzle. */
(function () {
  'use strict';
  var MA = window.MA, U = MA.U, W = MA.W, M = MA.M, $$ = U.$$;

  /* c · body, mit c = 1 → body, −1 → −body; first = erstes Glied */
  function t(c, body, first) {
    if (!c) return '';
    var s = c < 0 ? (first ? '−' : ' − ') : (first ? '' : ' + '), a = Math.abs(c);
    return s + (body ? (a === 1 ? '' : a) + body : String(a));
  }
  function xp(n) { return n === 0 ? '' : n === 1 ? 'x' : 'x<sup>' + n + '</sup>'; }
  function ek(k, inner) { return 'e<sup>' + (inner || ((k === 1 ? '' : k === -1 ? '−' : k) + 'x')) + '</sup>'; }
  function lin(a, b) { return (a === 1 ? '' : a === -1 ? '−' : a) + 'x' + (b ? (b < 0 ? ' − ' + -b : ' + ' + b) : ''); }
  function opts(right, wrong) {
    var seen = {}, out = [{ html: right, ok: true }]; seen[right] = 1;
    wrong.forEach(function (w) { if (!seen[w] && out.length < 4) { seen[w] = 1; out.push({ html: w }); } });
    return U.shuffle(out);
  }

  /* =============== Ableitungs-Duell =============== */
  var DER = {
    poly: function () {
      var n = U.range(3, 5), m = U.range(1, n - 1), a = U.nz(-5, 5), b = U.nz(-6, 6), c = U.nz(-9, 9);
      var f = t(a, xp(n), true) + t(b, xp(m)) + t(c, '');
      var d = t(a * n, xp(n - 1), true) + t(b * m, xp(m - 1));
      return { f: f, d: d, w: [t(a * n, xp(n), true) + t(b * m, xp(m)), d + t(c, ''), t(a, xp(n - 1), true) + t(b, xp(m - 1)), t(a * n, xp(n - 1), true) + t(b * m, xp(m))], note: 'Potenzregel: (xⁿ)′ = n·xⁿ⁻¹, Konstanten fallen weg.' };
    },
    trig: function () {
      var a = U.nz(-4, 4), b = U.nz(-4, 4);
      return { f: t(a, 'sin x', true) + t(b, 'cos x'), d: t(a, 'cos x', true) + t(-b, 'sin x'), w: [t(a, 'cos x', true) + t(b, 'sin x'), t(-a, 'cos x', true) + t(b, 'sin x'), t(a, 'cos x', true) + t(-b, 'cos x')], note: '(sin x)′ = cos x, (cos x)′ = −sin x.' };
    },
    exp: function () {
      var k = U.pick([-3, -2, 2, 3, 4, 5]), a = U.nz(-3, 3);
      return { f: t(a, ek(k), true), d: t(a * k, ek(k), true), w: [t(a, ek(k), true), t(a * k, 'x' + ek(0, (k === 1 ? '' : k) + 'x − 1'), true), t(a * k, ek(k - 1 || 2), true)], note: 'Kettenregel: (e^(kx))′ = k · e^(kx).' };
    },
    prodExp: function () {
      var n = U.range(2, 3), k = U.pick([-2, 2, 3]);
      var d = '(' + t(n, xp(n - 1), true) + t(k, xp(n)) + ') · ' + ek(k);
      return { f: xp(n) + ' · ' + ek(k), d: d, w: [t(n * k, xp(n - 1), true) + ' · ' + ek(k), t(n, xp(n - 1), true) + ' · ' + ek(k), '(' + t(n, xp(n - 1), true) + ' + ' + xp(n) + ') · ' + ek(k)], note: 'Produktregel: (u·v)′ = u′·v + u·v′. Bei e^(kx) die innere Ableitung k nicht vergessen.' };
    },
    chainSin: function () {
      var a = U.pick([2, 3, 4, 5, 7]), b = U.nz(-5, 5), inner = lin(a, b);
      return { f: 'sin(' + inner + ')', d: a + ' cos(' + inner + ')', w: ['cos(' + inner + ')', '−' + a + ' cos(' + inner + ')', a + ' cos(' + a + ')', '−cos(' + inner + ')'], note: 'Kettenregel: äußere Ableitung · innere Ableitung, (sin(ax+b))′ = a·cos(ax+b).' };
    },
    chainPow: function () {
      var a = U.pick([2, 3, 4]), b = U.nz(-5, 5), n = U.range(3, 6), inner = lin(a, b);
      return { f: '(' + inner + ')<sup>' + n + '</sup>', d: (n * a) + '(' + inner + ')<sup>' + (n - 1) + '</sup>', w: [n + '(' + inner + ')<sup>' + (n - 1) + '</sup>', (n * a) + '(' + inner + ')<sup>' + n + '</sup>', a + '(' + inner + ')<sup>' + (n - 1) + '</sup>'], note: 'Kettenregel: ((ax+b)ⁿ)′ = n·(ax+b)ⁿ⁻¹ · a.' };
    },
    chainLn: function () {
      var a = U.pick([1, 2, 3]), b = U.range(1, 6), inner = t(a, xp(2), true) + t(b, '');
      return { f: 'ln(' + inner + ')', d: M.frac((2 * a === 1 ? '' : 2 * a) + 'x', inner), w: [M.frac('1', inner), M.frac(2 * a, inner), (2 * a) + 'x · ln(' + inner + ')'], note: '(ln(g(x)))′ = g′(x) / g(x).' };
    },
    quot: function () {
      var a = U.nz(-5, 5), b = U.nz(-4, 4);
      var num = 'x<sup>2</sup>' + t(2 * b, 'x') + t(-a, ''), den = '(' + lin(1, b) + ')<sup>2</sup>';
      return { f: M.frac('x<sup>2</sup>' + t(a, ''), lin(1, b)), d: M.frac(num, den), w: [M.frac('x<sup>2</sup>' + t(2 * b, 'x') + t(a, ''), den), '2x', M.frac(num, lin(1, b)), M.frac('x<sup>2</sup>' + t(-2 * b, 'x') + t(-a, ''), den)], note: 'Quotientenregel: (u/v)′ = (u′·v − u·v′) / v².' };
    },
    xx: function () {
      return { f: 'x<sup>x</sup>  (x > 0)', d: 'x<sup>x</sup> (ln x + 1)', w: ['x · x<sup>x−1</sup>', 'x<sup>x</sup> ln x', 'x<sup>x</sup>'], note: 'x^x = e^(x·ln x) schreiben, dann Kettenregel: (x^x)′ = x^x · (ln x + 1).' };
    },
    prodSin: function () {
      var n = U.range(2, 3), k = U.pick([2, 3, 5]);
      return { f: xp(n) + ' sin(' + k + 'x)', d: t(n, xp(n - 1), true) + ' sin(' + k + 'x)' + t(k, xp(n)) + ' cos(' + k + 'x)', w: [t(n * k, xp(n - 1), true) + ' cos(' + k + 'x)', t(n, xp(n - 1), true) + ' sin(' + k + 'x) + ' + xp(n) + ' cos(' + k + 'x)', t(n, xp(n - 1), true) + ' sin(' + k + 'x)' + t(-k, xp(n)) + ' cos(' + k + 'x)'], note: 'Produktregel + Kettenregel: (xⁿ · sin(kx))′ = n·xⁿ⁻¹ sin(kx) + xⁿ · k·cos(kx).' };
    },
    expSq: function () {
      var a = U.pick([2, 3, -1]);
      var inner = (a === -1 ? '−' : a) + 'x<sup>2</sup>';
      return { f: 'e<sup>' + inner + '</sup>', d: (2 * a) + 'x e<sup>' + inner + '</sup>', w: ['e<sup>' + inner + '</sup>', inner + ' e<sup>' + inner + '</sup>', (2 * a) + 'x e<sup>' + (2 * a) + 'x</sup>'], note: 'Kettenregel: (e^(g(x)))′ = g′(x) · e^(g(x)).' };
    }
  };
  MA.register({
    id: 'ableitung', ch: 'analysis', name: 'Ableitungs-Duell', short: 'Die richtige Ableitung finden', par: 45,
    how: 'Welche Karte ist die Ableitung f′(x)? Achtung, die falschen Karten enthalten typische Fehler.',
    tip: '<b>Ableitungsregeln:</b><br>(xⁿ)′ = n xⁿ⁻¹, (eˣ)′ = eˣ, (ln x)′ = 1/x<br>(sin x)′ = cos x, (cos x)′ = −sin x<br>Produkt: (uv)′ = u′v + uv′<br>Quotient: (u/v)′ = (u′v − uv′)/v²<br>Kette: (f(g(x)))′ = f′(g(x)) · g′(x)',
    make: function (board, level, x) {
      var pool = level === 1 ? ['poly', 'trig', 'exp'] : level === 2 ? ['prodExp', 'chainSin', 'chainPow', 'chainLn', 'exp'] : ['quot', 'xx', 'prodSin', 'expSq', 'chainLn', 'prodExp'];
      var picks = U.sample(pool, 3);
      W.steps(board, x, picks.map(function (k) {
        return function (host, next) {
          var d = DER[k]();
          W.q(host, 'f(x) = <b class="expr big">' + d.f + '</b><br>Welche Funktion ist f′(x)?');
          W.choice(host, x, opts(d.d, d.w).map(function (o) { o.html = '<span class="expr">' + o.html + '</span>'; return o; }), { note: d.note, onOk: next });
        };
      }));
    }
  });

  /* =============== Grenzwert-Rennen =============== */
  function seqTask() {
    var p = U.range(1, 3), q = U.range(1, 3), a = U.nz(-5, 6), b = U.nz(-4, 5), c = U.nz(-7, 7), d = U.nz(-7, 7);
    var num = t(a, p === 1 ? 'n' : 'n<sup>' + p + '</sup>', true) + t(c, ''), den = t(b, q === 1 ? 'n' : 'n<sup>' + q + '</sup>', true) + t(d, '');
    var lim = p < q ? '0' : p === q ? M.q(a, b) : (a / b > 0 ? '+∞' : '−∞');
    var o = ['0', M.q(a, b), '+∞', '−∞'];
    if (o.indexOf(lim) < 0) o[1] = lim;
    if (M.q(a, b) === '0') o[1] = M.q(c, d);
    return {
      q: 'lim<sub>n→∞</sub> ' + M.frac(num, den), o: U.shuffle(o.filter(function (v, i) { return o.indexOf(v) === i; })).map(function (v) { return { html: v, ok: v === lim }; }),
      note: 'Bei Brüchen von Polynomen durch die höchste Potenz des Nenners teilen: Zählergrad < Nennergrad → 0, gleich → Quotient der Leitkoeffizienten, größer → ±∞.'
    };
  }
  var SERIES = [
    { s: '∑<sub>n=1</sub><sup>∞</sup> 1/n', k: false, note: 'Die harmonische Reihe ∑ 1/n divergiert, obwohl 1/n → 0.' },
    { s: '∑<sub>n=1</sub><sup>∞</sup> 1/n<sup>2</sup>', k: true, note: '∑ 1/n² konvergiert (Grenzwert π²/6).' },
    { s: '∑<sub>n=1</sub><sup>∞</sup> (−1)<sup>n</sup>/n', k: true, note: 'Leibniz-Kriterium: alternierend, Glieder fallen monoton gegen 0 ⇒ konvergent.' },
    { s: '∑<sub>n=1</sub><sup>∞</sup> n/(n+1)', k: false, note: 'Die Glieder n/(n+1) gehen gegen 1, nicht gegen 0 ⇒ divergent.' },
    { s: '∑<sub>n=0</sub><sup>∞</sup> (1/2)<sup>n</sup>', k: true, note: 'Geometrische Reihe mit |q| < 1 konvergiert gegen 1/(1 − q).' },
    { s: '∑<sub>n=1</sub><sup>∞</sup> 1/√n', k: false, note: '∑ 1/n^α konvergiert nur für α > 1; hier ist α = 1/2.' },
    { s: '∑<sub>n=0</sub><sup>∞</sup> 3<sup>n</sup>/n!', k: true, note: 'Quotientenkriterium: aₙ₊₁/aₙ = 3/(n+1) → 0 < 1 ⇒ konvergent (Wert e³).' },
    { s: '∑<sub>n=0</sub><sup>∞</sup> 2<sup>n</sup>', k: false, note: 'Geometrische Reihe mit |q| ≥ 1 divergiert.' }
  ];
  MA.register({
    id: 'grenzwert', ch: 'analysis', name: 'Grenzwert-Rennen', short: 'Folgen, Reihen, Grenzwerte', par: 50,
    how: 'Bestimme Grenzwerte und entscheide über Konvergenz.',
    tip: '<b>Grenzwerte:</b><br>Polynom-Bruch: durch höchste Nenner-Potenz teilen.<br>Geometrische Reihe: ∑ qⁿ = 1/(1 − q) für |q| < 1.<br>(1 + a/n)ⁿ → eᵃ<br>√(n² + an) − n → a/2 (mit √(n² + an) + n erweitern)<br>L’Hospital bei 0/0 oder ∞/∞: lim f/g = lim f′/g′.',
    make: function (board, level, x) {
      var steps = [];
      function sStep(host, next) { var s = seqTask(); W.q(host, 'Bestimme den Grenzwert:<br><b class="expr big">' + s.q + '</b>'); W.choice(host, x, s.o, { note: s.note, cols: 2, onOk: next }); }
      function geo(host, next) {
        var den = U.range(2, 6), num = U.nz(-(den - 1), den - 1);
        W.q(host, 'Berechne die geometrische Reihe:<br><b class="expr big">∑<sub>n=0</sub><sup>∞</sup> (' + M.q(num, den) + ')<sup>n</sup></b>');
        W.num(host, x, 'Wert =', den / (den - num), { note: 'Geometrische Reihe: ∑ qⁿ = 1/(1 − q) für |q| < 1. Brüche als a/b eingeben.', onOk: next });
      }
      function ser(host, next) {
        var s = U.pick(SERIES);
        W.q(host, 'Konvergiert die Reihe?<br><b class="expr big">' + s.s + '</b>');
        W.choice(host, x, [{ html: 'Konvergent', ok: s.k }, { html: 'Divergent', ok: !s.k }], { note: s.note, cols: 2, onOk: next });
      }
      function eLim(host, next) {
        var a = U.nz(-3, 4);
        W.q(host, 'Bestimme den Grenzwert:<br><b class="expr big">lim<sub>n→∞</sub> (1 ' + (a < 0 ? '−' : '+') + ' ' + M.frac(Math.abs(a), 'n') + ')<sup>n</sup></b>');
        W.choice(host, x, opts(a === 1 ? 'e' : 'e<sup>' + M.n(a) + '</sup>', ['1', '∞', 'e', 'e<sup>' + (a + 1) + '</sup>', '0']), { note: '(1 + a/n)ⁿ → eᵃ. Der Grenzwert ist nicht 1, weil der Exponent mitwächst.', cols: 2, onOk: next });
      }
      function sqrtLim(host, next) {
        var a = U.nz(-6, 6), b = U.range(1, 5);
        W.q(host, 'Bestimme den Grenzwert:<br><b class="expr big">lim<sub>n→∞</sub> (√(n<sup>2</sup> ' + (a < 0 ? '−' : '+') + ' ' + (Math.abs(a) === 1 ? '' : Math.abs(a)) + 'n + ' + b + ') − n)</b>');
        W.num(host, x, 'Grenzwert =', a / 2, { note: 'Mit (√(n² + an + b) + n) erweitern: (an + b)/(√(n² + an + b) + n) → a/2.', onOk: next });
      }
      function hosp(host, next) {
        var k = U.range(2, 5), m = U.range(2, 5);
        var T = U.pick([
          { q: M.frac('sin(' + k + 'x)', 'x'), at: '0', v: k, note: 'L’Hospital (0/0): (sin(kx))′/(x)′ = k·cos(kx) → k.' },
          { q: M.frac('e<sup>' + k + 'x</sup> − 1', m + 'x'), at: '0', v: k / m, note: 'L’Hospital (0/0): k·e^(kx)/m → k/m.' },
          { q: M.frac('ln x', 'x − 1'), at: '1', v: 1, note: 'L’Hospital (0/0): (1/x)/1 → 1.' },
          { q: M.frac('1', 'e<sup>x</sup> − 1') + ' − ' + M.frac('1', 'x'), at: '0', v: -0.5, note: 'Auf einen Bruch bringen: (x − eˣ + 1)/(x(eˣ − 1)), dann zweimal L’Hospital → −1/2.' },
          { q: M.frac('x<sup>2</sup> − ' + (k * k), 'x − ' + k), at: String(k), v: 2 * k, note: 'Kürzen (3. binomische Formel) oder L’Hospital: 2x/1 → 2k.' }
        ]);
        W.q(host, 'Bestimme den Grenzwert:<br><b class="expr big">lim<sub>x→' + T.at + '</sub> ' + T.q + '</b>');
        W.num(host, x, 'Grenzwert =', T.v, { note: T.note, onOk: next });
      }
      if (level === 1) steps = [sStep, sStep, ser];
      else if (level === 2) steps = [sStep, geo, U.pick([ser, eLim])];
      else steps = [sqrtLim, hosp, U.pick([geo, eLim, ser])];
      W.steps(board, x, steps);
    }
  });

  /* =============== Kurven-Detektiv =============== */
  function plot(fn, cls, opt) {
    opt = opt || {};
    var X0 = opt.x0 != null ? opt.x0 : -4, X1 = opt.x1 != null ? opt.x1 : 4, N = 120, ys = [];
    for (var i = 0; i <= N; i++) ys.push(fn(X0 + (X1 - X0) * i / N));
    var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
    if (opt.y) { lo = opt.y[0]; hi = opt.y[1]; }
    var pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad;
    if (lo > -1) lo = -1; if (hi < 1) hi = 1;
    var Wd = 220, H = 150;
    var sx = function (v) { return (v - X0) / (X1 - X0) * Wd; }, sy = function (v) { return H - (v - lo) / (hi - lo) * H; };
    var d = ys.map(function (y, i) { return (i ? 'L' : 'M') + sx(X0 + (X1 - X0) * i / N).toFixed(1) + ' ' + Math.max(-50, Math.min(H + 50, sy(y))).toFixed(1); }).join('');
    var grid = '';
    var ay = Math.min(H - 4, Math.max(12, sy(0)));
    for (var g = Math.ceil(X0); g <= X1; g++) {
      grid += '<line x1="' + sx(g) + '" y1="0" x2="' + sx(g) + '" y2="' + H + '" class="pgrid"/>';
      if (opt.ticks && g !== 0) grid += '<text x="' + sx(g) + '" y="' + (ay > H - 16 ? ay - 5 : ay + 13) + '" class="ptick">' + M.n(g) + '</text>';
    }
    return '<svg class="plot ' + (cls || '') + '" viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="Funktionsgraph">' + grid +
      '<line x1="0" y1="' + sy(0) + '" x2="' + Wd + '" y2="' + sy(0) + '" class="paxis"/><line x1="' + sx(0) + '" y1="0" x2="' + sx(0) + '" y2="' + H + '" class="paxis"/>' +
      '<path d="' + d + '" class="pline"/></svg>';
  }
  MA.register({
    id: 'graph', ch: 'analysis', name: 'Kurven-Detektiv', short: 'Graph von f und f′ zuordnen, Extrema', par: 60,
    how: 'Lies am Graphen ab: Wo steigt f, wo fällt f, wo liegen Hoch- und Tiefpunkte?',
    tip: '<b>f und f′:</b><br>f steigt ⇔ f′ > 0, f fällt ⇔ f′ < 0.<br>Extremstelle von f ⇔ Nullstelle von f′ mit Vorzeichenwechsel.<br>Hochpunkt: f′(x₀) = 0 und f″(x₀) < 0.<br>Tiefpunkt: f′(x₀) = 0 und f″(x₀) > 0.<br>Wendepunkt von f ⇔ Extremum von f′.',
    make: function (board, level, x) {
      var r1, r2, k;
      do { r1 = U.range(-3, 2); r2 = U.range(r1 + 1, 3); } while (r2 - r1 < 2);
      k = U.pick([1, -1]) * U.pick([0.5, 1]);
      var fp = function (v) { return k * (v - r1) * (v - r2); };
      var f = function (v) { return k * (v * v * v / 3 - (r1 + r2) * v * v / 2 + r1 * r2 * v); };
      var fpp = function (v) { return k * (2 * v - r1 - r2); };
      var R = { x0: r1 - 2, x1: r2 + 2, ticks: true }, Rm = { x0: r1 - 2, x1: r2 + 2 };
      var steps = [function (host, next) {
        W.q(host, 'Das ist der Graph von <b>f</b>:<div class="plotmain">' + plot(f, 'main', R) + '</div>Welcher Graph gehört zu <b>f′</b>?');
        var cands = U.shuffle([{ fn: fp, ok: true }, { fn: function (v) { return -fp(v); } }, { fn: fpp }, { fn: function (v) { return f(v) - f(0) + 0.3; } }]).slice(0, 3);
        if (!cands.some(function (c) { return c.ok; })) cands[0] = { fn: fp, ok: true };
        W.choice(host, x, cands.map(function (c) { return { html: plot(c.fn, 'mini', Rm), ok: !!c.ok }; }), { cols: 3, cls: 'plots', note: 'Wo f steigt, liegt f′ über der x-Achse; an Hoch- und Tiefpunkten von f hat f′ eine Nullstelle.', onOk: next });
      }, function (host, next) {
        var hiX = fpp(r1) < 0 ? r1 : r2;
        W.q(host, '<div class="plotmain">' + plot(f, 'main', R) + '</div>An welcher Stelle hat f einen <b>Hochpunkt</b>? (Gitterlinien im Abstand 1)');
        var o = U.shuffle(U.seq(r2 - r1 + 3, r1 - 1).filter(function (v) { return v !== hiX; })).slice(0, 3).concat([hiX]);
        W.choice(host, x, U.shuffle(o).map(function (v) { return { html: 'x = ' + M.n(v), ok: v === hiX }; }), { cols: 2, note: 'Hochpunkt: f′ wechselt dort von + nach −, also f″(x₀) < 0.', onOk: next });
      }];
      if (level >= 2) steps.push(function (host, next) {
        /* f(x) = x³ + p x² + q x + c mit f′ = 3(x−a)(x−b), a < b gleicher Parität */
        var a = U.range(-3, 1), b = a + U.pick([2, 4]), c = U.nz(-5, 5);
        var p = -1.5 * (a + b), q = 3 * a * b;
        var fac = function (r) { return r === 0 ? 'x' : '(x ' + (r < 0 ? '+ ' + -r : '− ' + r) + ')'; };
        if (level === 2) {
          var atA = Math.random() < 0.5, x0 = atA ? a : b;
          W.q(host, 'f′(x) = 3 · ' + fac(a) + ' · ' + fac(b) + '<br>Welche Art Extremum hat f bei <b>x = ' + M.n(x0) + '</b>?');
          W.choice(host, x, [{ html: 'Hochpunkt', ok: atA }, { html: 'Tiefpunkt', ok: !atA }, { html: 'Sattelpunkt' }], { cols: 3, note: 'f″(x) = 6x − 3(a + b) ausrechnen: f″(x₀) < 0 ⇒ Hochpunkt, f″(x₀) > 0 ⇒ Tiefpunkt. Oder: f′ ist eine nach oben geöffnete Parabel, an der linken Nullstelle wechselt sie von + nach −.', onOk: next });
          return;
        }
        var fx = 'x<sup>3</sup>' + (p ? t(p, 'x<sup>2</sup>') : '') + (q ? t(q, 'x') : '') + t(c, '');
        W.q(host, 'f(x) = <b class="expr">' + fx + '</b><br>Bestimme die x-Werte von Hoch- und Tiefpunkt.');
        var row = U.el('div', 'numrow', '<span class="numlab">Hochpunkt bei x =</span><span class="nf big"></span><span class="numlab">Tiefpunkt bei x =</span><span class="nf big"></span>');
        host.appendChild(row);
        var fl = $$('.nf', row);
        W.pad(host, x, [{ el: fl[0], ans: a, label: 'Hochpunkt' }, { el: fl[1], ans: b, label: 'Tiefpunkt' }], { note: 'f′(x) = 3x² + 2px + q = 0 lösen, dann mit f″ prüfen: f″ < 0 Hochpunkt, f″ > 0 Tiefpunkt.', onOk: next });
      });
      W.steps(board, x, steps);
    }
  });

  /* =============== Stammfunktions-Puzzle =============== */
  var ANTI = {
    poly: function () {
      var n = U.range(1, 4), a = (n + 1) * U.nz(-3, 3), b = U.nz(-5, 5);
      var f = t(a, xp(n), true) + t(b, '');
      var F = t(a / (n + 1), xp(n + 1), true) + t(b, 'x') + ' + C';
      return { f: f, F: F, w: [t(a * n, xp(n - 1), true) + ' + C', t(a, xp(n + 1), true) + t(b, 'x') + ' + C', t(a / (n + 1), xp(n + 1), true) + ' + C'], note: '∫ xⁿ dx = xⁿ⁺¹/(n+1) + C, Konstanten werden zu b·x.' };
    },
    basic: function () {
      return U.pick([
        { f: 'cos x', F: 'sin x + C', w: ['−sin x + C', '−cos x + C', 'cos x + C'], note: '∫ cos x dx = sin x + C.' },
        { f: 'sin x', F: '−cos x + C', w: ['cos x + C', '−sin x + C', 'sin x + C'], note: '∫ sin x dx = −cos x + C (Ableitung von −cos x ist sin x).' },
        { f: '1/x  (x > 0)', F: 'ln x + C', w: ['−1/x<sup>2</sup> + C', 'x<sup>0</sup>/0 + C', 'e<sup>x</sup> + C'], note: '∫ 1/x dx = ln|x| + C.' },
        { f: ek(3), F: '⅓ ' + ek(3) + ' + C', w: ['3' + ek(3) + ' + C', ek(3) + ' + C', '⅓ ' + ek(4) + ' + C'], note: '∫ e^(kx) dx = (1/k) e^(kx) + C.' },
        { f: M.frac('1', '1 + x<sup>2</sup>'), F: 'arctan x + C', w: ['ln(1 + x<sup>2</sup>) + C', '−' + M.frac('1', 'x') + ' + C', 'arcsin x + C'], note: '∫ 1/(1 + x²) dx = arctan x + C.' }
      ]);
    },
    subst: function () {
      return U.pick([
        { f: '2x e<sup>x<sup>2</sup></sup>', F: 'e<sup>x<sup>2</sup></sup> + C', w: ['x<sup>2</sup> e<sup>x<sup>2</sup></sup> + C', '2 e<sup>x<sup>2</sup></sup> + C', 'e<sup>2x</sup> + C'], note: 'Substitution u = x²: ∫ 2x e^(x²) dx = e^(x²) + C.' },
        { f: M.frac('2x + 2', 'x<sup>2</sup> + 2x'), F: 'ln|x<sup>2</sup> + 2x| + C', w: [M.frac('1', 'x<sup>2</sup> + 2x') + ' + C', '(2x + 2) ln|x| + C', 'ln|2x + 2| + C'], note: '∫ g′(x)/g(x) dx = ln|g(x)| + C.' },
        { f: 'x e<sup>x</sup>', F: '(x − 1) e<sup>x</sup> + C', w: ['x e<sup>x</sup> + C', '½x<sup>2</sup> e<sup>x</sup> + C', '(x + 1) e<sup>x</sup> + C'], note: 'Partielle Integration: ∫ x eˣ dx = x eˣ − ∫ eˣ dx = (x − 1) eˣ + C.' },
        { f: 'ln x', F: 'x ln x − x + C', w: ['1/x + C', 'x ln x + C', '½ (ln x)<sup>2</sup> + C'], note: 'Partielle Integration mit 1 · ln x: ∫ ln x dx = x ln x − x + C.' },
        { f: 'x cos x', F: 'x sin x + cos x + C', w: ['x sin x − cos x + C', '½x<sup>2</sup> sin x + C', '−x sin x + C'], note: 'Partielle Integration: u = x, v′ = cos x ⇒ x sin x − ∫ sin x dx = x sin x + cos x + C.' },
        { f: 'x sin(x<sup>2</sup>)', F: '−½ cos(x<sup>2</sup>) + C', w: ['−cos(x<sup>2</sup>) + C', '½ cos(x<sup>2</sup>) + C', '−2x cos(x<sup>2</sup>) + C'], note: 'Substitution u = x², du = 2x dx: ∫ x sin(x²) dx = −½ cos(x²) + C.' }
      ]);
    }
  };
  MA.register({
    id: 'integral', ch: 'analysis', name: 'Stammfunktions-Puzzle', short: 'Integrieren, auch bestimmt', par: 60,
    how: 'Finde die Stammfunktion bzw. berechne das bestimmte Integral.',
    tip: '<b>Integrale:</b><br>∫ xⁿ dx = xⁿ⁺¹/(n+1) + C (n ≠ −1), ∫ 1/x dx = ln|x| + C<br>∫ eᵏˣ dx = eᵏˣ/k + C, ∫ cos x = sin x, ∫ sin x = −cos x<br>∫ₐᵇ f(x) dx = F(b) − F(a)<br>Partiell: ∫ u v′ = u v − ∫ u′ v<br>Substitution: ∫ g′(x)/g(x) dx = ln|g(x)| + C',
    make: function (board, level, x) {
      function anti(kind) {
        return function (host, next) {
          var a = ANTI[kind]();
          W.q(host, 'Welche Funktion ist eine Stammfunktion von<br><b class="expr big">f(x) = ' + a.f + '</b>?');
          W.choice(host, x, opts(a.F, a.w).map(function (o) { o.html = '<span class="expr">' + o.html + '</span>'; return o; }), { note: a.note, onOk: next });
        };
      }
      function definite(host, next) {
        var n = U.range(1, 3), a = U.nz(-3, 4), c = U.nz(-4, 4), lo = U.range(0, 1), hi = lo + U.range(1, 3);
        var F = function (v) { return a * Math.pow(v, n + 1) / (n + 1) + c * v; };
        var val = F(hi) - F(lo);
        W.q(host, 'Berechne das bestimmte Integral:<br><b class="expr big">∫<sub>' + lo + '</sub><sup>' + hi + '</sup> (' + t(a, xp(n), true) + t(c, '') + ') dx</b>');
        W.num(host, x, 'Wert =', val, { note: 'Bestimmtes Integral: Stammfunktion F bilden, dann F(b) − F(a). Brüche als a/b eingeben.', onOk: next });
      }
      function defSpecial(host, next) {
        var T = U.pick([
          { q: '∫<sub>1</sub><sup>e</sup> ' + M.frac('ln x', 'x') + ' dx', v: 0.5, note: 'Substitution u = ln x: ∫ ln x / x dx = ½ (ln x)², von 1 bis e ergibt ½.' },
          { q: '∫<sub>0</sub><sup>π/2</sup> cos x dx', v: 1, note: '[sin x] von 0 bis π/2 = 1 − 0 = 1.' },
          { q: '∫<sub>0</sub><sup>ln 2</sup> e<sup>x</sup> dx', v: 1, note: '[eˣ] von 0 bis ln 2 = 2 − 1 = 1.' },
          { q: '∫<sub>0</sub><sup>1</sup> 2x e<sup>x<sup>2</sup></sup> dx', v: null, html: 'e − 1', note: '[e^(x²)] von 0 bis 1 = e − 1.' },
          { q: '∫<sub>0</sub><sup>√π</sup> x sin(x<sup>2</sup>) dx', v: 1, note: '[−½ cos(x²)] von 0 bis √π = −½(−1) + ½ = 1.' },
          { q: '∫<sub>1</sub><sup>4</sup> ' + M.frac('1', '√x') + ' dx', v: 2, note: '∫ x^(−1/2) dx = 2√x, von 1 bis 4: 4 − 2 = 2.' }
        ]);
        W.q(host, 'Berechne:<br><b class="expr big">' + T.q + '</b>');
        if (T.html) { /* exakter Wert mit e: als Auswahl, ohne Taschenrechner */
          W.choice(host, x, U.shuffle([{ html: '<span class="expr">' + T.html + '</span>', ok: true }, { html: '<span class="expr">e</span>' }, { html: '<span class="expr">2e − 2</span>' }, { html: '<span class="expr">e + 1</span>' }]), { note: T.note, cols: 2, onOk: next });
          return;
        }
        W.num(host, x, 'Wert =', T.v, { note: T.note, onOk: next });
      }
      var steps = level === 1 ? [anti('poly'), anti('basic'), anti('poly')] : level === 2 ? [anti('basic'), definite, anti('subst')] : [anti('subst'), anti('subst'), defSpecial];
      W.steps(board, x, steps);
    }
  });
})();
