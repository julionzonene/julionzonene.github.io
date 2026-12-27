'use strict';
/* Prüft Parser und Prüfregeln direkt aus Data_Quality_Checker.html gegen feste Sollwerte.
   Aufruf: node --test dqc-tests/engine.test.js */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { makeCSV, expected, STUFEN } = require('./generator.js');

function lade(datei) {
  const js = fs.readFileSync(path.join(__dirname, '..', datei), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1].replace(/\r/g, '');
  const kern = js.slice(js.indexOf('const TYPES'), js.indexOf('/* ---------- Testdaten'));
  const empfehlung = js.match(/function recommendRules\([\s\S]*?\n}\n/)[0];
  const beispiel = js.slice(js.indexOf('/* ---------- Testdaten'), js.indexOf('/* =====', js.indexOf('const TEST_RULES')));
  return new Function(kern + beispiel + empfehlung + 'return { parseCSV, detectDelimiter, dedupeHeaders, runChecks, recommendRules, buildTestData, TEST_RULES, DEFAULT_PH };')();
}
const neu = lade('Data_Quality_Checker.html');

function pruefe(app, text, regeln, extra = {}) {
  const rows = app.parseCSV(text, app.detectDelimiter(text)).rows;
  const headers = app.dedupeHeaders(rows[0].cells), records = rows.slice(1);
  const p = regeln || app.recommendRules(headers, records);
  const opt = { keyMode: 'single', dupScope: 'all', rowDup: false, placeholders: true, phList: app.DEFAULT_PH, ci: false, decimal: 'auto', ...p.opt, ...extra };
  const cols = headers.map(name => ({ name, required: p.required.includes(name), key: p.key.includes(name), numeric: Object.hasOwn(p.numeric, name),
    min: p.numeric[name]?.[0] ?? '', max: p.numeric[name]?.[1] ?? '', minIncl: true, maxIncl: true }));
  return { headers, records, result: app.runChecks(headers, records, cols, opt) };
}
const kurz = r => ({ total: r.total, bad: r.bad, vTotal: r.vTotal, byType: { ...r.byType } });

for (const [name, zeilen, spalten] of STUFEN) test(`${name}: ${zeilen} × ${spalten} entspricht den Sollwerten`, () => {
  assert.deepStrictEqual(kurz(pruefe(neu, makeCSV(zeilen, spalten)).result), expected(zeilen, spalten));
});

test('Umlaute, Trennzeichen, Umbrüche, leere Felder und führende Nullen bleiben erhalten', () => {
  for (const d of [';', ',', '\t', '|']) {
    const text = ['id', 'name', 'plz'].join(d) + '\r\n' + ['007', '"Jürgen ' + d + ' Söhne\nKG"', '01067'].join(d) + '\r\n' + ['7', '', '00000'].join(d) + '\r\n';
    const { records, result } = pruefe(neu, text);
    assert.deepStrictEqual(records.map(r => r.cells), [['007', 'Jürgen ' + d + ' Söhne\nKG', '01067'], ['7', '', '00000']], JSON.stringify(d));
    assert.deepStrictEqual(kurz(result).byType, { missing: 1, duplicate: 0, numeric: 0, range: 0, structure: 0 });
  }
});

test('Zwei eindeutige Spalten werden einzeln geprüft', () => {
  const text = 'rechnung;position;artikel\nR1;1;A\nR1;2;B\nR2;1;A\nR2;1;C\n';
  const regeln = { required: [], key: ['rechnung', 'position'], numeric: {} };
  assert.strictEqual(pruefe(neu, text, regeln).result.byType.duplicate, 7);   // 4 × Rechnung, 3 × Position
});

test('Befundgrenze bricht ab, statt Ergebnisse zu kürzen', () => {
  const text = 'a;b;c;d;e\n' + 'x;;;;\n'.repeat(50001);
  assert.throws(() => pruefe(neu, text, { required: ['b', 'c', 'd', 'e'], key: [], numeric: {} }), { name: 'FindingsLimit' });
});

const ALT = 'sicherung/Data_Quality_Checker-vor-kapazitaet-001.html';
test('gleiche Befunde wie die Fassung vor der Optimierung', { skip: !fs.existsSync(path.join(__dirname, '..', ALT)) }, () => {
  const alt = lade(ALT);
  for (const [text, regeln] of [[alt.buildTestData(), alt.TEST_RULES], [makeCSV(1000, 30)], [makeCSV(10000, 30)]])
    for (const extra of [{}, { placeholders: false, decimal: 'comma' }])
      assert.deepStrictEqual(pruefe(neu, text, regeln, extra).result.viol, pruefe(alt, text, regeln, extra).result.viol);
});

test('Grenzen, die fast alle Werte verwerfen, werden gemeldet', () => {
  const rows = neu.parseCSV('A\n1\n2\n3\n4\n5\n6\n7\n8\n9\n200\n', ';').rows;
  const lauf = (min, max) => neu.runChecks(['A'], rows.slice(1), [{ name: 'A', required: false, key: false, numeric: true, min, max }],
    { keyMode: 'single', dupScope: 'all', rowDup: false, placeholders: true, phList: neu.DEFAULT_PH, ci: false, decimal: 'auto' }).suspect;
  assert.deepStrictEqual(lauf('100', '200'), [{ field: 'A', out: 9, checked: 10 }]);   // genau 90 %
  assert.deepStrictEqual(lauf('2', '200'), []);
  assert.deepStrictEqual(lauf('', ''), []);
});

test('Zahlen wie „1.234“ werden bei automatischem Format gemeldet, sonst nicht', () => {
  const headers = ['Betrag'], records = ['1.234', '2.500', '1,234', '0.125', '12.5', '1234'].map(v => ({ cells: [v], line: 2 }));
  const col = { name: 'Betrag', required: false, key: false, numeric: true, min: '', max: '100.000', minIncl: true, maxIncl: true };
  const lauf = decimal => neu.runChecks(headers, records, [col], { keyMode: 'single', dupScope: 'all', rowDup: false, placeholders: true, phList: neu.DEFAULT_PH, ci: false, decimal }).ambiguous;
  assert.deepStrictEqual(lauf('auto'), [{ field: 'Betrag', count: 2, limit: true, example: '1.234' }]);
  assert.deepStrictEqual(lauf('comma'), []);
  assert.deepStrictEqual(lauf('dot'), []);
});
