/* Abnahme-Testdatensatz (fiktiv). Sollwerte von Hand festgelegt, siehe ABNAHME_TESTDATEN.md. */
"use strict";

function ticket(id, status, owner, forwards, waitHours, reopens) {
  return { id: id, team: "Testteam", status: status, owner: owner, forwards: forwards, waitHours: waitHours, reopens: reopens };
}

const tickets = [
  ticket("T-01", "Offen", "Person 01", 0, 2, 0),
  ticket("T-02", "In Bearbeitung", "Person 02", 3, 5, 0),
  ticket("T-03", "In Bearbeitung", "Person 03", 2, 24, 0),
  ticket("T-04", "Wartend", "Person 04", 1, 24.1, 0),
  ticket("T-05", "Offen", "", 0, 1, 0),
  ticket("T-06", "Abgeschlossen", "", 0, 3, 0),
  ticket("T-07", "Abgeschlossen", "Person 05", 0, 10, 1),
  ticket("T-08", "Wartend", "", 4, 50, 2),
  ticket("T-09", "Abgeschlossen", "Person 06", 3, 30, 0),
  ticket("T-10", "In Bearbeitung", "Person 07", 2, 0, 0)
];

const scenarios = [
  {
    name: "A: Standard",
    thresholds: { forwards: 3, waitHours: 24, reopens: 1 },
    flaggedIds: ["T-02", "T-04", "T-05", "T-07", "T-08", "T-09"],
    share: 0.6,
    perRule: { forwards: 3, waitHours: 3, owner: 2, reopens: 2 }
  },
  {
    name: "B: weniger Treffer",
    thresholds: { forwards: 4, waitHours: 48, reopens: 2 },
    flaggedIds: ["T-05", "T-08"],
    share: 0.2,
    perRule: { forwards: 1, waitHours: 1, owner: 2, reopens: 1 }
  },
  {
    name: "C: mehr Treffer",
    thresholds: { forwards: 2, waitHours: 0, reopens: 1 },
    flaggedIds: ["T-01", "T-02", "T-03", "T-04", "T-05", "T-06", "T-07", "T-08", "T-09", "T-10"],
    share: 1,
    perRule: { forwards: 5, waitHours: 9, owner: 2, reopens: 2 }
  }
];

/* Sollwerte je Ticket im Standardszenario */
const expectedRules = {
  "T-01": [], "T-02": ["R1"], "T-03": [], "T-04": ["R2"], "T-05": ["R3"],
  "T-06": [], "T-07": ["R4"], "T-08": ["R1", "R2", "R3", "R4"], "T-09": ["R1", "R2"], "T-10": []
};

module.exports = { tickets, scenarios, expectedRules };
