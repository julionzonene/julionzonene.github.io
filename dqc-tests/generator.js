'use strict';
/* Reproduzierbare, vollständig fiktive Testdateien mit unabhängig festgelegten Sollwerten.
   Die Sollwerte folgen allein aus dem Einbauplan unten, nicht aus der Prüflogik.
   Aufruf: node dqc-tests/generator.js <Zielordner> */
function makeCSV(rows, cols) {
  const head = ['id', 'name', 'ort', 'betrag', 'menge'];
  for (let j = head.length; j < cols; j++) head.push('s' + (j + 1));
  const make = i => {
    const c = [String(i).padStart(6, '0'), 'abcdefgh'[i % 8], 'kmnprstw'[i % 8], String(i % 10), String((i * 3) % 10)];
    for (let j = 5; j < cols; j++) c.push(String((i + j) % 10));
    return c;
  };
  const q = v => /[;"\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  const lines = [head.join(';')];
  let prev;
  for (let i = 0; i < rows; i++) {
    let c = make(i);
    switch (i % 500) {
      case 10: c[1] = ''; break;                       // fehlender Wert
      case 20: c[2] = '   '; break;                    // nur Leerzeichen
      case 30: c[3] = 'abc'; break;                    // ungültige Zahl
      case 41: c[0] = prev[0]; break;                  // doppelte Kennung (2 Befunde)
      case 51: c = prev.slice(); break;                // identische Zeile (2× Kennung, 2× Zeile)
      case 60: c.pop(); break;                         // Zeile zu kurz (Struktur + fehlend)
      case 70: if (cols < 100) c.push('x'); break;     // Zeile zu lang (nur unter der Spaltengrenze)
      case 80: c[1] = 'Ü;"ä"\nß'; break;               // Umlaute, Trennzeichen, Umbruch: gültig
      case 90: c[0] = String(i); break;                // ohne führende Nullen: eigene Kennung, gültig
    }
    prev = c;
    lines.push(c.map(q).join(';'));
  }
  return lines.join('\n') + '\n';
}
/* Sollwerte je vollem Block von 500 Zeilen */
function expected(rows, cols) {
  const b = rows / 500, lang = cols < 100 ? 1 : 0;
  if (!Number.isInteger(b)) throw Error('Zeilenzahl muss ein Vielfaches von 500 sein');
  return { total: rows, bad: (8 + lang) * b, vTotal: (11 + lang) * b,
    byType: { missing: 3 * b, duplicate: 6 * b, numeric: b, range: 0, structure: (1 + lang) * b } };
}
const STUFEN = [['baseline', 1000, 30], ['test1', 10000, 30], ['test2', 50000, 50], ['test3', 50000, 100], ['belastung', 100000, 100]];
if (typeof module !== 'undefined') module.exports = { makeCSV, expected, STUFEN };
if (typeof require !== 'undefined' && require.main === module) {
  const fs = require('node:fs'), path = require('node:path');
  const ziel = process.argv[2];
  if (!ziel) throw Error('Zielordner angeben');
  fs.mkdirSync(ziel, { recursive: true });
  for (const [name, z, s] of STUFEN) {
    const text = makeCSV(z, s);
    fs.writeFileSync(path.join(ziel, name + '.csv'), text);
    console.log(name, z, s, (Buffer.byteLength(text) / 1048576).toFixed(2) + ' MiB', JSON.stringify(expected(z, s)));
  }
}
