/* Kapitel 2 – Mengen, Relationen und Abbildungen
   Venn-Malerei, Mengen-Werkstatt, Relations-Detektiv, Pfeil-Diagramm, Permutations-Karussell. */
(function () {
  'use strict';
  var MA = window.MA, U = MA.U, W = MA.W, M = MA.M, $ = U.$, $$ = U.$$;
  var NS = 'http://www.w3.org/2000/svg';

  function setStr(arr) {
    if (!arr.length) return '∅';
    return '{' + arr.slice().sort(function (a, b) { return a - b; }).map(M.n).join(', ') + '}';
  }

  /* =============== Venn-Malerei =============== */
  var OPS = { u: '∪', i: '∩', d: '\\' };
  function vgen(depth, names) {
    if (depth <= 0) return { s: U.pick(names) };
    var op = U.pick(['u', 'i', 'd']);
    var a = vgen(depth - 1, names), b = vgen(Math.random() < 0.6 ? 0 : depth - 1, names);
    return Math.random() < 0.5 ? { op: op, a: a, b: b } : { op: op, a: b, b: a };
  }
  function vev(e, inside) {
    if (e.s) return inside[e.s];
    var a = vev(e.a, inside), b = vev(e.b, inside);
    return e.op === 'u' ? a || b : e.op === 'i' ? a && b : a && !b;
  }
  function vstr(e, top) { if (e.s) return e.s; var s = vstr(e.a) + ' ' + OPS[e.op] + ' ' + vstr(e.b); return top ? s : '(' + s + ')'; }
  function vdup(e) { if (e.s) return false; return vstr(e.a) === vstr(e.b) || vdup(e.a) || vdup(e.b); }
  function vops(e, acc) { acc = acc || []; if (!e.s) { if (acc.indexOf(e.op) < 0) acc.push(e.op); vops(e.a, acc); vops(e.b, acc); } return acc; }
  var VNOTE = {
    u: 'A ∪ B (Vereinigung): alles, was in A oder in B liegt.',
    i: 'A ∩ B (Schnitt): nur, was in A und in B liegt.',
    d: 'A \\ B (Differenz): alles aus A, was nicht in B liegt.'
  };

  MA.register({
    id: 'venn', ch: 'mengen', name: 'Venn-Malerei', short: 'Mengenausdrücke einfärben', par: 45,
    how: 'Tippe die Flächen an, die zur Menge gehören, dann prüfen.',
    tip: '<b>Mengenoperationen:</b><br>A ∪ B = {x | x ∈ A ∨ x ∈ B}<br>A ∩ B = {x | x ∈ A ∧ x ∈ B}<br>A \\ B = {x | x ∈ A ∧ x ∉ B}<br>De Morgan: A \\ (B ∪ C) = (A \\ B) ∩ (A \\ C)<br>Tipp: von innen nach außen auswerten, erst die Klammer.',
    make: function (board, level, x) {
      var names = level === 1 ? ['A', 'B'] : ['A', 'B', 'C'];
      var e, target, tries = 0;
      do {
        e = vgen(level === 1 ? 1 : level === 2 ? 2 : 3, names);
        target = [];
        for (var m = 1; m < (1 << names.length); m++) {
          var ins = {}; names.forEach(function (n, i) { ins[n] = !!(m & (1 << i)); });
          if (vev(e, ins)) target.push(m);
        }
        tries++;
      } while (tries < 300 && (vdup(e) || !target.length || target.length === (1 << names.length) - 1 || (level > 1 && vstr(e).split(/[ABC]/).length - 1 < 3) || (level === 3 && vstr(e).split(/[ABC]/).length - 1 > 4)));
      W.q(board, 'Male die Menge <b class="expr">' + vstr(e, true) + '</b> an.');
      var C = names.length === 2
        ? [{ n: 'A', x: 135, y: 125, c: '#ffe08a' }, { n: 'B', x: 225, y: 125, c: '#5eead4' }]
        : [{ n: 'A', x: 140, y: 100, c: '#ffe08a' }, { n: 'B', x: 220, y: 100, c: '#5eead4' }, { n: 'C', x: 180, y: 170, c: '#ff9ad5' }];
      var R = 72, uid = 'v' + U.rnd(1e6);
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 360 ' + (names.length === 2 ? 250 : 260));
      svg.setAttribute('class', 'venn');
      svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Venn-Diagramm');
      var defs = '<defs>';
      C.forEach(function (c) {
        defs += '<clipPath id="' + uid + 'in' + c.n + '"><circle cx="' + c.x + '" cy="' + c.y + '" r="' + R + '"/></clipPath>';
        defs += '<mask id="' + uid + 'out' + c.n + '"><rect width="360" height="300" fill="#fff"/><circle cx="' + c.x + '" cy="' + c.y + '" r="' + R + '" fill="#000"/></mask>';
      });
      defs += '</defs>';
      var regs = '';
      for (var m = 1; m < (1 << names.length); m++) {
        var open = '', close = '';
        C.forEach(function (c, i) {
          if (m & (1 << i)) open += '<g clip-path="url(#' + uid + 'in' + c.n + ')">';
          else open += '<g mask="url(#' + uid + 'out' + c.n + ')">';
          close += '</g>';
        });
        regs += open + '<rect class="vreg" data-m="' + m + '" width="360" height="300"/>' + close;
      }
      var rims = C.map(function (c) {
        var lx = c.n === 'A' ? c.x - R * 0.85 : c.n === 'B' ? c.x + R * 0.85 : c.x;
        var ly = c.n === 'C' ? c.y + R + 18 : c.y - R * 0.78;
        return '<circle class="vrim" cx="' + c.x + '" cy="' + c.y + '" r="' + R + '" style="--vc:' + c.c + '"/><text class="vlab" x="' + lx + '" y="' + ly + '" style="fill:' + c.c + '">' + c.n + '</text>';
      }).join('');
      svg.innerHTML = defs + '<rect class="vuni" x="6" y="6" width="348" height="' + (names.length === 2 ? 238 : 248) + '" rx="18"/>' + regs + rims;
      var wrap = U.el('div', 'vennwrap'); wrap.appendChild(svg); board.appendChild(wrap);
      var on = {};
      x.budget(2);
      x.onReveal(function () {
        $$('.vreg', svg).forEach(function (r) { var mm = Number(r.dataset.m), want = target.indexOf(mm) >= 0; on[mm] = want; r.classList.toggle('on', want); });
        svg.classList.add('reveal');
      });
      svg.addEventListener('click', function (ev) {
        if (x.isDone()) return;
        var pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
        var p = pt.matrixTransform(svg.getScreenCTM().inverse());
        var mm = 0;
        C.forEach(function (c, i) { if ((p.x - c.x) * (p.x - c.x) + (p.y - c.y) * (p.y - c.y) <= R * R) mm |= 1 << i; });
        if (!mm) return;
        x.sfx.tap();
        on[mm] = !on[mm];
        $$('.vreg', svg).forEach(function (r) { if (Number(r.dataset.m) === mm) r.classList.toggle('on', on[mm]); });
        $$('.vreg', svg).forEach(function (r) { r.classList.remove('bad', 'miss'); });
      });
      W.checkBtn(board, 'Prüfen', function () {
        if (x.isDone()) return;
        var wrong = 0;
        $$('.vreg', svg).forEach(function (r) {
          var mm = Number(r.dataset.m), want = target.indexOf(mm) >= 0;
          if (!!on[mm] !== want) wrong++;
        });
        if (!wrong) { x.sfx.ok(); x.win(); return; }
        var ops = vops(e);
        x.shake(wrap);
        x.status(wrong === 1 ? 'Eine Fläche stimmt noch nicht.' : wrong + ' Flächen stimmen noch nicht.', 'bad');
        x.miss(VNOTE[ops[ops.length - 1]]);
      });
    }
  });

  /* =============== Mengen-Werkstatt =============== */
  function setDef(level) {
    var defs = [
      function () { var k = U.pick([5, 10, 17]); var r = []; for (var v = -5; v <= 9; v++) if (v * v < k) r.push(v); return { html: '{x ∈ ℤ | x² &lt; ' + k + '}', el: r }; },
      function () { var k = U.range(3, 7); return { html: '{x ∈ ℕ | x ≤ ' + k + '}', el: U.seq(k, 1) }; },
      function () { var k = U.range(2, 5); return { html: '{x ∈ ℕ₀ | x &lt; ' + k + '}', el: U.seq(k, 0) }; },
      function () {
        var a = U.range(-4, 2), b = a + U.range(3, 6), lo = U.pick(['[', '(']), hi = U.pick([']', ')']);
        var r = []; for (var v = -5; v <= 9; v++) if ((lo === '[' ? v >= a : v > a) && (hi === ']' ? v <= b : v < b)) r.push(v);
        return { html: lo + M.n(a) + '; ' + M.n(b) + hi + ' ∩ ℤ', el: r };
      },
      function () { var c = U.range(0, 4), r0 = U.range(2, 3); var r = []; for (var v = -5; v <= 9; v++) if (Math.abs(v - c) < r0) r.push(v); return { html: '{x ∈ ℤ | |x − ' + c + '| &lt; ' + r0 + '}', el: r }; },
      function () { var lo = U.range(-2, 0), hi = U.range(2, 4); var r = []; for (var k = lo; k <= hi; k++) r.push(2 * k); return { html: '{2k | k ∈ ℤ, ' + M.n(lo) + ' ≤ k ≤ ' + hi + '}', el: r }; },
      function () { var r = []; for (var v = 1; v <= 3; v++) r.push(v * v); return { html: '{y² | y ∈ ℕ, y ≤ 3}', el: r }; }
    ];
    if (level === 1) {
      var n = U.range(3, 5); var el = U.sample(U.seq(10, 0), n);
      return { html: setStr(el), el: el };
    }
    return U.pick(defs)();
  }
  MA.register({
    id: 'mengen', ch: 'mengen', name: 'Mengen-Werkstatt', short: 'Vereinigung, Schnitt, Differenz, Potenzmenge', par: 60,
    how: 'Tippe die Zahlen an, die in der gesuchten Menge liegen. Bei Anzahlen tippst du die Zahl ein.',
    tip: '<b>Mengen:</b><br>ℕ = {1, 2, 3, …}, ℕ₀ = ℕ ∪ {0}, ℤ = {…, −1, 0, 1, …}<br>[a; b) enthält a, aber nicht b.<br>|P(A)| = 2<sup>|A|</sup><br>|A × B| = |A| · |B|<br>P(A) ∩ P(B) = P(A ∩ B)',
    make: function (board, level, x) {
      var A, B, tries = 0;
      do { A = setDef(level); B = setDef(level); tries++; }
      while (tries < 100 && (A.html === B.html || A.el.length < 2 || B.el.length < 2 || A.el.length > 8 || B.el.length > 8));
      var lo = level === 1 ? 0 : -5, hi = 9;
      function inter(a, b) { return a.filter(function (v) { return b.indexOf(v) >= 0; }); }
      function uni(a, b) { return a.concat(b.filter(function (v) { return a.indexOf(v) < 0; })); }
      function diff(a, b) { return a.filter(function (v) { return b.indexOf(v) < 0; }); }
      var tasks = [
        { t: 'A ∪ B', r: uni(A.el, B.el), note: 'A ∪ B: alle Elemente, die in A oder B liegen.' },
        { t: 'A ∩ B', r: inter(A.el, B.el), note: 'A ∩ B: nur Elemente, die in beiden Mengen liegen.' },
        { t: 'A \\ B', r: diff(A.el, B.el), note: 'A \\ B: Elemente von A, die nicht in B liegen.' },
        { t: 'B \\ A', r: diff(B.el, A.el), note: 'B \\ A: Elemente von B, die nicht in A liegen.' }
      ].filter(function (t) { return t.r.length > 0; });
      var steps = U.sample(tasks, Math.min(level === 3 ? 2 : 3, tasks.length));
      var head = '<div class="defs"><span><b>A</b> = ' + A.html + '</span><span><b>B</b> = ' + B.html + '</span></div>';
      var fns = steps.map(function (t) {
        return function (host, next) {
          W.q(host, head + 'Bestimme <b class="expr">' + t.t + '</b>.');
          var chips = U.el('div', 'numchips'), sel = {};
          for (var v = lo; v <= hi; v++) (function (v) {
            var b = U.el('button', 'nchip', M.n(v)); b.type = 'button';
            b.addEventListener('click', function () { if (x.isDone()) return; x.sfx.tap(); sel[v] = !sel[v]; b.classList.toggle('on', sel[v]); b.classList.remove('bad', 'miss'); });
            b._v = v; chips.appendChild(b);
          })(v);
          host.appendChild(chips);
          x.budget(2);
          x.onReveal(function () { $$('.nchip', chips).forEach(function (b) { var want = t.r.indexOf(b._v) >= 0; if (!!sel[b._v] !== want) b.classList.add('reveal'); sel[b._v] = want; b.classList.toggle('on', want); }); });
          var out = U.el('p', 'setout'); host.appendChild(out);
          W.checkBtn(host, 'Prüfen', function () {
            var pick = Object.keys(sel).filter(function (k) { return sel[k]; }).map(Number);
            if (x.isDone()) return;
            var bad = 0;
            $$('.nchip', chips).forEach(function (b) { var want = t.r.indexOf(b._v) >= 0; if (!!sel[b._v] !== want) bad++; });
            if (bad) { x.shake(chips); x.status(bad === 1 ? 'Eine Zahl ist falsch gewählt oder fehlt.' : bad + ' Zahlen sind falsch gewählt oder fehlen.', 'bad'); x.miss(t.note); return; }
            x.sfx.ok(); out.textContent = t.t + ' = ' + setStr(pick);
            x.timeout(next, x.reduce() ? 200 : 700);
          });
        };
      });
      if (level >= 2) {
        fns.push(function (host, next) {
          var kind = U.pick(level === 2 ? ['P', 'X'] : ['P', 'X', 'PP']);
          var ia = inter(A.el, B.el).length;
          var q = kind === 'P' ? ['|P(A)|', Math.pow(2, A.el.length), '|P(A)| = 2^|A|: jede Teilmenge entscheidet für jedes Element „drin oder nicht“.']
            : kind === 'X' ? ['|A × B|', A.el.length * B.el.length, '|A × B| = |A| · |B| (alle geordneten Paare).']
              : ['|P(A) ∩ P(B)|', Math.pow(2, ia), 'P(A) ∩ P(B) = P(A ∩ B), also |P(A) ∩ P(B)| = 2^|A ∩ B|.'];
          W.q(host, head + 'Wie groß ist <b class="expr">' + q[0] + '</b>?');
          W.num(host, x, q[0] + ' =', q[1], { note: q[2], onOk: next, frac: false });
        });
      }
      W.steps(board, x, fns);
    }
  });

  /* =============== Relations-Detektiv =============== */
  function relProps(R, n) {
    var has = function (a, b) { return !!R[a + ',' + b]; };
    var E = U.seq(n, 1), refl = true, sym = true, anti = true, trans = true, lin = true;
    E.forEach(function (a) {
      if (!has(a, a)) refl = false;
      E.forEach(function (b) {
        if (has(a, b) && !has(b, a)) sym = false;
        if (a !== b && has(a, b) && has(b, a)) anti = false;
        if (!has(a, b) && !has(b, a)) lin = false;
        E.forEach(function (c) { if (has(a, b) && has(b, c) && !has(a, c)) trans = false; });
      });
    });
    return { refl: refl, sym: sym, anti: anti, trans: trans, lin: lin };
  }
  function genRel(n, kind) {
    var R = {}, E = U.seq(n, 1);
    if (kind === 'equiv') {
      var lab = E.map(function () { return U.rnd(n - 1); });
      if (new Set(lab).size === n) lab[1] = lab[0];
      E.forEach(function (a, i) { E.forEach(function (b, j) { if (lab[i] === lab[j]) R[a + ',' + b] = 1; }); });
    } else if (kind === 'order' || kind === 'total') {
      var perm = U.shuffle(E.slice());
      E.forEach(function (a) { R[a + ',' + a] = 1; });
      for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) if (kind === 'total' || Math.random() < 0.45) R[perm[i] + ',' + perm[j]] = 1;
      /* transitiver Abschluss */
      for (var k = 0; k < n; k++) E.forEach(function (a) { E.forEach(function (b) { E.forEach(function (c) { if (R[a + ',' + b] && R[b + ',' + c]) R[a + ',' + c] = 1; }); }); });
    } else {
      E.forEach(function (a) { E.forEach(function (b) { if (Math.random() < 0.35) R[a + ',' + b] = 1; }); });
      if (Math.random() < 0.5) E.forEach(function (a) { R[a + ',' + a] = 1; });
    }
    return R;
  }
  function relClass(p) {
    if (p.refl && p.sym && p.trans) return 'equiv';
    if (p.refl && p.anti && p.trans) return p.lin ? 'total' : 'order';
    return 'none';
  }
  var PNOTE = {
    refl: 'Reflexiv: (a, a) ∈ R für alle a ∈ M, also die ganze Diagonale.',
    sym: 'Symmetrisch: mit (a, b) ist immer auch (b, a) in R (Spiegelung an der Diagonale).',
    anti: 'Antisymmetrisch: aus (a, b) ∈ R und (b, a) ∈ R folgt a = b.',
    trans: 'Transitiv: aus (a, b) ∈ R und (b, c) ∈ R folgt (a, c) ∈ R.'
  };
  MA.register({
    id: 'relation', ch: 'mengen', name: 'Relations-Detektiv', short: 'reflexiv, symmetrisch, transitiv …', par: 70,
    how: 'Lies die Relation aus der Matrix ab (Zeile a, Spalte b markiert = aRb) und bestimme ihre Eigenschaften.',
    tip: '<b>Eigenschaften einer Relation R auf M:</b><br>reflexiv: aRa für alle a<br>symmetrisch: aRb ⇒ bRa<br>antisymmetrisch: aRb ∧ bRa ⇒ a = b<br>transitiv: aRb ∧ bRc ⇒ aRc<br><b>Äquivalenzrelation</b> = reflexiv + symmetrisch + transitiv<br><b>Halbordnung</b> = reflexiv + antisymmetrisch + transitiv<br><b>Vollordnung</b> = Halbordnung, in der alle Elemente vergleichbar sind.',
    make: function (board, level, x) {
      var n = level === 1 ? 3 : 4;
      var kinds = level === 3 ? ['equiv', 'order', 'total'] : ['equiv', 'order', 'total', 'none', 'none'];
      var R, p, cls, kind, tries = 0;
      do { kind = U.pick(kinds); R = genRel(n, kind); p = relProps(R, n); cls = relClass(p); tries++; }
      while (tries < 200 && (cls !== kind && !(kind === 'none' && cls === 'none') || Object.keys(R).length === n));
      var E = U.seq(n, 1);
      var pairs = []; E.forEach(function (a) { E.forEach(function (b) { if (R[a + ',' + b]) pairs.push('(' + a + ', ' + b + ')'); }); });
      var matrix = '<table class="relm"><tr><th>R</th>' + E.map(function (b) { return '<th>' + b + '</th>'; }).join('') + '</tr>' +
        E.map(function (a) { return '<tr><th>' + a + '</th>' + E.map(function (b) { return '<td class="' + (R[a + ',' + b] ? 'on' : '') + (a === b ? ' dg' : '') + '">' + (R[a + ',' + b] ? '<i></i>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
      var head = '<div class="relhead">' + matrix + '<p class="rellist">M = {' + E.join(', ') + '}<br>R = {' + pairs.join(', ') + '}</p></div>';
      var steps = [function (host, next) {
        W.q(host, head + 'Welche Eigenschaften hat R? Markiere alle zutreffenden.');
        var props = [['refl', 'reflexiv'], ['sym', 'symmetrisch'], ['anti', 'antisymmetrisch'], ['trans', 'transitiv']];
        var box = U.el('div', 'toggles'), sel = {};
        props.forEach(function (pp) {
          var b = U.el('button', 'tog', U.icon('i-check') + '<span>' + pp[1] + '</span>'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () { if (x.isDone()) return; x.sfx.tap(); sel[pp[0]] = !sel[pp[0]]; b.setAttribute('aria-pressed', String(!!sel[pp[0]])); b.classList.remove('bad'); });
          b._k = pp[0]; box.appendChild(b);
        });
        host.appendChild(box);
        x.budget(2);
        x.onReveal(function () { $$('.tog', box).forEach(function (b) { if (!!sel[b._k] !== p[b._k]) b.classList.add('reveal'); sel[b._k] = p[b._k]; b.setAttribute('aria-pressed', String(!!p[b._k])); }); });
        W.checkBtn(host, 'Prüfen', function () {
          if (x.isDone()) return;
          var wrong = [];
          $$('.tog', box).forEach(function (b) { if (!!sel[b._k] !== p[b._k]) wrong.push(b._k); });
          if (wrong.length) { x.shake(box); x.status(wrong.length === 1 ? 'Eine Eigenschaft ist falsch eingeschätzt.' : wrong.length + ' Eigenschaften sind falsch eingeschätzt.', 'bad'); x.miss(PNOTE[wrong[0]]); return; }
          x.sfx.ok(); x.timeout(next, 300);
        });
      }];
      if (level >= 2) steps.push(function (host, next) {
        W.q(host, head + 'Was für eine Relation ist R?');
        var note = 'Äquivalenzrelation: reflexiv, symmetrisch, transitiv. Halbordnung: reflexiv, antisymmetrisch, transitiv. Vollordnung: zusätzlich sind je zwei Elemente vergleichbar.';
        W.choice(host, x, [
          { html: 'Äquivalenzrelation', ok: cls === 'equiv' },
          { html: 'Halbordnung (nicht linear)', ok: cls === 'order' },
          { html: 'Vollordnung (lineare Ordnung)', ok: cls === 'total' },
          { html: 'Weder noch', ok: cls === 'none' }
        ], { note: note, cols: 2, onOk: next });
      });
      if (level === 3 && cls === 'equiv') steps.push(function (host, next) {
        var k = U.pick(E), cl = E.filter(function (b) { return R[k + ',' + b]; });
        W.q(host, head + 'Bestimme die Äquivalenzklasse <b class="expr">[' + k + ']<sub>R</sub></b>.');
        pickElems(host, x, E, cl, '[a]_R = {b ∈ M | aRb}: alle Elemente, die zu a in Relation stehen (Zeile a in der Matrix).', next);
      });
      if (level === 3 && cls !== 'equiv') steps.push(function (host, next) {
        var minimal = E.filter(function (m) { return E.every(function (y) { return y === m || !R[y + ',' + m]; }); });
        W.q(host, head + 'Welche Elemente sind <b>minimal</b>? (kein anderes Element liegt „darunter“)');
        pickElems(host, x, E, minimal, 'x ist minimal, wenn es kein y ≠ x mit y ≼ x gibt (Spalte x hat außer der Diagonale keinen Eintrag).', next);
      });
      W.steps(board, x, steps);
    }
  });
  function pickElems(host, x, E, want, note, next) {
    var chips = U.el('div', 'numchips'), sel = {};
    E.forEach(function (v) {
      var b = U.el('button', 'nchip', String(v)); b.type = 'button'; b._v = v;
      b.addEventListener('click', function () { if (x.isDone()) return; x.sfx.tap(); sel[v] = !sel[v]; b.classList.toggle('on', sel[v]); b.classList.remove('bad', 'miss'); });
      chips.appendChild(b);
    });
    host.appendChild(chips);
    x.budget(2);
    x.onReveal(function () { $$('.nchip', chips).forEach(function (b) { var w = want.indexOf(b._v) >= 0; if (!!sel[b._v] !== w) b.classList.add('reveal'); sel[b._v] = w; b.classList.toggle('on', w); }); });
    W.checkBtn(host, 'Prüfen', function () {
      if (x.isDone()) return;
      var bad = 0;
      $$('.nchip', chips).forEach(function (b) { var w = want.indexOf(b._v) >= 0; if (!!sel[b._v] !== w) bad++; });
      if (bad) { x.shake(chips); x.status(bad === 1 ? 'Ein Element ist falsch gewählt oder fehlt.' : bad + ' Elemente sind falsch gewählt oder fehlen.', 'bad'); x.miss(note); return; }
      x.sfx.ok(); x.timeout(next, 300);
    });
  }

  /* =============== Pfeil-Diagramm =============== */
  var FTYPES = [
    { k: 'nofunc', html: 'Keine Funktion' },
    { k: 'none', html: 'Funktion, weder injektiv noch surjektiv' },
    { k: 'inj', html: 'Injektiv, nicht surjektiv' },
    { k: 'surj', html: 'Surjektiv, nicht injektiv' },
    { k: 'bij', html: 'Bijektiv' }
  ];
  var FNOTE = {
    nofunc: 'Funktion: jedem Element der Definitionsmenge wird genau ein Element zugeordnet (genau ein Pfeil geht los).',
    none: 'Injektiv: jedes Ziel wird höchstens einmal getroffen. Surjektiv: jedes Ziel wird mindestens einmal getroffen.',
    inj: 'Injektiv: keine zwei Pfeile treffen dasselbe Ziel. Surjektiv wäre: jedes Ziel wird getroffen.',
    surj: 'Surjektiv: jedes Ziel wird mindestens einmal getroffen (Mehrfachtreffer erlaubt).',
    bij: 'Bijektiv = injektiv und surjektiv: jedes Ziel wird genau einmal getroffen.'
  };
  function genMap(kind) {
    var n, m, arrows = [];
    if (kind === 'bij') { n = m = U.range(3, 4); var p = U.shuffle(U.seq(m)); for (var i = 0; i < n; i++) arrows.push([i, p[i]]); }
    else if (kind === 'inj') { n = U.range(2, 3); m = n + 1; var q = U.shuffle(U.seq(m)); for (i = 0; i < n; i++) arrows.push([i, q[i]]); }
    else if (kind === 'surj') { m = U.range(2, 3); n = m + 1; var r = U.shuffle(U.seq(n)); for (i = 0; i < n; i++) arrows.push([r[i], i < m ? i : U.rnd(m)]); }
    else if (kind === 'none') { n = U.range(3, 4); m = n; var hit = U.rnd(m); for (i = 0; i < n; i++) arrows.push([i, i === 0 ? hit : i === 1 ? hit : U.rnd(m)]); }
    else { n = U.range(3, 4); m = U.range(3, 4); for (i = 0; i < n; i++) arrows.push([i, U.rnd(m)]); if (Math.random() < 0.5) arrows.splice(U.rnd(n), 1); else arrows.push([U.rnd(n), U.rnd(m)]); }
    var seen = {};
    arrows = arrows.filter(function (a) { var k = a[0] + ',' + a[1]; if (seen[k]) return false; seen[k] = 1; return true; });
    return { n: n, m: m, arrows: arrows };
  }
  function classify(f) {
    var out = U.seq(f.n).map(function (i) { return f.arrows.filter(function (a) { return a[0] === i; }).map(function (a) { return a[1]; }); });
    if (out.some(function (o) { return o.length !== 1 || (o.length === 2 && o[0] === o[1]); })) return 'nofunc';
    var hits = U.seq(f.m).map(function (j) { return out.filter(function (o) { return o[0] === j; }).length; });
    var inj = hits.every(function (h) { return h <= 1; }), surj = hits.every(function (h) { return h >= 1; });
    return inj && surj ? 'bij' : inj ? 'inj' : surj ? 'surj' : 'none';
  }
  function mapSvg(f) {
    var H = Math.max(f.n, f.m) * 46 + 24, L = 'abcdef', s = '<svg class="arrows" viewBox="0 0 300 ' + H + '" role="img" aria-label="Pfeildiagramm">';
    s += '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" fill="#ffe08a"/></marker></defs>';
    s += '<rect x="20" y="6" width="70" height="' + (H - 12) + '" rx="30" class="ablob"/><rect x="210" y="6" width="70" height="' + (H - 12) + '" rx="30" class="ablob"/>';
    var ly = function (i, k) { return 12 + (H - 24) * (i + 0.5) / k; };
    f.arrows.forEach(function (a) { s += '<line x1="70" y1="' + ly(a[0], f.n) + '" x2="222" y2="' + ly(a[1], f.m) + '" class="arw" marker-end="url(#ah)"/>'; });
    for (var i = 0; i < f.n; i++) s += '<circle cx="55" cy="' + ly(i, f.n) + '" r="15" class="anode"/><text x="55" y="' + (ly(i, f.n) + 5) + '" class="atxt">' + (i + 1) + '</text>';
    for (var j = 0; j < f.m; j++) s += '<circle cx="245" cy="' + ly(j, f.m) + '" r="15" class="anode b"/><text x="245" y="' + (ly(j, f.m) + 5) + '" class="atxt">' + L[j] + '</text>';
    return s + '</svg>';
  }
  var REAL = [
    { f: 'f: ℝ → ℝ, x ↦ x²', k: 'none', note: 'x² ist nicht injektiv (f(−1) = f(1)) und nicht surjektiv auf ℝ (keine negativen Werte).' },
    { f: 'f: ℝ → ℝ, x ↦ x³', k: 'bij', note: 'x³ ist streng monoton und nimmt jeden reellen Wert an, also bijektiv.' },
    { f: 'f: ℝ → ℝ, x ↦ eˣ', k: 'inj', note: 'eˣ ist streng monoton (injektiv), trifft aber keine Werte ≤ 0 (nicht surjektiv auf ℝ).' },
    { f: 'f: ℝ → (0; ∞), x ↦ eˣ', k: 'bij', note: 'eˣ: ℝ → (0; ∞) ist bijektiv, die Umkehrfunktion ist ln.' },
    { f: 'f: ℝ → ℝ, x ↦ 2x + 1', k: 'bij', note: 'Geraden mit Steigung ≠ 0 sind bijektiv auf ℝ.' },
    { f: 'f: ℝ → ℝ, x ↦ x³ − x', k: 'surj', note: 'x³ − x nimmt jeden Wert an (surjektiv), aber f(−1) = f(0) = f(1) = 0 (nicht injektiv).' },
    { f: 'f: [0; ∞) → [0; ∞), x ↦ x²', k: 'bij', note: 'Auf [0; ∞) ist x² streng monoton und trifft jeden Wert ≥ 0: bijektiv.' },
    { f: 'f: ℝ → ℝ, x ↦ |x|', k: 'none', note: '|x| ist nicht injektiv (|−2| = |2|) und nicht surjektiv auf ℝ.' },
    { f: 'f: (0; ∞) → ℝ, x ↦ ln x', k: 'bij', note: 'ln: (0; ∞) → ℝ ist streng monoton und trifft jeden reellen Wert.' },
    { f: 'f: ℤ → ℤ, x ↦ 2x', k: 'inj', note: '2x ist injektiv auf ℤ, trifft aber keine ungeraden Zahlen.' },
    { f: 'f: ℝ → ℝ, x ↦ sin x', k: 'none', note: 'sin ist periodisch (nicht injektiv) und nimmt nur Werte in [−1; 1] an (nicht surjektiv auf ℝ).' }
  ];
  MA.register({
    id: 'abbildung', ch: 'mengen', name: 'Pfeil-Diagramm', short: 'Funktion? Injektiv? Surjektiv?', par: 45,
    how: 'Bestimme, ob eine Funktion vorliegt und ob sie injektiv, surjektiv oder bijektiv ist.',
    tip: '<b>Abbildungen f: A → B</b><br>Funktion: von jedem a ∈ A geht genau ein Pfeil los.<br>Injektiv: jedes b ∈ B wird höchstens einmal getroffen.<br>Surjektiv: jedes b ∈ B wird mindestens einmal getroffen.<br>Bijektiv: genau einmal, dann gibt es f<sup>−1</sup>.',
    make: function (board, level, x) {
      var fns = [];
      var kinds = U.shuffle(['nofunc', 'none', 'inj', 'surj', 'bij']);
      for (var s = 0; s < 3; s++) (function (s) {
        fns.push(function (host, next) {
          if (level === 3 && s === 2) {
            var r = U.pick(REAL);
            W.q(host, 'Welche Eigenschaften hat <b class="expr">' + r.f + '</b>?');
            W.choice(host, x, FTYPES.slice(1).map(function (t) { return { html: t.html, ok: t.k === r.k }; }), { note: r.note, onOk: next });
            return;
          }
          var f, k, tries = 0;
          do { f = genMap(kinds[s]); k = classify(f); tries++; } while (tries < 50 && k !== kinds[s]);
          if (level >= 2 && s === 1) {
            var L = 'abcdef';
            W.q(host, 'A = {' + U.seq(f.n, 1).join(', ') + '}, B = {' + L.slice(0, f.m).split('').join(', ') + '}<br>R = {' + f.arrows.map(function (a) { return '(' + (a[0] + 1) + ', ' + L[a[1]] + ')'; }).join(', ') + '} ⊆ A × B<br>Was ist R?');
          } else {
            W.q(host, 'Was zeigt dieses Pfeildiagramm von A nach B?');
            host.appendChild(U.el('div', 'arrowwrap', mapSvg(f)));
          }
          W.choice(host, x, FTYPES.map(function (t) { return { html: t.html, ok: t.k === k }; }), { note: FNOTE[k], onOk: next });
        });
      })(s);
      W.steps(board, x, fns);
    }
  });

  /* =============== Permutations-Karussell =============== */
  function cycles(p) { /* p: Array, p[i] = Bild von i+1 */
    var n = p.length, seen = [], out = [];
    for (var i = 1; i <= n; i++) {
      if (seen[i] || p[i - 1] === i) { seen[i] = 1; continue; }
      var c = [], j = i;
      while (!seen[j]) { seen[j] = 1; c.push(j); j = p[j - 1]; }
      out.push(c);
    }
    return out;
  }
  function cycStr(p) { var c = cycles(p); return c.length ? c.map(function (z) { return '(' + z.join(' ') + ')'; }).join('') : 'id'; }
  function inv(p) { var q = []; p.forEach(function (v, i) { q[v - 1] = i + 1; }); return q; }
  function comp(t, s) { return s.map(function (v) { return t[v - 1]; }); } /* (t ∘ s)(x) = t(s(x)) */
  function twoLine(p, name) {
    return '<span class="twoline"><span class="tl-n">' + name + ' =</span><table class="tl"><tr>' + p.map(function (v, i) { return '<td>' + (i + 1) + '</td>'; }).join('') + '</tr><tr>' + p.map(function (v) { return '<td>' + v + '</td>'; }).join('') + '</tr></table></span>';
  }
  function randPerm(n) { var p; do { p = U.shuffle(U.seq(n, 1)); } while (cycles(p).length === 0 || p.filter(function (v, i) { return v === i + 1; }).length > n - 3); return p; }
  function fillRow(host, x, n, want, note, next, label) {
    var t = U.el('table', 'tl fill');
    t.innerHTML = '<tr>' + U.seq(n, 1).map(function (i) { return '<td>' + i + '</td>'; }).join('') + '</tr><tr>' + U.seq(n, 1).map(function () { return '<td><span></span></td>'; }).join('') + '</tr>';
    var wrap = U.el('div', 'twoline', '<span class="tl-n">' + label + ' =</span>'); wrap.appendChild(t); host.appendChild(wrap);
    var slots = $$('tr:last-child td span', t).map(function (el) { return { el: el }; });
    W.slots(host, x, slots, U.seq(n, 1));
    W.checkBtn(host, 'Prüfen', function () {
      if (slots.some(function (s) { return s.v == null; })) { x.status('Bitte alle Felder füllen.', 'warn'); return; }
      var bad = 0;
      slots.forEach(function (s, i) { if (s.v !== want[i]) { bad++; s.el.classList.add('bad'); } else { s.el.classList.add('good'); s.lock = true; } });
      if (bad) { x.miss(note); x.shake(wrap); x.status(bad === 1 ? 'Ein Eintrag stimmt nicht.' : bad + ' Einträge stimmen nicht.', 'bad'); return; }
      x.sfx.ok(); x.timeout(next, 400);
    });
  }
  MA.register({
    id: 'permutation', ch: 'mengen', name: 'Permutations-Karussell', short: 'Zyklen, Inverse, Verkettung', par: 70,
    how: 'Lies Permutationen in Matrix- und Zyklenschreibweise und rechne mit ihnen.',
    tip: '<b>Permutationen in S<sub>n</sub>:</b><br>Matrixform: oben x, unten σ(x).<br>Zyklus (1 3 4): 1 ↦ 3 ↦ 4 ↦ 1, nicht genannte Zahlen bleiben fest.<br>Inverse: Zeilen tauschen und sortieren (Zyklen rückwärts lesen).<br>Verkettung: (τ ∘ σ)(x) = τ(σ(x)), also <b>erst σ, dann τ</b>.',
    make: function (board, level, x) {
      var n = level === 1 ? 4 : 5;
      var s = randPerm(n), t = randPerm(n);
      var steps = [
        function (host, next) {
          W.q(host, twoLine(s, 'σ') + '<br>Wie lautet σ in Zyklenschreibweise?');
          var right = cycStr(s), opts = [right], cands = [cycStr(inv(s)), cycStr(randPerm(n)), cycStr(randPerm(n)), cycStr(comp(s, s)), cycStr(randPerm(n))];
          cands.forEach(function (c) { if (opts.indexOf(c) < 0 && opts.length < 4) opts.push(c); });
          W.choice(host, x, U.shuffle(opts).map(function (o) { return { html: '<span class="expr">' + o + '</span>', ok: o === right }; }), { note: 'Zyklus ablesen: bei 1 starten, dem Bild folgen (1 ↦ σ(1) ↦ …), bis man wieder bei 1 ist. Fixpunkte weglassen.', cols: 2, onOk: next });
        },
        function (host, next) {
          W.q(host, twoLine(s, 'σ') + '<br>Fülle die untere Zeile von <b>σ<sup>−1</sup></b> aus.');
          fillRow(host, x, n, inv(s), 'Inverse: Wenn σ(a) = b, dann σ⁻¹(b) = a. Suche in der unteren Zeile von σ die Zahl und lies oben ab.', next, 'σ<sup>−1</sup>');
        }
      ];
      if (level >= 2) steps.push(function (host, next) {
        W.q(host, twoLine(s, 'σ') + ' <span class="tl-n">τ = ' + cycStr(t) + '</span><br>Berechne <b>τ ∘ σ</b> (erst σ, dann τ).');
        fillRow(host, x, n, comp(t, s), 'Verkettung: (τ ∘ σ)(x) = τ(σ(x)). Erst σ anwenden, dann τ.', next, 'τ ∘ σ');
      });
      if (level === 3) steps.push(function (host, next) {
        var set = U.sample(U.seq(n, 1), 3).sort();
        var img = set.map(function (v) { return s[v - 1]; }).sort();
        var pre = U.seq(n, 1).filter(function (v) { return set.indexOf(s[v - 1]) >= 0; });
        var askPre = Math.random() < 0.5;
        W.q(host, twoLine(s, 'σ') + '<br>Bestimme das <b>' + (askPre ? 'Urbild' : 'Bild') + '</b> von {' + set.join(', ') + '} unter σ.');
        pickElems(host, x, U.seq(n, 1), askPre ? pre : img, askPre ? 'Urbild σ⁻¹(M) = {x | σ(x) ∈ M}: alle x, deren Bild in M liegt.' : 'Bild σ(M) = {σ(x) | x ∈ M}: die Bilder der Elemente von M.', next);
      });
      W.steps(board, x, steps);
    }
  });
})();
