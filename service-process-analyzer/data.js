/* 20 bewusst ausgewählte, fiktive Demotickets. Alle Personen, Vorgänge und Unternehmensdaten sind frei erfunden. */
(function (root) {
  "use strict";

  var TEAMS = ["IT-Support", "Anwendungsbetreuung", "Datenanalyse", "Finanzen & Controlling", "Personalservice", "Einkauf"];
  var STATUSES = ["Offen", "In Bearbeitung", "Wartend", "Abgeschlossen"];

  var IT = TEAMS[0], APP = TEAMS[1], DATA = TEAMS[2], FIN = TEAMS[3], HR = TEAMS[4], BUY = TEAMS[5];
  var OPEN = STATUSES[0], WORK = STATUSES[1], WAIT = STATUSES[2], DONE = STATUSES[3];

  /* Ein Verzeichnis für alle erfundenen Personen: jede gehört zu genau einem Fachbereich. */
  var DEPARTMENTS = {
    "IT-Support": ["Lena Hartwig", "Tarek Aydin"],
    "Anwendungsbetreuung": ["Nadine Roth", "Jonas Pfeiffer"],
    "Datenanalyse": ["Mira Kowalski", "Felix Brandner"],
    "Finanzen & Controlling": ["Sophie Lindner", "Daniel Okafor"],
    "Personalservice": ["Katrin Sommer", "Emre Yildiz"],
    "Einkauf": ["Paul Weidner", "Carla Nowak"],
    "Vertrieb": ["Marco Seidel", "Anja Feld"],
    "Marketing": ["Laura Engels", "David Kranz"],
    "Lager & Versand": ["Sven Albrecht", "Aylin Demir"],
    "Geschäftsleitung": ["Helena Vogt"]
  };
  var PEOPLE = {};
  Object.keys(DEPARTMENTS).forEach(function (department) {
    DEPARTMENTS[department].forEach(function (name) { PEOPLE[name] = department; });
  });
  /* Bearbeiter gibt es nur in den Fachbereichen, die Tickets bearbeiten. */
  var STAFF = {};
  TEAMS.forEach(function (team) { STAFF[team] = DEPARTMENTS[team]; });

  /* [Betreff, Zuständiger Fachbereich, Status, Bearbeiter (0 = keiner, sonst 1 oder 2), Weiterleitungen, Wartezeit h, Wiedereröffnungen, Anfragesteller] */
  var ROWS = [
    ["Passwort zurücksetzen", IT, DONE, 1, 0, 1.5, 0, "Marco Seidel"],
    ["Zugriff auf Reporting-Ordner", FIN, WORK, 1, 3, 6, 0, "Anja Feld"],
    ["Freigabe für neue Softwarelizenz", BUY, WAIT, 1, 2, 24, 0, "Laura Engels"],
    ["Zeiterfassung zeigt falschen Saldo", HR, WAIT, 1, 0, 24.1, 0, "Sven Albrecht"],
    ["Laptop für Einarbeitung bereitstellen", IT, OPEN, 0, 0, 2, 0, "Katrin Sommer"],
    ["Schnittstelle überträgt Datensätze doppelt", APP, DONE, 1, 1, 12, 1, "Sophie Lindner"],
    ["Dashboard wird nicht aktualisiert", DATA, WAIT, 0, 5, 72, 2, "Marco Seidel"],
    ["Export für Monatsabschluss unvollständig", FIN, DONE, 2, 3, 30, 0, "Helena Vogt"],
    ["Eintrag im Mitarbeiterportal korrigieren", HR, DONE, 0, 1, 5, 0, "David Kranz"],
    ["Drucker im 2. OG nicht erreichbar", IT, OPEN, 0, 4, 18, 0, "Carla Nowak"],
    ["Fehlermeldung beim Speichern eines Auftrags", APP, WORK, 2, 2, 20, 2, "Anja Feld"],
    ["Lieferantenstammdaten ändern", BUY, WAIT, 2, 1, 48, 0, "Daniel Okafor"],
    ["Neues Feld im Monatsbericht", DATA, WORK, 1, 1, 8, 0, "Helena Vogt"],
    ["VPN-Verbindung bricht ab", IT, WAIT, 2, 4, 40, 1, "Laura Engels"],
    ["Rückfrage zu einer Kostenstelle", FIN, OPEN, 1, 0, 3, 0, "Paul Weidner"],
    ["Arbeitgeberbescheinigung anfordern", HR, DONE, 2, 0, 16, 0, "Aylin Demir"],
    ["Berechtigung für Testsystem", APP, WORK, 0, 1, 10, 0, "Mira Kowalski"],
    ["Bestellstatus nicht sichtbar", BUY, DONE, 1, 2, 22, 0, "Sven Albrecht"],
    ["Abweichende Zahlen in zwei Berichten", DATA, WAIT, 2, 2, 30, 1, "Sophie Lindner"],
    ["Gemeinsames Postfach einrichten", IT, DONE, 1, 0, 4, 0, "Emre Yildiz"]
  ];

  function demoTickets() {
    return ROWS.map(function (r, i) {
      return {
        id: String(104821 + i),
        subject: r[0],
        team: r[1],
        status: r[2],
        requester: r[7],
        requesterTeam: PEOPLE[r[7]],
        owner: r[3] ? STAFF[r[1]][r[3] - 1] : "",
        forwards: r[4],
        waitHours: r[5],
        reopens: r[6]
      };
    });
  }

  var api = { TEAMS: TEAMS, STATUSES: STATUSES, STAFF: STAFF, PEOPLE: PEOPLE, demoTickets: demoTickets };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SPAData = api;
})(this);
