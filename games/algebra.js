/* Kapitel 3 – Gruppen, Ringe und Körper, Kryptographie
   Modulo-Uhr, Verknüpfungstafel, Euklid-Leiter, Krypto-Funk (Diffie-Hellman, RSA). */
(function () {
  'use strict';
  var MA = window.MA, U = MA.U, W = MA.W, M = MA.M, $ = U.$, $$ = U.$$;

  /* =============== Modulo-Uhr =============== */
  function clock(host, x, n, want, note, next) {
    var c = U.el('div', 'clock'); c.style.setProperty('--n', n);
    var hand = U.el('i', 'hand'); c.appendChild(hand); c.appendChild(U.el('i', 'hub'));
    x.budget(2);
    x.onReveal(function () { c.dataset.done = 1; U.$$('.cnum', c).forEach(function (b) { if (Number(b.textContent) === want) b.classList.add('reveal'); }); hand.style.transform = 'rotate(' + (360 * want / n) + 'deg)'; });
    for (var k = 0; k < n; k++) (function (k) {
      var b = U.el('button', 'cnum', String(k)); b.type = 'button';
      var ang = (k / n) * 2 * Math.PI;
      b.style.left = (50 + 40 * Math.sin(ang)) + '%'; b.style.top = (50 - 40 * Math.cos(ang)) + '%';
      b.setAttribute('aria-label', String(k));
      b.addEventListener('click', function () {
        if (x.isDone() || c.dataset.done) return;
        hand.style.transform = 'rotate(' + (360 * k / n) + 'deg)';
        if (k === want) { c.dataset.done = 1; b.classList.add('good'); x.sfx.ok(); x.timeout(next, x.reduce() ? 200 : 650); }
        else { b.classList.add('bad'); x.shake(c); x.timeout(function () { b.classList.remove('bad'); }, 700); x.miss(note); }
      });
      c.appendChild(b);
    })(k);
    host.appendChild(c);
    x.on(window, 'keydown', function (e) {
      if (!document.body.contains(c) || c.dataset.done) return;
      if (!/^\d$/.test(e.key)) return;
      var buf = (c._buf || '') + e.key;
      if (Number(buf) >= n) buf = e.key;
      c._buf = buf;
      clearTimeout(c._t);
      var fire = function () { var v = Number(c._buf); c._buf = ''; if (v < n) $$('.cnum', c)[v].click(); };
      /* sofort, wenn keine zweite Ziffer mehr passen kann, sonst kurz warten */
      if (Number(buf) * 10 >= n || buf.length === 2) fire(); else c._t = setTimeout(fire, 650);
    });
  }
  function inverseMod(a, n) { for (var v = 1; v < n; v++) if ((a * v) % n === 1) return v; return -1; }

  MA.register({
    id: 'modulo', ch: 'algebra', name: 'Modulo-Uhr', short: 'Rechnen in ℤₙ', par: 45,
    how: 'Rechne in ℤₙ und tippe das Ergebnis auf der Uhr an (oder tippe die Zahl).',
    tip: '<b>Rechnen in ℤ<sub>n</sub>:</b><br>Ergebnis immer als Rest 0 … n−1.<br>(a + b) mod n, (a · b) mod n<br>Additiv Inverses: −a ≡ n − a<br>Ordnung von a in (ℤ<sub>n</sub>, +): n / ggT(a, n)<br>Multiplikativ Inverses a<sup>−1</sup> gibt es genau dann, wenn ggT(a, n) = 1.',
    make: function (board, level, x) {
      var steps = [];
      var kinds = level === 1 ? ['add', 'mul', 'neg'] : level === 2 ? ['mul', 'neg', 'ord'] : U.shuffle(['inv', 'pow', 'ord']).slice(0, 2).concat(['inv']);
      kinds.forEach(function (k) {
        steps.push(function (host, next) {
          var n = level === 1 ? U.range(5, 12) : U.range(7, 16), a, b, want, q, note;
          if (k === 'add') { a = U.range(n, 3 * n); b = U.range(2, 2 * n); want = (a + b) % n; q = a + ' + ' + b; note = '(a + b) mod n: addieren und den Rest bei Division durch n nehmen.'; }
          else if (k === 'mul') { a = U.range(2, n - 1); b = U.range(2, n + 5); want = (a * b) % n; q = a + ' · ' + b; note = '(a · b) mod n: multiplizieren, dann Rest bei Division durch n.'; }
          else if (k === 'neg') { a = U.range(1, n - 1); want = (n - a) % n; q = '−' + a; note = 'Additiv inverses Element: −a ≡ n − a, denn a + (n − a) = n ≡ 0.'; }
          else if (k === 'pow') { n = U.pick([7, 11, 13]); a = U.range(2, n - 2); b = U.range(3, 6); want = U.powmod(a, b, n); q = a + '<sup>' + b + '</sup>'; note = 'Potenzen mod n: nach jedem Multiplizieren reduzieren, z. B. 3⁴ = 9 · 9 ≡ 81 mod n.'; }
          else if (k === 'inv') { do { n = U.range(7, 16); a = U.range(2, n - 1); } while (U.gcd(a, n) !== 1); want = inverseMod(a, n); q = a + '<sup>−1</sup>'; note = 'a⁻¹ in ℤₙ: die Zahl v mit a · v ≡ 1 (mod n). Systematisch mit dem erweiterten euklidischen Algorithmus.'; }
          if (k === 'ord') {
            n = U.pick([8, 9, 10, 12, 14, 15, 16]); do { a = U.range(2, n - 1); } while (U.gcd(a, n) === 1 && Math.random() < 0.6);
            W.q(host, 'Welche Ordnung hat <b>' + a + '</b> in der Gruppe <b>(ℤ<sub>' + n + '</sub>, +)</b>?');
            W.num(host, x, 'ord(' + a + ') =', n / U.gcd(a, n), { note: 'Ordnung = kleinstes k ≥ 1 mit k · a ≡ 0 (mod n), also k = n / ggT(a, n).', onOk: next, frac: false });
            return;
          }
          W.q(host, 'Berechne in <b>ℤ<sub>' + n + '</sub></b>: <b class="expr big">' + q + '</b>');
          clock(host, x, n, want, note, next);
        });
      });
      W.steps(board, x, steps);
    }
  });

  /* =============== Verknüpfungstafel =============== */
  function groupTable(kind) {
    var n, op;
    if (kind === 'Z') { n = U.pick([3, 4, 5]); op = function (a, b) { return (a + b) % n; }; }
    else if (kind === 'Z6') { n = 6; op = function (a, b) { return (a + b) % 6; }; }
    else if (kind === 'V') { n = 4; op = function (a, b) { return a ^ b; }; }
    else { /* S3 */
      var P = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]];
      var key = function (p) { return p.join(''); };
      n = 6; op = function (a, b) { var pa = P[a], pb = P[b], r = pb.map(function (v) { return pa[v]; }); for (var i = 0; i < 6; i++) if (key(P[i]) === key(r)) return i; return -1; };
    }
    var T = []; for (var a = 0; a < n; a++) { T.push([]); for (var b = 0; b < n; b++) T[a].push(op(a, b)); }
    return { n: n, T: T, e: 0 };
  }
  function isGroup(T, n) {
    for (var i = 0; i < n; i++) {
      var r = {}, c = {};
      for (var j = 0; j < n; j++) { if (r[T[i][j]] || c[T[j][i]]) return false; r[T[i][j]] = 1; c[T[j][i]] = 1; }
    }
    for (var a = 0; a < n; a++) for (var b = 0; b < n; b++) for (var d = 0; d < n; d++) if (T[T[a][b]][d] !== T[a][T[b][d]]) return false;
    return true;
  }
  MA.register({
    id: 'gruppentafel', ch: 'algebra', name: 'Verknüpfungstafel', short: 'Gruppentafel wie ein Sudoku', par: 80,
    how: 'Ergänze die Verknüpfungstafel so, dass eine Gruppe entsteht. Feld antippen, dann Buchstabe.',
    tip: '<b>Gruppe (G, ∗):</b> abgeschlossen, assoziativ, neutrales Element e, zu jedem a ein Inverses.<br>In der Tafel steht jedes Element in jeder Zeile und Spalte <b>genau einmal</b> (wie Sudoku).<br>Zeile und Spalte von e wiederholen die Kopfzeile.<br>Kommutativ ⇔ Tafel symmetrisch zur Diagonale.',
    make: function (board, level, x) {
      var g = groupTable(level === 1 ? U.pick(['Z', 'V']) : level === 2 ? U.pick(['Z', 'V', 'Z']) : U.pick(['S3', 'S3', 'Z6']));
      if (level === 1 && g.n > 4) g = groupTable('V');
      var n = g.n, lab = 'abcdef'.slice(0, n).split('');
      /* zufällige Benennung: Element i ↦ Buchstabe perm[i] */
      var perm = U.shuffle(U.seq(n));
      var T = []; /* T in Buchstaben-Index-Ordnung */
      var invp = []; perm.forEach(function (p, i) { invp[p] = i; });
      for (var r = 0; r < n; r++) { T.push([]); for (var c = 0; c < n; c++) T[r].push(perm[g.T[invp[r]][invp[c]]]); }
      var e = perm[0];
      var hideN = level === 1 ? 5 : level === 2 ? (n === 3 ? 4 : 7) : 13;
      var cells = []; for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (level === 3 || (r !== e && c !== e)) cells.push([r, c]);
      var hidden = U.sample(cells, Math.min(hideN, cells.length));
      var isHidden = function (r, c) { return hidden.some(function (h) { return h[0] === r && h[1] === c; }); };
      var U2 = null;
      var steps = [function (host, next) {
        W.q(host, 'G = {' + lab.join(', ') + '} soll mit ∗ eine Gruppe bilden. Ergänze die Tafel.');
        var t = U.el('table', 'gtab');
        var html = '<tr><th>∗</th>' + lab.map(function (l) { return '<th>' + l + '</th>'; }).join('') + '</tr>';
        for (var r = 0; r < n; r++) {
          html += '<tr><th>' + lab[r] + '</th>';
          for (var c = 0; c < n; c++) html += isHidden(r, c) ? '<td><span data-r="' + r + '" data-c="' + c + '"></span></td>' : '<td class="given">' + lab[T[r][c]] + '</td>';
          html += '</tr>';
        }
        t.innerHTML = html;
        var wrap = U.el('div', 'gtabwrap'); wrap.appendChild(t); host.appendChild(wrap);
        var slots = $$('span[data-r]', t).map(function (el) { return { el: el, r: Number(el.dataset.r), c: Number(el.dataset.c) }; });
        W.slots(host, x, slots, lab);
        W.checkBtn(host, 'Prüfen', function () {
          if (slots.some(function (s) { return s.v == null; })) { x.status('Bitte alle Felder füllen.', 'warn'); return; }
          var F = T.map(function (row) { return row.slice(); });
          slots.forEach(function (s) { F[s.r][s.c] = lab.indexOf(s.v); });
          if (isGroup(F, n)) { U2 = F; slots.forEach(function (s) { s.el.classList.add('good'); s.lock = true; }); x.sfx.ok(); x.timeout(next, 400); return; }
          /* Hinweise: doppelte Einträge markieren */
          var bad = 0;
          slots.forEach(function (s) {
            var dupRow = F[s.r].filter(function (v) { return v === F[s.r][s.c]; }).length > 1;
            var dupCol = F.filter(function (row) { return row[s.c] === F[s.r][s.c]; }).length > 1;
            if (dupRow || dupCol || F[s.r][s.c] !== T[s.r][s.c]) { s.el.classList.add('bad'); bad++; }
          });
          x.miss('In einer Gruppentafel kommt jedes Element in jeder Zeile und jeder Spalte genau einmal vor.');
          x.shake(wrap); x.status('Das ist noch keine Gruppe. Rot markierte Felder prüfen (doppelt in Zeile/Spalte?).', 'bad');
        });
      }];
      steps.push(function (host, next) {
        var F = U2 || T;
        var comm = true; for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (F[r][c] !== F[c][r]) comm = false;
        W.q(host, 'Welches Element ist das <b>neutrale Element</b>?');
        W.choice(host, x, lab.map(function (l, i) { return { html: l, ok: i === e }; }), { note: 'Neutrales Element e: e ∗ a = a ∗ e = a, seine Zeile wiederholt die Kopfzeile.', cols: n > 4 ? 3 : 4, onOk: function () {
          host.innerHTML = '';
          W.q(host, 'Ist die Gruppe <b>kommutativ</b> (abelsch)?');
          W.choice(host, x, [{ html: 'Ja', ok: comm }, { html: 'Nein', ok: !comm }], { note: 'Kommutativ heißt a ∗ b = b ∗ a für alle a, b: die Tafel ist symmetrisch zur Hauptdiagonale.', cols: 2, onOk: next });
        } });
      });
      if (level >= 2) steps.push(function (host, next) {
        var F = U2 || T, a; do { a = U.rnd(n); } while (a === e);
        var inv = -1; for (var b = 0; b < n; b++) if (F[a][b] === e) inv = b;
        W.q(host, 'Welches Element ist das <b>Inverse von ' + lab[a] + '</b>?');
        W.choice(host, x, lab.map(function (l, i) { return { html: l, ok: i === inv }; }), { note: 'Inverses von a: das b mit a ∗ b = e. Suche in der Zeile von a das neutrale Element.', cols: n > 4 ? 3 : 4, onOk: next });
      });
      W.steps(board, x, steps);
    }
  });

  /* =============== Euklid-Leiter =============== */
  function ladder(a, b) { var rows = []; while (b) { rows.push([a, Math.floor(a / b), b, a % b]); var t = a % b; a = b; b = t; } return rows; }
  function euclidRows(host, x, a, b, done) {
    var rows = ladder(a, b), i = 0;
    var tab = U.el('div', 'ladder'); host.appendChild(tab);
    var padHost = U.el('div', 'padhost'); host.appendChild(padHost);
    function row() {
      if (i >= rows.length) { padHost.remove(); done(rows); return; }
      var r = rows[i];
      var line = U.el('div', 'lrow', '<span class="num">' + r[0] + '</span> = <span class="q"></span> · <span class="num">' + r[2] + '</span> + <span class="r"></span>');
      tab.appendChild(line);
      padHost.innerHTML = '';
      W.pad(padHost, x, [{ el: $('.q', line), ans: r[1], label: 'Faktor' }, { el: $('.r', line), ans: r[3], label: 'Rest' }], {
        frac: false, note: 'Division mit Rest: a = q · b + r mit 0 ≤ r < b. Dann mit (b, r) weitermachen, bis der Rest 0 ist.',
        onOk: function () { i++; row(); }
      });
    }
    row();
  }
  MA.register({
    id: 'euklid', ch: 'algebra', name: 'Euklid-Leiter', short: 'ggT, Bézout, Inverse mod n', par: 90,
    how: 'Führe den euklidischen Algorithmus Zeile für Zeile durch (Faktor und Rest eintippen).',
    tip: '<b>Euklidischer Algorithmus:</b><br>a = q₁·b + r₁, b = q₂·r₁ + r₂, …<br>Der letzte Rest ≠ 0 ist ggT(a, b).<br><b>Erweitert:</b> rückwärts einsetzen ergibt ggT = a·u + b·v.<br><b>Inverse:</b> Ist ggT(a, n) = 1 = a·u + n·v, so ist a<sup>−1</sup> ≡ u (mod n).',
    make: function (board, level, x) {
      var a, b;
      if (level === 3) { do { a = U.range(60, 99); b = U.range(20, a - 5); } while (U.gcd(a, b) !== 1 || ladder(a, b).length < 3 || ladder(a, b).length > 5); }
      else { do { a = U.range(level === 1 ? 40 : 80, level === 1 ? 99 : 160); b = U.range(15, a - 10); } while (ladder(a, b).length < 3 || ladder(a, b).length > (level === 1 ? 4 : 5) || (level === 1 && U.gcd(a, b) === 1 && Math.random() < 0.6)); }
      var g = U.gcd(a, b);
      W.steps(board, x, [
        function (host, next) {
          W.q(host, level === 3 ? 'Gesucht ist das Inverse von <b>' + b + '</b> in <b>ℤ<sub>' + a + '</sub></b>. Zuerst ggT(' + a + ', ' + b + '):' : 'Bestimme <b>ggT(' + a + ', ' + b + ')</b>:');
          euclidRows(host, x, a, b, function () {
            var p = U.el('div'); host.appendChild(p);
            W.num(p, x, 'ggT(' + a + ', ' + b + ') =', g, { frac: false, note: 'Der ggT ist der letzte Rest, der nicht 0 ist.', onOk: next });
          });
        }
      ].concat(level >= 2 ? [function (host, next) {
        W.q(host, level === 3
          ? 'ggT = 1, also existiert das Inverse. Gib <b>' + b + '<sup>−1</sup></b> in ℤ<sub>' + a + '</sub> an (zwischen 1 und ' + (a - 1) + ').'
          : 'Finde ganze Zahlen u und v mit <b>' + g + ' = ' + a + ' · u + ' + b + ' · v</b>.');
        if (level === 3) {
          W.num(host, x, b + '<sup>−1</sup> =', function (v) { return v > 0 && v < a && Math.round(v) === v && (b * v) % a === 1; }, { frac: false, note: 'Inverse mod n: aus 1 = n·u + b·v folgt b·v ≡ 1, also b⁻¹ ≡ v (mod n), ggf. + n für einen positiven Wert.', onOk: next });
          return;
        }
        var row = U.el('div', 'numrow', '<span class="numlab">' + g + ' = ' + a + ' ·</span><span class="nf big" id="fu"></span><span class="numlab">+ ' + b + ' ·</span><span class="nf big" id="fv"></span>');
        host.appendChild(row);
        var fs = [];
        fs.push({ el: $('#fu', row), label: 'u', check: function (u) { return Math.round(u) === u && (g - a * u) % b === 0; } });
        fs.push({ el: $('#fv', row), label: 'v', check: function (v) { var u = U.parseNum(fs[0].val); return Math.round(v) === v && a * u + b * v === g; } });
        W.pad(host, x, fs, { frac: false, note: 'Erweiterter Euklid: die Leiter rückwärts einsetzen, bis ggT = a·u + b·v dasteht. Probe: a·u + b·v ausrechnen.', onOk: next });
      }] : []));
    }
  });

  /* =============== Krypto-Funk =============== */
  function primRoot(p) {
    for (var g = 2; g < p; g++) {
      var ok = true, seen = {};
      for (var k = 1; k < p; k++) { var v = U.powmod(g, k, p); if (seen[v]) { ok = false; break; } seen[v] = 1; }
      if (ok) return g;
    }
    return 2;
  }
  MA.register({
    id: 'krypto', ch: 'algebra', name: 'Krypto-Funk', short: 'Diffie-Hellman und RSA', par: 100,
    how: function (l) { return l === 3 ? 'Erzeuge ein RSA-Schlüsselpaar, ganz ohne Taschenrechner: Euklid von Hand.' : 'Alice und Bob vereinbaren einen geheimen Schlüssel mit Diffie-Hellman. Tipp: quadrieren und multiplizieren, nach jedem Schritt mod p rechnen.'; },
    tip: '<b>Diffie-Hellman in ℤ<sub>p</sub> mit Basis α:</b><br>Alice schickt A = α<sup>a</sup> mod p, Bob schickt B = α<sup>b</sup> mod p.<br>Schlüssel K = B<sup>a</sup> = A<sup>b</sup> = α<sup>ab</sup> mod p.<br><b>RSA:</b> n = p·q, φ(n) = (p−1)(q−1), e mit ggT(e, φ(n)) = 1, d = e<sup>−1</sup> mod φ(n).<br>Öffentlich: (e, n), geheim: (d, n). Verschlüsseln c = m<sup>e</sup> mod n.',
    make: function (board, level, x) {
      if (level < 3) {
        var p = U.pick(level === 1 ? [11, 13] : [17, 19, 23]), al = primRoot(p);
        if (level === 2) { var roots = []; for (var g2 = 2; g2 < p; g2++) { var ok = true, s = {}; for (var k = 1; k < p; k++) { var v = U.powmod(g2, k, p); if (s[v]) { ok = false; break; } s[v] = 1; } if (ok) roots.push(g2); } al = U.pick(roots); }
        var a = U.range(2, level === 1 ? 5 : 9), b; do { b = U.range(2, level === 1 ? 5 : 9); } while (b === a);
        var A = U.powmod(al, a, p), B = U.powmod(al, b, p), K = U.powmod(al, a * b, p);
        var head = '<div class="defs"><span>ℤ<sub>' + p + '</sub>, α = ' + al + '</span><span>Alice: a = ' + a + '</span><span>Bob: b = ' + b + '</span></div>';
        W.steps(board, x, [
          function (host, next) { W.q(host, head + 'Welche Zahl schickt <b>Alice</b> an Bob?'); W.num(host, x, 'A = α<sup>a</sup> mod ' + p + ' =', A, { frac: false, note: 'Alice schickt A = α^a mod p (nie ihr Geheimnis a).', onOk: next }); },
          function (host, next) { W.q(host, head + 'Welche Zahl schickt <b>Bob</b> an Alice?'); W.num(host, x, 'B = α<sup>b</sup> mod ' + p + ' =', B, { frac: false, note: 'Bob schickt B = α^b mod p.', onOk: next }); },
          function (host, next) { W.q(host, head + '<div class="defs"><span>A = ' + A + '</span><span>B = ' + B + '</span></div>Wie lautet der gemeinsame <b>Sitzungsschlüssel</b>?'); W.num(host, x, 'K =', K, { frac: false, note: 'Schlüssel: K = B^a mod p = A^b mod p. Beide kommen auf α^(ab).', onOk: next }); }
        ]);
        return;
      }
      var PR = [5, 7, 11, 13, 17, 19, 23], pp, qq;
      do { pp = U.pick(PR); qq = U.pick(PR); } while (pp === qq);
      var n = pp * qq, phi = (pp - 1) * (qq - 1);
      var cand = [3, 5, 7, 9, 11, 13, 15, 17].filter(function (e) { return e < phi; });
      var good = cand.filter(function (e) { return U.gcd(e, phi) === 1; }), badE = cand.filter(function (e) { return U.gcd(e, phi) !== 1; });
      var e = U.pick(good), opts = U.shuffle([e].concat(U.sample(badE, Math.min(3, badE.length))));
      var d = 1; while ((e * d) % phi !== 1) d++;
      var head2 = '<div class="defs"><span>p = ' + pp + '</span><span>q = ' + qq + '</span></div>';
      W.steps(board, x, [
        function (host, next) {
          W.q(host, head2 + 'Berechne n und φ(n).');
          var row = U.el('div', 'numrow', '<span class="numlab">n =</span><span class="nf big" id="fn"></span><span class="numlab">φ(n) =</span><span class="nf big" id="fp"></span>');
          host.appendChild(row);
          W.pad(host, x, [{ el: $('#fn', row), ans: n, label: 'n' }, { el: $('#fp', row), ans: phi, label: 'φ(n)' }], { frac: false, note: 'RSA: n = p · q und φ(n) = (p − 1)(q − 1).', onOk: next });
        },
        function (host, next) {
          W.q(host, head2 + 'φ(n) = ' + phi + '. Welcher Exponent e ist zulässig?');
          W.choice(host, x, opts.map(function (o) { return { html: 'e = ' + o, ok: U.gcd(o, phi) === 1 }; }), { note: 'e muss teilerfremd zu φ(n) sein: ggT(e, φ(n)) = 1, sonst gibt es kein Inverses d.', cols: 2, onOk: next });
        },
        function (host, next) {
          W.q(host, head2 + 'e = ' + e + ', φ(n) = ' + phi + '. Berechne den geheimen Exponenten <b>d = e<sup>−1</sup> mod φ(n)</b>.');
          W.num(host, x, 'd =', function (v) { return v > 0 && v < phi && Math.round(v) === v && (e * v) % phi === 1; }, { frac: false, note: 'd ist das Inverse von e modulo φ(n): e · d ≡ 1 (mod φ(n)), mit dem erweiterten Euklid.', onOk: next });
        }
      ]);
    }
  });
})();
