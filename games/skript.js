/* Skript-Aufgaben – die Original-Aufgaben 7.1 bis 7.123 vom Ende des Skripts „Mathematik 1“,
   jeweils in kleine Spielschritte zerlegt. Alles ist ohne Taschenrechner lösbar (exakte Ergebnisse).
   Aufgaben melden sich über MA.task(...) an und laufen nicht im Zufalls-Mix mit. */
(function () {
  'use strict';
  var MA = window.MA, U = MA.U, M = MA.M, W = MA.W, $$ = U.$$;
  var F = M.frac, V = M.vec, MAT = M.mat, DET = M.det;

  /* ---------- Formatierung ---------- */
  function e(s) { return '<span class="expr">' + s + '</span>'; }
  function ov(s) { return '<span class="ov">' + s + '</span>'; }
  function sq(s) { return '√<span class="rad">' + s + '</span>'; }
  var X1 = 'x₁', X2 = 'x₂', X3 = 'x₃';
  var N1 = ov(X1), N2 = ov(X2), N3 = ov(X3);
  function sum(lo, hi, body) { return '<span class="sum"><small>' + hi + '</small>Σ<small>' + lo + '</small></span>' + body; }
  function int(lo, hi) { return '<span class="sum"><small>' + (hi || '') + '</small>∫<small>' + (lo || '') + '</small></span>'; }
  function rows(list) { return '<ol class="sk-items">' + list.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>'; }
  function blk(s) { return '<div class="sk-math">' + s + '</div>'; }

  /* ---------- Schritt-Bausteine: jeder liefert function (host, x, next) ---------- */
  /* Auswahl, Formeln (ok zuerst, wird gemischt) */
  function C(q, ok, wrong, note, cols) {
    return function (host, x, next) {
      W.q(host, q);
      var opts = [{ html: e(ok), ok: true }].concat(wrong.map(function (w) { return { html: e(w) }; }));
      W.choice(host, x, U.shuffle(opts), { onOk: next, note: note, cols: cols });
    };
  }
  /* Auswahl, Sätze */
  function CT(q, ok, wrong, note) {
    return function (host, x, next) {
      W.q(host, q);
      var opts = [{ html: ok, ok: true }].concat(wrong.map(function (w) { return { html: w }; }));
      W.choice(host, x, U.shuffle(opts), { onOk: next, note: note, cls: 'txt' });
    };
  }
  function YN(q, yes, note) {
    return function (host, x, next) { W.q(host, q); W.yesno(host, x, yes, { onOk: next, note: note }); };
  }
  /* Zahlenfelder: fields = [[label, Zahl oder function (v, vals)]] */
  function N(q, fields, note) {
    return function (host, x, next) {
      W.q(host, q);
      var grid = U.el('div', 'sk-fields' + (fields.length > 4 ? ' many' : ''));
      var fs = fields.map(function (f) {
        var row = U.el('div', 'numrow', '<span class="numlab">' + f[0] + '</span><span class="nfwrap"></span>');
        var el = U.el('span', 'nf big'); row.lastChild.appendChild(el); grid.appendChild(row);
        var o = { el: el, label: f[0].replace(/<[^>]+>/g, '') };
        if (typeof f[1] === 'function') o.check = function (v) { return f[1](v, fs.map(function (z) { return U.parseNum(z.val); })); };
        else o.ans = f[1];
        return o;
      });
      host.appendChild(grid);
      W.pad(host, x, fs, { onOk: next, note: note });
    };
  }

  /* Wahrheitstafel zum Antippen: cols = [[Kopf, function (werte) → bool]] */
  function TT(q, vars, cols, note) {
    return function (host, x, next) {
      W.q(host, q);
      var n = vars.length, R = 1 << n, cells = [];
      var t = U.el('table', 'sk-tt');
      var h = '<tr>' + vars.map(function (v) { return '<th>' + v + '</th>'; }).join('') + cols.map(function (c) { return '<th class="ans">' + c[0] + '</th>'; }).join('') + '</tr>';
      t.innerHTML = '<thead>' + h + '</thead><tbody></tbody>';
      var tb = t.querySelector('tbody');
      for (var r = 0; r < R; r++) {
        var vals = vars.map(function (_, i) { return !((r >> (n - 1 - i)) & 1); });
        var tr = U.el('tr', '', vals.map(function (v) { return '<td>' + (v ? 'w' : 'f') + '</td>'; }).join(''));
        cols.forEach(function (c) {
          var td = U.el('td'), b = U.el('button', 'tcell', '?');
          b.type = 'button'; b.setAttribute('aria-label', c[0].replace(/<[^>]+>/g, '') + ', Zeile ' + (r + 1));
          var cell = { b: b, v: null, ans: !!c[1](vals) };
          b.addEventListener('click', function () {
            if (x.isDone() || cell.lock) return;
            cell.v = cell.v === true ? false : true; x.sfx.tap();
            b.textContent = cell.v ? 'w' : 'f'; b.className = 'tcell ' + (cell.v ? 'on' : 'off');
          });
          if (window.MA_TEST) b._ans = cell.ans;
          cells.push(cell); td.appendChild(b); tr.appendChild(td);
        });
        tb.appendChild(tr);
      }
      var wrap = U.el('div', 'sk-ttwrap'); wrap.appendChild(t); host.appendChild(wrap);
      x.budget(2);
      x.onReveal(function () { cells.forEach(function (c) { if (c.v !== c.ans) c.b.classList.add('reveal'); c.v = c.ans; c.b.textContent = c.ans ? 'w' : 'f'; c.b.className = c.b.className.replace(/ ?(on|off)\b/g, '') + (c.ans ? ' on' : ' off'); }); });
      W.checkBtn(host, 'Tafel prüfen', function () {
        if (x.isDone()) return;
        if (cells.some(function (c) { return c.v === null; })) { x.status('Bitte jedes Feld mit w oder f füllen.', 'warn'); return; }
        var bad = cells.filter(function (c) { return c.v !== c.ans; });
        if (bad.length) { x.shake(wrap); x.status(bad.length + (bad.length === 1 ? ' Feld stimmt' : ' Felder stimmen') + ' noch nicht. Welche, verrät die Tafel nicht.', 'bad'); x.miss(note); return; }
        cells.forEach(function (c) { c.lock = true; c.b.classList.add('good'); });
        x.sfx.ok(); x.status(''); x.timeout(next, 400);
      });
    };
  }

  /* Verknüpfungstafel ergänzen: full = Zeilen als Strings, given = Liste 'xy' der vorgegebenen Felder */
  function GT(q, el, full, given, note) {
    return function (host, x, next) {
      W.q(host, q);
      var t = U.el('table', 'sk-gt'), cells = [];
      t.innerHTML = '<thead><tr><th>∗</th>' + el.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody></tbody>';
      var tb = t.querySelector('tbody');
      el.forEach(function (a, i) {
        var tr = U.el('tr', '', '<th>' + a + '</th>');
        el.forEach(function (b, j) {
          var td = U.el('td'), ans = full[i].charAt(j);
          if (given.indexOf(a + b) >= 0) { td.innerHTML = '<span class="gv">' + ans + '</span>'; }
          else {
            var bt = U.el('button', 'tcell', '?'); bt.type = 'button'; bt.setAttribute('aria-label', a + ' ∗ ' + b);
            var cell = { b: bt, v: -1, ans: ans };
            bt.addEventListener('click', function () {
              if (x.isDone() || cell.lock) return;
              cell.v = (cell.v + 1) % el.length; bt.textContent = el[cell.v]; bt.className = 'tcell on'; x.sfx.tap();
            });
            if (window.MA_TEST) bt._ans = ans;
            cells.push(cell); td.appendChild(bt);
          }
          tr.appendChild(td);
        });
        tb.appendChild(tr);
      });
      var wrap = U.el('div', 'sk-ttwrap'); wrap.appendChild(t); host.appendChild(wrap);
      x.budget(2);
      x.onReveal(function () { cells.forEach(function (c) { if (el[c.v] !== c.ans) c.b.classList.add('reveal'); c.v = el.indexOf(c.ans); c.b.textContent = c.ans; c.b.classList.remove('bad'); }); });
      W.checkBtn(host, 'Tafel prüfen', function () {
        if (x.isDone()) return;
        if (cells.some(function (c) { return c.v < 0; })) { x.status('Bitte jedes leere Feld füllen (antippen wechselt a, b, c, d).', 'warn'); return; }
        var bad = cells.filter(function (c) { return el[c.v] !== c.ans; });
        cells.forEach(function (c) { if (el[c.v] === c.ans) { c.lock = true; c.b.classList.add('good'); c.b.classList.remove('bad'); } else c.b.classList.add('bad'); });
        if (bad.length) { x.shake(wrap); x.status(bad.length + (bad.length === 1 ? ' Feld stimmt' : ' Felder stimmen') + ' noch nicht. Tipp: In jeder Zeile und Spalte steht jedes Element genau einmal.', 'bad'); x.miss(note); return; }
        x.sfx.ok(); x.status(''); x.timeout(next, 400);
      });
    };
  }

  /* Polynom über ℤ₂: Koeffizienten antippen. ans = Bits von x^deg bis x⁰ */
  function BITS(q, ans, note) {
    return function (host, x, next) {
      W.q(host, q);
      var deg = ans.length - 1, v = ans.map(function () { return 0; });
      var out = U.el('div', 'sk-poly expr big');
      var row = U.el('div', 'sk-bits');
      function pw(k) { return k === 0 ? '1' : k === 1 ? 'x' : 'x<sup>' + k + '</sup>'; }
      function show() {
        var t = []; v.forEach(function (b, i) { if (b) t.push(pw(deg - i)); });
        out.innerHTML = t.length ? t.join(' + ') : '0';
      }
      v.forEach(function (_, i) {
        var b = U.el('button', 'bit', '<span>' + pw(deg - i) + '</span><b>0</b>'); b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          if (x.isDone()) return;
          v[i] = 1 - v[i]; b.setAttribute('aria-pressed', String(!!v[i])); b.querySelector('b').textContent = v[i]; x.sfx.tap(); show();
        });
        row.appendChild(b);
      });
      if (window.MA_TEST) row._ans = ans;
      x.budget(2);
      x.onReveal(function () { U.$$('.bit', row).forEach(function (b, i) { if (v[i] !== ans[i]) b.classList.add('reveal'); v[i] = ans[i]; b.setAttribute('aria-pressed', String(!!ans[i])); b.querySelector('b').textContent = ans[i]; }); show(); });
      host.appendChild(row); host.appendChild(out); show();
      W.checkBtn(host, 'Polynom prüfen', function () {
        if (x.isDone()) return;
        if (v.join('') === ans.join('')) { x.sfx.ok(); x.status(''); x.timeout(next, 400); }
        else { x.shake(row); x.status('Noch nicht richtig. Tipp: In ℤ₂ gilt 1 + 1 = 0.', 'bad'); x.miss(note); }
      });
    };
  }

  /* ---------- Schaltbilder ---------- */
  /* Schalternetz: ['s', a, b, …] Reihe, ['p', a, b, …] parallel, 'x₁' oder '¬x₁' Schalter */
  function swNet(tree) {
    var SW = 64, H = 46;
    function lay(t) {
      if (typeof t === 'string') return { w: SW, h: H, t: t };
      var ch = t.slice(1).map(lay);
      if (t[0] === 's') return { w: ch.reduce(function (s, c) { return s + c.w; }, 0), h: Math.max.apply(null, ch.map(function (c) { return c.h; })), k: 's', ch: ch };
      return { w: Math.max.apply(null, ch.map(function (c) { return c.w; })) + 28, h: ch.reduce(function (s, c) { return s + c.h; }, 0), k: 'p', ch: ch };
    }
    var out = [];
    function line(x1, y1, x2, y2) { out.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>'); }
    function dot(cx, cy) { out.push('<circle class="dt" cx="' + cx + '" cy="' + cy + '" r="3.2"/>'); }
    /* zeichnet Knoten l mit linkem Anschluss (x0, y), rechter Anschluss bei x0 + w */
    function draw(l, x0, y, w) {
      if (l.t) {
        var neg = l.t.charAt(0) === '¬', name = neg ? l.t.slice(1) : l.t, m = x0 + w / 2;
        line(x0, y, m - 16, y); line(m + 16, y, x0 + w, y);
        out.push('<line class="sw" x1="' + (m - 16) + '" y1="' + y + '" x2="' + (m + 14) + '" y2="' + (y - 12) + '"/>');
        out.push('<text x="' + m + '" y="' + (y - 18) + '">' + (neg ? '¬' : '') + name + '</text>');
        return;
      }
      if (l.k === 's') {
        var extra = (w - l.w) / l.ch.length, cx = x0;
        l.ch.forEach(function (c) { draw(c, cx, y, c.w + extra); cx += c.w + extra; });
        return;
      }
      var top = y - l.h / 2, ys = [], cy = top;
      l.ch.forEach(function (c) { ys.push(cy + c.h / 2); cy += c.h; });
      line(x0, ys[0], x0, ys[ys.length - 1]); line(x0 + w, ys[0], x0 + w, ys[ys.length - 1]);
      dot(x0, y); dot(x0 + w, y);
      l.ch.forEach(function (c, i) { line(x0, ys[i], x0 + 14, ys[i]); line(x0 + w - 14, ys[i], x0 + w, ys[i]); draw(c, x0 + 14, ys[i], w - 28); });
    }
    var L = lay(tree), Wd = L.w + 40, Hd = L.h + 16;
    draw(L, 20, Hd / 2 + 6, L.w);
    line(4, Hd / 2 + 6, 20, Hd / 2 + 6); line(L.w + 20, Hd / 2 + 6, Wd - 4, Hd / 2 + 6);
    out.push('<circle class="term" cx="4" cy="' + (Hd / 2 + 6) + '" r="3.5"/><circle class="term" cx="' + (Wd - 4) + '" cy="' + (Hd / 2 + 6) + '" r="3.5"/>');
    return '<svg class="sk-circ" viewBox="0 0 ' + Wd + ' ' + (Hd + 8) + '" role="img" aria-label="Schalterschaltung">' + out.join('') + '</svg>';
  }
  /* Gatterbaum: ['&', a, b], ['≥1', a, b], ['1', a] (Negation), Blatt 'x₁' */
  function gateNet(tree) {
    var BW = 50, BH = 44, GAP = 34, LEAF = 34;
    function lay(t) {
      if (typeof t === 'string') return { leaf: t, w: LEAF, h: 30 };
      var ch = t.slice(1).map(lay);
      return { g: t[0], ch: ch, w: Math.max.apply(null, ch.map(function (c) { return c.w; })) + GAP + BW, h: Math.max(BH + 8, ch.reduce(function (s, c) { return s + c.h; }, 0)) };
    }
    var out = [];
    function path(d) { out.push('<path d="' + d + '"/>'); }
    function draw(l, xr, yc) { /* rechter Ausgang bei (xr, yc) */
      if (l.leaf) { out.push('<text class="lf" x="' + (xr - 7) + '" y="' + (yc + 5) + '" text-anchor="end">' + l.leaf + '</text>'); out.push('<circle class="term" cx="' + xr + '" cy="' + yc + '" r="3"/>'); return; }
      var neg = l.g === '1', bx = xr - BW - (neg ? 8 : 0), by = yc - BH / 2;
      out.push('<rect x="' + bx + '" y="' + by + '" width="' + BW + '" height="' + BH + '" rx="4"/>');
      out.push('<text x="' + (bx + BW / 2) + '" y="' + (yc + 6) + '">' + (l.g === '&' ? '&amp;' : l.g) + '</text>');
      if (neg) { out.push('<circle class="bub" cx="' + (bx + BW + 4) + '" cy="' + yc + '" r="4"/>'); }
      var tot = l.ch.reduce(function (s, c) { return s + c.h; }, 0), cy = yc - tot / 2, n = l.ch.length;
      l.ch.forEach(function (c, i) {
        var cyc = cy + c.h / 2, pin = n === 1 ? yc : by + BH * (i + 1) / (n + 1), xo = bx - GAP;
        var cx = c.leaf ? xo : xo;
        draw(c, cx, cyc);
        var xs = c.leaf ? cx + 3 : cx;
        path('M' + xs + ' ' + cyc + 'H' + (bx - GAP / 2) + 'V' + pin + 'H' + bx);
        cy += c.h;
      });
    }
    var L = lay(tree), Wd = L.w + 80, Hd = L.h + 10;
    out.push('<g transform="translate(10 0)">');
    draw(L, L.w + 10, Hd / 2);
    path('M' + (L.w + 10 + (tree[0] === '1' ? 8 : 0)) + ' ' + Hd / 2 + 'H' + (L.w + 40));
    out.push('<text class="lo" x="' + (L.w + 44) + '" y="' + (Hd / 2 + 5) + '" text-anchor="start">f</text></g>');
    return '<svg class="sk-circ gates" viewBox="0 0 ' + Wd + ' ' + Hd + '" role="img" aria-label="Gatterschaltung">' + out.join('') + '</svg>';
  }

  /* ---------- Registrierung ---------- */
  function T(nr, ch, short, text, sol, steps) {
    MA.task({
      id: 'sk-' + nr, nr: nr, ch: ch, name: 'Aufgabe ' + nr, short: short, skript: true, icon: 'c-' + ch,
      how: short, tip: sol, par: 60 + 30 * steps.length,
      make: function (board, level, x) {
        board.appendChild(U.el('div', 'sk-orig', '<span class="sk-tag">' + U.icon('i-book') + 'Originalaufgabe ' + nr + '</span><div class="sk-text">' + text + '</div>'));
        W.steps(board, x, steps.map(function (s) { return function (host, next) { s(host, x, next); }; }));
      }
    });
  }

  /* ===================== 7.1 Aussagen, Logik und Beweise ===================== */
  var L = 'logik';
  T('7.1', L, 'Pub-Quiz in Logik übersetzen',
    'A: „Ich gewinne im Pub-Quiz“, B: „Ich freue mich“. Formuliere die Aussagen mit A und B.',
    '1. ¬A ∧ ¬B (= ¬(A ∨ B))<br>2. „P, wenn Q“ heißt Q → P, also B → A<br>3. A → ¬B<br>4. ¬A',
    [C('1. „Weder freue ich mich, noch gewinne ich im Pub-Quiz.“', '¬A ∧ ¬B', ['¬(A ∧ B)', '¬A ∨ ¬B', '¬(A → B)'], '„Weder … noch“ verneint beide Teile: ¬A ∧ ¬B.'),
     C('2. „Ich gewinne im Pub-Quiz, wenn ich mich freue.“', 'B → A', ['A → B', 'A ↔ B', 'A ∧ B'], '„P, wenn Q“ bedeutet Q → P.'),
     C('3. „Wenn ich im Pub-Quiz gewinne, so bin ich nicht froh.“', 'A → ¬B', ['¬A → B', '¬A → ¬B', 'A ∧ ¬B']),
     C('4. „Keinesfalls werde ich im Pub-Quiz gewinnen.“', '¬A', ['¬B', 'A → ¬B', '¬A ∨ B'])]);

  T('7.2', L, 'Vorlesungs-Aussagen übersetzen',
    'A: „Ich übe für die Vorlesung“, B: „Ich passe in der Vorlesung auf“. Beschreibe die Aussagen mit A und B.',
    '1. Träumen = nicht aufpassen: A → ¬B<br>2. ¬B ∧ A<br>3. ¬B → A<br>4. Exklusives Oder: (A ∨ B) ∧ ¬(A ∧ B)',
    [C('1. „Falls ich für die Vorlesung übe, so träume ich in der Vorlesung.“', 'A → ¬B', ['A → B', '¬B → A', 'A ∧ ¬B'], 'Träumen heißt hier: nicht aufpassen, also ¬B.'),
     C('2. „Niemals passe ich in der Vorlesung auf, ich übe aber dafür.“', '¬B ∧ A', ['¬B → A', '¬(B ∧ A)', '¬B ∨ A']),
     C('3. „Ich übe viel, wenn ich in der Vorlesung nicht aufpasse.“', '¬B → A', ['A → ¬B', '¬B ∧ A', 'B → ¬A'], '„P, wenn Q“ bedeutet Q → P.'),
     C('4. „Entweder übe ich, oder ich passe auf, aber nie beides.“', '(A ∨ B) ∧ ¬(A ∧ B)', ['A ∨ B', 'A ↔ B', '¬(A ∧ B)'])]);

  T('7.3', L, 'Wer war beim Raub dabei?',
    'Nur Margot (M), Felix (F) und Sascha (S) können den Raub durchgeführt haben. Wenn Margot beteiligt war, jedoch Felix nicht, so war Sascha dabei. Sascha arbeitet nie alleine, aber Margot arbeitet nie mit Sascha. War Felix beteiligt?',
    'Formal: M ∨ F ∨ S, (M ∧ ¬F) → S, S → (M ∨ F), ¬(M ∧ S).<br>Annahme ¬F: Bei M folgt S, aber M und S nie zusammen. Ohne M bleibt nur S, doch S braucht M oder F. Widerspruch, also <b>war Felix dabei</b>.<br>Erfüllende Belegungen: F = w und (M, S) ∈ {(f, f), (w, f), (f, w)}, also 3 Stück.',
    [C('„Sascha arbeitet nie alleine“ heißt:', 'S → (M ∨ F)', ['¬S', 'S → (M ∧ F)', '(M ∨ F) → S']),
     C('„Margot arbeitet nie mit Sascha“ heißt:', '¬(M ∧ S)', ['¬M ∧ ¬S', 'M → S', '¬M ∨ S']),
     CT('Angenommen, Felix war nicht dabei (¬F). Was passiert?', 'Es entsteht ein Widerspruch', ['Dann war nur Margot dabei', 'Dann war nur Sascha dabei', 'Dann waren Margot und Sascha dabei'], 'Mit ¬F: M erzwingt S (verboten), ohne M bleibt nur S allein (verboten).'),
     YN('War Felix am Raubzug beteiligt?', true),
     N('Wie viele Belegungen (M, F, S) erfüllen alle Aussagen?', [['Anzahl', 3]], 'F = w, dazu darf höchstens einer von M und S dabei sein.')]);

  T('7.4', L, 'Wird eine Klausur geschrieben?',
    'Die Studierenden sind glücklich, wenn keine Klausur geschrieben wird. Der Dozent fühlt sich wohl, wenn die Studierenden glücklich sind. Wenn der Dozent sich wohl fühlt, so hat er keine Lust zu unterrichten. Wird aber keine Klausur geschrieben, so unterrichtet er gerne. Wird eine Klausur geschrieben?<br><small>K: Klausur, G: glücklich, D: Dozent wohl, U: unterrichtet gern</small>',
    '¬K → G, G → D, D → ¬U, ¬K → U.<br>Aus ¬K folgt per Kettenschluss ¬U und direkt U: Widerspruch. Also gilt K: <b>Es wird eine Klausur geschrieben.</b>',
    [C('„Die Studierenden sind glücklich, wenn keine Klausur geschrieben wird.“', '¬K → G', ['G → ¬K', 'K → ¬G', '¬K ∧ G']),
     C('„Wenn der Dozent sich wohl fühlt, hat er keine Lust zu unterrichten.“', 'D → ¬U', ['¬D → U', 'U → D', 'D ∧ ¬U']),
     C('Was folgt aus ¬K mit den ersten drei Aussagen (Kettenschluss)?', '¬U', ['U', 'K', 'G ∧ U']),
     CT('Wird eine Klausur geschrieben?', 'Ja: ¬K führt zu U und ¬U gleichzeitig', ['Nein', 'Lässt sich nicht entscheiden', 'Nur wenn der Dozent sich wohl fühlt'])]);

  T('7.5', L, 'Bekommt Sarah eine gute Note?',
    rows(['Sarah bekommt genau dann eine gute Note (N), wenn sie lernt (L), alle Vorlesungen besucht (V) und genug schläft (S).', 'Sarah kann nicht gut schlafen, wenn sie ständig abends am Computer spielt (C).', 'Sarah besucht alle Vorlesungen, lernt, spielt ständig abends am Computer und beteiligt sich sehr gut (B).']),
    '1. N ↔ (L ∧ V ∧ S)  2. C → ¬S  3. V ∧ L ∧ C ∧ B.<br>Aus C folgt ¬S, damit ist L ∧ V ∧ S falsch und wegen ↔ auch N: <b>keine gute Note</b>.',
    [C('Aussage 1 formal:', 'N ↔ (L ∧ V ∧ S)', ['(L ∧ V ∧ S) → N', 'N → (L ∧ V ∧ S)', 'N ↔ (L ∨ V ∨ S)'], '„Genau dann, wenn“ ist die Äquivalenz ↔.'),
     C('Aussage 2 formal:', 'C → ¬S', ['¬S → C', 'S → C', '¬C → S']),
     C('Aus Aussage 3 gilt C. Was folgt für S?', '¬S', ['S', 'N', 'nichts']),
     CT('Bekommt Sarah eine gute Note?', 'Nein, weil S falsch ist und damit L ∧ V ∧ S falsch', ['Ja, weil sie lernt und alle Vorlesungen besucht', 'Ja, weil sie sich sehr gut beteiligt', 'Lässt sich nicht entscheiden'])]);

  T('7.6', L, 'Die Kakao-Nachos-Diät',
    'Kakao (K), Nachos (N), Erdnüsse (E): Wenn es keinen Kakao gibt, so muss es Nachos geben. Wenn es Nachos oder Kakao gibt, gibt es keine Erdnüsse. Genau dann wenn es Erdnüsse gibt oder keinen Kakao gibt, gibt es keine Nachos. Wie abwechslungsreich ist die Diät?',
    '¬K → N, (N ∨ K) → ¬E, (E ∨ ¬K) ↔ ¬N.<br>Aus Regel 1 gilt K ∨ N, damit nach Regel 2 immer ¬E. Regel 3 wird zu ¬K ↔ ¬N, also K = N, und wegen K ∨ N beide wahr.<br>Einzige Lösung: <b>immer Kakao und Nachos, nie Erdnüsse</b>.',
    [C('„Wenn es keinen Kakao gibt, muss es Nachos geben.“', '¬K → N', ['N → ¬K', 'K → ¬N', '¬K ∧ N']),
     C('„Genau dann wenn es Erdnüsse oder keinen Kakao gibt, gibt es keine Nachos.“', '(E ∨ ¬K) ↔ ¬N', ['(E ∨ ¬K) → ¬N', '¬N → (E ∨ ¬K)', '(E ∧ ¬K) ↔ ¬N']),
     N('Wie viele Belegungen (K, N, E) erfüllen alle drei Regeln?', [['Anzahl', 1]], 'Regel 1 gibt K ∨ N, dann Regel 2 ¬E, Regel 3 dann K ↔ N.'),
     CT('Wie sieht die Diät aus?', 'Immer Kakao und Nachos, nie Erdnüsse', ['Kakao oder Nachos, aber nie beides', 'Immer Erdnüsse', 'Jede Kombination ist erlaubt'])]);

  T('7.7', L, 'Auslöschung A ∧ f = f herleiten',
    'Leite für einen logischen Ausdruck A die Auslöschung ' + e('A ∧ f = f') + ' aus den Äquivalenzen der Aussagenlogik her.',
    'A ∧ f = A ∧ (A ∧ ¬A) [Komplement] = (A ∧ A) ∧ ¬A [Assoziativ] = A ∧ ¬A [Idempotenz] = f [Komplement].',
    [C('Womit ersetzt man f im ersten Schritt (Komplementgesetz)?', 'A ∧ ¬A', ['A ∨ ¬A', '¬A', 'A ∧ A']),
     C('A ∧ (A ∧ ¬A) = (A ∧ A) ∧ ¬A. Was ergibt die Idempotenz?', 'A ∧ ¬A', ['A ∨ ¬A', 'A', '¬A']),
     C('Und A ∧ ¬A ist gleich …', 'f', ['w', 'A', '¬A'])]);

  T('7.8', L, 'Auslöschung A ∨ w = w herleiten',
    'Leite für einen logischen Ausdruck A die Auslöschung ' + e('A ∨ w = w') + ' aus den Äquivalenzen der Aussagenlogik her.',
    'A ∨ w = A ∨ (A ∨ ¬A) [Komplement] = (A ∨ A) ∨ ¬A [Assoziativ] = A ∨ ¬A [Idempotenz] = w [Komplement].',
    [C('Womit ersetzt man w im ersten Schritt (Komplementgesetz)?', 'A ∨ ¬A', ['A ∧ ¬A', 'A', 'A ∨ A']),
     C('A ∨ (A ∨ ¬A) = (A ∨ A) ∨ ¬A. Was ergibt die Idempotenz?', 'A ∨ ¬A', ['A ∧ ¬A', 'A', 'w ∨ A']),
     C('Und A ∨ ¬A ist gleich …', 'w', ['f', 'A', '¬A'])]);

  T('7.9', L, 'Ausdruck vereinfachen (1)',
    'Vereinfache ' + e('¬(¬A ∧ B) ∧ (A ∨ B)') + ' mit den Äquivalenzen der Aussagenlogik.',
    '¬(¬A ∧ B) = A ∨ ¬B [De Morgan]. (A ∨ ¬B) ∧ (A ∨ B) = A ∨ (¬B ∧ B) [Distributiv] = A ∨ f = <b>A</b>.',
    [C('De Morgan: ¬(¬A ∧ B) = ?', 'A ∨ ¬B', ['¬A ∨ B', 'A ∧ ¬B', '¬A ∨ ¬B']),
     C('(A ∨ ¬B) ∧ (A ∨ B) = ? (Distributivgesetz)', 'A ∨ (¬B ∧ B)', ['A ∧ (¬B ∨ B)', 'A ∨ (¬B ∨ B)', 'A ∧ (¬B ∧ B)']),
     C('Ergebnis:', 'A', ['B', 'A ∨ B', 'w'])]);

  T('7.10', L, 'Ausdruck vereinfachen (2)',
    'Vereinfache ' + e('(¬A ∧ B) ∨ ¬(A ∨ B)') + ' mit den Äquivalenzen der Aussagenlogik.',
    '¬(A ∨ B) = ¬A ∧ ¬B [De Morgan]. (¬A ∧ B) ∨ (¬A ∧ ¬B) = ¬A ∧ (B ∨ ¬B) [Distributiv] = ¬A ∧ w = <b>¬A</b>.',
    [C('De Morgan: ¬(A ∨ B) = ?', '¬A ∧ ¬B', ['¬A ∨ ¬B', 'A ∧ B', '¬A ∨ B']),
     C('(¬A ∧ B) ∨ (¬A ∧ ¬B) = ? (Distributivgesetz)', '¬A ∧ (B ∨ ¬B)', ['¬A ∨ (B ∧ ¬B)', '¬A ∧ (B ∧ ¬B)', 'A ∧ (B ∨ ¬B)']),
     C('Ergebnis:', '¬A', ['A', '¬B', 'f'])]);

  T('7.11', L, 'Absorption per Wahrheitstafel',
    'Belege die Absorption ' + e('A ∧ (A ∨ B) = A') + ' durch eine Wahrheitstafel.',
    'A ∨ B: w, w, w, f. A ∧ (A ∨ B): w, w, f, f. Das ist genau die Spalte von A.',
    [TT('Fülle die Tafel aus (antippen wechselt w und f).', ['A', 'B'], [['A ∨ B', function (v) { return v[0] || v[1]; }], ['A ∧ (A ∨ B)', function (v) { return v[0] && (v[0] || v[1]); }]]),
     YN('Stimmt die letzte Spalte in jeder Zeile mit A überein?', true)]);

  T('7.12', L, 'Distributivität per Wahrheitstafel',
    'Belege die Distributivität ' + e('A ∨ (B ∧ C) = (A ∨ B) ∧ (A ∨ C)') + ' durch eine Wahrheitstafel.',
    'Beide Seiten sind genau dann falsch, wenn A falsch ist und B oder C falsch ist: Zeilen f w f, f f w, f f f. Sonst wahr. Die Spalten sind gleich.',
    [TT('Fülle beide Spalten aus.', ['A', 'B', 'C'], [['A ∨ (B ∧ C)', function (v) { return v[0] || (v[1] && v[2]); }], ['(A ∨ B) ∧ (A ∨ C)', function (v) { return (v[0] || v[1]) && (v[0] || v[2]); }]]),
     YN('Sind beide Spalten gleich?', true)]);

  T('7.13', L, 'Liebe mit Quantoren (1)',
    'Drücke mit L(x, y) für „x liebt y“ aus, prüfe die Folgerung und finde ein Gegenbeispiel zur Rückrichtung.' + rows(['Jede(r) liebt jemanden nicht.', 'Da ist eine Person, die von niemandem geliebt wird.']),
    '1. ∀x ∃y: ¬L(x, y)  2. ∃y ∀x: ¬L(x, y).<br>Aus 2 folgt 1: Das y aus 2 wird von jedem x nicht geliebt, also hat jedes x ein y, das es nicht liebt (∃∀ ⇒ ∀∃).<br>Gegenbeispiel 1 ⇏ 2: Anna liebt nur Ben, Ben liebt nur Anna. Jede(r) liebt sich selbst nicht, aber jede(r) wird geliebt.',
    [C('1. „Jede(r) liebt jemanden nicht.“', '∀x ∃y: ¬L(x, y)', ['∃y ∀x: ¬L(x, y)', '¬∀x ∃y: L(x, y)', '∀x ∀y: ¬L(x, y)']),
     C('2. „Da ist eine Person, die von niemandem geliebt wird.“', '∃y ∀x: ¬L(x, y)', ['∀x ∃y: ¬L(x, y)', '∃x ∀y: ¬L(x, y)', '¬∃y ∀x: L(x, y)']),
     CT('Welche Folgerung gilt?', 'Aus 2 folgt 1, aber nicht umgekehrt', ['Aus 1 folgt 2, aber nicht umgekehrt', 'Beide sind äquivalent', 'Keine folgt aus der anderen'], '∃y ∀x ⇒ ∀x ∃y, die Rückrichtung gilt im Allgemeinen nicht.'),
     CT('Welche Situation zeigt: 1 gilt, 2 aber nicht?', 'Anna liebt nur Ben, Ben liebt nur Anna', ['Niemand liebt irgendwen', 'Alle lieben alle', 'Anna liebt Ben, sonst liebt niemand'])]);

  T('7.14', L, 'Liebe mit Quantoren (2)',
    'Drücke mit L(x, y) aus, prüfe die Folgerung und finde ein Gegenbeispiel zur Rückrichtung.' + rows(['Die Aussage, dass es für alle jemanden gibt, den sie oder er liebt, ist falsch.', 'Jede(r) wird von jemandem nicht geliebt.']),
    '1. ¬∀x ∃y: L(x, y) ≡ ∃x ∀y: ¬L(x, y)  2. ∀y ∃x: ¬L(x, y).<br>Aus 1 folgt 2: Die Person x aus 1 liebt niemanden, also wird jedes y von x nicht geliebt.<br>Gegenbeispiel 2 ⇏ 1: Anna liebt nur Ben, Ben liebt nur Anna. Jede(r) wird von sich selbst nicht geliebt, aber jede(r) liebt jemanden.',
    [C('1. als Formel (Negation nach innen gezogen):', '∃x ∀y: ¬L(x, y)', ['∀x ∃y: ¬L(x, y)', '∃y ∀x: ¬L(x, y)', '∀x ∀y: ¬L(x, y)'], 'Negation tauscht ∀ und ∃: ¬∀x ∃y: L ≡ ∃x ∀y: ¬L.'),
     C('2. „Jede(r) wird von jemandem nicht geliebt.“', '∀y ∃x: ¬L(x, y)', ['∃x ∀y: ¬L(x, y)', '∀x ∃y: L(x, y)', '∃y ∀x: ¬L(x, y)']),
     CT('Welche Folgerung gilt?', 'Aus 1 folgt 2, aber nicht umgekehrt', ['Aus 2 folgt 1, aber nicht umgekehrt', 'Beide sind äquivalent', 'Keine folgt aus der anderen']),
     CT('Welche Situation zeigt: 2 gilt, 1 aber nicht?', 'Anna liebt nur Ben, Ben liebt nur Anna', ['Niemand liebt irgendwen', 'Alle lieben alle', 'Anna liebt niemanden, Ben liebt Anna'])]);

  T('7.15', L, 'Induktion: geometrische Summe ab 1',
    'Zeige ' + blk(sum('i=1', 'n', 'q<sup>i</sup> = ' + F('q<sup>n+1</sup> − q', 'q − 1'))) + 'für alle natürlichen Zahlen n.',
    'IA (n = 1): q = (q² − q)/(q − 1) = q(q − 1)/(q − 1) = q.<br>IS: Σ bis n+1 = (q<sup>n+1</sup> − q)/(q − 1) + q<sup>n+1</sup> = (q<sup>n+1</sup> − q + q<sup>n+2</sup> − q<sup>n+1</sup>)/(q − 1) = (q<sup>n+2</sup> − q)/(q − 1).<br>Voraussetzung: q ≠ 1.',
    [C('Induktionsanfang n = 1: Was ist zu prüfen?', 'q = ' + F('q² − q', 'q − 1'), ['1 = ' + F('q² − q', 'q − 1'), 'q = ' + F('q − 1', 'q − 1'), 'q² = ' + F('q² − q', 'q − 1')]),
     C('Induktionsschritt: Was kommt zur Summe bis n dazu?', 'q<sup>n+1</sup>', ['q<sup>n</sup>', 'q<sup>n+2</sup>', 'q · q<sup>n</sup> − q']),
     C(F('q<sup>n+1</sup> − q', 'q − 1') + ' + q<sup>n+1</sup> = ?', F('q<sup>n+2</sup> − q', 'q − 1'), [F('q<sup>n+2</sup> − 1', 'q − 1'), F('q<sup>n+1</sup> − q', 'q − 1'), F('2q<sup>n+1</sup> − q', 'q − 1')], 'Erweitern: q<sup>n+1</sup> = (q<sup>n+2</sup> − q<sup>n+1</sup>)/(q − 1).'),
     C('Welche Voraussetzung braucht die Formel?', 'q ≠ 1', ['q > 0', 'q ∈ ℕ', 'q < 1'])]);

  T('7.16', L, 'Induktion: geometrische Summe ab 0',
    'Zeige ' + blk(sum('i=0', 'n−1', 'q<sup>i</sup> = ' + F('q<sup>n</sup> − 1', 'q − 1'))) + 'für alle natürlichen Zahlen n.',
    'IA (n = 1): q⁰ = 1 = (q − 1)/(q − 1).<br>IS: Σ bis n = (q<sup>n</sup> − 1)/(q − 1) + q<sup>n</sup> = (q<sup>n</sup> − 1 + q<sup>n+1</sup> − q<sup>n</sup>)/(q − 1) = (q<sup>n+1</sup> − 1)/(q − 1).',
    [C('Induktionsanfang n = 1: Was ist zu prüfen?', 'q⁰ = 1 = ' + F('q − 1', 'q − 1'), ['q = ' + F('q − 1', 'q − 1'), '0 = ' + F('q − 1', 'q − 1'), 'q⁰ = ' + F('q² − 1', 'q − 1')]),
     C('Induktionsschritt n → n + 1: Welcher Summand kommt dazu?', 'q<sup>n</sup>', ['q<sup>n−1</sup>', 'q<sup>n+1</sup>', 'n · q']),
     C(F('q<sup>n</sup> − 1', 'q − 1') + ' + q<sup>n</sup> = ?', F('q<sup>n+1</sup> − 1', 'q − 1'), [F('q<sup>n+1</sup> − q', 'q − 1'), F('2q<sup>n</sup> − 1', 'q − 1'), F('q<sup>n</sup> − 1', 'q − 1') + ' · q'])]);

  T('7.17', L, 'Summe der ungeraden Zahlen',
    'Zeige, dass die Summe der ersten n ungeraden Zahlen gerade n² ergibt.',
    'Σ<sub>k=1</sub><sup>n</sup> (2k − 1) = n². IA: 1 = 1². IS: n² + (2(n+1) − 1) = n² + 2n + 1 = (n + 1)².',
    [N('Zum Aufwärmen: 1 + 3 + 5 + 7 + 9 = ?', [['Summe', 25]]),
     C('Die ersten n ungeraden Zahlen als Summe:', sum('k=1', 'n', '(2k − 1)'), [sum('k=1', 'n', '(2k + 1)'), sum('k=1', 'n', '2k'), sum('k=0', 'n', '(2k − 1)')]),
     C('Welche Zahl kommt im Schritt n → n + 1 dazu?', '2n + 1', ['2n − 1', '2n + 3', 'n + 1']),
     C('n² + 2n + 1 = ?', '(n + 1)²', ['n² + 1', '(n + 2)²', '2n²'])]);

  /* ===================== 7.2 Mengen, Relationen, Abbildungen ===================== */
  var S = 'mengen';
  T('7.18', S, 'Elemente einer Menge bestimmen',
    'Welche Elemente sind in ' + blk('A = ({x ∈ ℝ | x² < 25} ∪ [−12; 3)) ∩ (ℤ \\ ℕ)'),
    '{x² < 25} = (−5; 5), vereinigt mit [−12; 3) ergibt [−12; 5). ℤ \\ ℕ = {…, −2, −1, 0} (ℕ beginnt bei 1).<br>A = {−12, −11, …, −1, 0}: 13 Elemente.',
    [C('{x ∈ ℝ | x² < 25} = ?', '(−5; 5)', ['[−5; 5]', '(−25; 25)', '(0; 5)']),
     C('Vereinigt mit [−12; 3) ergibt sich', '[−12; 5)', ['[−12; 3)', '(−5; 3)', '[−12; 5]']),
     C('ℤ \\ ℕ = ? (ℕ beginnt bei 1)', '{…, −2, −1, 0}', ['{…, −2, −1}', '{0}', '∅']),
     N('Bestimme A genauer:', [['kleinstes Element', -12], ['größtes Element', 0], ['Anzahl |A|', 13]])]);

  T('7.19', S, 'Menge einfacher beschreiben',
    'Finde eine einfachere Beschreibung für ' + blk('A = {x ∈ ℤ | |x − 4| < 7} ∩ ({x ∈ ℤ | ∃y ∈ ℕ: x = y²} △ (−∞; 1])'),
    '|x − 4| < 7 ⇔ −3 < x < 11, also {−2, …, 10}. Quadratzahlen: {1, 4, 9, 16, …}. Symmetrische Differenz mit (−∞; 1]: 1 liegt in beiden und fällt weg; es bleiben (−∞; 1) und {4, 9, 16, …}.<br>A = {−2, −1, 0, 4, 9}.',
    [C('{x ∈ ℤ | |x − 4| < 7} = ?', '{−2, −1, …, 10}', ['{−3, …, 11}', '{−2, …, 11}', '{−3, …, 10}']),
     C('{x ∈ ℤ | ∃y ∈ ℕ: x = y²} = ?', '{1, 4, 9, 16, …}', ['{0, 1, 4, 9, …}', 'ℕ', '{1, 2, 4, 8, …}']),
     CT('Liegt 1 in der symmetrischen Differenz mit (−∞; 1]?', 'Nein, 1 liegt in beiden Mengen', ['Ja, 1 ist eine Quadratzahl', 'Ja, 1 ≤ 1']),
     C('A = ?', '{−2, −1, 0, 4, 9}', ['{−2, −1, 0, 1, 4, 9}', '{4, 9}', '{−2, −1, 0, 4, 9, 16}'])]);

  T('7.20', S, 'Mengenausdruck vereinfachen (1)',
    'Vereinfache für Mengen A, B und C:' + blk('A ∪ ((A \\ B) ∩ (A \\ ((C \\ B) ∪ C)))'),
    '(C \\ B) ∪ C = C. (A \\ B) ∩ (A \\ C) = A \\ (B ∪ C) ⊆ A. Also A ∪ (Teilmenge von A) = <b>A</b>.',
    [C('(C \\ B) ∪ C = ?', 'C', ['C \\ B', 'B ∪ C', '∅']),
     C('(A \\ B) ∩ (A \\ C) = ?', 'A \\ (B ∪ C)', ['A \\ (B ∩ C)', 'A ∩ B ∩ C', '(A \\ B) \\ A']),
     C('Gesamter Ausdruck:', 'A', ['A \\ (B ∪ C)', 'A ∪ C', '∅'])]);

  T('7.21', S, 'Mengenausdruck vereinfachen (2)',
    'Vereinfache für Mengen A, B und C:' + blk('(A \\ B) ∪ ((B \\ A) ∪ C) ∪ ((A ∪ C) ∩ (B ∪ C))'),
    '(A ∪ C) ∩ (B ∪ C) = (A ∩ B) ∪ C. Dann (A \\ B) ∪ (B \\ A) ∪ (A ∩ B) = A ∪ B. Gesamt: <b>A ∪ B ∪ C</b>.',
    [C('(A ∪ C) ∩ (B ∪ C) = ? (Distributivgesetz)', '(A ∩ B) ∪ C', ['(A ∪ B) ∩ C', 'A ∪ B ∪ C', 'C']),
     C('(A \\ B) ∪ (B \\ A) ∪ (A ∩ B) = ?', 'A ∪ B', ['A ∩ B', '∅', 'A △ B']),
     C('Gesamter Ausdruck:', 'A ∪ B ∪ C', ['(A ∪ B) \\ C', '(A △ B) ∪ C', 'A ∩ B ∩ C'])]);

  T('7.22', S, 'Ist das eine Partition?',
    'Ist C eine Partition der Menge A = {1, 2, 3}?' + blk('C = P(A) \\ P(A \\ {1})'),
    'P(A \\ {1}) sind die Teilmengen ohne 1. C = {{1}, {1, 2}, {1, 3}, {1, 2, 3}}: alle Teilmengen mit 1.<br>Keine Partition, da z. B. {1} und {1, 2} nicht disjunkt sind.',
    [CT('C enthält genau die Teilmengen von A, die …', 'die 1 enthalten', ['die 1 nicht enthalten', 'genau ein Element haben', 'genau zwei Elemente haben']),
     N('Wie viele Elemente hat C?', [['|C|', 4]]),
     CT('Ist C eine Partition von A?', 'Nein, {1} und {1, 2} sind nicht disjunkt', ['Ja', 'Nein, weil 2 in keiner Menge liegt', 'Nein, weil ∅ ∈ C'])]);

  T('7.23', S, 'Mächtigkeit von P(A) ∩ P(B)',
    'Seien A = {1, 4, 3} und B = {2, 3, 4}. Bestimme |P(A) ∩ P(B)|.',
    'Eine Menge liegt in P(A) ∩ P(B), wenn sie Teilmenge von A und von B ist: P(A) ∩ P(B) = P(A ∩ B) = P({3, 4}), also 2² = 4 Elemente.',
    [C('P(A) ∩ P(B) = ?', 'P(A ∩ B)', ['P(A ∪ B)', 'P(A) ∪ P(B)', '{A ∩ B}']),
     C('A ∩ B = ?', '{3, 4}', ['{1, 2, 3, 4}', '{3}', '{1, 2}']),
     N('|P(A) ∩ P(B)| = ?', [['Anzahl', 4]], '|P(M)| = 2<sup>|M|</sup>.')]);

  T('7.24', S, 'Relation der Brüche',
    'Auf M = ℤ × ℕ sei (a, b) R (c, d) ⇔ a · d = b · c. Welche Eigenschaften hat R?',
    'Reflexiv: ab = ba. Symmetrisch: ad = bc ⇔ cb = da. Transitiv: aus ad = bc und cf = de folgt adf = bcf = bde, wegen d ≠ 0 (d ∈ ℕ) also af = be.<br>R ist eine <b>Äquivalenzrelation</b> (Gleichheit der Brüche a/b).',
    [YN('Ist R reflexiv?', true, '(a, b) R (a, b) ⇔ ab = ba.'),
     CT('Transitivität: Aus adf = bde will man af = be folgern. Warum darf man durch d kürzen?', 'd ∈ ℕ, also d ≠ 0', ['weil a ≠ 0', 'weil d > a', 'man darf nicht kürzen']),
     CT('Welche Art Relation ist R?', 'Äquivalenzrelation', ['Halbordnung', 'Vollordnung', 'Nur reflexiv und symmetrisch']),
     C('Welches Paar liegt in der Klasse von (1, 2)?', '(3, 6)', ['(2, 1)', '(1, 3)', '(−1, −2)'], '(−1, −2) liegt nicht in ℤ × ℕ.')]);

  T('7.25', S, 'Teilbarkeit als Relation',
    'Welche Eigenschaften hat die Relation x | y („x teilt y“) auf den natürlichen Zahlen?',
    'Reflexiv (x | x), antisymmetrisch (x | y und y | x ⇒ x = y in ℕ), transitiv. Nicht total: 2 ∤ 3 und 3 ∤ 2. Also eine <b>Halbordnung</b>, keine Vollordnung.',
    [CT('Welche Eigenschaften hat | auf ℕ?', 'reflexiv, antisymmetrisch, transitiv', ['reflexiv, symmetrisch, transitiv', 'nur transitiv', 'symmetrisch und transitiv']),
     YN('Ist | total (je zwei Zahlen vergleichbar)?', false, '2 ∤ 3 und 3 ∤ 2.'),
     CT('Also ist | eine …', 'Halbordnung', ['Vollordnung', 'Äquivalenzrelation', 'Funktion'])]);

  function relTxt(r) { return 'R = {' + r.map(function (p) { return '(' + p[0] + ', ' + p[1] + ')'; }).join(', ') + '}'; }
  T('7.26', S, 'Äquivalenzklassen bestimmen (1)',
    'Auf M = {1, 2, 3, 4} sei ' + blk(relTxt([[1, 1], [1, 3], [2, 2], [3, 1], [3, 3], [4, 4]])) + 'Zeige, dass R eine Äquivalenzrelation ist, bestimme [3]<sub>R</sub> und M/R.',
    'Reflexiv (alle (k, k)), symmetrisch ((1, 3) und (3, 1)), transitiv. [3]<sub>R</sub> = {1, 3}, M/R = {{1, 3}, {2}, {4}}.',
    [CT('Welche Eigenschaften hat R?', 'reflexiv, symmetrisch und transitiv', ['reflexiv, antisymmetrisch, transitiv', 'nur reflexiv', 'symmetrisch, aber nicht reflexiv']),
     C('[3]<sub>R</sub> = ?', '{1, 3}', ['{3}', '{1, 2, 3}', '{3, 4}']),
     C('M/R = ?', '{{1, 3}, {2}, {4}}', ['{{1, 3}, {2, 4}}', '{{1}, {2}, {3}, {4}}', '{{1, 3}, {2}}'])]);

  T('7.27', S, 'Äquivalenzklassen bestimmen (2)',
    'Auf M = {1, 2, 3, 4} sei ' + blk(relTxt([[1, 4], [1, 1], [3, 2], [2, 2], [4, 4], [3, 3], [4, 1], [2, 3]])) + 'Zeige, dass R eine Äquivalenzrelation ist, bestimme [2]<sub>R</sub> und M/R.',
    'Reflexiv, symmetrisch ((1, 4), (4, 1) und (2, 3), (3, 2)), transitiv. [2]<sub>R</sub> = {2, 3}, M/R = {{1, 4}, {2, 3}}.',
    [CT('Welche Eigenschaften hat R?', 'reflexiv, symmetrisch und transitiv', ['reflexiv, antisymmetrisch, transitiv', 'symmetrisch, aber nicht transitiv', 'nur reflexiv']),
     C('[2]<sub>R</sub> = ?', '{2, 3}', ['{2}', '{1, 2}', '{2, 3, 4}']),
     C('M/R = ?', '{{1, 4}, {2, 3}}', ['{{1, 2}, {3, 4}}', '{{1}, {2, 3}, {4}}', '{{1, 4}, {2}, {3}}'])]);

  T('7.28', S, 'Ordnung untersuchen (1)',
    'Auf M = {1, 2, 3, 4} sei ' + blk(relTxt([[1, 1], [1, 3], [1, 4], [1, 2], [2, 2], [3, 3], [3, 4], [3, 2], [4, 4]])) + 'Ist R eine Ordnung, und was für eine? Gibt es minimale, maximale, kleinste oder größte Elemente?',
    'Reflexiv, antisymmetrisch, transitiv: <b>Halbordnung</b>, nicht total (2 und 4 unvergleichbar).<br>1 ist minimal und kleinstes Element. 2 und 4 sind maximal, ein größtes Element gibt es nicht.',
    [CT('Was für eine Ordnung ist R?', 'Halbordnung, nicht total', ['Vollordnung', 'Quasiordnung, aber nicht antisymmetrisch', 'Äquivalenzrelation'], '2 und 4 sind unvergleichbar: weder (2, 4) noch (4, 2) liegt in R.'),
     CT('Minimale bzw. kleinste Elemente:', '1 ist minimal und kleinstes Element', ['1 und 3 sind minimal, kein kleinstes', '2 ist kleinstes Element', 'Es gibt kein minimales Element']),
     CT('Maximale bzw. größte Elemente:', '2 und 4 sind maximal, es gibt kein größtes', ['4 ist größtes Element', '2 ist größtes Element', 'Nur 4 ist maximal'])]);

  T('7.29', S, 'Ordnung untersuchen (2)',
    'Auf M = {1, 2, 3, 4} sei ' + blk(relTxt([[1, 1], [2, 1], [2, 2], [2, 3], [2, 4], [3, 1], [3, 3], [3, 4], [4, 1], [4, 3], [4, 4]])) + 'Ist R eine Ordnung, und was für eine? Gibt es kleinste oder größte Elemente?',
    'Reflexiv und transitiv, aber nicht antisymmetrisch: (3, 4) und (4, 3) mit 3 ≠ 4. Also nur eine <b>Quasiordnung</b>.<br>2 steht zu allen in Relation (kleinstes Element), alle stehen zu 1 in Relation (größtes Element).',
    [CT('Welche Eigenschaft fehlt für eine Halbordnung?', 'Antisymmetrie: (3, 4) und (4, 3), aber 3 ≠ 4', ['Reflexivität', 'Transitivität', 'Es fehlt keine']),
     CT('Was für eine Ordnung ist R?', 'Quasiordnung (reflexiv und transitiv)', ['Halbordnung', 'Vollordnung', 'Äquivalenzrelation']),
     CT('Kleinstes und größtes Element:', '2 ist kleinstes, 1 ist größtes Element', ['1 ist kleinstes, 2 ist größtes Element', 'Kein kleinstes, 1 ist größtes', '3 und 4 sind kleinste Elemente'])]);

  T('7.30', S, 'Relationen als Funktionen (1)',
    'U, V, W ⊆ {1, 2, 3, 4} × {1, 2, 3}:' + blk('U = {(1, 4), (2, 3), (3, 3), (3, 2), (4, 1)}<br>V = {(1, 2), (2, 3), (3, 1), (4, 2)}<br>W = {(2, 1), (3, 1), (1, 2), (4, 2)}') + 'Welche sind Funktionen? Untersuche sie auf Injektivität und Surjektivität.',
    'U ist keine Funktion (3 hat zwei Bilder). V: 1 und 4 haben beide das Bild 2, also nicht injektiv; Bild {1, 2, 3}, also surjektiv. W: Bild {1, 2}, nicht surjektiv; 2 und 3 haben beide Bild 1, nicht injektiv.',
    [CT('Welche Relationen sind Funktionen?', 'V und W', ['U, V und W', 'Nur V', 'U und W'], 'Funktion: jedes Element links hat genau ein Bild. In U hat 3 zwei Bilder.'),
     CT('V ist …', 'surjektiv, aber nicht injektiv', ['bijektiv', 'injektiv, aber nicht surjektiv', 'weder injektiv noch surjektiv']),
     CT('W ist …', 'weder injektiv noch surjektiv', ['bijektiv', 'surjektiv, aber nicht injektiv', 'injektiv, aber nicht surjektiv'])]);

  T('7.31', S, 'Relationen als Funktionen (2)',
    'U, V, W ⊆ {1, 2, 3} × {1, 2, 3, 4}:' + blk('U = {(1, 4), (2, 3), (3, 1), (2, 3)}<br>V = {(1, 2), (2, 3), (1, 2), (2, 3)}<br>W = {(2, 1), (3, 4), (1, 2)}') + 'Welche sind Funktionen? Untersuche sie auf Injektivität und Surjektivität.',
    'U = {(1, 4), (2, 3), (3, 1)} ist eine Funktion (doppelt Aufgeschriebenes zählt einmal). V hat für 3 kein Bild, also keine Funktion. U und W sind injektiv, aber nicht surjektiv (3 Elemente können 4 Bilder nicht treffen).',
    [CT('Welche Relationen sind Funktionen?', 'U und W', ['U, V und W', 'Nur W', 'V und W'], 'In V hat 3 kein Bild. Doppelte Paare in U zählen einmal.'),
     CT('U und W sind beide …', 'injektiv, aber nicht surjektiv', ['bijektiv', 'surjektiv, aber nicht injektiv', 'weder injektiv noch surjektiv'])]);

  function permRow(a) { return MAT([[1, 2, 3, 4, 5], a]); }
  function pfields(lbl, vals) { return vals.map(function (v, i) { return [lbl + '(' + (i + 1) + ')', v]; }); }
  T('7.32', S, 'Permutationen in S₅ (1)',
    'σ = ' + permRow([3, 2, 1, 5, 4]) + ', τ = (1 4)(2 3).' + rows(['σ in Zyklenschreibweise, τ in Matrixform', 'σ<sup>−1</sup> und τ ∘ σ', 'Urbild von {1, 2, 5} unter τ']),
    'σ = (1 3)(4 5), τ: 1→4, 2→3, 3→2, 4→1, 5→5.<br>σ<sup>−1</sup> = σ (Produkt disjunkter Transpositionen). τ ∘ σ: 1→3→2, 2→2→3, 3→1→4, 4→5→5, 5→4→1, also (1 2 3 4 5).<br>Urbild von {1, 2, 5} unter τ: {4, 3, 5}.',
    [C('σ in Zyklenschreibweise:', '(1 3)(4 5)', ['(1 3 5 4)', '(1 3 2)(4 5)', '(1 2 3 4 5)']),
     N('τ = (1 4)(2 3) in Matrixform: zweite Zeile', pfields('τ', [4, 3, 2, 1, 5])),
     N('σ<sup>−1</sup>: zweite Zeile', pfields('σ⁻¹', [3, 2, 1, 5, 4]), 'σ<sup>−1</sup>: Zeilen der Matrix tauschen und sortieren.'),
     N('τ ∘ σ (erst σ, dann τ): zweite Zeile', pfields('τσ', [2, 3, 4, 5, 1]), '(τ ∘ σ)(x) = τ(σ(x)).'),
     C('Urbild von {1, 2, 5} unter τ:', '{3, 4, 5}', ['{1, 2, 5}', '{1, 3, 4}', '{2, 3, 4}'])]);

  T('7.33', S, 'Permutationen in S₅ (2)',
    'σ = ' + permRow([3, 1, 4, 2, 5]) + ', τ = (1 4 2)(3 5).' + rows(['σ in Zyklenschreibweise, τ in Matrixform', 'τ<sup>−1</sup> und σ ∘ τ', 'Bild von {2, 3, 4} unter σ']),
    'σ = (1 3 4 2), τ: 1→4, 2→1, 3→5, 4→2, 5→3.<br>τ<sup>−1</sup> = (1 2 4)(3 5): 1→2, 2→4, 3→5, 4→1, 5→3. σ ∘ τ: 1→4→2, 2→1→3, 3→5→5, 4→2→1, 5→3→4.<br>Bild von {2, 3, 4} unter σ: {1, 4, 2}.',
    [C('σ in Zyklenschreibweise:', '(1 3 4 2)', ['(1 3)(2 4)', '(1 2 4 3)', '(1 3 4)(2 5)']),
     N('τ = (1 4 2)(3 5) in Matrixform: zweite Zeile', pfields('τ', [4, 1, 5, 2, 3])),
     N('τ<sup>−1</sup>: zweite Zeile', pfields('τ⁻¹', [2, 4, 5, 1, 3])),
     N('σ ∘ τ (erst τ, dann σ): zweite Zeile', pfields('στ', [2, 3, 5, 1, 4]), '(σ ∘ τ)(x) = σ(τ(x)).'),
     C('Bild von {2, 3, 4} unter σ:', '{1, 2, 4}', ['{2, 3, 4}', '{1, 3, 4}', '{3, 4, 5}'])]);

  /* ===================== 7.3 Gruppen, Ringe und Körper ===================== */
  var A = 'algebra', ABCD = ['a', 'b', 'c', 'd'];
  function tblTxt(cells) {
    return '<table class="sk-gt mini"><thead><tr><th>∗</th><th>a</th><th>b</th><th>c</th><th>d</th></tr></thead><tbody>' + ABCD.map(function (r) {
      return '<tr><th>' + r + '</th>' + ABCD.map(function (c) { return '<td>' + (cells[r + c] || '') + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
  }
  T('7.34', A, 'Gruppentafel ergänzen (1)',
    'M = {a, b, c, d} soll mit ∗ eine Gruppe bilden. Ergänze die Tafel und prüfe, ob die Gruppe kommutativ ist.' + tblTxt({ ad: 'c', bb: 'b', ca: 'b', dc: 'a' }),
    'b ∗ b = b geht in einer Gruppe nur für das neutrale Element, also e = b. Aus c ∗ a = b folgt c = a<sup>−1</sup>, aus a ∗ d = c und d ∗ c = a ergibt sich a ∗ a = d.<br>a erzeugt alles (a, d, c, b): zyklische Gruppe, <b>kommutativ</b>.<br>Zeilen: a: d a b c · b: a b c d · c: b c d a · d: c d a b',
    [C('Welches Element ist neutral?', 'b', ['a', 'c', 'd'], 'x ∗ x = x gilt in einer Gruppe nur für das neutrale Element.', 4),
     GT('Ergänze die Tafel. Die Zeile und Spalte von b sind schon eingetragen.', ABCD, ['dabc', 'abcd', 'bcda', 'cdab'], ['ad', 'ca', 'dc', 'ba', 'bb', 'bc', 'bd', 'ab', 'cb', 'db']),
     YN('Ist die Gruppe kommutativ?', true, 'Die Tafel ist symmetrisch zur Diagonalen.')]);

  T('7.35', A, 'Gruppentafel ergänzen (2)',
    'M = {a, b, c, d} soll mit ∗ eine Gruppe bilden. Ergänze die Tafel und prüfe, ob die Gruppe kommutativ ist.' + tblTxt({ ad: 'a', bb: 'd', ca: 'b' }),
    'a ∗ d = a ⇒ d ist neutral. b ∗ b = d. Wäre die Gruppe zyklisch, müssten a und c zueinander invers sein (c ∗ a = d), aber c ∗ a = b. Also Kleinsche Vierergruppe: x ∗ x = d für alle x, das Produkt zweier verschiedener Nicht-Neutraler ist das dritte. <b>Kommutativ</b>.<br>Zeilen: a: d c b a · b: c d a b · c: b a d c · d: a b c d',
    [C('Welches Element ist neutral?', 'd', ['a', 'b', 'c'], 'Aus a ∗ d = a folgt, dass d neutral ist.', 4),
     GT('Ergänze die Tafel. Die Zeile und Spalte von d sind schon eingetragen.', ABCD, ['dcba', 'cdab', 'badc', 'abcd'], ['ad', 'bb', 'ca', 'da', 'db', 'dc', 'dd', 'bd', 'cd']),
     YN('Ist die Gruppe kommutativ?', true)]);

  T('7.36', A, 'Erzeugte Gruppe ⟨(12)(34), (13)(24)⟩',
    'Bestimme alle Elemente von ⟨(1 2)(3 4), (1 3)(2 4)⟩. Ist die Gruppe kommutativ?',
    '(1 2)(3 4) ∘ (1 3)(2 4) = (1 4)(2 3). Jedes Element ist zu sich selbst invers. Gruppe = {id, (1 2)(3 4), (1 3)(2 4), (1 4)(2 3)}, die Kleinsche Vierergruppe, <b>kommutativ</b>.',
    [C('(1 2)(3 4) ∘ (1 3)(2 4) = ?', '(1 4)(2 3)', ['(1 2)(3 4)', 'id', '(1 3)(2 4)']),
     N('Wie viele Elemente hat die Gruppe?', [['|G|', 4]]),
     YN('Ist die Gruppe kommutativ?', true)]);

  T('7.37', A, 'Erzeugte Gruppe ⟨(13), (1234)⟩',
    'Bestimme alle Elemente von ⟨(1 3), (1 2 3 4)⟩. Ist die Gruppe kommutativ?',
    'Es entsteht die Symmetriegruppe des Quadrats (Diedergruppe) mit 8 Elementen: id, (1 2 3 4), (1 3)(2 4), (1 4 3 2), (1 3), (2 4), (1 2)(3 4), (1 4)(2 3).<br>(1 2 3 4) ∘ (1 3) = (1 4)(2 3), aber (1 3) ∘ (1 2 3 4) = (1 2)(3 4): <b>nicht kommutativ</b>.',
    [C('(1 2 3 4) ∘ (1 3) = ? (erst (1 3))', '(1 4)(2 3)', ['(1 2)(3 4)', '(1 3)(2 4)', '(1 4 3 2)']),
     C('(1 3) ∘ (1 2 3 4) = ?', '(1 2)(3 4)', ['(1 4)(2 3)', '(2 4)', '(1 2 3 4)']),
     N('Wie viele Elemente hat die Gruppe?', [['|G|', 8]], 'Symmetrien des Quadrats: 4 Drehungen und 4 Spiegelungen.'),
     YN('Ist die Gruppe kommutativ?', false)]);

  function ordFields(n) { var f = []; for (var k = 0; k < n; k++) f.push(['ord(' + k + ')', n / U.gcd(k, n)]); return f; }
  T('7.38', A, 'Elementordnungen in ℤ₈',
    'Bestimme in (ℤ₈, +) die Ordnung aller Elemente.',
    'ord(k) = 8 / ggT(k, 8): ord(0) = 1, ord(1) = ord(3) = ord(5) = ord(7) = 8, ord(2) = ord(6) = 4, ord(4) = 2.',
    [N('Trage die Ordnungen ein:', ordFields(8), 'ord(k) = n / ggT(k, n).')]);
  T('7.39', A, 'Elementordnungen in ℤ₁₂',
    'Bestimme in (ℤ₁₂, +) die Ordnung aller Elemente.',
    'ord(k) = 12 / ggT(k, 12): 0→1, 1, 5, 7, 11→12, 2, 10→6, 3, 9→4, 4, 8→3, 6→2.',
    [N('Trage die Ordnungen ein:', ordFields(12), 'ord(k) = n / ggT(k, n).')]);

  T('7.40', A, 'Hassediagramm zu 3x² − 6x',
    'Erstelle bezüglich ' + e('3x² − 6x') + ' das Hassediagramm zur Teilbarkeit in ℤ[x] durch Terme mit positivem Vorzeichen.',
    '3x² − 6x = 3 · x · (x − 2). Teiler: 1, 3, x, x − 2, 3x, 3x − 6, x² − 2x, 3x² − 6x (8 Stück). Drei „Primfaktoren“ ergeben einen Würfel. Über x liegen 3x und x² − 2x.',
    [C('Zerlegung:', '3x(x − 2)', ['3x(x + 2)', 'x(3x − 2)', '3(x² − 2)']),
     N('Wie viele Teiler mit positivem Vorzeichen gibt es?', [['Anzahl', 8]], 'Je Faktor 3, x, x − 2: drin oder nicht, also 2³.'),
     C('Welche Teiler liegen im Hassediagramm direkt über x?', '3x und x² − 2x', ['3x und 3x − 6', 'nur 3x² − 6x', 'x − 2 und 3']),
     CT('Welche Form hat das Diagramm?', 'Ein Würfel', ['Eine Kette', 'Ein Quadrat', 'Ein Stern'])]);

  T('7.41', A, 'Hassediagramm zu 2x² + 6x + 4',
    'Erstelle bezüglich ' + e('2x² + 6x + 4') + ' das Hassediagramm zur Teilbarkeit in ℤ[x] durch Terme mit positivem Vorzeichen.',
    '2x² + 6x + 4 = 2(x + 1)(x + 2). Teiler: 1, 2, x + 1, x + 2, 2x + 2, 2x + 4, x² + 3x + 2, 2x² + 6x + 4. Würfel; über x + 1 liegen 2x + 2 und x² + 3x + 2.',
    [C('Zerlegung:', '2(x + 1)(x + 2)', ['2(x − 1)(x − 2)', '(2x + 2)(x + 4)', '2(x + 1)(x + 3)']),
     N('Wie viele Teiler mit positivem Vorzeichen gibt es?', [['Anzahl', 8]]),
     C('Welche Teiler liegen direkt über x + 1?', '2x + 2 und x² + 3x + 2', ['2x + 4 und x² + 3x + 2', 'nur 2x² + 6x + 4', '2 und x + 2'])]);

  function bez(a, b, g) {
    return N('Rückwärts einsetzen: Finde ganze Zahlen u, v mit ' + g + ' = ' + a + 'u + ' + b + 'v.',
      [['u', function (u) { return u === Math.round(u) && (g - a * u) % b === 0; }], ['v', function (v, vals) { return a * vals[0] + b * v === g; }]],
      'Euklid rückwärts lesen: den Rest jeder Zeile durch die vorigen Zeilen ersetzen.');
  }
  T('7.42', A, 'Euklid: ggT(81, 57)',
    'Bestimme mit dem euklidischen Algorithmus x = ggT(81, 57) und ganze Zahlen u, v mit x = 81u + 57v.',
    '81 = 1·57 + 24, 57 = 2·24 + 9, 24 = 2·9 + 6, 9 = 1·6 + 3, 6 = 2·3. ggT = 3.<br>3 = 9 − 6 = 9 − (24 − 2·9) = 3·9 − 24 = 3·(57 − 2·24) − 24 = 3·57 − 7·24 = 3·57 − 7·(81 − 57) = <b>−7·81 + 10·57</b>.',
    [N('Erste Zeile: 81 = q · 57 + r', [['q', 1], ['r', 24]]), N('ggT(81, 57) = ?', [['ggT', 3]]), bez(81, 57, 3)]);
  T('7.43', A, 'Euklid: ggT(98, 77)',
    'Bestimme mit dem euklidischen Algorithmus x = ggT(98, 77) und ganze Zahlen u, v mit x = 98u + 77v.',
    '98 = 1·77 + 21, 77 = 3·21 + 14, 21 = 1·14 + 7, 14 = 2·7. ggT = 7.<br>7 = 21 − 14 = 21 − (77 − 3·21) = 4·21 − 77 = 4·(98 − 77) − 77 = <b>4·98 − 5·77</b>.',
    [N('Erste Zeile: 98 = q · 77 + r', [['q', 1], ['r', 21]]), N('ggT(98, 77) = ?', [['ggT', 7]]), bez(98, 77, 7)]);

  function invStep(a, n) {
    return N('Positive Inverse von ' + a + ' in ℤ<sub>' + n + '</sub>:', [[a + '<sup>−1</sup>', function (v) { return v === Math.round(v) && v > 0 && v < n && (a * v) % n === 1; }]], 'Erweiterter Euklid mit ' + n + ' und ' + a + ', dann das Ergebnis modulo ' + n + ' positiv machen.');
  }
  T('7.44', A, 'Inverse von 41 in ℤ₉₄',
    'Bestimme in ℤ₉₄ eine positive multiplikative Inverse zu 41.',
    '94 = 2·41 + 12, 41 = 3·12 + 5, 12 = 2·5 + 2, 5 = 2·2 + 1.<br>Rückwärts: 1 = 5 − 2·2 = 5·5 − 2·12 = 5·41 − 17·12 = 39·41 − 17·94. Also 41<sup>−1</sup> = <b>39</b> (Probe: 41·39 = 1599 = 17·94 + 1).',
    [N('ggT(94, 41) = ?', [['ggT', 1]]), invStep(41, 94)]);
  T('7.45', A, 'Inverse von 70 in ℤ₉₉',
    'Bestimme in ℤ₉₉ eine positive multiplikative Inverse zu 70.',
    '99 = 1·70 + 29, 70 = 2·29 + 12, 29 = 2·12 + 5, 12 = 2·5 + 2, 5 = 2·2 + 1.<br>Rückwärts: 1 = 5·5 − 2·12 = 5·29 − 12·12 = 29·29 − 12·70 = 29·99 − 41·70. −41 ≡ <b>58</b> (Probe: 70·58 = 4060 = 41·99 + 1).',
    [N('ggT(99, 70) = ?', [['ggT', 1]]), invStep(70, 99)]);

  T('7.46', A, 'Rechnen in ℤ₂[x]/(x⁴ + 1)',
    'Berechne in ℤ₂[x]/(x⁴ + 1):' + rows([e('(x² + x) + (x³ + x + 1)'), e('(x² + 1) · (x³ + x + 1)')]),
    '1. x + x = 0, also x³ + x² + 1.<br>2. Produkt: x⁵ + x³ + x² + x³ + x + 1 = x⁵ + x² + x + 1. Mit x⁴ = 1 ist x⁵ = x: x + x² + x + 1 = <b>x² + 1</b>.',
    [BITS('1. (x² + x) + (x³ + x + 1) = ?', [1, 1, 0, 1]),
     C('Was gilt für x⁴ in ℤ₂[x]/(x⁴ + 1)?', 'x⁴ = 1', ['x⁴ = 0', 'x⁴ = x', 'x⁴ = x + 1'], 'x⁴ + 1 = 0 ⇒ x⁴ = −1 = 1 in ℤ₂.'),
     BITS('2. (x² + 1) · (x³ + x + 1) = ?', [0, 1, 0, 1], 'Erst ausmultiplizieren (x⁵ + x² + x + 1), dann x⁵ = x · x⁴ = x ersetzen.')]);

  T('7.47', A, 'Rechnen in ℤ₂[x]/(x⁵ + x + 1)',
    'Berechne in ℤ₂[x]/(x⁵ + x + 1):' + rows([e('(x + 1) + (x² + 1) + (x³ + x + 1)'), e('(x + 1)³ · (x³ + x² + 1)')]),
    '1. x³ + x² + (x + x) + (1 + 1 + 1) = x³ + x² + 1.<br>2. (x + 1)³ = x³ + x² + x + 1 (in ℤ₂). Ausmultiplizieren: (x³ + x² + x + 1)(x³ + x² + 1) = x⁶ + x³ + x + 1 (doppelte Terme heben sich auf). Mit x⁵ = x + 1 ist x⁶ = x² + x: x² + x + x³ + x + 1 = <b>x³ + x² + 1</b>.',
    [BITS('1. (x + 1) + (x² + 1) + (x³ + x + 1) = ?', [0, 1, 1, 0, 1]),
     C('(x + 1)³ in ℤ₂[x] = ?', 'x³ + x² + x + 1', ['x³ + 1', 'x³ + 3x² + 3x + 1', 'x³ + x + 1'], '(x + 1)² = x² + 1 in ℤ₂.'),
     C('Was gilt für x⁵ in ℤ₂[x]/(x⁵ + x + 1)?', 'x⁵ = x + 1', ['x⁵ = 1', 'x⁵ = x', 'x⁵ = 0']),
     BITS('2. (x + 1)³ · (x³ + x² + 1) = ?', [0, 1, 1, 0, 1], 'Ausmultiplizieren, dann x⁵ = x + 1 und x⁶ = x² + x einsetzen.')]);

  T('7.48', A, 'Diffie-Hellman in ℤ₁₇',
    'Diffie-Hellman auf ℤ₁₇ mit Basis 11. Alice wählt a = 7, Bob b = 9. Welche Nachrichten schicken sie sich, und was ist der Sitzungsschlüssel?',
    'Quadrieren und multiplizieren: 11² = 121 ≡ 2, 11⁴ ≡ 4, 11⁸ ≡ 16 ≡ −1.<br>Alice: 11⁷ = 11⁴·11²·11 ≡ 4·2·11 = 88 ≡ <b>3</b>. Bob: 11⁹ = 11⁸·11 ≡ −11 ≡ <b>6</b>.<br>Schlüssel: 6⁷ ≡ 3⁹ ≡ <b>14</b> (z. B. 3⁴ = 81 ≡ 13 ≡ −4, 3⁸ ≡ 16 ≡ −1, 3⁹ ≡ −3 ≡ 14).',
    [N('Zwischenschritt: 11² mod 17', [['11²', 2]]),
     N('Alice schickt A = 11⁷ mod 17, Bob schickt B = 11⁹ mod 17', [['A', 3], ['B', 6]]),
     N('Gemeinsamer Schlüssel K = B<sup>a</sup> = A<sup>b</sup> mod 17', [['K', 14]], 'K = 3⁹ mod 17: 3⁴ ≡ −4, 3⁸ ≡ −1, also 3⁹ ≡ −3.')]);
  T('7.49', A, 'Diffie-Hellman in ℤ₁₁',
    'Diffie-Hellman in ℤ₁₁ mit Basis 2. Alice hat a = 3, Bob b = 4.',
    'A = 2³ = 8, B = 2⁴ = 16 ≡ 5. Schlüssel: 5³ = 125 ≡ 4 und 8⁴ = 2¹² = 4096 ≡ 4. K = <b>4</b>.',
    [N('Nachrichten mod 11:', [['A = 2³', 8], ['B = 2⁴', 5]]),
     N('Gemeinsamer Schlüssel K = B<sup>a</sup> mod 11', [['K', 4]], '5³ = 125 = 11·11 + 4.')]);

  T('7.50', A, 'RSA mit p = 61, q = 83',
    'p = 61, q = 83. Kandidaten für den öffentlichen Exponenten e: 27, 29 und 65537. Prüfe mit dem euklidischen Algorithmus, welche in Frage kommen, und berechne die geheimen Exponenten d.',
    'n = 5063, φ(n) = 60·82 = 4920 = 2³·3·5·41.<br>ggT(27, 4920) = 3: scheidet aus. ggT(29, 4920) = 1 und ggT(65537, 4920) = 1: beide möglich.<br>d zu 29: 4920 = 169·29 + 19, 29 = 19 + 10, 19 = 10 + 9, 10 = 9 + 1 ⇒ <b>d = 509</b> (29·509 = 14761 = 3·4920 + 1).<br>d zu 65537: 65537 ≡ 1577 mod 4920, Euklid liefert <b>d = 833</b>.',
    [N('n = p·q und φ(n) = (p − 1)(q − 1)', [['n', 5063], ['φ(n)', 4920]]),
     CT('Welche Exponenten kommen in Frage?', '29 und 65537', ['Alle drei', 'Nur 27', 'Nur 65537'], 'e muss teilerfremd zu φ(n) = 4920 = 2³·3·5·41 sein; 27 enthält den Faktor 3.'),
     N('Geheimer Exponent zu e = 29 (29·d ≡ 1 mod 4920):', [['d', 509]])]);

  T('7.51', A, 'RSA mit p = 13, q = 19',
    'p = 13, q = 19, n = 247. Zeige, dass e = 5 als Exponent für den geheimen Schlüssel in Frage kommt, bestimme den Exponenten des öffentlichen Schlüssels und schreibe das Schlüsselpaar auf.',
    'φ(247) = 12·18 = 216, ggT(5, 216) = 1. 216 = 43·5 + 1 ⇒ 1 = 216 − 43·5 ≡ −43·5, also Inverse −43 ≡ <b>173</b>.<br>Geheim (5, 247), öffentlich (173, 247).',
    [N('φ(247) = ?', [['φ', 216]]), N('ggT(5, 216) = ?', [['ggT', 1]]),
     N('Öffentlicher Exponent: 5·d ≡ 1 mod 216', [['d', 173]], '216 = 43·5 + 1, also −43 ≡ 173.'),
     C('Schlüsselpaar:', 'geheim (5, 247), öffentlich (173, 247)', ['geheim (173, 247), öffentlich (5, 247)', 'geheim (5, 216), öffentlich (173, 216)', 'geheim (13, 19), öffentlich (5, 247)'])]);

  /* ===================== 7.4 Vektoren und Matrizen ===================== */
  var LA = 'lina';
  T('7.52', LA, 'Basis des ℝ³? (1)',
    'Bilden ' + e('x⃗₁ = (1, 2, 3)ᵀ, x⃗₂ = (1, 1, −1)ᵀ, x⃗₃ = (1, 1, 1)ᵀ') + ' eine Basis des ℝ³?',
    'det' + DET([[1, 1, 1], [2, 1, 1], [3, -1, 1]]) + ' = −2 ≠ 0, also linear unabhängig: <b>Basis</b>.',
    [N('Determinante der Matrix mit den Vektoren als Spalten:', [['det', -2]], 'Sarrus: 1·1·1 + 1·1·3 + 1·2·(−1) − (3·1·1 + (−1)·1·1 + 1·2·1).'),
     YN('Bilden die Vektoren eine Basis?', true)]);
  T('7.53', LA, 'Linear unabhängig?',
    'Sind ' + e('(1, 4, 1)ᵀ, (1, 5, 2)ᵀ, (1, 2, −1)ᵀ') + ' linear unabhängig?',
    'det = 0, z. B. ist (1, 4, 1) = ⅓·(1, 2, −1) + ⅔·(1, 5, 2). Die Vektoren sind <b>linear abhängig</b>.',
    [N('Determinante:', [['det', 0]]), YN('Linear unabhängig?', false, 'det = 0 ⇒ linear abhängig.')]);

  T('7.54', LA, 'Linearkombination darstellbar?',
    'Ist ' + e('y⃗ = (2, 2, 2)ᵀ') + ' als Linearkombination von ' + V([1, 2, 3]) + V([1, 3, 2]) + V([1, 1, 4]) + ' darstellbar?',
    'Die Koeffizientenmatrix hat det = 0 und Rang 2 (x⃗₃ = 2x⃗₁ − x⃗₂). Die erweiterte Matrix hat Rang 3. Also <b>nicht darstellbar</b>.',
    [N('det der Matrix (x⃗₁ x⃗₂ x⃗₃):', [['det', 0]]),
     N('Rang der Koeffizientenmatrix und der erweiterten Matrix:', [['Rang A', 2], ['Rang (A|y)', 3]]),
     YN('Ist y⃗ darstellbar?', false, 'Rang A ≠ Rang (A|y) ⇒ das LGS ist unlösbar.')]);

  T('7.55', LA, 'In der linearen Hülle?',
    'Liegt ' + e('y⃗ = (1, 1, 1)ᵀ') + ' in ⟨' + V([1, 2, 1]) + ', ' + V([1, 3, 2]) + ', ' + V([0, 1, 2]) + '⟩?',
    'det = 1 ≠ 0: Die Vektoren sind eine Basis, also liegt jeder Vektor in der Hülle. y⃗ = 3·(1, 2, 1) − 2·(1, 3, 2) + 1·(0, 1, 2).',
    [N('Determinante:', [['det', 1]]),
     N('Koeffizienten: y⃗ = a·v⃗₁ + b·v⃗₂ + c·v⃗₃', [['a', 3], ['b', -2], ['c', 1]]),
     YN('Liegt y⃗ in der linearen Hülle?', true)]);

  T('7.56', LA, 'LGS mit unendlich vielen Lösungen (1)',
    'Bestimme alle Lösungen:' + blk('2x₁ + 4x₂ − 2x₃ = 6<br>3x₁ + 6x₂ + x₃ = 1'),
    'Erste Zeile halbieren: x₁ + 2x₂ − x₃ = 3. Addieren zur zweiten: 4x₁ + 8x₂ = 4, also x₁ + 2x₂ = 1 und damit x₃ = −2.<br>Lösung: x₂ = t, x₁ = 1 − 2t, x₃ = −2, eine Gerade (1, 0, −2) + t(−2, 1, 0).',
    [N('Welchen festen Wert hat x₃?', [['x₃', -2]], 'Zeile 1 halbieren und zu Zeile 2 addieren eliminiert x₃ nicht, sondern liefert x₁ + 2x₂ = 1.'),
     C('Mit x₂ = t gilt x₁ = ?', '1 − 2t', ['3 − 2t', '1 + 2t', '−2t']),
     CT('Die Lösungsmenge ist …', 'eine Gerade', ['ein Punkt', 'eine Ebene', 'leer'])]);

  T('7.57', LA, 'LGS mit unendlich vielen Lösungen (2)',
    'Bestimme alle Lösungen:' + blk('x₁ − x₂ − 2x₃ = 1<br>2x₁ − x₂ + x₃ = 1'),
    'Zeile 2 − Zeile 1: x₁ + 3x₃ = 0 ⇒ x₁ = −3t mit x₃ = t. Aus Zeile 1: x₂ = x₁ − 2x₃ − 1 = −5t − 1.<br>L = {(0, −1, 0) + t(−3, −5, 1)}.',
    [N('Setze x₃ = 0:', [['x₁', 0], ['x₂', -1]]),
     N('Setze x₃ = 1:', [['x₁', -3], ['x₂', -6]]),
     C('Lösungsmenge:', '(0, −1, 0)ᵀ + t(−3, −5, 1)ᵀ', ['(0, −1, 0)ᵀ + t(3, 5, 1)ᵀ', '(1, 0, 0)ᵀ + t(−3, −5, 1)ᵀ', '(0, 1, 0)ᵀ + t(−3, −5, 1)ᵀ'])]);

  T('7.58', LA, 'Ebene durch drei Punkte (1)',
    'Bestimme die Ebene E durch P(1|2|0), Q(0|1|1), R(2|2|1) in Parameter- und Normalenform.',
    'E: x⃗ = (1, 2, 0) + λ(−1, −1, 1) + μ(1, 0, 1). n⃗ = (−1, −1, 1) × (1, 0, 1) = (−1, 2, 1). n⃗ · P = 3:<br><b>−x₁ + 2x₂ + x₃ = 3</b>.',
    [C('Spannvektoren:', 'PQ⃗ = (−1, −1, 1), PR⃗ = (1, 0, 1)', ['PQ⃗ = (1, 1, −1), PR⃗ = (1, 0, −1)', 'PQ⃗ = (−1, −1, 1), PR⃗ = (2, 2, 1)', 'PQ⃗ = (0, 1, 1), PR⃗ = (2, 2, 1)']),
     C('Normalenvektor n⃗ = PQ⃗ × PR⃗:', '(−1, 2, 1)', ['(1, 2, −1)', '(−1, −2, 1)', '(1, 0, −1)']),
     N('Normalenform −x₁ + 2x₂ + x₃ = d:', [['d', 3]], 'd = n⃗ · P = −1 + 4 + 0.')]);
  T('7.59', LA, 'Ebene durch drei Punkte (2)',
    'Bestimme die Ebene E durch P(3|1|2), Q(1|2|1), R(1|0|1) in Parameter- und Normalenform.',
    'E: x⃗ = (3, 1, 2) + λ(−2, 1, −1) + μ(−2, −1, −1). n⃗ = (−2, 0, 4) ∥ (1, 0, −2). n⃗ · P = 3 − 4 = −1:<br><b>x₁ − 2x₃ = −1</b>.',
    [C('Spannvektoren:', 'PQ⃗ = (−2, 1, −1), PR⃗ = (−2, −1, −1)', ['PQ⃗ = (2, −1, 1), PR⃗ = (2, −1, 1)', 'PQ⃗ = (−2, 1, −1), PR⃗ = (1, 0, 1)', 'PQ⃗ = (1, 2, 1), PR⃗ = (1, 0, 1)']),
     C('Normalenvektor (gekürzt):', '(1, 0, −2)', ['(1, 2, −2)', '(0, 1, −2)', '(2, 0, 1)']),
     N('Normalenform x₁ − 2x₃ = d:', [['d', -1]])]);

  T('7.60', LA, 'Schnittgerade und Winkel (1)',
    'E: x₁ + x₂ = 2,  F: x⃗ = (0, 1, 2)ᵀ + λ(1, 0, 1)ᵀ + μ(1, −1, 2)ᵀ. Bestimme Schnittgerade und -winkel.',
    'F in E: (λ + μ) + (1 − μ) = 2 ⇒ λ = 1. Schnittgerade: (1, 1, 3) + μ(1, −1, 2).<br>n⃗<sub>F</sub> = (1, 0, 1) × (1, −1, 2) = (1, −1, −1), n⃗<sub>E</sub> = (1, 1, 0): n⃗<sub>E</sub> · n⃗<sub>F</sub> = 0 ⇒ <b>90°</b>.',
    [N('F in E einsetzen ergibt:', [['λ', 1]]),
     C('Schnittgerade:', '(1, 1, 3)ᵀ + μ(1, −1, 2)ᵀ', ['(0, 1, 2)ᵀ + μ(1, −1, 2)ᵀ', '(1, 1, 3)ᵀ + μ(1, 0, 1)ᵀ', '(2, 0, 4)ᵀ + μ(1, −1, 2)ᵀ']),
     N('Schnittwinkel in Grad:', [['Winkel', 90]], 'cos α = |n⃗<sub>E</sub> · n⃗<sub>F</sub>| / (|n⃗<sub>E</sub>| |n⃗<sub>F</sub>|).')]);
  T('7.61', LA, 'Schnittgerade und Winkel (2)',
    'E: x₁ − x₃ = 1,  F: x⃗ = (0, 0, 1)ᵀ + λ(1, 1, 1)ᵀ + μ(2, 1, 1)ᵀ. Bestimme Schnittgerade und -winkel.',
    'F in E: (λ + 2μ) − (1 + λ + μ) = 1 ⇒ μ = 2. Schnittgerade: (4, 2, 3) + λ(1, 1, 1).<br>n⃗<sub>F</sub> = (0, 1, −1), n⃗<sub>E</sub> = (1, 0, −1): cos α = 1/(√2·√2) = ½ ⇒ <b>60°</b>.',
    [N('F in E einsetzen ergibt:', [['μ', 2]]),
     C('Schnittgerade:', '(4, 2, 3)ᵀ + λ(1, 1, 1)ᵀ', ['(0, 0, 1)ᵀ + λ(1, 1, 1)ᵀ', '(4, 2, 3)ᵀ + λ(2, 1, 1)ᵀ', '(2, 1, 2)ᵀ + λ(1, 1, 1)ᵀ']),
     N('Schnittwinkel in Grad:', [['Winkel', 60]], 'cos α = ½ gehört zu 60°.')]);

  T('7.62', LA, 'Schnittpunkt Ebene und Gerade (1)',
    'H: x⃗ = (1, 0, 2)ᵀ + λ(−1, 1, 1)ᵀ + μ(0, 1, 2)ᵀ,  G: x⃗ = (0, 1, 5)ᵀ + γ(−1, 0, 1)ᵀ. Bestimme den Schnittpunkt.',
    'n⃗ = (−1, 1, 1) × (0, 1, 2) = (1, 2, −1), H: x₁ + 2x₂ − x₃ = −1. G einsetzen: −γ + 2 − 5 − γ = −1 ⇒ γ = −1. <b>S(1 | 1 | 4)</b>.',
    [C('Normalenform von H:', 'x₁ + 2x₂ − x₃ = −1', ['x₁ + 2x₂ − x₃ = 1', '−x₁ + x₂ + x₃ = 1', 'x₁ − 2x₂ + x₃ = 3']),
     N('G einsetzen:', [['γ', -1]]),
     N('Schnittpunkt S:', [['s₁', 1], ['s₂', 1], ['s₃', 4]])]);
  T('7.63', LA, 'Schnittpunkt Ebene und Gerade (2)',
    'H: x⃗ = (3, 0, 2)ᵀ + λ(1, 2, 1)ᵀ + μ(1, 1, 2)ᵀ,  G: x⃗ = (2, 1, 0)ᵀ + γ(1, 0, 1)ᵀ. Bestimme den Schnittpunkt.',
    'n⃗ = (1, 2, 1) × (1, 1, 2) = (3, −1, −1), H: 3x₁ − x₂ − x₃ = 7. G einsetzen: 3(2 + γ) − 1 − γ = 7 ⇒ γ = 1. <b>S(3 | 1 | 1)</b>.',
    [C('Normalenform von H:', '3x₁ − x₂ − x₃ = 7', ['3x₁ − x₂ − x₃ = 9', 'x₁ + x₂ + x₃ = 5', '3x₁ + x₂ − x₃ = 7']),
     N('G einsetzen:', [['γ', 1]]),
     N('Schnittpunkt S:', [['s₁', 3], ['s₂', 1], ['s₃', 1]])]);

  T('7.64', LA, 'Basis abhängig von t',
    'Für welche t ∈ ℝ bilden ' + e('x⃗₁ = (1, 2, 0)ᵀ, x⃗₂ = (1, 4, −1)ᵀ, x⃗₃ = (t + 1, 2, t)ᵀ') + ' eine Basis des ℝ³?',
    'det = 1·(4t + 2) − 2·(t + t + 1) + 0 = 4t + 2 − 4t − 2 = 0 für <b>alle</b> t. Tatsächlich ist x⃗₃ = (t + 1)·x⃗₁ − t·x⃗₂. Also für kein t eine Basis.',
    [N('Setze t = 0 ein. Determinante:', [['det', 0]]),
     N('Setze t = 1 ein. Determinante:', [['det', 0]]),
     CT('Für welche t entsteht eine Basis?', 'Für kein t: die Determinante ist immer 0', ['Für alle t ≠ 0', 'Für alle t ≠ −½', 'Für alle t'])]);

  T('7.65', LA, 'Linearkombination bestimmen',
    'Stelle ' + e('y⃗ = (2, −3, 2)ᵀ') + ' als Linearkombination von ' + e('(1, 0, 2)ᵀ, (1, −1, 2)ᵀ, (0, 1, 1)ᵀ') + ' dar.',
    'a + b = 2, −b + c = −3, 2a + 2b + c = 2. Aus 1 und 3: c = 2 − 4 = −2, dann b = 1, a = 1.<br>y⃗ = 1·(1, 0, 2) + 1·(1, −1, 2) − 2·(0, 1, 1).',
    [N('y⃗ = a·(1, 0, 2) + b·(1, −1, 2) + c·(0, 1, 1)', [['a', 1], ['b', 1], ['c', -2]], 'Tipp: 2·(Zeile 1) von Zeile 3 abziehen liefert c sofort.')]);

  function matF(lbl, m) { var f = []; m.forEach(function (r, i) { r.forEach(function (v, j) { f.push([lbl + '<sub>' + (i + 1) + (j + 1) + '</sub>', v]); }); }); return f; }
  T('7.66', LA, 'Abbildungsmatrix bestimmen (1)',
    'Bestimme die Abbildungsmatrix der linearen Funktion φ mit ' + e('φ((2, 0)ᵀ) = (4, 2)ᵀ, φ((1, 1)ᵀ) = (3, 4)ᵀ') + '.',
    'φ(e⃗₁) = ½·(4, 2) = (2, 1). φ(e⃗₂) = φ((1, 1)) − φ(e⃗₁) = (1, 3). Die Bilder der Einheitsvektoren sind die Spalten: A = ' + MAT([[2, 1], [1, 3]]) + '.',
    [N('φ(e⃗₁) = φ((1, 0)ᵀ) = ?', [['1. Komp.', 2], ['2. Komp.', 1]], 'Linearität: φ((2, 0)) = 2·φ((1, 0)).'),
     N('φ(e⃗₂) = φ((0, 1)ᵀ) = ?', [['1. Komp.', 1], ['2. Komp.', 3]]),
     N('Abbildungsmatrix A (Spalten = Bilder der Einheitsvektoren):', matF('a', [[2, 1], [1, 3]]))]);
  T('7.67', LA, 'Abbildungsmatrix bestimmen (2)',
    'Bestimme die Abbildungsmatrix der linearen Funktion φ mit ' + e('φ((0, 1)ᵀ) = (1, −1)ᵀ, φ((2, 1)ᵀ) = (3, 1)ᵀ') + '.',
    '2·φ(e⃗₁) = φ((2, 1)) − φ(e⃗₂) = (2, 2), also φ(e⃗₁) = (1, 1). A = ' + MAT([[1, 1], [1, -1]]) + '.',
    [N('φ(e⃗₁) = ?', [['1. Komp.', 1], ['2. Komp.', 1]], '(2, 1) = 2·e⃗₁ + e⃗₂.'),
     N('Abbildungsmatrix A:', matF('a', [[1, 1], [1, -1]]))]);

  T('7.68', LA, 'Matrix invertieren (1)',
    'Invertiere ' + e('A = ') + MAT([[4, 2], [-2, 4]]) + '.',
    'det A = 16 + 4 = 20. A<sup>−1</sup> = 1/20 · ' + MAT([[4, -2], [2, 4]]) + ' = ' + MAT([[F(1, 5), '−' + F(1, 10)], [F(1, 10), F(1, 5)]]) + '.',
    [N('det A = ?', [['det', 20]]), N('A<sup>−1</sup> (Brüche als a/b):', matF('b', [[1 / 5, -1 / 10], [1 / 10, 1 / 5]]), '2×2: Diagonale tauschen, Nebendiagonale negieren, durch det teilen.')]);
  T('7.69', LA, 'Matrix invertieren (2)',
    'Invertiere ' + e('A = ') + MAT([[2, 3], [1, 3]]) + '.',
    'det A = 6 − 3 = 3. A<sup>−1</sup> = ⅓ · ' + MAT([[3, -3], [-1, 2]]) + ' = ' + MAT([[1, -1], ['−' + F(1, 3), F(2, 3)]]) + '.',
    [N('det A = ?', [['det', 3]]), N('A<sup>−1</sup> (Brüche als a/b):', matF('b', [[1, -1], [-1 / 3, 2 / 3]]))]);

  T('7.70', LA, 'Kern und Bild (1)',
    'Bestimme Kern und Bild von φ: ℝ³ → ℝ², ' + e('φ(x) = ') + MAT([[2, 1, 1], [1, 0, 1]]) + e(' · x') + '.',
    'Rang 2 ⇒ Bild = ℝ². Kern: x₁ + x₃ = 0, 2x₁ + x₂ + x₃ = 0 ⇒ x₃ = −x₁, x₂ = −x₁. Kern = ⟨(1, −1, −1)ᵀ⟩, Dimension 1 (Dimensionsformel 3 = 2 + 1).',
    [N('Rang der Matrix:', [['Rang', 2]]),
     C('Bild von φ:', 'ℝ²', ['⟨(2, 1)ᵀ⟩', '{0⃗}', 'ℝ³']),
     C('Kern von φ:', '⟨(1, −1, −1)ᵀ⟩', ['⟨(1, 1, −1)ᵀ⟩', '⟨(−1, 1, 2)ᵀ⟩', '{0⃗}'])]);
  T('7.71', LA, 'Kern und Bild (2)',
    'Bestimme Kern und Bild von φ: ℝ³ → ℝ², ' + e('φ(x) = ') + MAT([[1, 3, 1], [2, 6, 2]]) + e(' · x') + '.',
    'Zeile 2 = 2 · Zeile 1, Rang 1. Bild = ⟨(1, 2)ᵀ⟩. Kern: x₁ + 3x₂ + x₃ = 0, Dimension 2: ⟨(−3, 1, 0)ᵀ, (−1, 0, 1)ᵀ⟩.',
    [N('Rang und Dimension des Kerns:', [['Rang', 1], ['dim Kern', 2]], 'Dimensionsformel: dim Kern = 3 − Rang.'),
     C('Bild von φ:', '⟨(1, 2)ᵀ⟩', ['ℝ²', '⟨(1, 3, 1)ᵀ⟩', '⟨(2, 1)ᵀ⟩']),
     C('Kern von φ:', '⟨(−3, 1, 0)ᵀ, (−1, 0, 1)ᵀ⟩', ['⟨(3, 1, 0)ᵀ, (1, 0, 1)ᵀ⟩', '⟨(−3, 1, 0)ᵀ⟩', '⟨(1, 2)ᵀ⟩'])]);

  T('7.72', LA, 'Determinanten direkt (1)',
    'Berechne: a) ' + DET([[3, 1], [4, 3]]) + ' b) ' + DET([[1, 3, 2], [2, 1, 2], [2, 3, 2]]) + ' c) ' + DET([[3, 2, 1], [2, 5, 1], [1, 2, 1]]),
    'a) 9 − 4 = 5. b) Sarrus: 2 + 12 + 12 − 4 − 6 − 12 = 4. c) 15 + 2 + 4 − 5 − 6 − 4 = 6.',
    [N('Ergebnisse:', [['a)', 5], ['b)', 4], ['c)', 6]], 'Sarrus: drei Hauptdiagonalen plus, drei Nebendiagonalen minus.')]);
  T('7.73', LA, 'Determinanten direkt (2)',
    'Berechne: a) ' + DET([[2, 3], [4, 2]]) + ' b) ' + DET([[2, 2, 1], [4, 9, 1], [1, 0, 1]]),
    'a) 4 − 12 = −8. b) 18 + 2 + 0 − 9 − 0 − 8 = 3.',
    [N('Ergebnisse:', [['a)', -8], ['b)', 3]])]);
  T('7.74', LA, '4×4-Determinante mit π',
    'Berechne ' + DET([[1, 3, 2, 1], [1, 2, 5, 1], [1, 2, 2, 1], [2, 2, 'π', 1]]),
    'Zeile 2 − Zeile 3 = (0, 0, 3, 0). Die Determinante ändert sich dadurch nicht. Entwicklung nach dieser Zeile: 3 · (−1)<sup>2+3</sup> · ' + DET([[1, 3, 1], [1, 2, 1], [2, 2, 1]]) + ' = −3 · 1 = <b>−3</b>. π fällt heraus.',
    [C('Geschickte Umformung: Zeile 2 − Zeile 3 = ?', '(0, 0, 3, 0)', ['(0, 1, 3, 0)', '(0, 0, −3, 0)', '(0, 0, 3, 1)']),
     YN('Hängt die Determinante von π ab?', false, 'Nach der Umformung entwickelt man nach der Zeile (0, 0, 3, 0): Spalte 3 mit π fällt weg.'),
     N('Determinante:', [['det', -3]])]);
  T('7.75', LA, '4×4-Determinante',
    'Berechne ' + DET([[2, 2, 1, 2], [4, 2, 1, 3], [1, 0, 1, 0], [1, 2, 1, 1]]),
    'Spalte 3 − Spalte 1 macht Zeile 3 zu (1, 0, 0, 0). Entwicklung nach Zeile 3 liefert die 3×3-Determinante ' + DET([[2, -1, 2], [2, -3, 3], [2, 0, 1]]) + ' = 2. <b>det = 2</b>.',
    [C('Welche Umformung erzeugt in Zeile 3 viele Nullen?', 'Spalte 3 − Spalte 1', ['Zeile 3 − Zeile 1', 'Spalte 1 − Spalte 2', 'Zeile 4 − Zeile 3']),
     N('Determinante:', [['det', 2]])]);

  T('7.76', LA, 'Eigenwerte und Eigenvektoren (1)',
    'Bestimme Eigenwerte und Eigenvektoren von ' + e('A = ') + MAT([[1, 2], [3, 0]]) + '.',
    'det(A − λE) = (1 − λ)(−λ) − 6 = λ² − λ − 6 = (λ − 3)(λ + 2). λ₁ = 3: v⃗ = (1, 1)ᵀ. λ₂ = −2: 3x + 2y = 0, v⃗ = (2, −3)ᵀ.',
    [C('Charakteristisches Polynom:', 'λ² − λ − 6', ['λ² + λ − 6', 'λ² − λ + 6', 'λ² − 6']),
     N('Eigenwerte:', [['λ₁ (größer)', 3], ['λ₂ (kleiner)', -2]]),
     N('Eigenvektoren:', [['zu λ₁: (1, ?)', 1], ['zu λ₂: (2, ?)', -3]], '(A − λE)v⃗ = 0⃗ lösen.')]);
  T('7.77', LA, 'Eigenwerte und Eigenvektoren (2)',
    'Bestimme Eigenwerte und Eigenvektoren von ' + e('A = ') + MAT([[1, 3], [2, 2]]) + '.',
    'det(A − λE) = (1 − λ)(2 − λ) − 6 = λ² − 3λ − 4 = (λ − 4)(λ + 1). λ₁ = 4: v⃗ = (1, 1)ᵀ. λ₂ = −1: 2x + 3y = 0, v⃗ = (3, −2)ᵀ.',
    [C('Charakteristisches Polynom:', 'λ² − 3λ − 4', ['λ² + 3λ − 4', 'λ² − 3λ + 8', 'λ² − 4']),
     N('Eigenwerte:', [['λ₁ (größer)', 4], ['λ₂ (kleiner)', -1]]),
     N('Eigenvektoren:', [['zu λ₁: (1, ?)', 1], ['zu λ₂: (3, ?)', -2]])]);

  /* ===================== 7.5 Analysis einer Veränderlichen ===================== */
  var AN = 'analysis';
  T('7.78', AN, 'Grenzwert einer Folge (1)',
    'Berechne den Grenzwert von ' + e('b<sub>n</sub> = ' + F('1 − n + n²', 'n(n + 1)')) + ', falls er existiert.',
    'Durch n² kürzen: (1/n² − 1/n + 1)/(1 + 1/n) → 1.',
    [CT('Zähler und Nenner kürzt man durch …', 'n² (höchste Potenz)', ['n', 'n³', '1 − n']), N('Grenzwert:', [['lim', 1]])]);
  T('7.79', AN, 'Grenzwert einer Folge (2)',
    'Berechne den Grenzwert von ' + e('b<sub>n</sub> = ' + F('n² − 1', 'n + 3') + ' − ' + F('n² + 1', 'n − 1')) + ', falls er existiert.',
    'Hauptnenner (n + 3)(n − 1): Zähler (n² − 1)(n − 1) − (n² + 1)(n + 3) = −4n² − 2n − 2. Nenner n² + 2n − 3. Grenzwert <b>−4</b>.',
    [C('Zähler auf dem Hauptnenner:', '−4n² − 2n − 2', ['−2n − 2', '4n² + 2n + 2', '2n³ − 4n²']), N('Grenzwert:', [['lim', -4]])]);
  T('7.80', AN, 'Grenzwert mit Wurzel (1)',
    'Berechne ' + e('lim<sub>n→∞</sub> (' + sq('n² + n') + ' − n)') + '.',
    'Mit √(n² + n) + n erweitern: n/(√(n² + n) + n) = 1/(√(1 + 1/n) + 1) → <b>½</b>.',
    [C('Womit erweitert man?', sq('n² + n') + ' + n', [sq('n² + n') + ' − n', 'n²', sq('n')]), N('Grenzwert:', [['lim', 1 / 2]])]);
  T('7.81', AN, 'Grenzwert mit Wurzel (2)',
    'Berechne ' + e('lim<sub>n→∞</sub> (' + sq('n² + 1') + ' − ' + sq('n² + 4n') + ')') + '.',
    'Erweitern: (1 − 4n)/(√(n² + 1) + √(n² + 4n)). Durch n teilen: (1/n − 4)/(√(1 + 1/n²) + √(1 + 4/n)) → −4/2 = <b>−2</b>.',
    [C('Zähler nach dem Erweitern (3. binomische Formel):', '1 − 4n', ['4n − 1', '1 + 4n', '2n² + 4n + 1']), N('Grenzwert:', [['lim', -2]])]);

  T('7.82', AN, 'Stetigkeit untersuchen (1)',
    'Untersuche ' + e('f(x) = x² + 2') + ' für x < −1 und ' + e('f(x) = exp(x + 1) + 2') + ' für x ≥ −1 auf Stetigkeit.',
    'Beide Teile sind stetig. An x = −1: linker Grenzwert (−1)² + 2 = 3, f(−1) = e⁰ + 2 = 3. Also <b>stetig auf ganz ℝ</b>.',
    [N('An der Nahtstelle x = −1:', [['linker Grenzwert', 3], ['f(−1)', 3]]), YN('Ist f auf ganz ℝ stetig?', true)]);
  T('7.83', AN, 'Stetigkeit untersuchen (2)',
    'Untersuche ' + e('f(x) = x·sin(πx)') + ' für x < 1 und ' + e('f(x) = ' + sq('x − 1')) + ' für x ≥ 1 auf Stetigkeit.',
    'Linker Grenzwert: 1 · sin(π) = 0. f(1) = √0 = 0. Beide Teile stetig ⇒ <b>stetig auf ganz ℝ</b>.',
    [N('An der Nahtstelle x = 1:', [['linker Grenzwert', 0], ['f(1)', 0]], 'sin(π) = 0.'), YN('Ist f auf ganz ℝ stetig?', true)]);

  T('7.84', AN, 'Nullstellen, Pole, Asymptoten (1)',
    'Untersuche ' + e('g(x) = ' + F('x³ − x² − 2x', 'x² + 4x + 3')) + ' auf Nullstellen, stetige Ergänzbarkeit, Pole und Asymptoten.',
    'g(x) = x(x − 2)(x + 1) / ((x + 1)(x + 3)). Nullstellen 0 und 2. Bei x = −1 hebbar: g(−1) := (−1)(−3)/2 = 3/2. Pol bei x = −3. Polynomdivision x(x − 2)/(x + 3) = x − 5 + 15/(x + 3): Asymptote <b>y = x − 5</b>.',
    [C('Faktorisiert:', F('x(x − 2)(x + 1)', '(x + 1)(x + 3)'), [F('x(x + 2)(x − 1)', '(x + 1)(x + 3)'), F('x(x − 2)(x + 1)', '(x − 1)(x − 3)'), F('x(x − 1)(x + 2)', '(x + 1)(x + 3)')]),
     C('Nullstellen:', 'x = 0 und x = 2', ['x = −1, 0 und 2', 'x = 0, 2 und −3', 'x = −1 und x = −3'], 'x = −1 gehört nicht zum Definitionsbereich.'),
     N('Stetige Ergänzung und Pol:', [['g(−1) :=', 3 / 2], ['Pol bei x =', -3]]),
     C('Asymptote:', 'y = x − 5', ['y = x', 'y = x + 5', 'y = 1'])]);
  T('7.85', AN, 'Nullstellen, Pole, Asymptoten (2)',
    'Untersuche ' + e('g(x) = ' + F('2x² + 2x − 24', 'x² − x − 2')) + ' auf Nullstellen, stetige Ergänzbarkeit, Pole und Asymptoten.',
    'g(x) = 2(x + 4)(x − 3) / ((x − 2)(x + 1)). Nullstellen −4 und 3, keine hebbare Lücke, Pole bei 2 und −1. Gleicher Grad: Asymptote <b>y = 2</b>.',
    [C('Faktorisiert:', F('2(x + 4)(x − 3)', '(x − 2)(x + 1)'), [F('2(x − 4)(x + 3)', '(x − 2)(x + 1)'), F('2(x + 4)(x − 3)', '(x + 2)(x − 1)'), F('(x + 6)(x − 4)', '(x − 2)(x + 1)')]),
     N('Nullstellen:', [['kleinere', -4], ['größere', 3]]),
     N('Polstellen:', [['kleinere', -1], ['größere', 2]]),
     C('Asymptote:', 'y = 2', ['y = 1', 'y = 2x', 'keine'])]);

  T('7.86', AN, 'Asymptote |x| zeigen',
    'Zeige, dass u(x) = |x| eine Asymptote zu ' + e('v(x) = ' + sq('x² + 1')) + ' ist.',
    'v(x) − |x| = (x² + 1 − x²)/(√(x² + 1) + |x|) = 1/(√(x² + 1) + |x|) → 0 für x → ±∞.',
    [C('Erweitern liefert v(x) − |x| = ?', F('1', sq('x² + 1') + ' + |x|'), [F('1', sq('x² + 1') + ' − |x|'), '1', sq('x² + 1') + ' + |x|']),
     C('Für x → ±∞ geht das gegen …', '0', ['1', '∞', '½'])]);
  T('7.87', AN, 'Asymptote |x + 1| zeigen',
    'Zeige, dass u(x) = |x + 1| eine Asymptote zu ' + e('v(x) = ' + sq('x² + 2x + 2')) + ' ist.',
    'x² + 2x + 2 = (x + 1)² + 1. Wie in 7.86: v(x) − |x + 1| = 1/(√((x + 1)² + 1) + |x + 1|) → 0.',
    [C('Quadratische Ergänzung:', sq('(x + 1)² + 1'), [sq('(x + 1)² + 2'), sq('(x + 2)² − 2'), sq('(x + 1)²') + ' + 1']),
     C('v(x) − |x + 1| = ?', F('1', sq('(x + 1)² + 1') + ' + |x + 1|'), ['1', F('1', '|x + 1|'), F('2', sq('(x + 1)² + 1') + ' + |x + 1|')]),
     C('Grenzwert für x → ±∞:', '0', ['1', '∞', '−1'])]);

  T('7.88', AN, 'Ableitung: Produkt mit Sinus',
    'Bestimme die Ableitung von ' + e('f(x) = (x² + eˣ)·sin(7x + 3)') + '.',
    'Produktregel, beim Sinus Kettenregel (innere Ableitung 7):<br>f′(x) = (2x + eˣ)·sin(7x + 3) + 7(x² + eˣ)·cos(7x + 3).',
    [CT('Welche Regeln braucht man?', 'Produktregel, beim Sinus zusätzlich Kettenregel', ['Nur Kettenregel', 'Quotientenregel', 'Nur Summenregel']),
     C('f′(x) = ?', '(2x + eˣ)·sin(7x + 3) + 7(x² + eˣ)·cos(7x + 3)', ['(2x + eˣ)·sin(7x + 3) + (x² + eˣ)·cos(7x + 3)', '7(2x + eˣ)·cos(7x + 3)', '(2x + eˣ)·sin(7x + 3) − 7(x² + eˣ)·cos(7x + 3)'], 'Innere Ableitung von 7x + 3 ist 7.')]);
  T('7.89', AN, 'Ableitung: Produkt mit e-Funktion',
    'Bestimme die Ableitung von ' + e('f(x) = (x³ + sin x)·e<sup>3x+2</sup>') + '.',
    'f′(x) = (3x² + cos x)·e<sup>3x+2</sup> + 3(x³ + sin x)·e<sup>3x+2</sup> = (3x³ + 3x² + 3 sin x + cos x)·e<sup>3x+2</sup>.',
    [C('f′(x) = ?', '(3x³ + 3x² + 3 sin x + cos x)·e<sup>3x+2</sup>', ['(3x² + cos x)·e<sup>3x+2</sup>', '(x³ + 3x² + sin x + cos x)·e<sup>3x+2</sup>', '(3x³ + 3x² + 3 sin x − cos x)·e<sup>3x+2</sup>'])]);
  T('7.90', AN, 'Ableitung: Quotient mit 2ˣ',
    'Bestimme die Ableitung von ' + e('g(x) = ' + F('ln(x) + 2ˣ', 'cos²(x)')) + '.',
    '(2ˣ)′ = 2ˣ·ln 2, (cos² x)′ = −2 sin x cos x.<br>g′(x) = ((1/x + 2ˣ ln 2)·cos² x + 2 sin x cos x·(ln x + 2ˣ)) / cos⁴ x = (1/x + 2ˣ ln 2)/cos² x + 2 sin x (ln x + 2ˣ)/cos³ x.',
    [C('Ableitung von 2ˣ:', '2ˣ · ln 2', ['x · 2<sup>x−1</sup>', '2ˣ', F('2ˣ', 'ln 2')]),
     C('Ableitung von cos²(x):', '−2 sin x · cos x', ['2 sin x · cos x', '−sin² x', '2 cos x']),
     C('g′(x) = ?', F('1/x + 2ˣ ln 2', 'cos² x') + ' + ' + F('2 sin x (ln x + 2ˣ)', 'cos³ x'), [F('1/x + 2ˣ ln 2', 'cos² x') + ' − ' + F('2 sin x (ln x + 2ˣ)', 'cos³ x'), F('1/x + 2ˣ ln 2', '−2 sin x cos x'), F('1/x + x·2<sup>x−1</sup>', 'cos² x') + ' + ' + F('2 sin x (ln x + 2ˣ)', 'cos³ x')])]);
  T('7.91', AN, 'Ableitung: Quotient mit ln',
    'Bestimme die Ableitung von ' + e('g(x) = ' + F('x² + 4x', 'ln(x)')) + '.',
    'Quotientenregel: g′(x) = ((2x + 4)·ln x − (x² + 4x)·1/x) / (ln x)² = ((2x + 4) ln x − x − 4) / (ln x)².',
    [C('g′(x) = ?', F('(2x + 4) ln x − x − 4', '(ln x)²'), [F('(2x + 4) ln x + x + 4', '(ln x)²'), '(2x + 4) · x', F('(2x + 4) ln x − (x² + 4x)', '(ln x)²')], '„NAZ − ZAN durch N²“, dabei (ln x)′ = 1/x.')]);
  T('7.92', AN, 'Ableitung von xˣ·√(ln x)',
    'Bestimme die Ableitung von ' + e('h(x) = xˣ · ' + sq('ln x')) + '.',
    'xˣ = e<sup>x ln x</sup> ⇒ (xˣ)′ = xˣ(ln x + 1). (√(ln x))′ = 1/(2x√(ln x)).<br>h′(x) = xˣ(ln x + 1)·√(ln x) + xˣ/(2x√(ln x)).',
    [C('Ableitung von xˣ:', 'xˣ (ln x + 1)', ['x · x<sup>x−1</sup>', 'xˣ ln x', 'xˣ'], 'xˣ = e<sup>x ln x</sup>, dann Kettenregel.'),
     C('Ableitung von ' + sq('ln x') + ':', F('1', '2x' + sq('ln x')), [F('1', '2' + sq('ln x')), F('1', 'x' + sq('ln x')), F(sq('x'), '2 ln x')]),
     C('h′(x) = ?', 'xˣ(ln x + 1)' + sq('ln x') + ' + ' + F('xˣ', '2x' + sq('ln x')), ['xˣ(ln x + 1) · ' + F('1', '2x' + sq('ln x')), 'xˣ ln x · ' + sq('ln x') + ' + ' + F('xˣ', '2x' + sq('ln x')), 'xˣ(ln x + 1)' + sq('ln x') + ' + ' + F('xˣ', '2' + sq('ln x'))])]);
  T('7.93', AN, 'Ableitung von (ln x)^√x',
    'Bestimme die Ableitung von ' + e('h(x) = (ln x)<sup>√x</sup>') + '.',
    'h(x) = e<sup>√x · ln(ln x)</sup>. Exponent ableiten: ln(ln x)/(2√x) + √x · 1/(x ln x) = ln(ln x)/(2√x) + 1/(√x ln x).<br>h′(x) = (ln x)<sup>√x</sup> · (ln(ln x)/(2√x) + 1/(√x ln x)).',
    [C('Umschreiben:', 'e<sup>√x · ln(ln x)</sup>', ['e<sup>ln x · √x</sup>', '√x · e<sup>ln x</sup>', 'e<sup>√(ln x)</sup>']),
     C('h′(x) = ?', '(ln x)<sup>√x</sup> · (' + F('ln(ln x)', '2√x') + ' + ' + F('1', '√x · ln x') + ')', ['√x · (ln x)<sup>√x − 1</sup> · ' + F('1', 'x'), '(ln x)<sup>√x</sup> · (' + F('ln(ln x)', '2√x') + ' + ' + F('√x', 'ln x') + ')', '(ln x)<sup>√x</sup> · ' + F('ln(ln x)', '2√x')], 'Produktregel im Exponenten: (√x)′ · ln(ln x) + √x · (ln(ln x))′.')]);

  T('7.94', AN, 'Extremwerte (1)',
    'Bestimme die Extremwerte und deren Art von ' + e('f(x) = ' + F('x⁴', '4') + ' + x³ − 2x² − 4') + '.',
    'f′(x) = x³ + 3x² − 4x = x(x + 4)(x − 1). f″(x) = 3x² + 6x − 4: f″(−4) = 20 > 0, f″(0) = −4 < 0, f″(1) = 5 > 0.<br>Tiefpunkt (−4 | −36), Hochpunkt (0 | −4), Tiefpunkt (1 | −19/4).',
    [C('f′(x) faktorisiert:', 'x(x + 4)(x − 1)', ['x(x − 4)(x + 1)', '(x + 4)(x − 1)', 'x²(x + 3)']),
     N('Kritische Stellen (aufsteigend):', [['x₁', -4], ['x₂', 0], ['x₃', 1]]),
     CT('Art der Extrema (f″ = 3x² + 6x − 4):', 'x = −4 Min, x = 0 Max, x = 1 Min', ['x = −4 Max, x = 0 Min, x = 1 Max', 'alle drei Minima', 'x = −4 Min, x = 0 Sattel, x = 1 Min']),
     N('Funktionswerte:', [['f(−4)', -36], ['f(0)', -4], ['f(1)', -19 / 4]])]);
  T('7.95', AN, 'Extremwerte (2)',
    'Bestimme die Extremwerte und deren Art von ' + e('f(x) = x³ + ' + F(3, 2) + 'x² − 18x + 1') + '.',
    'f′(x) = 3x² + 3x − 18 = 3(x + 3)(x − 2). f″(x) = 6x + 3: f″(−3) = −15 < 0 Hochpunkt (−3 | 83/2), f″(2) = 15 > 0 Tiefpunkt (2 | −21).',
    [N('Nullstellen von f′ (aufsteigend):', [['x₁', -3], ['x₂', 2]]),
     CT('Art:', 'Hochpunkt bei −3, Tiefpunkt bei 2', ['Tiefpunkt bei −3, Hochpunkt bei 2', 'zwei Hochpunkte', 'zwei Sattelpunkte']),
     N('Funktionswerte:', [['f(−3)', 83 / 2], ['f(2)', -21]])]);

  T('7.97', AN, 'Kurvendiskussion mit e<sup>−x</sup>',
    'Diskutiere ' + e('f(x) = ½(x² − 3) · e<sup>−x</sup>') + '.',
    'Nullstellen ±√3. f(0) = −3/2. f′(x) = ½(2x − x² + 3)e<sup>−x</sup> = −½(x − 3)(x + 1)e<sup>−x</sup>.<br>Tiefpunkt (−1 | −e), Hochpunkt (3 | 3e<sup>−3</sup>). Für x → ∞ geht f → 0 (Asymptote y = 0), für x → −∞ gegen ∞.',
    [C('Nullstellen:', 'x = ±√3', ['x = ±3', 'x = √3', 'x = 0']),
     N('y-Achsenabschnitt:', [['f(0)', -3 / 2]]),
     C('f′(x) = ?', '−½(x − 3)(x + 1)e<sup>−x</sup>', ['½(x − 3)(x + 1)e<sup>−x</sup>', 'x · e<sup>−x</sup>', '−½(x + 3)(x − 1)e<sup>−x</sup>'], 'Produktregel: (x)e<sup>−x</sup> − ½(x² − 3)e<sup>−x</sup>.'),
     CT('Extrema:', 'Tiefpunkt (−1 | −e), Hochpunkt (3 | 3e<sup>−3</sup>)', ['Hochpunkt (−1 | −e), Tiefpunkt (3 | 3e<sup>−3</sup>)', 'Tiefpunkt (1 | −e<sup>−1</sup>), Hochpunkt (−3 | 3e³)', 'keine Extrema']),
     C('Verhalten für x → ∞:', 'f(x) → 0', ['f(x) → ∞', 'f(x) → −∞', 'f(x) → ½'])]);

  T('7.98', AN, 'Maximaler Erlös',
    'Für den täglichen Absatz gilt ' + e('x = 15 − ' + F(3, 4) + 'p + ' + F(1, 'p')) + ' für ' + F(1, 10) + ' ≤ p ≤ 20. Bei welchem Preis p ist der Erlös maximal?',
    'E(p) = p · x = 15p − ¾p² + 1. E′(p) = 15 − 3/2·p = 0 ⇒ p = 10 (im Bereich), E″ = −3/2 < 0. Maximaler Erlös E(10) = 76.',
    [C('Erlösfunktion E(p) = p · x:', '15p − ' + F(3, 4) + 'p² + 1', ['15 − ' + F(3, 4) + 'p + ' + F(1, 'p'), '15p − ' + F(3, 4) + 'p² + ' + F(1, 'p'), '15p − ' + F(3, 2) + 'p']),
     N('E′(p) = 0:', [['p', 10]]), N('Maximaler Erlös:', [['E(10)', 76]])]);
  T('7.99', AN, 'Maximaler Gewinn',
    'Kosten ' + e('K(x) = x · (2 − e<sup>−x/100</sup>)') + ', Verkaufspreis 2 € pro Einheit. Bei welcher Menge x ist der Gewinn maximal, und wie hoch ist er?',
    'G(x) = 2x − K(x) = x · e<sup>−x/100</sup>. G′(x) = e<sup>−x/100</sup>(1 − x/100) = 0 ⇒ x = 100. G(100) = 100/e €.',
    [C('Gewinnfunktion:', 'G(x) = x · e<sup>−x/100</sup>', ['G(x) = 2x · e<sup>−x/100</sup>', 'G(x) = 2 − e<sup>−x/100</sup>', 'G(x) = x(4 − e<sup>−x/100</sup>)']),
     N('G′(x) = 0:', [['x', 100]]),
     C('Maximaler Gewinn:', F(100, 'e') + ' €', ['100 €', '100e €', F(1, 'e') + ' €'])]);

  T('7.100', AN, 'Newton-Verfahren für x³ − 2',
    'Führe zwei Schritte des Newton-Verfahrens zu ' + e('g(x) = x³ − 2') + ' ab x₀ = 1 durch.',
    'x<sub>n+1</sub> = x<sub>n</sub> − g(x<sub>n</sub>)/g′(x<sub>n</sub>). x₁ = 1 − (−1)/3 = 4/3. x₂ = 4/3 − (64/27 − 2)/(16/3) = 4/3 − 10/144 = 91/72 (Näherung für ∛2).',
    [C('Newton-Schritt:', 'x<sub>n+1</sub> = x<sub>n</sub> − ' + F('g(x<sub>n</sub>)', 'g′(x<sub>n</sub>)'), ['x<sub>n+1</sub> = x<sub>n</sub> − ' + F('g′(x<sub>n</sub>)', 'g(x<sub>n</sub>)'), 'x<sub>n+1</sub> = x<sub>n</sub> + ' + F('g(x<sub>n</sub>)', 'g′(x<sub>n</sub>)'), 'x<sub>n+1</sub> = g(x<sub>n</sub>)']),
     N('Zwei Schritte (als Bruch a/b):', [['x₁', 4 / 3], ['x₂', 91 / 72]], 'g(4/3) = 64/27 − 54/27 = 10/27, g′(4/3) = 3 · 16/9 = 16/3.')]);
  T('7.101', AN, 'Newton-Verfahren für 5 − x²',
    'Führe zwei Schritte des Newton-Verfahrens zu ' + e('g(x) = 5 − x²') + ' ab x₀ = 2 durch.',
    'g′(x) = −2x. x₁ = 2 − 1/(−4) = 9/4. x₂ = 9/4 − (5 − 81/16)/(−9/2) = 9/4 − 1/72 = 161/72 (Näherung für √5).',
    [N('Zwei Schritte (als Bruch a/b):', [['x₁', 9 / 4], ['x₂', 161 / 72]], 'g(9/4) = 80/16 − 81/16 = −1/16, g′(9/4) = −9/2.')]);

  T('7.102', AN, 'Grenzwert mit L’Hospital (1)',
    'Berechne ' + e('lim<sub>x→∞</sub> ' + F('ln(ln x)', 'ln x')) + '.',
    'Typ ∞/∞, L’Hospital: (1/(x ln x)) / (1/x) = 1/ln x → <b>0</b>.',
    [C('Ableitung von ln(ln x):', F('1', 'x ln x'), [F('1', 'ln x'), F('1', 'x'), 'ln x']), N('Grenzwert:', [['lim', 0]])]);
  T('7.103', AN, 'Grenzwert mit L’Hospital (2)',
    'Berechne ' + e('lim<sub>x→0</sub> (' + F(1, 'eˣ − 1') + ' − ' + F(1, 'x') + ')') + '.',
    'Ein Bruch: (x − eˣ + 1)/(x(eˣ − 1)), Typ 0/0. L’Hospital: (1 − eˣ)/(eˣ − 1 + x eˣ), wieder 0/0. Nochmal: −eˣ/(2eˣ + x eˣ) → <b>−½</b>.',
    [C('Auf einen Bruch gebracht:', F('x − eˣ + 1', 'x(eˣ − 1)'), [F('eˣ − 1 − x', 'x(eˣ − 1)'), F('1', 'x(eˣ − 1)'), F('x − eˣ', 'x eˣ')]),
     N('Wie oft muss man L’Hospital anwenden?', [['Anzahl', 2]]), N('Grenzwert:', [['lim', -1 / 2]])]);

  T('7.104', AN, 'Stammfunktion mit cosh',
    'Bestimme ' + e(int() + '(6x² + 2e<sup>−x</sup> + e<sup>−x</sup> cosh x) dx') + '.',
    'e<sup>−x</sup> cosh x = ½(1 + e<sup>−2x</sup>). Stammfunktion: 2x³ − 2e<sup>−x</sup> + x/2 − ¼e<sup>−2x</sup> + C.',
    [C('e<sup>−x</sup> · cosh x = ?', '½(1 + e<sup>−2x</sup>)', ['½(eˣ + e<sup>−x</sup>)', 'e<sup>−2x</sup>', '½(1 − e<sup>−2x</sup>)'], 'cosh x = (eˣ + e<sup>−x</sup>)/2.'),
     C('Stammfunktion:', '2x³ − 2e<sup>−x</sup> + ' + F('x', 2) + ' − ' + F(1, 4) + 'e<sup>−2x</sup> + C', ['2x³ + 2e<sup>−x</sup> + ' + F('x', 2) + ' + ' + F(1, 4) + 'e<sup>−2x</sup> + C', '2x³ − 2e<sup>−x</sup> + ' + F('x', 2) + ' − ' + F(1, 2) + 'e<sup>−2x</sup> + C', '12x − 2e<sup>−x</sup> + sinh x + C'])]);
  T('7.105', AN, 'Stammfunktion mit arctan',
    'Bestimme ' + e(int() + '(' + F(2, 'x') + ' + ' + F(3, 'x³') + ' + ' + F(1, '1 + x²') + ') dx') + '.',
    '∫2/x = 2 ln|x|, ∫3x<sup>−3</sup> = −3/(2x²), ∫1/(1 + x²) = arctan x. Zusammen 2 ln|x| − 3/(2x²) + arctan x + C.',
    [C('Stammfunktion:', '2 ln|x| − ' + F(3, '2x²') + ' + arctan x + C', ['2 ln|x| + ' + F(3, '2x²') + ' + arctan x + C', '2 ln|x| − ' + F(3, 'x²') + ' + arctan x + C', '2 ln|x| − ' + F(3, '2x²') + ' + ln(1 + x²) + C'])]);
  T('7.106', AN, 'Bestimmtes Integral (logarithmisch)',
    'Berechne ' + e(int('0', 'π/4') + F('2 cos(2x)', '2 + sin(2x)') + ' dx') + '.',
    'Zähler = Ableitung des Nenners: Stammfunktion ln(2 + sin 2x). [ln(2 + sin 2x)] von 0 bis π/4 = ln 3 − ln 2 = <b>ln(3/2)</b>.',
    [C('Stammfunktion:', 'ln(2 + sin 2x)', ['2 ln(2 + sin 2x)', '½ ln(2 + sin 2x)', 'sin(2x) · ln(2)']),
     C('Wert:', 'ln(3/2)', ['ln 3', 'ln 2', '½'])]);
  T('7.107', AN, 'Bestimmtes Integral (Substitution)',
    'Berechne ' + e(int('1', '4') + F('x + 1', 'x² + 2x') + ' dx') + '.',
    '(x² + 2x)′ = 2(x + 1). Stammfunktion ½ ln(x² + 2x). Wert ½(ln 24 − ln 3) = ½ ln 8 = <b>(3/2) ln 2</b>.',
    [C('Stammfunktion:', '½ ln(x² + 2x)', ['ln(x² + 2x)', '2 ln(x² + 2x)', 'ln(x + 1)']),
     C('Wert:', F(3, 2) + ' ln 2', ['ln 8', '½ ln 24', '3 ln 2'])]);
  T('7.108', AN, 'Bestimmtes Integral mit √(ln x)',
    'Berechne ' + e(int('1', 'e') + F(sq('ln x'), 'x') + ' dx') + '.',
    'u = ln x, du = dx/x, Grenzen 0 bis 1: ∫₀¹ √u du = [⅔u<sup>3/2</sup>]₀¹ = <b>2/3</b>.',
    [C('Substitution:', 'u = ln x, du = ' + F('dx', 'x'), ['u = √x, du = ' + F('dx', '2√x'), 'u = x, du = dx', 'u = ln x, du = x dx']),
     N('Wert:', [['Integral', 2 / 3]])]);
  T('7.109', AN, 'Bestimmtes Integral x·sin(x²)',
    'Berechne ' + e(int('0', '√π') + 'x sin(x²) dx') + '.',
    'u = x², du = 2x dx: ½∫₀<sup>π</sup> sin u du = ½[−cos u]₀<sup>π</sup> = ½(1 + 1) = <b>1</b>.',
    [C('Stammfunktion:', '−½ cos(x²)', ['−cos(x²)', '½ sin(x²)', '−2x cos(x²)']), N('Wert:', [['Integral', 1]])]);

  function PI(nr, short, f, uPick, ok, wrong, sol) {
    T(nr, AN, short, 'Bestimme die Stammfunktion ' + e(int() + f + ' dx') + '.', sol,
      [CT('Partielle Integration: Welcher Faktor wird abgeleitet?', uPick[0], uPick.slice(1)), C('Stammfunktion:', ok, wrong)]);
  }
  PI('7.110', 'Partielle Integration x²eˣ', 'x² eˣ', ['x² (zweimal partiell)', 'eˣ', 'x² eˣ als Ganzes'],
    '(x² − 2x + 2)eˣ + C', ['(x² + 2x + 2)eˣ + C', '(x² − 2x)eˣ + C', '⅓x³eˣ + C'],
    '∫x²eˣ = x²eˣ − ∫2xeˣ = x²eˣ − 2(xeˣ − eˣ) = (x² − 2x + 2)eˣ + C.');
  PI('7.111', 'Partielle Integration x·cos(2x)', 'x cos(2x)', ['x', 'cos(2x)', 'x cos(2x) als Ganzes'],
    F('x', 2) + ' sin(2x) + ' + F(1, 4) + ' cos(2x) + C', [F('x', 2) + ' sin(2x) − ' + F(1, 4) + ' cos(2x) + C', 'x sin(2x) + cos(2x) + C', '2x sin(2x) + 4 cos(2x) + C'],
    '∫x cos 2x = x · ½ sin 2x − ∫½ sin 2x = ½x sin 2x + ¼ cos 2x + C.');
  PI('7.112', 'Partielle Integration x³·ln x', 'x³ ln x', ['ln x', 'x³', 'x³ ln x als Ganzes'],
    F('x⁴', 4) + ' ln x − ' + F('x⁴', 16) + ' + C', [F('x⁴', 4) + ' ln x − ' + F('x⁴', 4) + ' + C', F('x⁴', 4) + ' ln x + ' + F('x⁴', 16) + ' + C', '3x² ln x + x² + C'],
    'u = ln x, v′ = x³: ¼x⁴ ln x − ∫¼x⁴ · 1/x = ¼x⁴ ln x − x⁴/16 + C.');
  PI('7.113', 'Partielle Integration x²·ln(2x)', 'x² ln(2x)', ['ln(2x)', 'x²', 'x² ln(2x) als Ganzes'],
    F('x³', 3) + ' ln(2x) − ' + F('x³', 9) + ' + C', [F('x³', 3) + ' ln(2x) − ' + F('2x³', 9) + ' + C', F('x³', 3) + ' ln(2x) − ' + F('x³', 3) + ' + C', F('x³', 3) + ' ln x − ' + F('x³', 9) + ' + C'],
    '(ln 2x)′ = 1/x. ⅓x³ ln(2x) − ∫⅓x² = ⅓x³ ln(2x) − x³/9 + C.');

  /* ===================== 7.6 Boolesche Algebra und Schaltungen ===================== */
  var B = 'bool';
  T('7.114', B, 'Teileralgebra D₇₀',
    'Bestimme in der Booleschen Teileralgebra D₇₀ die Werte ' + e('2 ⊕ 14, ¬14, 35 ⊙ 10') + '.',
    'In D<sub>n</sub>: a ⊕ b = kgV(a, b), a ⊙ b = ggT(a, b), ¬a = n/a.<br>2 ⊕ 14 = 14, ¬14 = 70/14 = 5, 35 ⊙ 10 = 5.',
    [CT('In der Teileralgebra D<sub>n</sub> ist …', '⊕ = kgV, ⊙ = ggT, ¬a = n/a', ['⊕ = ggT, ⊙ = kgV, ¬a = n/a', '⊕ = Summe, ⊙ = Produkt, ¬a = n − a', '⊕ = kgV, ⊙ = ggT, ¬a = n − a']),
     N('Werte:', [['2 ⊕ 14', 14], ['¬14', 5], ['35 ⊙ 10', 5]])]);
  T('7.115', B, 'Teileralgebra D₄₂',
    'Bestimme in der Booleschen Teileralgebra D₄₂ die Werte ' + e('6 ⊕ 21, ¬14, 6 ⊙ 42') + '.',
    '6 ⊕ 21 = kgV(6, 21) = 42, ¬14 = 42/14 = 3, 6 ⊙ 42 = ggT(6, 42) = 6.',
    [N('Werte:', [['6 ⊕ 21', 42], ['¬14', 3], ['6 ⊙ 42', 6]], '⊕ = kgV, ⊙ = ggT, ¬a = 42/a.')]);
  T('7.116', B, 'Hassediagramm von D₇₀',
    'Mit a ≼ b ⇔ a ⊙ b = a ergibt sich eine Teilordnung. Erstelle das Hassediagramm aller Elemente von D₇₀.',
    'ggT(a, b) = a ⇔ a | b. D₇₀ = {1, 2, 5, 7, 10, 14, 35, 70}, Würfel: 1 unten; 2, 5, 7; 10, 14, 35; 70 oben. 12 Kanten. Über 2 liegen 10 und 14.',
    [CT('a ⊙ b = a bedeutet in D₇₀:', 'a teilt b', ['b teilt a', 'a < b', 'a und b sind teilerfremd']),
     N('Elemente und Kanten im Hassediagramm:', [['Elemente', 8], ['Kanten', 12]], 'Ein Würfel hat 8 Ecken und 12 Kanten.'),
     C('Welche Elemente liegen direkt über 2?', '10 und 14', ['10 und 35', '14 und 70', '5 und 7'])]);
  T('7.117', B, 'Hassediagramm von P({r, g, b})',
    'Mit a ≼ b ⇔ a ⊙ b = a ergibt sich eine Teilordnung. Erstelle das Hassediagramm der Mengenalgebra P({r, g, b}).',
    'a ∩ b = a ⇔ a ⊆ b. 8 Teilmengen, Würfel wie bei D₇₀: ∅ unten, dann {r}, {g}, {b}, dann die Zweiermengen, oben {r, g, b}.',
    [CT('a ⊙ b = a bedeutet hier:', 'a ⊆ b', ['b ⊆ a', 'a ∩ b = ∅', 'a ∪ b = a']),
     N('Anzahl der Elemente:', [['|P({r, g, b})|', 8]]),
     C('Direkt über {r} liegen:', '{r, g} und {r, b}', ['{g} und {b}', 'nur {r, g, b}', '{r, g}, {r, b} und {r, g, b}'])]);
  T('7.118', B, 'Eindeutigkeit des neutralen Elements',
    'Zeige: In einer Booleschen Algebra gibt es nur ein Element e mit x ⊕ e = x für alle x.',
    'Seien e und e′ beide neutral. Dann e = e ⊕ e′ (e′ neutral) = e′ ⊕ e (kommutativ) = e′ (e neutral).',
    [CT('Seien e und e′ beide neutral. Was zeigt e = e′?', 'e = e ⊕ e′ = e′ ⊕ e = e′', ['e ⊕ e′ = 1, also e = e′', 'e = ¬e′', 'e ⊙ e′ = 0, also e = e′']),
     CT('Welches Gesetz braucht man dabei?', 'Kommutativität von ⊕', ['Distributivität', 'De Morgan', 'Absorption'])]);
  T('7.119', B, 'Idempotenz x ⊙ x = x',
    'Zeige: In einer Booleschen Algebra gilt x ⊙ x = x für jedes x.',
    'x = x ⊙ 1 = x ⊙ (x ⊕ ¬x) = (x ⊙ x) ⊕ (x ⊙ ¬x) = (x ⊙ x) ⊕ 0 = x ⊙ x.',
    [C('Erster Schritt: x = x ⊙ 1. Womit ersetzt man 1?', 'x ⊕ ¬x', ['x ⊙ ¬x', 'x ⊕ x', '¬0 ⊙ x']),
     C('Distributiv: x ⊙ (x ⊕ ¬x) = ?', '(x ⊙ x) ⊕ (x ⊙ ¬x)', ['(x ⊕ x) ⊙ (x ⊕ ¬x)', 'x ⊕ (x ⊙ ¬x)', '(x ⊙ x) ⊙ (x ⊙ ¬x)']),
     C('x ⊙ ¬x = ?', '0', ['1', 'x', '¬x'])]);

  function circTask(nr, kind, draw, expr, wrongExpr, nOnes, minimal, wrongMin, sol) {
    T(nr, B, kind === 's' ? 'Schalterschaltung auswerten' : 'Gatterschaltung minimieren',
      (kind === 's' ? 'Formuliere den booleschen Ausdruck zur Schaltung, bestimme DNF und KNF und vereinfache mit einem KV-Diagramm.' : 'Formuliere die Gatterschaltung als booleschen Ausdruck und ermittle mit einem KV-Diagramm eine Minimalform.') + '<div class="sk-circwrap">' + draw + '</div>',
      sol,
      [C('Boolescher Ausdruck der Schaltung:', expr, wrongExpr),
       N('Normalformen: Wie viele Minterme hat die DNF, wie viele Maxterme die KNF?', [['Minterme', nOnes], ['Maxterme', 8 - nOnes]], 'Wahrheitstafel aufstellen: Einsen = Minterme, Nullen = Maxterme.'),
       C('Minimalform aus dem KV-Diagramm:', minimal, wrongMin)]);
  }
  circTask('7.120', 's', swNet(['p', ['s', 'x₁', ['p', 'x₃', '¬x₂']], ['s', '¬x₂', '¬x₃', '¬x₁']]),
    '(' + X1 + ' ∧ (' + X3 + ' ∨ ' + N2 + ')) ∨ (' + N2 + ' ∧ ' + N3 + ' ∧ ' + N1 + ')',
    ['(' + X1 + ' ∨ (' + X3 + ' ∧ ' + N2 + ')) ∧ (' + N2 + ' ∨ ' + N3 + ' ∨ ' + N1 + ')', '(' + X1 + ' ∧ ' + X3 + ' ∧ ' + N2 + ') ∨ (' + N2 + ' ∧ ' + N3 + ' ∧ ' + N1 + ')', '(' + X1 + ' ∧ (' + X3 + ' ∨ ' + X2 + ')) ∨ (' + N2 + ' ∧ ' + N3 + ' ∧ ' + N1 + ')'],
    4, '(' + X1 + ' ∧ ' + X3 + ') ∨ (' + N2 + ' ∧ ' + N3 + ')', ['(' + X1 + ' ∧ ' + N2 + ') ∨ (' + N1 + ' ∧ ' + N3 + ')', X1 + ' ∨ ' + N2, '(' + X1 + ' ∧ ' + X3 + ') ∨ (' + N1 + ' ∧ ' + N2 + ' ∧ ' + N3 + ')'],
    'Reihe = ∧, parallel = ∨: f = (x₁ ∧ (x₃ ∨ ¬x₂)) ∨ (¬x₁ ∧ ¬x₂ ∧ ¬x₃).<br>Einsen bei (x₁x₂x₃) = 000, 100, 101, 111: DNF mit 4 Mintermen, KNF mit 4 Maxtermen.<br>KV: Block 000/100 gibt ¬x₂ ∧ ¬x₃, Block 101/111 gibt x₁ ∧ x₃. Minimal: (x₁ ∧ x₃) ∨ (¬x₂ ∧ ¬x₃).');
  circTask('7.121', 's', swNet(['p', ['p', ['s', 'x₃', '¬x₁'], ['s', 'x₁', '¬x₂']], ['s', 'x₂', ['p', 'x₃', 'x₁']]]),
    '(' + X3 + ' ∧ ' + N1 + ') ∨ (' + X1 + ' ∧ ' + N2 + ') ∨ (' + X2 + ' ∧ (' + X3 + ' ∨ ' + X1 + '))',
    ['(' + X3 + ' ∨ ' + N1 + ') ∧ (' + X1 + ' ∨ ' + N2 + ') ∧ (' + X2 + ' ∨ (' + X3 + ' ∧ ' + X1 + '))', '(' + X3 + ' ∧ ' + N1 + ') ∨ (' + X1 + ' ∧ ' + N2 + ') ∨ (' + X2 + ' ∧ ' + X3 + ' ∧ ' + X1 + ')', '(' + X3 + ' ∧ ' + X1 + ') ∨ (' + X1 + ' ∧ ' + N2 + ') ∨ (' + X2 + ' ∧ (' + X3 + ' ∨ ' + X1 + '))'],
    6, X1 + ' ∨ ' + X3, [X1 + ' ∨ ' + X2, '(' + X1 + ' ∧ ' + N2 + ') ∨ ' + X3, X1 + ' ∧ ' + X3],
    'f = (x₃ ∧ ¬x₁) ∨ (x₁ ∧ ¬x₂) ∨ (x₂ ∧ (x₃ ∨ x₁)).<br>Nullen nur bei 000 und 010: 6 Minterme, 2 Maxterme. Die Maxterme (x₁ ∨ x₂ ∨ x₃) ∧ (x₁ ∨ ¬x₂ ∨ x₃) fassen sich zu x₁ ∨ x₃ zusammen. Minimal: x₁ ∨ x₃.');
  circTask('7.122', 'g', gateNet(['&', ['≥1', 'x₁', ['&', ['1', 'x₂'], 'x₃']], ['≥1', 'x₂', 'x₃']]),
    '(' + X1 + ' ∨ (' + N2 + ' ∧ ' + X3 + ')) ∧ (' + X2 + ' ∨ ' + X3 + ')',
    ['(' + X1 + ' ∧ (' + N2 + ' ∨ ' + X3 + ')) ∨ (' + X2 + ' ∧ ' + X3 + ')', '(' + X1 + ' ∨ ' + N2 + ' ∨ ' + X3 + ') ∧ (' + X2 + ' ∨ ' + X3 + ')', '(' + X1 + ' ∨ (' + X2 + ' ∧ ' + X3 + ')) ∧ (' + X2 + ' ∨ ' + X3 + ')'],
    4, '(' + X1 + ' ∧ ' + X2 + ') ∨ (' + N2 + ' ∧ ' + X3 + ')', ['(' + X1 + ' ∧ ' + X3 + ') ∨ (' + N2 + ' ∧ ' + X3 + ')', X1 + ' ∨ ' + X3, '(' + X1 + ' ∧ ' + X2 + ') ∨ ' + X3],
    'f = (x₁ ∨ (¬x₂ ∧ x₃)) ∧ (x₂ ∨ x₃). Einsen bei 001, 101, 110, 111: 4 Minterme, 4 Maxterme.<br>KV: 110/111 gibt x₁ ∧ x₂, 001/101 gibt ¬x₂ ∧ x₃. Minimal: (x₁ ∧ x₂) ∨ (¬x₂ ∧ x₃).');
  circTask('7.123', 'g', gateNet(['&', 'x₁', ['≥1', ['&', ['1', 'x₁'], ['1', 'x₃']], ['&', 'x₂', 'x₃']]]),
    X1 + ' ∧ ((' + N1 + ' ∧ ' + N3 + ') ∨ (' + X2 + ' ∧ ' + X3 + '))',
    [X1 + ' ∨ ((' + N1 + ' ∧ ' + N3 + ') ∨ (' + X2 + ' ∧ ' + X3 + '))', X1 + ' ∧ ((' + N1 + ' ∨ ' + N3 + ') ∧ (' + X2 + ' ∨ ' + X3 + '))', X1 + ' ∧ (' + N1 + ' ∧ ' + N3 + ') ∧ (' + X2 + ' ∧ ' + X3 + ')'],
    1, X1 + ' ∧ ' + X2 + ' ∧ ' + X3, [X1 + ' ∧ ' + N3, X2 + ' ∧ ' + X3, X1 + ' ∧ (' + X2 + ' ∨ ' + X3 + ')'],
    'f = x₁ ∧ ((¬x₁ ∧ ¬x₃) ∨ (x₂ ∧ x₃)). Mit x₁ = 1 fällt ¬x₁ ∧ ¬x₃ weg: nur 111 ist eine Eins. 1 Minterm, 7 Maxterme. Minimal: x₁ ∧ x₂ ∧ x₃.');
})();
