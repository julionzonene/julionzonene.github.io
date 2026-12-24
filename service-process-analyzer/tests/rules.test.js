"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Data = require("../data.js");
const Set100 = require("./dataset-100.js");
const Rules = require("../rules.js");
const Acceptance = require("./acceptance-data.js");

const DEFAULTS = Rules.DEFAULTS;
const base = { id: "X", team: "Team A", status: "Offen", owner: "Person 01", forwards: 0, waitHours: 0, reopens: 0 };
const codes = (changes, th = DEFAULTS) =>
  Rules.evaluate([{ ...base, ...changes }], th).results[0].findings.map((f) => f.code);

test("R1: Grenze Weiterleitungen (>= 3)", () => {
  assert.deepEqual(codes({ forwards: 2 }), []);
  assert.deepEqual(codes({ forwards: 3 }), ["R1"]);
  assert.deepEqual(codes({ forwards: 4 }), ["R1"]);
});

test("R2: Grenze Wartezeit (> 24 h)", () => {
  assert.deepEqual(codes({ waitHours: 23.9 }), []);
  assert.deepEqual(codes({ waitHours: 24 }), []);
  assert.deepEqual(codes({ waitHours: 24.1 }), ["R2"]);
});

test("R3: ohne Verantwortlichen nur bei nicht abgeschlossenen Tickets", () => {
  for (const status of ["Offen", "In Bearbeitung", "Wartend"]) {
    assert.deepEqual(codes({ status, owner: "" }), ["R3"], status);
  }
  assert.deepEqual(codes({ owner: "   " }), ["R3"]);
  assert.deepEqual(codes({ status: "Abgeschlossen", owner: "" }), []);
});

test("R4: Grenze Wiedereröffnungen (>= 1)", () => {
  assert.deepEqual(codes({ reopens: 0 }), []);
  assert.deepEqual(codes({ reopens: 1 }), ["R4"]);
});

test("Mehrfachtreffer zählen in der Gesamtkennzahl nur einmal", () => {
  const result = Rules.evaluate([{ ...base, owner: "", forwards: 5, waitHours: 40, reopens: 2 }, base], DEFAULTS);
  assert.equal(result.flagged, 1);
  assert.equal(result.share, 0.5);
  assert.deepEqual(result.perRule, { forwards: 1, waitHours: 1, owner: 1, reopens: 1 });
});

test("Befund enthält Istwert, geltende Bedingung und Regel", () => {
  const th = { forwards: 4, waitHours: 12.5, reopens: 1 };
  const [r1, r2] = Rules.evaluate([{ ...base, forwards: 6, waitHours: 13 }], th).results[0].findings;
  assert.deepEqual(r1, { ruleId: "forwards", code: "R1", name: "Häufige Weiterleitung", actual: "6 Weiterleitungen", condition: "Weiterleitungen ≥ 4", plain: "Mindestens vier Weiterleitungen an andere Stellen.", limit: "Auffällig ab 4 Weiterleitungen" });
  assert.equal(r2.actual, "13 Stunden Gesamtwartezeit");
  assert.equal(r2.condition, "Wartezeit insgesamt > 12,5 Stunden");
});

test("Geänderte Grenzwerte berechnen neu, ohne die Daten zu verändern", () => {
  const tickets = Set100.generateTickets();
  const before = JSON.stringify(tickets);
  const standard = Rules.evaluate(tickets, DEFAULTS);
  const strict = Rules.evaluate(tickets, { forwards: 100, waitHours: 1000, reopens: 100 });
  assert.ok(strict.flagged < standard.flagged);
  assert.equal(strict.perRule.forwards + strict.perRule.waitHours + strict.perRule.reopens, 0);
  assert.equal(strict.perRule.owner, standard.perRule.owner);
  assert.equal(JSON.stringify(tickets), before);
  assert.deepEqual(Rules.evaluate(tickets, DEFAULTS), standard);
});

test("Eingabeprüfung der Grenzwerte", () => {
  assert.equal(Rules.parseThreshold("forwards", "1"), 1);
  assert.equal(Rules.parseThreshold("waitHours", "0,5"), 0.5);
  for (const zero of ["0", "0,0"]) assert.equal(Rules.parseThreshold("waitHours", zero), null);
  assert.equal(Rules.parseThreshold("waitHours", "12,5"), 12.5);
  assert.equal(Rules.parseThreshold("reopens", " 2 "), 2);
  for (const bad of ["", " ", "-1", "abc", "1e3", "3,", "Infinity", "0x10"]) {
    for (const key of ["forwards", "waitHours", "reopens"]) {
      assert.equal(Rules.parseThreshold(key, bad), null, key + " " + JSON.stringify(bad));
    }
  }
  assert.equal(Rules.parseThreshold("forwards", "0"), null);
  assert.equal(Rules.parseThreshold("reopens", "0"), null);
  assert.equal(Rules.parseThreshold("forwards", "2,5"), null);
});

test("Testbestand: 100 reproduzierbare, gültige, eindeutige Tickets", () => {
  const a = Set100.generateTickets();
  assert.deepEqual(a, Set100.generateTickets());
  assert.equal(a.length, 100);
  assert.equal(new Set(a.map((t) => t.id)).size, 100);
  for (const t of a) {
    assert.ok(Set100.TEAMS.includes(t.team), t.id);
    assert.ok(Data.STATUSES.includes(t.status), t.id);
    assert.ok(t.owner === "" || /^Person \d\d$/.test(t.owner), t.id);
    assert.ok(Number.isInteger(t.forwards) && t.forwards >= 0, t.id);
    assert.ok(Number.isInteger(t.reopens) && t.reopens >= 0, t.id);
    assert.ok(t.waitHours >= 0, t.id);
  }
});

test("Testbestand: dokumentierte Grenzfälle 200001 bis 200008", () => {
  const found = Rules.evaluate(Set100.generateTickets(), DEFAULTS).results
    .slice(0, 8).map((r) => r.findings.map((f) => f.code).join(","));
  assert.deepEqual(found, ["R1", "", "R2", "R3", "", "R4", "R1,R2,R3,R4", "R1,R2"]);
});

test("Filter verändern nur die Ansicht, nicht die Kennzahlen", () => {
  const evaluation = Rules.evaluate(Set100.generateTickets(), DEFAULTS);
  const snapshot = JSON.stringify(evaluation);
  const all = Rules.filterResults(evaluation.results, { team: "", status: "", rule: "", flag: "" });
  const flagged = Rules.filterResults(evaluation.results, { flag: "flagged" });
  const clean = Rules.filterResults(evaluation.results, { flag: "clean" });
  const combined = Rules.filterResults(evaluation.results, { team: "Team B", status: "Wartend", rule: "owner" });
  assert.equal(all.length, 100);
  assert.equal(flagged.length, evaluation.flagged);
  assert.equal(flagged.length + clean.length, 100);
  assert.ok(combined.length > 0);
  assert.ok(combined.every((r) => r.ticket.team === "Team B" && r.ticket.status === "Wartend" && r.findings.some((f) => f.ruleId === "owner")));
  assert.equal(JSON.stringify(evaluation), snapshot);
});

for (const s of Acceptance.scenarios) {
  test("Abnahmedatensatz, Szenario " + s.name, () => {
    const result = Rules.evaluate(Acceptance.tickets, s.thresholds);
    assert.equal(result.total, 10);
    assert.deepEqual(result.results.filter((r) => r.findings.length).map((r) => r.ticket.id), s.flaggedIds);
    assert.equal(result.flagged, s.flaggedIds.length);
    assert.equal(result.share, s.share);
    assert.deepEqual(result.perRule, s.perRule);
  });
}

test("Abnahmedatensatz: Regeln je Ticket (Standard)", () => {
  for (const r of Rules.evaluate(Acceptance.tickets, DEFAULTS).results) {
    assert.deepEqual(r.findings.map((f) => f.code), Acceptance.expectedRules[r.ticket.id], r.ticket.id);
  }
});

const demo = () => Rules.evaluate(Data.demoTickets(), DEFAULTS);
const ids = (results) => results.map((r) => r.ticket.id);

test("Demodaten: 20 reproduzierbare, gültige Tickets mit Betreff und Fachbereich", () => {
  const tickets = Data.demoTickets();
  assert.equal(tickets.length, 20);
  assert.deepEqual(tickets, Data.demoTickets());
  assert.equal(new Set(ids(demo().results)).size, 20);
  assert.equal(new Set(tickets.map((t) => t.subject)).size, 20);
  for (const t of tickets) {
    assert.ok(t.subject.trim(), t.id);
    assert.ok(Data.TEAMS.includes(t.team), t.id);
    assert.ok(Data.STATUSES.includes(t.status), t.id);
    assert.ok(t.owner === "" || Data.STAFF[t.team].includes(t.owner), t.id + ": Bearbeiter passt nicht zum Fachbereich");
    assert.equal(t.requesterTeam, Data.PEOPLE[t.requester], t.id);
    assert.ok(t.requesterTeam, t.id);
    assert.notEqual(t.requester, t.owner, t.id);
    if (t.owner) assert.equal(Data.PEOPLE[t.owner], t.team, t.id);
  }
  const names = Object.values(Data.STAFF).flat();
  assert.ok(tickets.every((t) => /^\d{6}$/.test(t.id)));
  assert.deepEqual(tickets.map((t) => t.id), Array.from({ length: 20 }, (_, i) => String(104821 + i)));
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual(Object.keys(Data.STAFF), Data.TEAMS);
});

test("Demodaten: Sollwerte je Ticket und Kennzahlen", () => {
  const expected = ["", "R1", "", "R2", "R3", "R4", "R1,R2,R3,R4", "R1,R2", "", "R1,R3",
    "R4", "R2", "", "R1,R2,R4", "", "", "R3", "", "R2,R4", ""];
  const e = demo();
  assert.deepEqual(e.results.map((r) => r.findings.map((f) => f.code).join(",")), expected);
  assert.equal(e.total, 20);
  assert.equal(e.flagged, 12);
  assert.equal(e.share, 0.6);
  assert.deepEqual(e.perRule, { forwards: 5, waitHours: 6, owner: 4, reopens: 5 });
});

test("Anwendungsbeispiel: Wartezeit 48 h statt 24 h", () => {
  const after = Rules.evaluate(Data.demoTickets(), { ...DEFAULTS, waitHours: 48 });
  assert.equal(after.perRule.waitHours, 1);
  assert.equal(after.flagged, 10);
  const dropped = demo().results.filter((r, i) => r.findings.length && !after.results[i].findings.length);
  assert.deepEqual(ids(dropped), ["104824", "104832"]);
});

test("Sortierung: meiste Regeln zuerst, dann ID, Eingabe bleibt unverändert", () => {
  const results = demo().results;
  const sorted = Rules.sortByFindings(results);
  assert.deepEqual(ids(sorted).slice(0, 5), ["104827", "104834", "104828", "104830", "104839"]);
  assert.equal(sorted.length, 20);
  assert.equal(results[0].ticket.id, "104821");
});

test("Seiten: höchstens fünf Tickets, lückenlos und ohne Doppelte", () => {
  for (const filters of [{}, { flag: "flagged" }, { flag: "clean" }, { rule: "waitHours" }, { team: "IT-Support" }]) {
    const list = Rules.sortByFindings(Rules.filterResults(demo().results, filters));
    const first = Rules.paginate(list, 1, 5);
    const seen = [];
    for (let p = 1; p <= first.pages; p++) {
      const view = Rules.paginate(list, p, 5);
      assert.ok(view.items.length <= 5);
      assert.equal(view.total, list.length);
      seen.push(...ids(view.items));
    }
    assert.deepEqual(seen, ids(list), JSON.stringify(filters));
  }
});

test("Seiten: Randfälle", () => {
  const list = Rules.filterResults(demo().results, { flag: "flagged" });
  assert.deepEqual([Rules.paginate(list, 3, 5).from, Rules.paginate(list, 3, 5).to], [11, 12]);
  assert.equal(Rules.paginate(list, 99, 5).page, 3);
  assert.equal(Rules.paginate(list, 0, 5).page, 1);
  assert.deepEqual(Rules.paginate([], 4, 5), { items: [], page: 1, pages: 1, from: 0, to: 0, total: 0 });
  assert.equal(Rules.paginate([1, 2, 3, 4, 5], 1, 5).pages, 1);
});

test("Erklärbeispiel auf der Seite passt zum Demoticket 104824", () => {
  const html = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "Serviceprozessanalyse.html"), "utf8");
  const result = demo().results.find((r) => r.ticket.id === "104824");
  for (const text of [result.ticket.id, result.ticket.subject, result.ticket.team.replace("&", "&amp;"), result.ticket.requester, result.ticket.requesterTeam.replace("&", "&amp;"), result.ticket.owner,
    Rules.formatNumber(result.ticket.waitHours) + " Stunden", "mehr als " + DEFAULTS.waitHours + " Stunden"]) {
    assert.ok(html.includes(text), text);
  }
  assert.deepEqual(result.findings.map((f) => f.code), ["R2"]);
});

test("Abnahmebeispiel 104827: Ticketwerte und Prüfgrenzen folgen den Einstellungen", () => {
  const show = (th) => Rules.evaluate(Data.demoTickets(), th).results
    .find((r) => r.ticket.id === "104827").findings.map((f) => [f.actual, f.limit]);
  assert.deepEqual(show(DEFAULTS), [
    ["5 Weiterleitungen", "Auffällig ab 3 Weiterleitungen"],
    ["72 Stunden Gesamtwartezeit", "Auffällig bei mehr als 24 Stunden"],
    ["Kein Bearbeiter zugewiesen", "Auffällig, wenn ein nicht abgeschlossenes Ticket keinen Bearbeiter hat"],
    ["2 Wiedereröffnungen", "Auffällig ab 1 Wiedereröffnung"]
  ]);
  assert.deepEqual(show({ forwards: 5, waitHours: 48.5, reopens: 2 }).map((x) => x[1]).filter((x) => !x.includes("Bearbeiter")),
    ["Auffällig ab 5 Weiterleitungen", "Auffällig bei mehr als 48,5 Stunden", "Auffällig ab 2 Wiedereröffnungen"]);
});

test("Ergebnisübersicht: Kennzahlen, Sortierung und Sätze", () => {
  const R = require("../rules.js");
  const t = (forwards, waitHours, reopens, owner) => ({ id: String(Math.random()), forwards, waitHours, reopens, owner, status: "Offen" });
  const o = R.overview(R.evaluate([t(3, 30, 0, "A"), t(0, 30, 0, "A"), t(0, 0, 0, "A"), t(0, 0, 1, "A")], R.DEFAULTS));
  assert.deepEqual([o.total, o.ok, o.flagged, o.findings, o.okShare, o.flaggedShare], [4, 1, 3, 4, 0.25, 0.75]);
  assert.deepEqual(o.ranking.map((e) => [e.rule.id, e.count]), [["waitHours", 2], ["forwards", 1], ["reopens", 1], ["owner", 0]]);
  assert.equal(o.sentence, "3 von 4 Tickets weisen Auffälligkeiten auf.");
  assert.equal(R.overview(R.evaluate([], R.DEFAULTS)).sentence, "Es liegen keine Tickets zur Analyse vor.");
  assert.equal(R.overview(R.evaluate([], R.DEFAULTS)).flaggedShare, 0);
  assert.equal(R.overview(R.evaluate([t(0, 0, 0, "A"), t(0, 0, 0, "A")], R.DEFAULTS)).sentence, "Keines der 2 Tickets weist Auffälligkeiten auf.");
});
