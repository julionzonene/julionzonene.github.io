/* Interner Testbestand mit 100 fiktiven Tickets (nicht Teil der öffentlichen Demo). */
(function (root) {
  "use strict";

  var SEED = 20260101;
  var TEAMS = ["Team A", "Team B", "Team C", "Team D", "Team E"];
  var STATUSES = ["Offen", "In Bearbeitung", "Wartend", "Abgeschlossen"];
  var ACTIVE = ["Offen", "In Bearbeitung", "Wartend"];

  /* Gezielte Grenzfälle: [Team, Status, Verantwortlich, Weiterleitungen, Wartezeit h, Wiedereröffnungen] */
  var EDGE_CASES = [
    ["Team A", "In Bearbeitung", "Person 01", 3, 6, 0],     // genau 3 Weiterleitungen
    ["Team B", "Wartend", "Person 02", 2, 24, 0],           // knapp darunter bzw. genau 24 h
    ["Team C", "Wartend", "Person 03", 0, 24.1, 0],         // knapp über 24 h
    ["Team D", "Offen", "", 0, 2, 0],                       // offen ohne Verantwortlichen
    ["Team E", "Abgeschlossen", "", 1, 5, 0],               // abgeschlossen ohne Verantwortlichen
    ["Team A", "Abgeschlossen", "Person 04", 0, 8, 1],      // genau 1 Wiedereröffnung
    ["Team B", "Wartend", "", 5, 72, 2],                    // alle vier Regeln
    ["Team C", "Abgeschlossen", "Person 05", 3, 30, 0]      // abgeschlossen, zwei Regeln
  ];

  /* Kleiner Zufallsgenerator mit festem Startwert (mulberry32). */
  function createRandom(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generateTickets() {
    var random = createRandom(SEED);
    function int(min, max) { return min + Math.floor(random() * (max - min + 1)); }
    function pick(list) { return list[int(0, list.length - 1)]; }
    function hours(min, max) { return int(min * 10, max * 10) / 10; }
    function person() { var n = int(1, 15); return "Person " + (n < 10 ? "0" : "") + n; }

    var rows = EDGE_CASES.slice();

    while (rows.length < 100) {
      /* Grundfall: unauffälliges Ticket */
      var status = pick(STATUSES);
      var owner = person();
      var forwards = int(0, 2);
      var wait = hours(0, 24);
      var reopens = 0;
      var situation = random();

      if (situation < 0.50) {
        /* bleibt unauffällig */
      } else if (situation < 0.60) {          // mehrfach weitergeleitet
        forwards = int(3, 6);
      } else if (situation < 0.72) {          // lange kumulierte Wartezeit
        status = pick(["Wartend", "Wartend", "In Bearbeitung", "Abgeschlossen"]);
        wait = hours(25, 96);
      } else if (situation < 0.79) {          // noch niemand zugewiesen
        status = pick(ACTIVE);
        owner = "";
      } else if (situation < 0.88) {          // erneut geöffnet
        reopens = int(1, 3);
      } else if (situation < 0.95) {          // mehrere Merkmale zugleich
        forwards = int(3, 5);
        wait = hours(25, 120);
        reopens = int(0, 2);
        if (status !== "Abgeschlossen" && random() < 0.4) owner = "";
      } else {                                // abgeschlossen ohne Eintrag
        status = "Abgeschlossen";
        owner = "";
      }

      rows.push([pick(TEAMS), status, owner, forwards, wait, reopens]);
    }

    return rows.map(function (r, i) {
      return {
        id: String(200001 + i),
        team: r[0],
        status: r[1],
        owner: r[2],
        forwards: r[3],
        waitHours: r[4],
        reopens: r[5]
      };
    });
  }

  var api = { TEAMS: TEAMS, STATUSES: STATUSES, generateTickets: generateTickets };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SPADataset100 = api;
})(this);
