/* Geschäftslogik: Regeln, Grenzwerte, Kennzahlen, Filter. Kein Zugriff auf die Seite. */
(function (root) {
  "use strict";

  var CLOSED_STATUS = "Abgeschlossen";

  var DEFAULTS = Object.freeze({ forwards: 3, waitHours: 24, reopens: 1 });

  var LIMITS = Object.freeze({
    forwards: { min: 1, integer: true },
    waitHours: { min: 0, exclusive: true, integer: false },
    reopens: { min: 1, integer: true }
  });

  function formatNumber(value) {
    return String(value).replace(".", ",");
  }

  var WORDS = ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];
  function times(n) { return (WORDS[n] || formatNumber(n) + "-") + "mal"; }

  var RULES = [
    {
      id: "forwards",
      code: "R1",
      name: "Häufige Weiterleitung",
      condition: function (th) { return "Weiterleitungen ≥ " + formatNumber(th.forwards); },
      plain: function (th) { return th.forwards === 1 ? "Mindestens eine Weiterleitung an eine andere Stelle." : "Mindestens " + (WORDS[th.forwards] || formatNumber(th.forwards)) + " Weiterleitungen an andere Stellen."; },
      limit: function (th) { return "Auffällig ab " + formatNumber(th.forwards) + (th.forwards === 1 ? " Weiterleitung" : " Weiterleitungen"); },
      matches: function (t, th) { return t.forwards >= th.forwards; },
      actual: function (t) { return formatNumber(t.forwards) + (t.forwards === 1 ? " Weiterleitung" : " Weiterleitungen"); },
      recommendation: "Prüfen, warum das Ticket weitergegeben wurde und ob von Anfang an klar war, wer zuständig ist."
    },
    {
      id: "waitHours",
      code: "R2",
      name: "Lange Wartezeit",
      condition: function (th) { return "Wartezeit insgesamt > " + formatNumber(th.waitHours) + " Stunden"; },
      plain: function (th) { return "Gesamte Wartezeit von mehr als " + formatNumber(th.waitHours) + (th.waitHours === 1 ? " Stunde." : " Stunden."); },
      limit: function (th) { return "Auffällig bei mehr als " + formatNumber(th.waitHours) + " Stunden"; },
      matches: function (t, th) { return t.waitHours > th.waitHours; },
      actual: function (t) { return formatNumber(t.waitHours) + (t.waitHours === 1 ? " Stunde" : " Stunden") + " Gesamtwartezeit"; },
      recommendation: "Klären, worauf gewartet wurde, zum Beispiel auf eine Rückmeldung, Freigabe oder Zuarbeit, und ob dafür eine Erinnerung vorgesehen ist."
    },
    {
      id: "owner",
      code: "R3",
      name: "Fehlende Bearbeiterzuweisung",
      condition: function () { return "Status nicht „" + CLOSED_STATUS + "“ und kein Bearbeiter zugewiesen"; },
      plain: function () { return "Noch nicht abgeschlossen und keiner Person zur Bearbeitung zugewiesen."; },
      limit: function () { return "Auffällig, wenn ein nicht abgeschlossenes Ticket keinen Bearbeiter hat"; },
      matches: function (t) { return t.status !== CLOSED_STATUS && !String(t.owner || "").trim(); },
      actual: function () { return "Kein Bearbeiter zugewiesen"; },
      recommendation: "Klären, wer das Ticket übernimmt und wie neue Tickets zugewiesen werden."
    },
    {
      id: "reopens",
      code: "R4",
      name: "Wiedereröffnung",
      condition: function (th) { return "Wiedereröffnungen ≥ " + formatNumber(th.reopens); },
      plain: function (th) { return "Nach einem Abschluss mindestens " + times(th.reopens) + " erneut geöffnet."; },
      limit: function (th) { return "Auffällig ab " + formatNumber(th.reopens) + (th.reopens === 1 ? " Wiedereröffnung" : " Wiedereröffnungen"); },
      matches: function (t, th) { return t.reopens >= th.reopens; },
      actual: function (t) { return formatNumber(t.reopens) + (t.reopens === 1 ? " Wiedereröffnung" : " Wiedereröffnungen"); },
      recommendation: "Prüfen, warum das Ticket erneut geöffnet wurde und ob die Lösung vor dem Abschluss mit der anfragenden Person bestätigt wurde."
    }
  ];

  /* Liefert die Zahl oder null, wenn die Eingabe nicht erlaubt ist. */
  function parseThreshold(key, input) {
    var text = String(input).trim().replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(text)) return null;
    var value = Number(text);
    var limit = LIMITS[key];
    if (!isFinite(value) || value < limit.min || (limit.exclusive && value === limit.min)) return null;
    if (limit.integer && !Number.isInteger(value)) return null;
    return value;
  }

  function findingsFor(ticket, thresholds) {
    return RULES
      .filter(function (rule) { return rule.matches(ticket, thresholds); })
      .map(function (rule) {
        return {
          ruleId: rule.id,
          code: rule.code,
          name: rule.name,
          actual: rule.actual(ticket),
          condition: rule.condition(thresholds),
          plain: rule.plain(thresholds),
          limit: rule.limit(thresholds)
        };
      });
  }

  function evaluate(tickets, thresholds) {
    var perRule = {};
    RULES.forEach(function (rule) { perRule[rule.id] = 0; });

    var results = tickets.map(function (ticket) {
      var findings = findingsFor(ticket, thresholds);
      findings.forEach(function (f) { perRule[f.ruleId] += 1; });
      return { ticket: ticket, findings: findings };
    });

    var flagged = results.filter(function (r) { return r.findings.length > 0; }).length;

    return {
      results: results,
      total: tickets.length,
      flagged: flagged,
      share: tickets.length ? flagged / tickets.length : 0,
      perRule: perRule
    };
  }

  /* Filtert nur die Detailansicht. Leerer Wert = kein Filter. */
  function filterResults(results, filters) {
    return results.filter(function (r) {
      if (filters.team && r.ticket.team !== filters.team) return false;
      if (filters.status && r.ticket.status !== filters.status) return false;
      if (filters.rule && !r.findings.some(function (f) { return f.ruleId === filters.rule; })) return false;
      if (filters.flag === "flagged" && r.findings.length === 0) return false;
      if (filters.flag === "clean" && r.findings.length > 0) return false;
      return true;
    });
  }

  /* Meiste ausgelöste Regeln zuerst, bei Gleichstand nach Ticket-ID. Keine Dringlichkeitsbewertung. */
  function sortByFindings(results) {
    return results.slice().sort(function (a, b) {
      return b.findings.length - a.findings.length || a.ticket.id.localeCompare(b.ticket.id);
    });
  }

  /* Liefert eine Seite; ungültige Seitenzahlen werden auf den gültigen Bereich begrenzt. */
  function paginate(items, page, size) {
    var pages = Math.max(1, Math.ceil(items.length / size));
    var current = Math.min(Math.max(1, page), pages);
    var start = (current - 1) * size;
    var slice = items.slice(start, start + size);
    return {
      items: slice,
      page: current,
      pages: pages,
      from: slice.length ? start + 1 : 0,
      to: start + slice.length,
      total: items.length
    };
  }

  /* Werte der Ergebnisübersicht. Liest nur die Auswertung, ändert nichts an ihr. */
  function overview(evaluation) {
    var total = evaluation.total, flagged = evaluation.flagged, ok = total - flagged;
    var sentence;
    if (!total) sentence = "Es liegen keine Tickets zur Analyse vor.";
    else if (total === 1) sentence = "Das geprüfte Ticket weist " + (flagged ? "" : "keine ") + "Auffälligkeiten auf.";
    else if (!flagged) sentence = "Keines der " + total + " Tickets weist Auffälligkeiten auf.";
    else sentence = flagged + " von " + total + " Tickets " + (flagged === 1 ? "weist" : "weisen") + " Auffälligkeiten auf.";
    return {
      total: total,
      ok: ok,
      flagged: flagged,
      okShare: total ? ok / total : 0,
      flaggedShare: total ? flagged / total : 0,
      findings: evaluation.results.reduce(function (sum, r) { return sum + r.findings.length; }, 0),
      /* absteigend nach betroffenen Tickets; bei Gleichstand bleibt die Reihenfolge R1–R4 */
      ranking: RULES.map(function (rule, i) { return { rule: rule, count: evaluation.perRule[rule.id], i: i }; })
        .sort(function (a, b) { return b.count - a.count || a.i - b.i; }),
      sentence: sentence
    };
  }

  var api = {
    overview: overview,
    sortByFindings: sortByFindings,
    paginate: paginate,
    DEFAULTS: DEFAULTS,
    RULES: RULES,
    formatNumber: formatNumber,
    parseThreshold: parseThreshold,
    evaluate: evaluate,
    filterResults: filterResults
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SPARules = api;
})(this);
