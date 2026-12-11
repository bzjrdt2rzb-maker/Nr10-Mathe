/* Kapitel 6 – Boolesche Algebra und logische Schaltungen
   KV-Diagramm (Minterm-Methode), Gatter-Rätsel. */
(function () {
  'use strict';
  var MA = window.MA, U = MA.U, W = MA.W, $ = U.$, $$ = U.$$;
  var XN = ['x₁', 'x₂', 'x₃', 'x₄'];

  /* ---------- Würfel (Implikanten): Array aus 0, 1 oder null (egal) ---------- */
  function lit(i, v) { return v ? XN[i] : '<span class="ov">' + XN[i] + '</span>'; }
  function cubeStr(c) { var l = []; c.forEach(function (v, i) { if (v != null) l.push(lit(i, v)); }); return l.length ? l.join(' ∧ ') : '1'; }
  function dnfStr(cubes) {
    if (!cubes.length) return '0';
    return cubes.map(function (c) { var s = cubeStr(c); return cubes.length > 1 && c.filter(function (v) { return v != null; }).length > 1 ? '(' + s + ')' : s; }).join(' ∨ ');
  }
  function covers(c, m, n) { for (var i = 0; i < n; i++) { var b = (m >> (n - 1 - i)) & 1; if (c[i] != null && c[i] !== b) return false; } return true; }
  function allCubes(n) { var out = [[]]; for (var i = 0; i < n; i++) { var nx = []; out.forEach(function (c) { [0, 1, null].forEach(function (v) { nx.push(c.concat([v])); }); }); out = nx; } return out; }
  function minDNF(ones, n) {
    var N = 1 << n, isOne = {}; ones.forEach(function (m) { isOne[m] = 1; });
    if (!ones.length) return [];
    var imps = allCubes(n).filter(function (c) { for (var m = 0; m < N; m++) if (covers(c, m, n) && !isOne[m]) return false; return true; });
    var primes = imps.filter(function (c) { return !imps.some(function (d) { return d !== c && d.every(function (v, i) { return v == null || v === c[i]; }) && d.some(function (v, i) { return v !== c[i]; }); }); });
    var best = null, bestCost = Infinity;
    var P = primes.length;
    for (var mask = 1; mask < (1 << P); mask++) {
      var sel = []; for (var k = 0; k < P; k++) if (mask & (1 << k)) sel.push(primes[k]);
      var cost = sel.length * 100 + sel.reduce(function (s, c) { return s + c.filter(function (v) { return v != null; }).length; }, 0);
      if (cost >= bestCost) continue;
      if (ones.every(function (m) { return sel.some(function (c) { return covers(c, m, n); }); })) { best = sel; bestCost = cost; }
    }
    return best;
  }
  /* Gray-Code-Reihenfolge */
  var G2 = [0, 1, 3, 2];

  MA.register({
    id: 'kv', ch: 'bool', name: 'KV-Diagramm', short: 'Eintragen und minimieren', par: 80,
    how: 'Trage die Einsen der Funktion ins KV-Diagramm ein (Feld antippen), dann finde die minimale Form.',
    tip: '<b>KV-Diagramm (Minterm-Methode):</b><br>Nachbarfelder unterscheiden sich in genau einer Variablen, auch über den Rand hinweg (Torus).<br>Möglichst wenige, möglichst große Blöcke aus Einsen (1, 2, 4, 8 Felder) bilden.<br>Jeder Block ergibt einen Term aus den Variablen, die im Block konstant sind.<br>Die Terme werden mit ∨ verbunden (disjunktive Minimalform).',
    make: function (board, level, x) {
      var n = level === 3 ? 4 : 3, N = 1 << n, ones, gen, tries = 0;
      do {
        var k = U.range(2, level === 1 ? 2 : 3);
        gen = [];
        for (var i = 0; i < k; i++) { var c = []; for (var j = 0; j < n; j++) c.push(Math.random() < (n === 4 ? 0.4 : 0.35) ? null : U.rnd(2)); gen.push(c); }
        ones = []; for (var m = 0; m < N; m++) if (gen.some(function (c) { return covers(c, m, n); })) ones.push(m);
        tries++;
      } while (tries < 200 && (ones.length < 2 || ones.length > N - 2));
      /* Darstellung: Spalten = (x₁, x₂) in Gray-Code, Zeilen = x₃ bzw. (x₃, x₄) */
      var rowsC = n === 3 ? [0, 1] : G2, colsC = G2;
      var mOf = function (r, c) { return n === 3 ? (colsC[c] << 1) | rowsC[r] : (colsC[c] << 2) | rowsC[r]; };
      var bits = function (v, len) { var s = ''; for (var i = len - 1; i >= 0; i--) s += (v >> i) & 1; return s; };
      var steps = [function (host, next) {
        W.q(host, 'f(' + XN.slice(0, n).join(', ') + ') = <b class="expr">' + dnfStr(gen) + '</b><br>Trage alle Einsen von f ins KV-Diagramm ein.');
        var t = U.el('table', 'kv');
        var head = '<tr><th class="kv-corner">' + (n === 3 ? 'x₃ \\ x₁x₂' : 'x₃x₄ \\ x₁x₂') + '</th>' + colsC.map(function (c) { return '<th>' + bits(c, 2) + '</th>'; }).join('') + '</tr>';
        var body = rowsC.map(function (rv, r) { return '<tr><th>' + bits(rv, n === 3 ? 1 : 2) + '</th>' + colsC.map(function (cv, c) { return '<td><button type="button" class="kvc" data-m="' + mOf(r, c) + '" aria-label="Feld ' + bits(mOf(r, c), n) + '"></button></td>'; }).join('') + '</tr>'; }).join('');
        t.innerHTML = head + body;
        var wrap = U.el('div', 'kvwrap'); wrap.appendChild(t); host.appendChild(wrap);
        var on = {};
        $$('.kvc', t).forEach(function (b) {
          b.addEventListener('click', function () {
            if (x.isDone() || b.classList.contains('lock')) return;
            x.sfx.tap(); var m = Number(b.dataset.m); on[m] = !on[m];
            b.textContent = on[m] ? '1' : ''; b.classList.toggle('on', !!on[m]); b.classList.remove('bad', 'miss');
          });
        });
        x.budget(2);
        x.onReveal(function () {
          $$('.kvc', t).forEach(function (b) { var m = Number(b.dataset.m), want = ones.indexOf(m) >= 0; if (!!on[m] !== want) b.classList.add('reveal'); on[m] = want; b.textContent = want ? '1' : ''; b.classList.toggle('on', want); });
        });
        W.checkBtn(host, 'Prüfen', function () {
          if (x.isDone()) return;
          var bad = 0;
          $$('.kvc', t).forEach(function (b) { var m = Number(b.dataset.m), want = ones.indexOf(m) >= 0; if (!!on[m] !== want) bad++; });
          if (bad) { x.shake(wrap); x.status(bad === 1 ? 'Ein Feld stimmt noch nicht.' : bad + ' Felder stimmen noch nicht.', 'bad'); x.miss('Ein Term wie x₁ ∧ x̄₃ ist 1 in allen Feldern mit x₁ = 1 und x₃ = 0, egal welchen Wert die übrigen Variablen haben.'); return; }
          $$('.kvc', t).forEach(function (b) { b.classList.add('lock'); if (!b.textContent) b.textContent = '0'; });
          x.sfx.ok(); x.timeout(next, 500);
        });
      }];
      var mini = minDNF(ones, n);
      steps.push(function (host, next) {
        if (level === 1) {
          W.q(host, 'Wie viele Minterme hat die disjunktive Normalform (DNF) von f?');
          W.num(host, x, 'Anzahl =', ones.length, { frac: false, note: 'Die DNF hat für jede 1 in der Wahrheitstafel bzw. im KV-Diagramm genau einen Minterm.', onOk: next });
          return;
        }
        W.q(host, 'Welcher Ausdruck ist die <b>disjunktive Minimalform</b> von f?');
        var right = dnfStr(mini), seen = {}, opts = [{ html: right, ok: true }]; seen[right] = 1;
        var guard = 0;
        while (opts.length < 4 && guard++ < 60) {
          var ones2 = ones.slice(), flip = U.rnd(N), idx = ones2.indexOf(flip);
          if (idx >= 0) ones2.splice(idx, 1); else ones2.push(flip);
          if (Math.random() < 0.4) { var f2 = U.rnd(N), i2 = ones2.indexOf(f2); if (i2 >= 0) ones2.splice(i2, 1); else ones2.push(f2); }
          var d = minDNF(ones2, n); if (!d || !d.length) continue;
          var s = dnfStr(d); if (!seen[s]) { seen[s] = 1; opts.push({ html: s }); }
        }
        W.choice(host, x, U.shuffle(opts).map(function (o) { o.html = '<span class="expr">' + o.html + '</span>'; return o; }), { note: 'Minimalform: möglichst wenige, möglichst große Blöcke. Ein Block mit 2ᵏ Feldern spart k Variablen.', onOk: next });
      });
      /* KV-Tabelle aus Schritt 1 in Schritt 2 mitnehmen */
      var keep = null;
      var s0 = steps[0], s1 = steps[1];
      steps[0] = function (host, next) { s0(host, function () { keep = $('.kvwrap', host); next(); }); };
      steps[1] = function (host, next) { if (keep) { keep.classList.add('small'); host.appendChild(keep); } s1(host, next); };
      W.steps(board, x, steps);
    }
  });

  /* =============== Gatter-Rätsel =============== */
  var L = MA.L;
  var GT = {
    and: { lab: '&', f: function (a, b) { return a && b; }, e: function (a, b) { return L.and(a, b); } },
    or: { lab: '≥1', f: function (a, b) { return a || b; }, e: function (a, b) { return L.or(a, b); } },
    nand: { lab: '&', neg: true, f: function (a, b) { return !(a && b); }, e: function (a, b) { return L.not(L.and(a, b)); } },
    nor: { lab: '≥1', neg: true, f: function (a, b) { return !(a || b); }, e: function (a, b) { return L.not(L.or(a, b)); } },
    xor: { lab: '=1', f: function (a, b) { return a !== b; }, e: function (a, b) { return L.bin('xor', a, b); } }
  };
  function genCircuit(level) {
    var types = level === 1 ? ['and', 'or'] : level === 2 ? ['and', 'or', 'nand', 'nor'] : ['and', 'or', 'nand', 'nor', 'xor'];
    var g1 = { t: U.pick(types), ins: [0, 1], neg: [false, level > 1 && Math.random() < 0.4] };
    var g2 = { t: U.pick(types), ins: U.pick([[1, 2], [0, 2]]), neg: [level > 1 && Math.random() < 0.3, false] };
    var g3 = { t: U.pick(types) };
    return { g1: g1, g2: g2, g3: g3 };
  }
  function evalC(c, xv) {
    var inp = function (g, k) { var v = xv[g.ins[k]]; return g.neg[k] ? !v : v; };
    var a = GT[c.g1.t].f(inp(c.g1, 0), inp(c.g1, 1));
    var b = GT[c.g2.t].f(inp(c.g2, 0), inp(c.g2, 1));
    return { a: a, b: b, y: GT[c.g3.t].f(a, b) };
  }
  function exprC(c) {
    var v = function (g, k) { var e = L.v('x' + (g.ins[k] + 1)); return g.neg[k] ? L.not(e) : e; };
    return GT[c.g3.t].e(GT[c.g1.t].e(v(c.g1, 0), v(c.g1, 1)), GT[c.g2.t].e(v(c.g2, 0), v(c.g2, 1)));
  }
  function exprHtml(e) {
    return L.str(e, true, ['1', '0']).replace(/x(\d)/g, function (m, d) { return 'x' + '₀₁₂₃₄'[d]; });
  }
  function circuitSvg(c, xv, live) {
    var Y = [40, 110, 180], s = '<svg class="circuit" viewBox="0 0 340 220" role="img" aria-label="Logische Schaltung">';
    var g1y = 75, g2y = 150, g3y = 112;
    var val = live ? evalC(c, xv) : null;
    var wc = function (v) { return live ? (v ? ' hi' : ' lo') : ''; };
    /* Eingänge */
    for (var i = 0; i < 3; i++) {
      s += '<text x="8" y="' + (Y[i] + 5) + '" class="cin">x' + '₁₂₃'[i] + '</text>';
      s += '<g class="cval"><rect x="30" y="' + (Y[i] - 11) + '" width="22" height="22" rx="6" class="cv' + (xv[i] ? ' one' : '') + '"/><text x="41" y="' + (Y[i] + 5) + '">' + (xv[i] ? 1 : 0) + '</text></g>';
      s += '<line x1="52" y1="' + Y[i] + '" x2="78" y2="' + Y[i] + '" class="wire' + wc(xv[i]) + '"/>';
    }
    function gate(g, gx, gy, label, neg, ins) {
      var out = '';
      ins.forEach(function (inY, k) {
        var py = gy - 14 + k * 28;
        out += '<path d="M78 ' + inY + 'H' + (gx - 24) + 'V' + py + 'H' + gx + '" class="wire' + (g.vals ? wc(g.vals[k]) : '') + '"/>';
        if (g.neg && g.neg[k]) out += '<circle cx="' + (gx - 5) + '" cy="' + py + '" r="5" class="bubble"/>';
      });
      out += '<rect x="' + gx + '" y="' + (gy - 30) + '" width="46" height="60" rx="8" class="gate"/><text x="' + (gx + 23) + '" y="' + (gy + 7) + '" class="glab">' + label + '</text>';
      if (neg) out += '<circle cx="' + (gx + 51) + '" cy="' + gy + '" r="5" class="bubble"/>';
      return out;
    }
    var g1 = { neg: c.g1.neg, vals: live ? [xv[c.g1.ins[0]], xv[c.g1.ins[1]]] : null };
    var g2 = { neg: c.g2.neg, vals: live ? [xv[c.g2.ins[0]], xv[c.g2.ins[1]]] : null };
    s += gate(g1, 140, g1y, GT[c.g1.t].lab, GT[c.g1.t].neg, [Y[c.g1.ins[0]], Y[c.g1.ins[1]]]);
    s += gate(g2, 140, g2y, GT[c.g2.t].lab, GT[c.g2.t].neg, [Y[c.g2.ins[0]], Y[c.g2.ins[1]]]);
    var o1 = 186 + (GT[c.g1.t].neg ? 10 : 0), o2 = 186 + (GT[c.g2.t].neg ? 10 : 0);
    s += '<path d="M' + o1 + ' ' + g1y + 'H222V' + (g3y - 14) + 'H240" class="wire' + (live ? wc(val.a) : '') + '"/>';
    s += '<path d="M' + o2 + ' ' + g2y + 'H222V' + (g3y + 14) + 'H240" class="wire' + (live ? wc(val.b) : '') + '"/>';
    s += '<rect x="240" y="' + (g3y - 30) + '" width="46" height="60" rx="8" class="gate"/><text x="263" y="' + (g3y + 7) + '" class="glab">' + GT[c.g3.t].lab + '</text>';
    if (GT[c.g3.t].neg) s += '<circle cx="291" cy="' + g3y + '" r="5" class="bubble"/>';
    s += '<line x1="' + (GT[c.g3.t].neg ? 296 : 286) + '" y1="' + g3y + '" x2="318" y2="' + g3y + '" class="wire' + (live ? wc(val.y) : '') + '"/>';
    s += '<text x="322" y="' + (g3y + 5) + '" class="cin">' + (live ? (val.y ? '1' : '0') : 'y') + '</text>';
    return s + '</svg>';
  }
  MA.register({
    id: 'gatter', ch: 'bool', name: 'Gatter-Rätsel', short: 'Schaltungen auswerten', par: 50,
    how: 'Werte die Schaltung aus. Kreis = Negation, & = UND, ≥1 = ODER, =1 = XOR.',
    tip: '<b>Gatter (DIN-Symbole):</b><br>& : UND, 1 nur wenn alle Eingänge 1<br>≥1 : ODER, 1 wenn mindestens ein Eingang 1<br>=1 : XOR, 1 wenn genau ein Eingang 1<br>Kreis am Ein- oder Ausgang: Negation (NAND = & mit Kreis, NOR = ≥1 mit Kreis).<br>Schritt für Schritt von links nach rechts auswerten.',
    make: function (board, level, x) {
      var c, tries = 0, tt;
      do {
        c = genCircuit(level); tt = ''; for (var m = 0; m < 8; m++) tt += evalC(c, [!!(m & 4), !!(m & 2), !!(m & 1)]).y ? 1 : 0; tries++;
      } while (tries < 100 && /^0+$|^1+$/.test(tt));
      var used = {};
      var steps = [];
      var outSteps = level === 1 ? 3 : 2;
      for (var s = 0; s < outSteps; s++) steps.push(function (host, next) {
        var m; do { m = U.rnd(8); } while (used[m] && Object.keys(used).length < 8); used[m] = 1;
        var xv = [!!(m & 4), !!(m & 2), !!(m & 1)], y = evalC(c, xv).y;
        var box = U.el('div', 'circwrap', circuitSvg(c, xv, false)); host.appendChild(box);
        W.q(host, 'Welchen Wert hat der Ausgang <b>y</b>?');
        W.choice(host, x, [{ html: '0', ok: !y }, { html: '1', ok: y }], {
          cols: 2, note: 'Gatter einzeln von links nach rechts auswerten und Negations-Kreise beachten.',
          onOk: function () { box.innerHTML = circuitSvg(c, xv, true); x.timeout(next, x.reduce() ? 300 : 900); }
        });
      });
      steps.push(function (host, next) {
        host.appendChild(U.el('div', 'circwrap', circuitSvg(c, [false, false, false], false).replace(/<g class="cval">.*?<\/g>/g, '')));
        if (level === 3 && Math.random() < 0.5) {
          W.q(host, 'Für wie viele der 8 Eingabe-Belegungen ist <b>y = 1</b>?');
          W.num(host, x, 'Anzahl =', tt.split('').filter(function (v) { return v === '1'; }).length, { frac: false, note: 'Alle 8 Belegungen (000 bis 111) durchgehen oder den Ausdruck als Wahrheitstafel auswerten.', onOk: next });
          return;
        }
        W.q(host, 'Welcher boolesche Ausdruck beschreibt die Schaltung?');
        var right = exprC(c), rs = exprHtml(right), seen = {}, opts = [{ html: rs, ok: true }]; seen[rs] = 1; seen[tt] = 1;
        var g = 0;
        while (opts.length < 4 && g++ < 80) {
          var c2 = JSON.parse(JSON.stringify(c));
          var what = U.rnd(4);
          if (what === 0) c2.g1.t = U.pick(Object.keys(GT)); else if (what === 1) c2.g2.t = U.pick(Object.keys(GT)); else if (what === 2) c2.g3.t = U.pick(Object.keys(GT)); else c2.g1.neg[U.rnd(2)] = !c2.g1.neg[0];
          var t2 = ''; for (var m = 0; m < 8; m++) t2 += evalC(c2, [!!(m & 4), !!(m & 2), !!(m & 1)]).y ? 1 : 0;
          var s2 = exprHtml(exprC(c2));
          if (!seen[s2] && !seen[t2]) { seen[s2] = 1; seen[t2] = 1; opts.push({ html: s2 }); }
        }
        W.choice(host, x, U.shuffle(opts).map(function (o) { o.html = '<span class="expr">' + o.html + '</span>'; return o; }), { note: 'Jedes Gatter wird zu einem Teilausdruck: & → ∧, ≥1 → ∨, =1 → ⊕, Kreis → ¬.', onOk: next });
      });
      W.steps(board, x, steps);
    }
  });
})();
