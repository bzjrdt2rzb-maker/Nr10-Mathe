# Mathe-Arena

Mathematik 1 (erstes Semester) spielend lernen: 22 Minispiele zu allen sechs Kapiteln der Vorlesung. Jede Aufgabe wird zufällig neu erzeugt, es gibt drei Schwierigkeitsstufen, Punkte, Sterne und Rekorde. Fehler kosten Punkte und landen mit einem Merksatz in der Liste **„Zum Wiederholen“** am Ende der Runde. Der Knopf **Merkzettel** zeigt zu jedem Spiel die wichtigsten Regeln und Formeln.

Spielen: <https://bzjrdt2rzb-maker.github.io/Nr10-Mathe/>
Teil der [Spielesammlung](https://bzjrdt2rzb-maker.github.io/Nr5-spielesammlung/).

Läuft im Browser auf Handy, Tablet und Laptop: per Touch, Maus oder Tastatur (Zahlen direkt tippen, Enter prüft).

## Modi

- **Semester-Mix**: 10 Aufgaben aus allen Kapiteln, die schwerer werden
- **Schnelltest**: 5 Aufgaben
- **Endlos**: so lange du willst
- **Kapitel spielen**: 5 Aufgaben aus einem Kapitel
- **Einzeln üben**: jedes Minispiel direkt auf Leicht, Mittel oder Schwer
- **Skript-Aufgaben**: die Original-Aufgaben 7.1 bis 7.123 vom Ende des Skripts, jede in kleine Schritte zerlegt, danach der komplette Lösungsweg (7.96 fehlt, weil der Zähler im Skript unleserlich ist)

Raten lohnt sich nicht: Bei Auswahlfragen gibt es einen Versuch, bei Tafeln (w/f, KV, Venn, Mengen) zwei und bei Zahlenfeldern drei. Danach wird die Lösung aufgedeckt, der Schritt zählt nicht und die Aufgabe bekommt keine Sterne. Tafeln verraten nur, wie viele Felder falsch sind, nicht welche. Bei Skript-Aufgaben gilt auch das vorherige Öffnen des Lösungswegs als aufgedeckt.

Alles ist ohne Taschenrechner lösbar, wie in der Klausur: Ergebnisse sind exakt (Brüche als 3/4, Wurzeln, e und ln als Auswahl).

## Die Minispiele

| Kapitel | Minispiel | Worum es geht |
| --- | --- | --- |
| 1 Logik & Beweise | Wahrheitstafel | Spalten mit w/f füllen, ab Mittel mit Teilausdrücken |
| | Äquivalenz-Paare | De Morgan, Kontraposition, Adsorption, Distributivität … zuordnen |
| | Schluss-Detektiv | Modus Ponens/Tollens, Kettenschluss oder Fehlschluss? Quantoren übersetzen und negieren |
| | Induktions-Baukasten | Induktionsbeweis (IA, IB, IS, Schluss) in die richtige Reihenfolge bringen, mit Fallen-Baustein |
| 2 Mengen, Relationen & Abbildungen | Venn-Malerei | Mengenausdrücke mit ∪, ∩, \ im Venn-Diagramm einfärben |
| | Mengen-Werkstatt | Vereinigung, Schnitt, Differenz, Intervalle, \|P(A)\|, \|A × B\| |
| | Relations-Detektiv | reflexiv, symmetrisch, antisymmetrisch, transitiv; Äquivalenzrelation, Halb- oder Vollordnung; Äquivalenzklassen, minimale Elemente |
| | Pfeil-Diagramm | Funktion? injektiv, surjektiv, bijektiv? |
| | Permutations-Karussell | Zyklenschreibweise, Inverse, Verkettung τ ∘ σ, Bild und Urbild |
| 3 Gruppen, Ringe & Kryptographie | Modulo-Uhr | Rechnen in ℤₙ, additive und multiplikative Inverse, Ordnung |
| | Verknüpfungstafel | Gruppentafel wie ein Sudoku ergänzen, neutrales Element, kommutativ?, Inverse |
| | Euklid-Leiter | euklidischer Algorithmus, Bézout-Koeffizienten, Inverse mod n |
| | Krypto-Funk | Diffie-Hellman und RSA-Schlüssel (φ(n), e, d) |
| 4 Vektoren & Matrizen | Vektor-Labor | Skalarprodukt, Länge, Orthogonalität, Kreuzprodukt, Basis, Parameter t |
| | Matrix-Maschine | Matrixprodukt mit Zeilen-/Spalten-Hervorhebung, Determinanten (Sarrus), Inverse, Eigenwerte |
| | Gauß-Treppe | lineare Gleichungssysteme lösen, Lösbarkeit erkennen |
| 5 Analysis | Ableitungs-Duell | Potenz-, Produkt-, Quotienten- und Kettenregel, falsche Karten mit typischen Fehlern |
| | Grenzwert-Rennen | Folgen, geometrische Reihe, Konvergenz, (1 + a/n)ⁿ, L’Hospital |
| | Kurven-Detektiv | Graph von f′ erkennen, Hoch- und Tiefpunkte |
| | Stammfunktions-Puzzle | Stammfunktionen, bestimmte Integrale, Substitution, partielle Integration |
| 6 Boolesche Algebra | KV-Diagramm | Funktion eintragen, disjunktive Minimalform finden |
| | Gatter-Rätsel | DIN-Schaltungen (&, ≥1, =1, Negation) auswerten und als Ausdruck lesen |

Die Inhalte folgen dem Skript und den Aufschrieben zur Vorlesung Mathematik 1 (DHBW, 2026). Schreibweisen wie dort: ℕ = {1, 2, 3, …}, ℕ₀ = ℕ ∪ {0}, Wahrheitswerte w/f, Verkettung (τ ∘ σ)(x) = τ(σ(x)).

## Technik

Ohne Build-Schritt: `index.html`, `style.css`, `app.js` (Menü, Runden, Punkte, Ton, Bausteine wie Antwortkarten und Zahlenfeld mit Tastenfeld) und je Kapitel eine Datei in `games/`, dazu `games/skript.js` mit den Skript-Aufgaben. Alle Grafiken sind SVG, alle Töne werden per WebAudio erzeugt. „Animationen aus“ reduziert Bewegung. Fortschritt und Rekorde werden im Browser gespeichert.

Neues Minispiel: in der passenden Datei in `games/` ein `MA.register({ id, ch, name, short, how, tip, par, make })` anlegen und in `index.html` ein Symbol `g-<id>` ergänzen.

## Veröffentlichen (GitHub Pages)

Repo → *Settings* → *Pages* → *Source: Deploy from a branch* → Branch `main`, Ordner `/ (root)` → *Save*.
