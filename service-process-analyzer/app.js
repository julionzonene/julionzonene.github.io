/* Darstellung und Bedienung. Die Regeln selbst stehen in rules.js. */
(function () {
  "use strict";

  var Data = window.SPAData;
  var Rules = window.SPARules;
  var Icons = window.SPAIcons;
  var PAGE_SIZE = 5;
  var EXAMPLE_HOURS = 48;
  var LIST_TITLES = { flagged: "Auffällige Tickets", "": "Alle Tickets", clean: "Tickets ohne Auffälligkeit" };

  var thresholds = Object.assign({}, Rules.DEFAULTS);
  var tickets = [];
  var evaluation = null;
  var page = 1;

  var byId = function (id) { return document.getElementById(id); };
  var inputs = Array.prototype.slice.call(document.querySelectorAll("input[data-key]"));
  var filterKeys = ["flag", "rule", "team", "status"];
  var percent = new Intl.NumberFormat("de-DE", { style: "percent", maximumFractionDigits: 1 });

  function el(tag, text, className) {
    var node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  var RULE_ICONS = { forwards: "workflow", waitHours: "timer", owner: "user-round-search", reopens: "history" };

  /* Line-Icon aus icons.js. Es ergänzt den Text und ersetzt ihn nie. */
  function icon(name) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "icon icon-" + name);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    Icons[name].forEach(function (shape) {
      var node = document.createElementNS(ns, shape[0]);
      Object.keys(shape[1]).forEach(function (key) { node.setAttribute(key, shape[1][key]); });
      svg.appendChild(node);
    });
    return svg;
  }

  function labelled(tag, iconName, text, className) {
    var node = el(tag, undefined, className);
    node.appendChild(icon(iconName));
    node.appendChild(el("span", text));
    return node;
  }

  function addOptions(select, entries) {
    entries.forEach(function (e) {
      var option = el("option", e[1]);
      option.value = e[0];
      select.appendChild(option);
    });
  }

  function showThresholds() {
    inputs.forEach(function (input) {
      input.value = Rules.formatNumber(thresholds[input.dataset.key]);
      input.removeAttribute("aria-invalid");
    });
  }

  function say(text, isError) {
    var box = byId("message");
    box.textContent = text;
    box.classList.toggle("error", Boolean(isError));
  }

  function isExampleActive() {
    return thresholds.waitHours === EXAMPLE_HOURS &&
      thresholds.forwards === Rules.DEFAULTS.forwards &&
      thresholds.reopens === Rules.DEFAULTS.reopens;
  }

  function renderExample() {
    var active = isExampleActive();
    byId("run-example").textContent = active ? "Grenzwert zurück auf 24 Stunden" : "Grenzwert auf " + EXAMPLE_HOURS + " Stunden setzen";
    if (!active) {
      byId("example-result").textContent = "";
      return;
    }
    var before = Rules.evaluate(tickets, Rules.DEFAULTS);
    var dropped = before.results.filter(function (r, i) {
      return r.findings.length && !evaluation.results[i].findings.length;
    }).map(function (r) { return r.ticket.id; });
    byId("example-result").textContent =
      "Lange Wartezeit: vorher " + before.perRule.waitHours + ", jetzt " + evaluation.perRule.waitHours + " Ticket" +
      ". Auffällige Tickets: vorher " + before.flagged + ", jetzt " + evaluation.flagged +
      ". Nicht mehr auffällig: " + dropped.join(" und ") +
      ". Ticket 104832 wartet genau 48 Stunden und wird nicht markiert, weil die Regel „mehr als“ verlangt.";
  }

  function renderSummary() {
    var o = Rules.overview(evaluation);
    byId("kpi-total").textContent = o.total;
    byId("kpi-ok").textContent = o.ok;
    byId("kpi-flagged").textContent = o.flagged;
    byId("kpi-findings").textContent = o.findings;
    byId("note-total").textContent = "Servicetickets";
    byId("note-ok").textContent = percent.format(o.okShare) + " der Tickets";
    byId("note-flagged").textContent = percent.format(o.flaggedShare) + " der Tickets";
    byId("note-findings").textContent = "Mehrere je Ticket möglich";
    splitBar(o);
    byId("legend-ok").textContent = "Ohne Auffälligkeiten: " + percent.format(o.okShare);
    byId("legend-flagged").textContent = "Mit Auffälligkeiten: " + percent.format(o.flaggedShare);
    byId("summary").textContent = o.sentence;
    byId("show-flagged").hidden = !o.flagged;

    var list = byId("rule-bars");
    list.replaceChildren();
    o.ranking.forEach(function (entry) {
      var rule = entry.rule;
      var part = o.total ? entry.count / o.total : 0;
      var row = el("li");
      row.dataset.rule = rule.id;
      var head = el("div", undefined, "bar-head");
      var title = el("h4");
      var pick = el("button", rule.name, "rule-link");
      pick.type = "button";
      pick.disabled = !entry.count;
      pick.title = "Zeigt die betroffenen Tickets.";
      pick.addEventListener("click", function () { showRule(rule.id); });
      title.appendChild(icon(RULE_ICONS[rule.id]));
      title.appendChild(pick);
      head.appendChild(title);
      head.appendChild(el("span", entry.count + " von " + o.total + " Tickets (" + percent.format(part) + ")", "count"));
      row.appendChild(head);
      row.appendChild(bar(part));
      row.appendChild(el("p", rule.plain(thresholds), "plain"));
      list.appendChild(row);
    });
  }

  function rect(x, width, className) {
    var node = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    node.setAttribute("x", x + "%");
    node.setAttribute("width", width + "%");
    node.setAttribute("height", "100%");
    node.setAttribute("class", className);
    return node;
  }

  /* Gestapelter Balken: ohne und mit Auffälligkeiten ergeben zusammen alle Tickets. */
  function splitBar(o) {
    var ok = o.okShare * 100;
    var svg = byId("split");
    svg.replaceChildren();
    svg.classList.toggle("empty", !o.total);
    if (o.ok) svg.appendChild(rect(0, ok, "ok"));
    if (o.flagged) svg.appendChild(rect(ok, o.flaggedShare * 100, "warn"));
    if (o.ok && o.flagged) svg.appendChild(rect(ok, 0, "gap"));
  }

  /* Balken als SVG: Die Breite ist ein Attribut, kein Inline-Stil (Content-Security-Policy). */
  function bar(part) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "bar");
    svg.setAttribute("aria-hidden", "true");
    var fill = document.createElementNS(ns, "rect");
    fill.setAttribute("width", part * 100 + "%");
    fill.setAttribute("height", "100%");
    svg.appendChild(fill);
    return svg;
  }

  function factList(entries) {
    var list = el("dl", undefined, "facts");
    entries.forEach(function (fact) {
      var box = el("div");
      box.appendChild(el("dt", fact[0]));
      box.appendChild(el("dd", fact[1]));
      list.appendChild(box);
    });
    return list;
  }

  function findingBlock(f) {
    var rule = Rules.RULES.filter(function (r) { return r.id === f.ruleId; })[0];
    var block = el("section", undefined, "finding");
    var signal = el("div", undefined, "signal");
    signal.appendChild(labelled("h3", RULE_ICONS[f.ruleId], f.name));
    signal.appendChild(el("p", f.actual, "value"));
    signal.appendChild(el("p", f.limit, "limit"));
    block.appendChild(signal);
    var advice = el("div", undefined, "advice");
    advice.appendChild(labelled("h4", "clipboard-check", "Empfohlene Untersuchung"));
    advice.appendChild(el("p", rule.recommendation));
    block.appendChild(advice);
    return block;
  }

  function ticketItem(result) {
    var t = result.ticket;
    var findings = result.findings;
    var has = function (id) { return findings.some(function (f) { return f.ruleId === id; }); };
    var item = el("li");
    var details = el("details", undefined, findings.length ? "panel flagged" : "panel clear");
    details.dataset.id = t.id;

    var summary = el("summary");
    summary.appendChild(el("span", t.subject, "subject"));
    summary.appendChild(el("span", t.id + " · Bearbeitung: " + t.team + " · " + t.status, "meta"));
    var tags = el("span", undefined, "tags");
    if (findings.length) {
      tags.appendChild(el("span", findings.length + (findings.length === 1 ? " Auffälligkeit" : " Auffälligkeiten"), "tag count-tag"));
      findings.forEach(function (f) { tags.appendChild(el("span", f.name, "tag")); });
    } else {
      tags.appendChild(labelled("span", "circle-check", "ohne Auffälligkeit", "tag ok-tag"));
    }
    summary.appendChild(tags);
    summary.appendChild(icon("chevron-down"));
    details.appendChild(summary);

    if (findings.length) {
      var grid = el("div", undefined, "findings-grid");
      findings.forEach(function (f) { grid.appendChild(findingBlock(f)); });
      details.appendChild(grid);
    } else {
      details.appendChild(labelled("p", "circle-check", "Keine Prüfregel ausgelöst.", "all-clear"));
    }

    /* Was schon als Auffälligkeit gezeigt wird, steht hier nicht noch einmal. */
    var people = [
      ["Anfragesteller", t.requester],
      ["Anfragender Fachbereich", t.requesterTeam],
      ["Bearbeitender Fachbereich", t.team]
    ];
    if (!has("owner")) people.push(["Zuständiger Bearbeiter", t.owner || "Kein Bearbeiter zugewiesen"]);
    var values = [];
    if (!has("forwards")) values.push(["Weiterleitungen", t.forwards]);
    if (!has("waitHours")) values.push(["Wartezeit", Rules.formatNumber(t.waitHours) + " Stunden"]);
    if (!has("reopens")) values.push(["Wiedereröffnungen", t.reopens]);
    details.appendChild(factList(people.concat(values)));

    item.appendChild(details);
    return item;
  }

  function renderList() {
    var filters = {};
    filterKeys.forEach(function (key) { filters[key] = byId("f-" + key).value; });
    var matching = Rules.sortByFindings(Rules.filterResults(evaluation.results, filters));
    var view = Rules.paginate(matching, page, PAGE_SIZE);
    page = view.page;
    /* Die Überschrift nennt, was die Liste gerade zeigt. */
    byId("detail-title").textContent = LIST_TITLES[filters.flag];

    var list = byId("tickets");
    list.replaceChildren();
    view.items.forEach(function (r) { list.appendChild(ticketItem(r)); });

    byId("page-info").textContent = view.total
      ? "Seite " + view.page + " von " + view.pages + " · " + view.from + "–" + view.to + " von " + view.total + " Tickets"
      : "Kein Ticket passt zu dieser Filterauswahl.";
    byId("prev").disabled = view.page <= 1;
    byId("next").disabled = view.page >= view.pages;
  }

  function update() {
    evaluation = Rules.evaluate(tickets, thresholds);
    page = 1;
    renderSummary();
    renderExample();
    renderList();
  }

  function applyThresholds(next, lead) {
    var before = evaluation.flagged;
    thresholds = next;
    showThresholds();
    update();
    say(lead + " Auffällige Tickets: vorher " + before + ", jetzt " + evaluation.flagged + ".");
  }

  /* „Art der Auffälligkeit“ ergibt ohne Auffälligkeit keinen Sinn und wird dann gesperrt. */
  function syncRuleFilter() {
    var clean = byId("f-flag").value === "clean";
    if (clean) byId("f-rule").value = "";
    byId("f-rule").disabled = clean;
  }

  /* Stellt die Startansicht der Liste her. Grenzwerte bleiben unverändert. */
  function resetFilters() {
    byId("f-flag").value = "flagged";
    ["rule", "team", "status"].forEach(function (key) { byId("f-" + key).value = ""; });
    syncRuleFilter();
    page = 1;
    renderList();
  }

  /* Springt zur Ticketliste und setzt den Tastaturfokus auf ihre Überschrift. */
  function jumpToList() {
    byId("card-list").scrollIntoView();
    byId("detail-title").focus({ preventScroll: true });
  }

  /* Balken einer Auffälligkeit gewählt: Liste zeigt genau diese Tickets. */
  function showRule(id) {
    resetFilters();
    byId("f-rule").value = id;
    renderList();
    jumpToList();
  }

  function turnPage(step) {
    page += step;
    renderList();
    /* Tastaturfokus erhalten, wenn der gedrückte Knopf deaktiviert wurde. */
    var used = byId(step > 0 ? "next" : "prev");
    if (used.disabled) byId(step > 0 ? "prev" : "next").focus();
    byId("card-list").scrollIntoView();
  }

  addOptions(byId("f-rule"), Rules.RULES.map(function (r) { return [r.id, r.name]; }));
  addOptions(byId("f-team"), Data.TEAMS.map(function (t) { return [t, t]; }));
  addOptions(byId("f-status"), Data.STATUSES.map(function (s) { return [s, s]; }));

  filterKeys.forEach(function (key) {
    byId("f-" + key).addEventListener("change", function () {
      syncRuleFilter();
      page = 1;
      renderList();
    });
  });

  byId("prev").addEventListener("click", function () { turnPage(-1); });
  byId("next").addEventListener("click", function () { turnPage(1); });

  /* Ungültige Eingaben bleiben im Feld stehen; gerechnet wird mit dem letzten gültigen Wert. */
  function errorText(input) {
    var key = input.dataset.key;
    var field = { forwards: "Weiterleitungen", waitHours: "Wartezeit", reopens: "Wiedereröffnungen" }[key];
    var expected = key === "waitHours" ? "eine Zahl größer als 0" : "eine ganze Zahl ab 1";
    return field + ": Bitte " + expected + " eingeben. Es gilt weiter " + Rules.formatNumber(thresholds[key]) + ".";
  }

  /* Meldet alle noch ungültigen Felder. Liefert false, wenn es keine gibt. */
  function showErrors() {
    var invalid = inputs.filter(function (input) { return input.hasAttribute("aria-invalid"); });
    if (invalid.length) say(invalid.map(errorText).join(" "), true);
    return invalid.length > 0;
  }

  function commit(input) {
    var key = input.dataset.key;
    var value = Rules.parseThreshold(key, input.value);
    if (value === null) {
      input.setAttribute("aria-invalid", "true");
      showErrors();
      return;
    }
    var wasInvalid = input.hasAttribute("aria-invalid");
    input.removeAttribute("aria-invalid");
    if (value === thresholds[key]) {
      if (wasInvalid && !showErrors()) say("");
      return;
    }
    var before = evaluation.flagged;
    var next = Object.assign({}, thresholds);
    next[key] = value;
    thresholds = next;
    update();
    if (!showErrors()) say("Neu berechnet. Auffällige Tickets: vorher " + before + ", jetzt " + evaluation.flagged + ".");
  }

  inputs.forEach(function (input) {
    input.addEventListener("change", function () { commit(input); });
    /* Sobald ein fehlerhaftes Feld wieder gültig ist, verschwindet die Meldung sofort. */
    input.addEventListener("input", function () {
      if (input.hasAttribute("aria-invalid") && Rules.parseThreshold(input.dataset.key, input.value) !== null) commit(input);
    });
  });

  byId("run-example").addEventListener("click", function () {
    var next = Object.assign({}, Rules.DEFAULTS);
    if (!isExampleActive()) next.waitHours = EXAMPLE_HOURS;
    applyThresholds(next, "Neu berechnet.");
  });

  byId("reset-thresholds").addEventListener("click", function () {
    applyThresholds(Object.assign({}, Rules.DEFAULTS), "Grenzwerte auf die Ausgangswerte zurückgesetzt.");
  });

  byId("reset-filters").addEventListener("click", resetFilters);

  /* Nutzt die vorhandene Startansicht der Liste: nur Tickets mit Auffälligkeiten, ohne weitere Filter. */
  byId("show-flagged").addEventListener("click", function () {
    resetFilters();
    jumpToList();
  });

  tickets = Data.demoTickets();
  /* Feste Überschriften und Aufklapper erhalten ihre Icons aus derselben Quelle. */
  Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (node) {
    node.insertBefore(icon(node.getAttribute("data-icon")), node.firstChild);
  });
  Array.prototype.forEach.call(document.querySelectorAll("details > summary"), function (node) {
    node.appendChild(icon("chevron-down"));
  });

  showThresholds();
  syncRuleFilter();
  update();
})();
