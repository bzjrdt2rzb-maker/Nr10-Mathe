/* Kapitel 1 – Aussagen, Logik und Beweise
   Wahrheitstafel, Äquivalenz-Paare, Schluss-Detektiv (inkl. Quantoren), Induktions-Baukasten.
   Enthält die kleine Logik-Maschine MA.L, die auch Kapitel 6 nutzt. */
(function () {
  'use strict';
  var MA = window.MA, U = MA.U, W = MA.W, $$ = U.$$;

  /* ---------- Logik-Maschine ---------- */
  var SYM = { and: '∧', or: '∨', imp: '→', iff: '↔', xor: '⊕', nand: '⊼', nor: '⊽' };
  var L = {
    v: function (n) { return { op: 'var', n: n }; },
    c: function (v) { return { op: 'const', v: !!v }; },
    not: function (a) { return { op: 'not', a: a }; },
    bin: function (op, a, b) { return { op: op, a: a, b: b }; },
    and: function (a, b) { return L.bin('and', a, b); },
    or: function (a, b) { return L.bin('or', a, b); },
    imp: function (a, b) { return L.bin('imp', a, b); },
    iff: function (a, b) { return L.bin('iff', a, b); },
    ev: function (e, env) {
      switch (e.op) {
        case 'var': return !!env[e.n];
        case 'const': return e.v;
        case 'not': return !L.ev(e.a, env);
        case 'and': return L.ev(e.a, env) && L.ev(e.b, env);
        case 'or': return L.ev(e.a, env) || L.ev(e.b, env);
        case 'imp': return !L.ev(e.a, env) || L.ev(e.b, env);
        case 'iff': return L.ev(e.a, env) === L.ev(e.b, env);
        case 'xor': return L.ev(e.a, env) !== L.ev(e.b, env);
        case 'nand': return !(L.ev(e.a, env) && L.ev(e.b, env));
        case 'nor': return !(L.ev(e.a, env) || L.ev(e.b, env));
      }
      return false;
    },
    /* Text mit Klammern; consts: ['w','f'] oder ['1','0'] */
    str: function (e, top, consts) {
      consts = consts || ['w', 'f'];
      switch (e.op) {
        case 'var': return e.n;
        case 'const': return e.v ? consts[0] : consts[1];
        case 'not': return '¬' + L.str(e.a, false, consts);
      }
      var s = L.str(e.a, false, consts) + ' ' + SYM[e.op] + ' ' + L.str(e.b, false, consts);
      return top ? s : '(' + s + ')';
    },
    vars: function (e, acc) {
      acc = acc || {};
      if (e.op === 'var') acc[e.n] = 1;
      if (e.a) L.vars(e.a, acc); if (e.b) L.vars(e.b, acc);
      return Object.keys(acc).sort();
    },
    /* Wahrheitstafel als Bitstring über die Variablen names */
    table: function (e, names) {
      var n = names.length, out = '';
      for (var r = 0; r < (1 << n); r++) {
        var env = {};
        names.forEach(function (v, i) { env[v] = !((r >> (n - 1 - i)) & 1); });
        out += L.ev(e, env) ? '1' : '0';
      }
      return out;
    },
    rows: function (names) {
      var n = names.length, rows = [];
      for (var r = 0; r < (1 << n); r++) { var env = {}; names.forEach(function (v, i) { env[v] = !((r >> (n - 1 - i)) & 1); }); rows.push(env); }
      return rows;
    },
    gen: function (depth, names, ops) {
      if (depth <= 0) { var v = L.v(U.pick(names)); return Math.random() < 0.3 ? L.not(v) : v; }
      if (Math.random() < 0.15) return L.not(L.gen(depth - 1, names, ops));
      var op = U.pick(ops);
      var d2 = Math.random() < 0.5 ? depth - 1 : U.rnd(depth);
      return Math.random() < 0.5 ? L.bin(op, L.gen(depth - 1, names, ops), L.gen(d2, names, ops)) : L.bin(op, L.gen(d2, names, ops), L.gen(depth - 1, names, ops));
    },
    dup: function (e) { if (!e.b) return e.a ? L.dup(e.a) : false; return L.str(e.a) === L.str(e.b) || L.str(e.a) === '¬' + L.str(e.b) || L.str(e.b) === '¬' + L.str(e.a) || L.dup(e.a) || L.dup(e.b); },
    size: function (e) { return e.op === 'var' || e.op === 'const' ? 1 : 1 + L.size(e.a) + (e.b ? L.size(e.b) : 0); }
  };
  MA.L = L;

  var OPNOTE = {
    and: 'A ∧ B ist nur wahr, wenn A und B beide wahr sind.',
    or: 'A ∨ B ist nur falsch, wenn A und B beide falsch sind.',
    imp: 'A → B ist nur falsch, wenn A wahr und B falsch ist („aus Wahrem folgt nie Falsches“).',
    iff: 'A ↔ B ist genau dann wahr, wenn A und B denselben Wahrheitswert haben.',
    not: '¬A dreht den Wahrheitswert von A um.'
  };

  /* =============== Wahrheitstafel =============== */
  MA.register({
    id: 'wahrheitstafel', ch: 'logik', name: 'Wahrheitstafel', short: 'Spalten mit w und f füllen', par: 60,
    how: 'Tippe die leeren Felder an, bis w (wahr) oder f (falsch) dasteht, dann prüfen.',
    tip: '<b>w/f-Regeln:</b><br>A ∧ B: nur w, wenn beide w.<br>A ∨ B: nur f, wenn beide f.<br>A → B: nur f bei w → f.<br>A ↔ B: w bei gleichem Wert.<br>¬A: Wert umdrehen.<br>Zeilenzahl: 2<sup>n</sup> bei n Variablen.',
    make: function (board, level, x) {
      var names = level === 1 ? ['A', 'B'] : level === 2 ? U.pick([['A', 'B'], ['A', 'B', 'C']]) : ['A', 'B', 'C'];
      var ops = level === 1 ? ['and', 'or', 'imp', 'iff'] : ['and', 'or', 'imp', 'iff'];
      var depth = level === 1 ? 1 : 2, e, tb, tries = 0;
      do {
        e = L.gen(depth, names, ops);
        if (e.op === 'not' && level > 1) continue;
        tb = L.table(e, names);
        tries++;
      } while (tries < 200 && (L.dup(e) || /^0+$|^1+$/.test(tb) || L.vars(e).length < names.length || e.op === 'var' || L.size(e) > (level === 3 ? 9 : 7) || (level > 1 && L.size(e) < 5)));
      /* Spalten: Teilausdrücke (ab Mittel) + Gesamtausdruck */
      var cols = [];
      if (level > 1) {
        [e.a, e.b].forEach(function (s) { if (s && s.op !== 'var' && !(s.op === 'not' && s.a.op === 'var' && level === 3)) cols.push(s); });
        if (level === 3 && e.op === 'not' && e.a.op !== 'var') cols.push(e.a);
      }
      cols.push(e);
      var rows = L.rows(names);
      W.q(board, 'Fülle die Wahrheitstafel für <b class="expr">' + L.str(e, true) + '</b>');
      var wrap = U.el('div', 'ttwrap');
      var t = U.el('table', 'tt');
      var head = '<tr>' + names.map(function (n) { return '<th class="tv">' + n + '</th>'; }).join('') +
        cols.map(function (c, i) { return '<th class="' + (i === cols.length - 1 ? 'tres' : 'thelp') + '">' + L.str(c, true) + '</th>'; }).join('') + '</tr>';
      var body = rows.map(function (env, r) {
        return '<tr>' + names.map(function (n) { return '<td class="tv ' + (env[n] ? 'w' : 'f') + '">' + (env[n] ? 'w' : 'f') + '</td>'; }).join('') +
          cols.map(function (c, ci) { return '<td><button type="button" class="tcell" data-r="' + r + '" data-c="' + ci + '" aria-label="Zeile ' + (r + 1) + ', Spalte ' + U.esc(L.str(c, true)) + '">?</button></td>'; }).join('') + '</tr>';
      }).join('');
      t.innerHTML = '<thead>' + head + '</thead><tbody>' + body + '</tbody>';
      wrap.appendChild(t); board.appendChild(wrap);
      var cells = $$('.tcell', t);
      x.budget(2);
      x.onReveal(function () {
        cells.forEach(function (b) {
          var want = L.ev(cols[Number(b.dataset.c)], rows[Number(b.dataset.r)]) ? 'w' : 'f';
          if (b.dataset.v !== want) b.classList.add('reveal');
          b.dataset.v = want; b.textContent = want; b.classList.toggle('w', want === 'w'); b.classList.toggle('f', want === 'f');
        });
      });
      cells.forEach(function (b) {
        b.addEventListener('click', function () {
          if (x.isDone() || b.classList.contains('good')) return;
          x.sfx.tap();
          var v = b.dataset.v === 'w' ? 'f' : 'w';
          b.dataset.v = v; b.textContent = v; b.classList.remove('bad');
          b.classList.toggle('w', v === 'w'); b.classList.toggle('f', v === 'f');
        });
      });
      W.checkBtn(board, 'Prüfen', function () {
        if (x.isDone()) return;
        var empty = cells.filter(function (b) { return !b.dataset.v; });
        if (empty.length) { x.status('Es sind noch ' + empty.length + ' Felder leer.', 'warn'); empty[0].focus(); return; }
        /* Nur die Anzahl der falschen Felder verraten, nicht welche: sonst ließe sich w/f einfach durchprobieren */
        var wrongOps = [], nBad = 0;
        cells.forEach(function (b) {
          var c = cols[Number(b.dataset.c)], env = rows[Number(b.dataset.r)];
          var want = L.ev(c, env) ? 'w' : 'f';
          if (b.dataset.v !== want) { nBad++; var op = c.op; if (wrongOps.indexOf(op) < 0) wrongOps.push(op); }
        });
        if (nBad) {
          x.status((nBad === 1 ? 'Ein Feld stimmt' : nBad + ' Felder stimmen') + ' noch nicht. ' + OPNOTE[wrongOps[0]], 'bad');
          x.shake(wrap); x.miss(OPNOTE[wrongOps[0]]);
        } else { cells.forEach(function (b) { b.classList.add('good'); }); x.win(); }
      });
    }
  });

  /* =============== Äquivalenz-Paare =============== */
  var LAWS = [
    { name: 'De Morgan', l: function (X, Y) { return L.not(L.and(X, Y)); }, r: function (X, Y) { return L.or(L.not(X), L.not(Y)); }, note: 'De Morgan: ¬(A ∧ B) ≡ ¬A ∨ ¬B' },
    { name: 'De Morgan', l: function (X, Y) { return L.not(L.or(X, Y)); }, r: function (X, Y) { return L.and(L.not(X), L.not(Y)); }, note: 'De Morgan: ¬(A ∨ B) ≡ ¬A ∧ ¬B' },
    { name: 'Implikation', l: function (X, Y) { return L.imp(X, Y); }, r: function (X, Y) { return L.or(L.not(X), Y); }, note: 'Implikation auflösen: A → B ≡ ¬A ∨ B' },
    { name: 'Kontraposition', l: function (X, Y) { return L.imp(X, Y); }, r: function (X, Y) { return L.imp(L.not(Y), L.not(X)); }, note: 'Kontraposition: A → B ≡ ¬B → ¬A' },
    { name: 'Negierte Implikation', l: function (X, Y) { return L.not(L.imp(X, Y)); }, r: function (X, Y) { return L.and(X, L.not(Y)); }, note: '¬(A → B) ≡ A ∧ ¬B (die Implikation ist nur bei w → f falsch)' },
    { name: 'Äquivalenz', l: function (X, Y) { return L.iff(X, Y); }, r: function (X, Y) { return L.and(L.imp(X, Y), L.imp(Y, X)); }, note: 'A ↔ B ≡ (A → B) ∧ (B → A)' },
    { name: 'Adsorption', l: function (X, Y) { return L.and(X, L.or(X, Y)); }, r: function (X) { return X; }, note: 'Adsorption: A ∧ (A ∨ B) ≡ A' },
    { name: 'Adsorption', l: function (X, Y) { return L.or(X, L.and(X, Y)); }, r: function (X) { return X; }, note: 'Adsorption: A ∨ (A ∧ B) ≡ A' },
    { name: 'Distributivität', l: function (X, Y, Z) { return L.and(X, L.or(Y, Z)); }, r: function (X, Y, Z) { return L.or(L.and(X, Y), L.and(X, Z)); }, note: 'Distributivität: A ∧ (B ∨ C) ≡ (A ∧ B) ∨ (A ∧ C)' },
    { name: 'Distributivität', l: function (X, Y, Z) { return L.or(X, L.and(Y, Z)); }, r: function (X, Y, Z) { return L.and(L.or(X, Y), L.or(X, Z)); }, note: 'Distributivität: A ∨ (B ∧ C) ≡ (A ∨ B) ∧ (A ∨ C)' },
    { name: 'Doppelte Negation', l: function (X) { return L.not(L.not(X)); }, r: function (X) { return X; }, note: 'Doppelte Negation: ¬¬A ≡ A' },
    { name: 'Tautologie', l: function (X) { return L.or(X, L.not(X)); }, r: function () { return L.c(true); }, note: 'Tautologie: A ∨ ¬A ≡ w' },
    { name: 'Kontradiktion', l: function (X) { return L.and(X, L.not(X)); }, r: function () { return L.c(false); }, note: 'Kontradiktion: A ∧ ¬A ≡ f' },
    { name: 'Neutralität', l: function (X) { return L.and(X, L.c(true)); }, r: function (X) { return X; }, note: 'Neutralität: A ∧ w ≡ A' },
    { name: 'Auslöschung', l: function (X) { return L.or(X, L.c(true)); }, r: function () { return L.c(true); }, note: 'Auslöschung: A ∨ w ≡ w' },
    { name: 'Auslöschung', l: function (X) { return L.and(X, L.c(false)); }, r: function () { return L.c(false); }, note: 'Auslöschung: A ∧ f ≡ f' }
  ];

  MA.register({
    id: 'aequivalenz', ch: 'logik', name: 'Äquivalenz-Paare', short: 'De Morgan, Kontraposition & Co.', par: 55,
    how: 'Tippe links einen Ausdruck und rechts den äquivalenten Ausdruck an.',
    tip: '<b>Wichtige Äquivalenzen:</b><br>¬(A ∧ B) ≡ ¬A ∨ ¬B, ¬(A ∨ B) ≡ ¬A ∧ ¬B<br>A → B ≡ ¬A ∨ B ≡ ¬B → ¬A<br>¬(A → B) ≡ A ∧ ¬B<br>A ↔ B ≡ (A → B) ∧ (B → A)<br>A ∧ (A ∨ B) ≡ A (Adsorption)<br>A ∨ ¬A ≡ w, A ∧ ¬A ≡ f',
    make: function (board, level, x) {
      var k = level === 1 ? 4 : level === 2 ? 5 : 6;
      var names = ['A', 'B', 'C'];
      var pool = level === 1 ? LAWS.filter(function (l) { return ['Distributivität', 'Äquivalenz'].indexOf(l.name) < 0; }) : LAWS;
      var pairs = [], tries = 0;
      while (pairs.length < k && tries++ < 500) {
        var law = U.pick(pool);
        var vs = U.shuffle(names.slice()).map(function (n) { var v = L.v(n); return level === 3 && Math.random() < 0.3 ? L.not(v) : v; });
        var le = law.l(vs[0], vs[1], vs[2]), re = law.r(vs[0], vs[1], vs[2]);
        var tl = L.table(le, names), tr = L.table(re, names);
        if (pairs.some(function (p) { return p.t === tl || p.ls === L.str(le, true) || p.rs === L.str(re, true); })) continue;
        pairs.push({ le: le, re: re, t: tl, ls: L.str(le, true), rs: L.str(re, true), note: law.note });
      }
      var colors = ['#ffe08a', '#5eead4', '#ff9ad5', '#a5b4fc', '#fdba74', '#86efac'];
      var grid = U.el('div', 'pairs');
      var left = U.el('div', 'pcol'), right = U.el('div', 'pcol');
      grid.appendChild(left); grid.appendChild(right); board.appendChild(grid);
      var sel = null, done = 0;
      function mk(p, side) {
        var b = U.el('button', 'pcard expr', side === 'l' ? p.ls : p.rs); b.type = 'button';
        b._p = p; b._side = side;
        b.addEventListener('click', function () {
          if (x.isDone() || b.classList.contains('matched')) return;
          x.sfx.tap();
          if (!sel || sel._side === side) { if (sel) sel.classList.remove('sel'); sel = sel === b ? null : b; if (sel) sel.classList.add('sel'); return; }
          var a = sel, lp = a._side === 'l' ? a._p : b._p, rp = a._side === 'r' ? a._p : b._p;
          a.classList.remove('sel'); sel = null;
          if (lp.t === rp.t) {
            var c = colors[done % colors.length]; done++;
            [a, b].forEach(function (n) { n.classList.add('matched'); n.style.setProperty('--mc', c); n.disabled = true; });
            x.sfx.ok();
            if (done === pairs.length) x.timeout(function () { x.win(); }, 300);
          } else {
            x.miss(lp.note); x.shake(b);
            x.status('Nicht äquivalent: In mindestens einer Zeile der Wahrheitstafel unterscheiden sich die beiden.', 'bad');
          }
        });
        return b;
      }
      pairs.forEach(function (p) { left.appendChild(mk(p, 'l')); });
      U.shuffle(pairs.slice()).forEach(function (p) { right.appendChild(mk(p, 'r')); });
    }
  });

  /* =============== Schluss-Detektiv =============== */
  var CTX = [
    { A: 'Ich gewinne im Pub-Quiz.', B: 'Ich freue mich.', C: 'Ich gebe eine Runde aus.' },
    { A: 'Ich übe für die Vorlesung.', B: 'Ich verstehe den Stoff.', C: 'Ich bestehe die Klausur.' },
    { A: 'Es regnet.', B: 'Die Straße ist nass.', C: 'Ich fahre mit dem Bus.' },
    { A: 'Der Akku ist leer.', B: 'Das Handy geht aus.', C: 'Ich verpasse die Nachricht.' },
    { A: 'Sarah lernt.', B: 'Sarah bekommt eine gute Note.', C: 'Sarah feiert.' },
    { A: 'Es gibt Kakao.', B: 'Es gibt Nachos.', C: 'Es gibt Erdnüsse.' }
  ];
  var A = L.v('A'), B = L.v('B'), C = L.v('C');
  var SCHL = [
    { p: [L.imp(A, B), A], c: B, rule: 'Modus Ponens' },
    { p: [L.imp(A, B), L.not(B)], c: L.not(A), rule: 'Modus Tollens' },
    { p: [L.imp(A, B), L.imp(B, C)], c: L.imp(A, C), rule: 'Kettenschluss' },
    { p: [L.or(A, B), L.not(A)], c: B, rule: 'Disjunktiver Syllogismus' },
    { p: [L.imp(A, B), B], c: A, bad: 'Fehlschluss: Aus A → B und B folgt nicht A (B kann auch anders wahr werden).' },
    { p: [L.imp(A, B), L.not(A)], c: L.not(B), bad: 'Fehlschluss: Aus A → B und ¬A folgt nicht ¬B. Gültig wäre nur Modus Tollens: aus ¬B folgt ¬A.' },
    { p: [L.or(A, B), A], c: L.not(B), bad: 'Fehlschluss: ∨ ist ein einschließendes Oder, A und B dürfen beide wahr sein.' },
    { p: [L.imp(A, B)], c: L.imp(B, A), bad: 'Fehlschluss: Die Umkehrung B → A folgt nicht aus A → B. Äquivalent ist nur die Kontraposition ¬B → ¬A.' },
    { p: [L.imp(A, B), L.imp(B, C)], c: L.imp(C, A), bad: 'Fehlschluss: Der Kettenschluss liefert A → C, nicht die Umkehrung C → A.' }
  ];
  var RULES = ['Modus Ponens', 'Modus Tollens', 'Kettenschluss', 'Disjunktiver Syllogismus'];
  function valid(s) {
    var names = ['A', 'B', 'C'];
    return L.rows(names).every(function (env) { return !s.p.every(function (p) { return L.ev(p, env); }) || L.ev(s.c, env); });
  }
  var QUANT = [
    { s: 'Jede(r) liebt jemanden.', f: '∀x ∃y: L(x, y)', k: 'AE' },
    { s: 'Es gibt jemanden, der alle liebt.', f: '∃x ∀y: L(x, y)', k: 'EA' },
    { s: 'Jede(r) wird von jemandem geliebt.', f: '∀y ∃x: L(x, y)', k: 'AEy' },
    { s: 'Jede(r) liebt jemanden nicht.', f: '∀x ∃y: ¬L(x, y)', k: 'AEn' },
    { s: 'Es gibt jemanden, der niemanden liebt.', f: '∃x ∀y: ¬L(x, y)', k: 'EAn' },
    { s: 'Es gibt eine Person, die von niemandem geliebt wird.', f: '∃y ∀x: ¬L(x, y)', k: 'EAyn' },
    { s: 'Alle lieben alle.', f: '∀x ∀y: L(x, y)', k: 'AA' },
    { s: 'Niemand liebt irgendwen.', f: '∀x ∀y: ¬L(x, y)', k: 'AAn' }
  ];
  /* Negation: Quantoren tauschen, Prädikat negieren */
  var NEG = [
    { s: '∀x ∃y: P(x, y)', n: '∃x ∀y: ¬P(x, y)', d: ['∀x ∃y: ¬P(x, y)', '∃x ∃y: ¬P(x, y)', '∀x ∀y: ¬P(x, y)'] },
    { s: '∃x ∀y: P(x, y)', n: '∀x ∃y: ¬P(x, y)', d: ['∃x ∀y: ¬P(x, y)', '∀x ∀y: ¬P(x, y)', '∃x ∃y: ¬P(x, y)'] },
    { s: '∀x: (A(x) → B(x))', n: '∃x: (A(x) ∧ ¬B(x))', d: ['∀x: (A(x) → ¬B(x))', '∃x: (¬A(x) → ¬B(x))', '∃x: (A(x) → ¬B(x))'] },
    { s: '∃x: (A(x) ∧ B(x))', n: '∀x: (¬A(x) ∨ ¬B(x))', d: ['∀x: (¬A(x) ∧ ¬B(x))', '∃x: (¬A(x) ∨ ¬B(x))', '∀x: (A(x) → B(x))'] },
    { s: '∀ε > 0 ∃n₀ ∀n ≥ n₀: |aₙ − a| < ε', n: '∃ε > 0 ∀n₀ ∃n ≥ n₀: |aₙ − a| ≥ ε', d: ['∀ε > 0 ∃n₀ ∀n ≥ n₀: |aₙ − a| ≥ ε', '∃ε > 0 ∃n₀ ∀n ≥ n₀: |aₙ − a| ≥ ε', '∃ε > 0 ∀n₀ ∃n ≥ n₀: |aₙ − a| > ε'] }
  ];

  function schlussStep(level) {
    return function (host, next, x) {
      var s = U.pick(SCHL), ctx = U.pick(CTX);
      var ok = valid(s);
      W.q(host, '<div class="defs"><span><b>A:</b> ' + ctx.A + '</span><span><b>B:</b> ' + ctx.B + '</span>' + (L.vars(L.and(L.and(s.c, s.p[0]), s.p[1] || s.c)).indexOf('C') >= 0 ? '<span><b>C:</b> ' + ctx.C + '</span>' : '') + '</div>' +
        '<div class="premises">' + s.p.map(function (p) { return '<span class="prem expr">' + L.str(p, true) + '</span>'; }).join('') +
        '<span class="concl expr"><i>also</i> ' + L.str(s.c, true) + '</span></div>' +
        '<p>Ist dieser Schluss gültig?</p>');
      var note = ok ? s.rule + ' ist ein gültiger Schluss.' : s.bad;
      var opts;
      if (level === 1) opts = [{ html: 'Gültig', ok: ok }, { html: 'Ungültig', ok: !ok }];
      else opts = RULES.map(function (r) { return { html: 'Gültig: ' + r, ok: ok && s.rule === r }; }).concat([{ html: 'Ungültig (Fehlschluss)', ok: !ok }]);
      W.choice(host, x, opts, { note: note, cols: level === 1 ? 2 : 1, onOk: function () { x.status(note, 'good'); x.timeout(next, x.reduce() ? 500 : 1300); } });
    };
  }
  function quantStep(host, next, x) {
    if (Math.random() < 0.5) {
      var q = U.pick(QUANT);
      W.q(host, 'L(x, y) bedeutet „x liebt y“. Welche Formel passt zu<br><b>„' + q.s + '“</b>?');
      var opts = U.shuffle(U.sample(QUANT.filter(function (o) { return o !== q; }), 3).concat([q])).map(function (o) { return { html: '<span class="expr">' + o.f + '</span>', ok: o === q }; });
      W.choice(host, x, opts, { note: 'Reihenfolge der Quantoren zählt: ∀x ∃y („jede(r) hat jemanden“) ≠ ∃y ∀x („einer für alle“).', onOk: next });
    } else {
      var n = U.pick(NEG);
      W.q(host, 'Wie lautet die Negation von<br><b class="expr">' + n.s + '</b>?');
      var o2 = U.shuffle([{ html: '<span class="expr">' + n.n + '</span>', ok: true }].concat(n.d.map(function (d) { return { html: '<span class="expr">' + d + '</span>' }; })));
      W.choice(host, x, o2, { note: 'Negation: ∀ wird zu ∃, ∃ wird zu ∀, und die Aussage dahinter wird negiert (¬(A → B) ≡ A ∧ ¬B).', onOk: next });
    }
  }

  MA.register({
    id: 'schluss', ch: 'logik', name: 'Schluss-Detektiv', short: 'Gültig oder Fehlschluss?', par: 50,
    how: function (l) { return l === 3 ? 'Prüfe Schlüsse und übersetze bzw. negiere Aussagen mit Quantoren.' : 'Entscheide, ob aus den Voraussetzungen die Folgerung logisch folgt.'; },
    tip: '<b>Gültige Schlüsse:</b><br>Modus Ponens: A → B, A ⊢ B<br>Modus Tollens: A → B, ¬B ⊢ ¬A<br>Kettenschluss: A → B, B → C ⊢ A → C<br>Disj. Syllogismus: A ∨ B, ¬A ⊢ B<br><b>Fehlschlüsse:</b> aus A → B und B folgt <i>nicht</i> A; aus ¬A folgt <i>nicht</i> ¬B.<br><b>Quantoren negieren:</b> ¬∀x P(x) ≡ ∃x ¬P(x), ¬∃x P(x) ≡ ∀x ¬P(x).',
    make: function (board, level, x) {
      var st = [schlussStep(level), schlussStep(level), level === 3 ? quantStep : schlussStep(level)];
      if (level === 3) st[1] = quantStep;
      W.steps(board, x, st.map(function (f) { return function (h, n) { f(h, n, x); }; }));
    }
  });

  /* =============== Induktions-Baukasten =============== */
  var S = function (a, b, body) { return '∑<sub>i=' + a + '</sub><sup>' + b + '</sup> ' + body; };
  var IND = [
    {
      claim: 'Für alle n ∈ ℕ gilt ' + S(1, 'n', 'i') + ' = <span class="frac-i">n(n+1)/2</span>.',
      steps: [
        ['IA', 'n = 1: links steht 1, rechts 1·2/2 = 1. Stimmt.'],
        ['IB', 'Für ein n ∈ ℕ gelte ' + S(1, 'n', 'i') + ' = n(n+1)/2.'],
        ['IS', 'Zu zeigen: ' + S(1, 'n+1', 'i') + ' = (n+1)(n+2)/2.'],
        ['IS', S(1, 'n+1', 'i') + ' = ' + S(1, 'n', 'i') + ' + (n+1)'],
        ['IS', '= n(n+1)/2 + (n+1)   (IB benutzt)'],
        ['IS', '= (n+1)(n+2)/2'],
        ['S', 'Also gilt die Formel für alle n ∈ ℕ.']
      ],
      trap: 'Setze n+1 in die Formel ein: (n+1)(n+2)/2. Damit ist alles gezeigt.'
    },
    {
      claim: 'Die Summe der ersten n ungeraden Zahlen ist n²: ' + S(1, 'n', '(2i − 1)') + ' = n².',
      steps: [
        ['IA', 'n = 1: 2·1 − 1 = 1 = 1². Stimmt.'],
        ['IB', 'Für ein n ∈ ℕ gelte ' + S(1, 'n', '(2i − 1)') + ' = n².'],
        ['IS', 'Zu zeigen: ' + S(1, 'n+1', '(2i − 1)') + ' = (n+1)².'],
        ['IS', S(1, 'n+1', '(2i − 1)') + ' = ' + S(1, 'n', '(2i − 1)') + ' + (2(n+1) − 1)'],
        ['IS', '= n² + 2n + 1   (IB benutzt)'],
        ['IS', '= (n+1)²'],
        ['S', 'Also gilt die Aussage für alle n ∈ ℕ.']
      ],
      trap: 'Weil die Formel für n = 1, 2 und 3 stimmt, stimmt sie immer.'
    },
    {
      claim: 'Für q ≠ 1 und alle n ∈ ℕ₀ gilt ' + S(0, 'n', 'q<sup>i</sup>') + ' = (q<sup>n+1</sup> − 1)/(q − 1).',
      steps: [
        ['IA', 'n = 0: links q⁰ = 1, rechts (q − 1)/(q − 1) = 1. Stimmt.'],
        ['IB', 'Für ein n ∈ ℕ₀ gelte ' + S(0, 'n', 'q<sup>i</sup>') + ' = (q<sup>n+1</sup> − 1)/(q − 1).'],
        ['IS', 'Zu zeigen: ' + S(0, 'n+1', 'q<sup>i</sup>') + ' = (q<sup>n+2</sup> − 1)/(q − 1).'],
        ['IS', S(0, 'n+1', 'q<sup>i</sup>') + ' = (q<sup>n+1</sup> − 1)/(q − 1) + q<sup>n+1</sup>   (IB benutzt)'],
        ['IS', '= (q<sup>n+1</sup> − 1 + q<sup>n+2</sup> − q<sup>n+1</sup>)/(q − 1)'],
        ['IS', '= (q<sup>n+2</sup> − 1)/(q − 1)'],
        ['S', 'Also gilt die Formel für alle n ∈ ℕ₀.']
      ],
      trap: 'Division durch (q − 1) auf beiden Seiten zeigt die Formel sofort für alle q.'
    },
    {
      claim: 'Für alle n ∈ ℕ ist n³ + 2n durch 3 teilbar.',
      steps: [
        ['IA', 'n = 1: 1 + 2 = 3, und 3 | 3. Stimmt.'],
        ['IB', 'Für ein n ∈ ℕ gelte 3 | n³ + 2n.'],
        ['IS', 'Zu zeigen: 3 | (n+1)³ + 2(n+1).'],
        ['IS', '(n+1)³ + 2(n+1) = n³ + 3n² + 3n + 1 + 2n + 2'],
        ['IS', '= (n³ + 2n) + 3(n² + n + 1)'],
        ['IS', 'Der erste Summand ist nach IB durch 3 teilbar, der zweite hat den Faktor 3.'],
        ['S', 'Also ist n³ + 2n für alle n ∈ ℕ durch 3 teilbar.']
      ],
      trap: 'Es gilt 3 | (n+1)³ + 2(n+1), also gilt auch 3 | n³ + 2n.'
    },
    {
      claim: 'Für alle n ∈ ℕ gilt 2<sup>n</sup> ≥ n + 1.',
      steps: [
        ['IA', 'n = 1: 2¹ = 2 ≥ 2. Stimmt.'],
        ['IB', 'Für ein n ∈ ℕ gelte 2<sup>n</sup> ≥ n + 1.'],
        ['IS', 'Zu zeigen: 2<sup>n+1</sup> ≥ n + 2.'],
        ['IS', '2<sup>n+1</sup> = 2 · 2<sup>n</sup>'],
        ['IS', '≥ 2(n + 1) = 2n + 2   (IB benutzt)'],
        ['IS', '≥ n + 2, weil n ≥ 0.'],
        ['S', 'Also gilt die Ungleichung für alle n ∈ ℕ.']
      ],
      trap: '2<sup>n+1</sup> ≥ n + 2 gilt, weil 2<sup>n+1</sup> größer als 2<sup>n</sup> ist.'
    },
    {
      claim: 'Für alle n ∈ ℕ gilt ∏<sub>i=1</sub><sup>n</sup> (1 + 1/i) = n + 1.',
      steps: [
        ['IA', 'n = 1: 1 + 1/1 = 2 = 1 + 1. Stimmt.'],
        ['IB', 'Für ein n ∈ ℕ gelte ∏<sub>i=1</sub><sup>n</sup> (1 + 1/i) = n + 1.'],
        ['IS', 'Zu zeigen: ∏<sub>i=1</sub><sup>n+1</sup> (1 + 1/i) = n + 2.'],
        ['IS', '∏<sub>i=1</sub><sup>n+1</sup> (1 + 1/i) = (n + 1) · (1 + 1/(n+1))   (IB benutzt)'],
        ['IS', '= (n + 1) + 1'],
        ['IS', '= n + 2'],
        ['S', 'Also gilt die Formel für alle n ∈ ℕ.']
      ],
      trap: 'Für n → ∞ geht der Faktor 1 + 1/n gegen 1, also stimmt die Formel.'
    }
  ];
  var PH = { IA: 'Induktionsanfang', IB: 'Induktionsbehauptung', IS: 'Induktionsschritt', S: 'Schluss' };

  MA.register({
    id: 'induktion', ch: 'logik', name: 'Induktions-Baukasten', short: 'Beweis in die richtige Reihenfolge', par: 70,
    how: function (l) { return l === 3 ? 'Baue den Beweis Schritt für Schritt. Achtung: Ein Baustein ist falsch und gehört nicht hinein.' : 'Tippe die Bausteine in der richtigen Reihenfolge an.'; },
    tip: '<b>Vollständige Induktion:</b><br>1. Induktionsanfang (IA): P(n₀) direkt nachrechnen.<br>2. Induktionsbehauptung (IB, auch IV): „Für ein n ≥ n₀ gelte P(n).“<br>3. Induktionsschritt (IS): zeige P(n+1) und benutze dabei die IB.<br>4. Schluss: P(n) gilt für alle n ≥ n₀.<br>Typischer Fehler: P(n+1) voraussetzen statt zeigen.',
    make: function (board, level, x) {
      var t = U.pick(IND);
      var steps = t.steps.slice();
      if (level === 1) {
        /* Schritte im Induktionsschritt zusammenfassen */
        var is = steps.filter(function (s) { return s[0] === 'IS'; });
        steps = [steps[0], steps[1], ['IS', is.map(function (s) { return s[1]; }).join('<br>')], steps[steps.length - 1]];
      }
      W.q(board, '<b>Satz:</b> ' + t.claim);
      var proof = U.el('ol', 'proof'); board.appendChild(proof);
      var cards = steps.map(function (s, i) { return { i: i, ph: s[0], html: s[1] }; });
      if (level === 3) cards.push({ i: -1, ph: 'X', html: t.trap });
      var pool = U.el('div', 'pool'); board.appendChild(pool);
      var nextI = 0;
      U.shuffle(cards).forEach(function (c) {
        var b = U.el('button', 'bcard', (level === 1 ? '<span class="ph ph-' + c.ph + '">' + PH[c.ph] + '</span>' : '') + '<span class="bc-t">' + c.html + '</span>');
        b.type = 'button';
        b.addEventListener('click', function () {
          if (x.isDone() || b.disabled) return;
          if (c.i === nextI) {
            x.sfx.ok(); b.disabled = true; b.classList.add('gone');
            var li = U.el('li', 'pstep', '<span class="ph ph-' + c.ph + '">' + PH[c.ph] + '</span><span class="bc-t">' + c.html + '</span>');
            proof.appendChild(li);
            x.timeout(function () { b.remove(); }, 200);
            nextI++;
            if (nextI === steps.length) x.timeout(function () { x.win(); }, 400);
          } else if (c.i === -1) {
            x.miss('Zirkelschluss bzw. kein Beweis: P(n+1) muss aus der IB hergeleitet werden, nicht vorausgesetzt oder an Beispielen „gesehen“.');
            b.classList.add('bad'); b.disabled = true; x.shake(b);
            x.status('Dieser Baustein ist kein gültiger Beweisschritt.', 'bad');
          } else {
            var want = steps[nextI][0];
            x.miss('Reihenfolge: IA → IB → IS (zu zeigen, dann umformen mit der IB) → Schluss.');
            b.classList.add('bad'); x.shake(b);
            x.timeout(function () { b.classList.remove('bad'); }, 600);
            x.status('Als Nächstes kommt ein Baustein aus: ' + PH[want] + '.', 'bad');
          }
        });
        pool.appendChild(b);
      });
    }
  });
})();
