/* Kapitel 4 – Vektoren und Matrizen
   Vektor-Labor, Matrix-Maschine, Gauß-Treppe. */
(function () {
  'use strict';
  var MA = window.MA, U = MA.U, W = MA.W, M = MA.M, $ = U.$, $$ = U.$$;

  function dot(a, b) { return a.reduce(function (s, v, i) { return s + v * b[i]; }, 0); }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function det2(m) { return m[0][0] * m[1][1] - m[0][1] * m[1][0]; }
  function det3(m) { return dot(m[0], cross(m[1], m[2])); }
  function rv(n, lo, hi) { var v = []; for (var i = 0; i < n; i++) v.push(U.range(lo, hi)); return v; }
  function rm(r, c, lo, hi) { var m = []; for (var i = 0; i < r; i++) m.push(rv(c, lo, hi)); return m; }
  function mul(A, B) { return A.map(function (row) { return B[0].map(function (_, j) { return row.reduce(function (s, v, k) { return s + v * B[k][j]; }, 0); }); }); }

  /* Matrix mit Eingabefeldern; gibt Felder zurück */
  function fieldMatrix(host, r, c, label) {
    var cellsHtml = ''; for (var i = 0; i < r * c; i++) cellsHtml += '<span class="mcell"></span>';
    var wrap = U.el('div', 'numrow', (label ? '<span class="numlab">' + label + '</span>' : '') + '<span class="mx" style="--cols:' + c + '"><span class="mx-b grid">' + cellsHtml + '</span></span>');
    host.appendChild(wrap);
    return $$('.mcell', wrap);
  }

  /* =============== Vektor-Labor =============== */
  var PYTH = [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [2, 5, 14, 15]];
  function pythVec() { var p = U.pick(PYTH), v = U.shuffle(p.slice(0, 3)).map(function (c) { return Math.random() < 0.4 ? -c : c; }); return { v: v, len: p[3] }; }
  MA.register({
    id: 'vektor', ch: 'lina', name: 'Vektor-Labor', short: 'Skalarprodukt, Länge, Kreuzprodukt, Basis', par: 70,
    how: 'Rechne mit Vektoren im ℝ³ und tippe die Ergebnisse ein.',
    tip: '<b>Vektoren im ℝ³:</b><br>u · v = u₁v₁ + u₂v₂ + u₃v₃<br>|u| = √(u · u)<br>u ⟂ v ⇔ u · v = 0<br>u × v = (u₂v₃ − u₃v₂, u₃v₁ − u₁v₃, u₁v₂ − u₂v₁)<br>Drei Vektoren sind eine Basis des ℝ³ ⇔ linear unabhängig ⇔ det(u, v, w) ≠ 0.',
    make: function (board, level, x) {
      var steps = [];
      var kinds = level === 1 ? ['dot', 'len', 'orth'] : level === 2 ? ['cross', 'orth', 'dot'] : ['basis', 'cross', 't'];
      kinds.forEach(function (k) {
        steps.push(function (host, next) {
          var u = rv(3, -4, 5), v = rv(3, -4, 5);
          if (k === 'dot') {
            W.q(host, 'u = ' + M.vec(u) + ', v = ' + M.vec(v) + '<br>Berechne das Skalarprodukt.');
            W.num(host, x, 'u · v =', dot(u, v), { frac: false, note: 'Skalarprodukt: komponentenweise multiplizieren und addieren, u·v = u₁v₁ + u₂v₂ + u₃v₃.', onOk: next });
          } else if (k === 'len') {
            var p = pythVec();
            W.q(host, 'u = ' + M.vec(p.v) + '<br>Wie lang ist u?');
            W.num(host, x, '|u| =', p.len, { frac: false, note: 'Länge: |u| = √(u₁² + u₂² + u₃²).', onOk: next });
          } else if (k === 'orth') {
            var orth = Math.random() < 0.5;
            if (orth) { var w = cross(u, rv(3, -2, 2)); if (w.every(function (c) { return !c; })) w = [u[1], -u[0], 0]; v = w; if (v.every(function (c) { return !c; })) { u = [1, 2, 0]; v = [2, -1, 3]; } }
            else while (!dot(u, v)) v = rv(3, -4, 5);
            W.q(host, 'u = ' + M.vec(u) + ', v = ' + M.vec(v) + '<br>Stehen u und v senkrecht aufeinander?');
            W.choice(host, x, [{ html: 'Ja, orthogonal', ok: dot(u, v) === 0 }, { html: 'Nein', ok: dot(u, v) !== 0 }], { cols: 2, note: 'Orthogonal ⇔ Skalarprodukt = 0. Hier: u · v = ' + dot(u, v) + '.', onOk: next });
          } else if (k === 'cross') {
            u = rv(3, -3, 4); v = rv(3, -3, 4);
            W.q(host, 'u = ' + M.vec(u) + ', v = ' + M.vec(v) + '<br>Berechne das Kreuzprodukt u × v.');
            var c = cross(u, v), cells = fieldMatrix(host, 3, 1, 'u × v =');
            W.pad(host, x, cells.map(function (el, i) { return { el: el, ans: c[i], label: 'Komponente ' + (i + 1) }; }), { frac: false, note: 'u × v = (u₂v₃ − u₃v₂, u₃v₁ − u₁v₃, u₁v₂ − u₂v₁). Merkhilfe: Zeile abdecken und „über Kreuz“ rechnen.', onOk: next });
          } else if (k === 'basis') {
            var a = rv(3, -2, 3), b = rv(3, -2, 3), cc;
            if (Math.random() < 0.5) { var s = U.nz(-2, 2), t = U.nz(-2, 2); cc = [s * a[0] + t * b[0], s * a[1] + t * b[1], s * a[2] + t * b[2]]; } else cc = rv(3, -2, 3);
            var d = det3([a, b, cc]);
            W.q(host, 'x₁ = ' + M.vec(a) + ', x₂ = ' + M.vec(b) + ', x₃ = ' + M.vec(cc) + '<br>Bilden x₁, x₂, x₃ eine Basis des ℝ³?');
            W.choice(host, x, [{ html: 'Ja, linear unabhängig', ok: d !== 0 }, { html: 'Nein, linear abhängig', ok: d === 0 }], { cols: 2, note: 'Basis-Test: det(x₁, x₂, x₃) ≠ 0 ⇔ linear unabhängig. Hier ist die Determinante ' + d + '.', onOk: next });
          } else if (k === 't') {
            var a1, b1, C, t0, bb, c3, tries = 0;
            do {
              a1 = rv(3, -2, 3); b1 = rv(3, -2, 3); C = cross(a1, b1); t0 = U.range(-4, 4); bb = U.range(-3, 3);
              c3 = C[2] ? -(t0 * C[0] + bb * C[1]) / C[2] : NaN; tries++;
            } while (tries < 500 && (!C[0] || !C[2] || Math.round(c3) !== c3 || Math.abs(c3) > 9));
            W.q(host, 'x₁ = ' + M.vec(a1) + ', x₂ = ' + M.vec(b1) + ', x₃ = ' + M.vec(['t', bb, c3].map(function (q) { return q; })) + '<br>Für welches t sind die Vektoren <b>linear abhängig</b>?');
            W.num(host, x, 't =', t0, { note: 'det(x₁, x₂, x₃) als Funktion von t aufstellen und = 0 setzen. Für genau dieses t gibt es keine Basis.', onOk: next });
          }
        });
      });
      W.steps(board, x, steps);
    }
  });

  /* =============== Matrix-Maschine =============== */
  MA.register({
    id: 'matrix', ch: 'lina', name: 'Matrix-Maschine', short: 'Produkt, Determinante, Inverse, Eigenwerte', par: 90,
    how: 'Rechne mit Matrizen. Beim Produkt leuchten die passende Zeile und Spalte auf.',
    tip: '<b>Matrizen:</b><br>(A·B)<sub>ij</sub> = Zeile i von A · Spalte j von B<br>det(a b; c d) = ad − bc<br>3×3: Regel von Sarrus<br>(a b; c d)<sup>−1</sup> = 1/(ad − bc) · (d −b; −c a)<br>Eigenwerte: det(A − λE) = 0, bei 2×2: λ² − Spur·λ + det = 0.',
    make: function (board, level, x) {
      var steps = [];
      function product(r, k, c) {
        return function (host, next) {
          var A = rm(r, k, -3, 4), B = rm(k, c, -3, 4), P = mul(A, B);
          var q = W.q(host, '<span class="mprod"><span class="mA">' + M.mat(A) + '</span> · <span class="mB">' + M.mat(B) + '</span></span><br>Berechne A · B.');
          var cells = fieldMatrix(host, r, c, 'A · B =');
          var fs = cells.map(function (el, i) { return { el: el, ans: P[Math.floor(i / c)][i % c], label: 'Zeile ' + (Math.floor(i / c) + 1) + ', Spalte ' + (i % c + 1) }; });
          W.pad(host, x, fs, {
            frac: false, note: '(A·B)ᵢⱼ = Zeile i von A mal Spalte j von B (Skalarprodukt).', onOk: next,
            onFocus: function (i) {
              var ri = Math.floor(i / c), cj = i % c;
              $$('.mA .mx-b > span', q).forEach(function (s, t) { s.classList.toggle('hl', Math.floor(t / k) === ri); });
              $$('.mB .mx-b > span', q).forEach(function (s, t) { s.classList.toggle('hl', t % c === cj); });
            }
          });
        };
      }
      function determinant(n) {
        return function (host, next) {
          var A; do { A = rm(n, n, -3, 4); } while ((n === 2 ? det2(A) : det3(A)) === 0 && Math.random() < 0.8);
          var d = n === 2 ? det2(A) : det3(A);
          W.q(host, 'Berechne die Determinante:<br>' + M.det(A));
          W.num(host, x, 'det A =', d, { frac: false, note: n === 2 ? 'det(a b; c d) = a·d − b·c.' : 'Sarrus: drei Hauptdiagonalen-Produkte addieren, drei Nebendiagonalen-Produkte abziehen.', onOk: next });
        };
      }
      function inverse(host, next) {
        var A; do { A = rm(2, 2, -4, 5); } while (det2(A) === 0 || Math.abs(det2(A)) > 6);
        var d = det2(A), inv = [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]];
        W.q(host, 'A = ' + M.mat(A) + '<br>Bestimme A<sup>−1</sup> (Brüche als 3/4 eingeben).');
        var cells = fieldMatrix(host, 2, 2, 'A<sup>−1</sup> =');
        W.pad(host, x, cells.map(function (el, i) { return { el: el, ans: inv[Math.floor(i / 2)][i % 2] }; }), { note: '(a b; c d)⁻¹ = 1/(ad − bc) · (d −b; −c a): Diagonale tauschen, Nebendiagonale negieren, durch det teilen.', onOk: next });
      }
      function eigen(host, next) {
        var l1, l2, a, b, c, d, tries = 0;
        do {
          l1 = U.range(-3, 5); l2 = U.range(-3, 5); a = U.range(-3, 5); d = l1 + l2 - a; b = U.nz(-4, 4);
          c = (a * d - l1 * l2) / b; tries++;
        } while (tries < 500 && (l1 === l2 || Math.round(c) !== c || Math.abs(c) > 6 || c === 0));
        var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
        W.q(host, 'A = ' + M.mat([[a, b], [c, d]]) + '<br>Bestimme die Eigenwerte von A.');
        var row = U.el('div', 'numrow', '<span class="numlab">λ₁ =</span><span class="nf big" id="l1"></span><span class="numlab">λ₂ =</span><span class="nf big" id="l2"></span>');
        host.appendChild(row);
        var fs = [{ el: $('#l1', row), label: 'größerer Eigenwert', ans: hi }, { el: $('#l2', row), label: 'kleinerer Eigenwert', ans: lo }];
        W.q(host, '<small>λ₁ ist der größere Eigenwert.</small>', 'small');
        W.pad(host, x, fs, { note: 'Charakteristisches Polynom: det(A − λE) = λ² − (a+d)λ + (ad − bc) = 0, dann Nullstellen bestimmen.', onOk: next });
      }
      if (level === 1) steps = [product(2, 2, 2), determinant(2)];
      else if (level === 2) steps = [product(2, 3, 2), determinant(3)];
      else steps = [inverse, eigen, determinant(3)];
      W.steps(board, x, steps);
    }
  });

  /* =============== Gauß-Treppe =============== */
  var VN = ['x₁', 'x₂', 'x₃'];
  function sysHtml(A, b) {
    return '<table class="lgs">' + A.map(function (row, i) {
      return '<tr>' + row.map(function (c, j) {
        var s = c < 0 ? '−' : (j ? '+' : ''), a = Math.abs(c);
        if (!c) return '<td></td><td class="z">0' + VN[j] + '</td>';
        return '<td class="sg">' + s + '</td><td>' + (a === 1 ? '' : a) + VN[j] + '</td>';
      }).join('') + '<td class="eq">=</td><td>' + M.n(b[i]) + '</td></tr>';
    }).join('') + '</table>';
  }
  MA.register({
    id: 'lgs', ch: 'lina', name: 'Gauß-Treppe', short: 'Lineare Gleichungssysteme lösen', par: 100,
    how: function (l) { return l === 3 ? 'Entscheide, wie viele Lösungen das System hat, und löse es.' : 'Löse das lineare Gleichungssystem mit dem Gauß-Verfahren.'; },
    tip: '<b>Gauß-Verfahren:</b><br>Zeilen tauschen, mit Zahl ≠ 0 multiplizieren, Vielfache addieren, bis Stufenform.<br>Dann von unten nach oben einsetzen.<br><b>Lösbarkeit:</b> Zeile 0 = c ≠ 0 ⇒ keine Lösung. Weniger Stufen als Unbekannte ⇒ unendlich viele Lösungen (freier Parameter).',
    make: function (board, level, x) {
      function solveStep(n) {
        return function (host, next) {
          var A, s, tries = 0;
          do { A = rm(n, n, -3, 4); tries++; } while ((n === 2 ? det2(A) : det3(A)) === 0 || A.some(function (r) { return r.every(function (v) { return !v; }); }));
          s = rv(n, -4, 5);
          var b = A.map(function (r) { return dot(r, s); });
          W.q(host, 'Löse das Gleichungssystem:' + sysHtml(A, b));
          var row = U.el('div', 'numrow'); host.appendChild(row);
          var fs = [];
          for (var i = 0; i < n; i++) { row.appendChild(U.el('span', 'numlab', VN[i] + ' =')); var f = U.el('span', 'nf big'); row.appendChild(f); fs.push({ el: f, ans: s[i], label: VN[i] }); }
          W.pad(host, x, fs, { note: 'Probe: Lösung in jede Gleichung einsetzen. Beim Gauß Vielfache einer Zeile von den anderen abziehen, bis eine Stufenform entsteht.', onOk: next });
        };
      }
      function classifyStep(host, next) {
        var kind = U.pick(['one', 'inf', 'none']);
        var r1 = rv(3, -3, 3), r2 = rv(3, -3, 3), r3, s = rv(3, -3, 3);
        var p = U.nz(-2, 2), q = U.nz(-2, 2);
        if (kind === 'one') { do { r3 = rv(3, -3, 3); } while (det3([r1, r2, r3]) === 0); }
        else r3 = [p * r1[0] + q * r2[0], p * r1[1] + q * r2[1], p * r1[2] + q * r2[2]];
        if (det3([r1, r2, cross(r1, r2)]) === 0) { r1 = [1, 2, -1]; r2 = [2, -1, 1]; if (kind !== 'one') r3 = [p * r1[0] + q * r2[0], p * r1[1] + q * r2[1], p * r1[2] + q * r2[2]]; }
        var A = [r1, r2, r3], b = A.map(function (r) { return dot(r, s); });
        if (kind === 'none') b[2] += U.nz(-3, 3);
        W.q(host, 'Wie viele Lösungen hat dieses System?' + sysHtml(A, b));
        W.choice(host, x, [{ html: 'Genau eine', ok: kind === 'one' }, { html: 'Unendlich viele', ok: kind === 'inf' }, { html: 'Keine', ok: kind === 'none' }], {
          cols: 3, note: kind === 'none' ? 'Hier ist Zeile 3 eine Kombination der Zeilen 1 und 2, aber die rechte Seite passt nicht: am Ende steht 0 = c ≠ 0, also keine Lösung.'
            : kind === 'inf' ? 'Zeile 3 ist eine Kombination von Zeile 1 und 2 (auch rechts): eine Nullzeile entsteht, ein Parameter bleibt frei, also unendlich viele Lösungen.'
              : 'Die Determinante der Koeffizientenmatrix ist ≠ 0, also gibt es genau eine Lösung.', onOk: next
        });
      }
      var steps = level === 1 ? [solveStep(2), solveStep(2)] : level === 2 ? [solveStep(3)] : [classifyStep, classifyStep, solveStep(3)];
      W.steps(board, x, steps);
    }
  });
})();
