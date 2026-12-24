# Abnahme-Testdatensatz

Zehn frei erfundene Tickets, getrennt von den 20 Demotickets. Die Sollwerte wurden von Hand aus den Regeln abgeleitet und lassen sich ohne Programm nachrechnen. Dieselben Daten liegen maschinenlesbar in `acceptance-data.js`.

## Regeln mit Standardwerten

- R1: Weiterleitungen ≥ 3
- R2: kumulierte Wartezeit > 24 h
- R3: Status nicht „Abgeschlossen“ und kein Verantwortlicher (in der Anwendung: „zuständiger Bearbeiter“)
- R4: Wiedereröffnungen ≥ 1

## Tickets und Sollwerte (Standard)

| ID | Status | Verantwortlich | Weiterl. | Wartezeit h | Wiedereröffn. | Soll | Prüfzweck |
|---|---|---|---|---|---|---|---|
| T-01 | Offen | Person 01 | 0 | 2 | 0 | – | unauffällig |
| T-02 | In Bearbeitung | Person 02 | 3 | 5 | 0 | R1 | genau am Grenzwert R1 |
| T-03 | In Bearbeitung | Person 03 | 2 | 24 | 0 | – | knapp unter R1, genau 24 h |
| T-04 | Wartend | Person 04 | 1 | 24,1 | 0 | R2 | knapp über R2 |
| T-05 | Offen | – | 0 | 1 | 0 | R3 | offen ohne Verantwortlichen |
| T-06 | Abgeschlossen | – | 0 | 3 | 0 | – | abgeschlossen ohne Verantwortlichen |
| T-07 | Abgeschlossen | Person 05 | 0 | 10 | 1 | R4 | genau am Grenzwert R4 |
| T-08 | Wartend | – | 4 | 50 | 2 | R1, R2, R3, R4 | Mehrfachtreffer |
| T-09 | Abgeschlossen | Person 06 | 3 | 30 | 0 | R1, R2 | Zahlenregeln bei abgeschlossenem Ticket |
| T-10 | In Bearbeitung | Person 07 | 2 | 0 | 0 | – | Wartezeit null |

## Soll-Kennzahlen

| Szenario | Grenzwerte (R1 / R2 / R4) | Tickets | Auffällig | Anteil | R1 | R2 | R3 | R4 |
|---|---|---|---|---|---|---|---|---|
| A: Standard | ≥ 3 / > 24 / ≥ 1 | 10 | 6 | 60 % | 3 | 3 | 2 | 2 |
| B: strenger gefasst, weniger Treffer | ≥ 4 / > 48 / ≥ 2 | 10 | 2 | 20 % | 1 | 1 | 2 | 1 |
| C: weiter gefasst, mehr Treffer | ≥ 2 / > 0 / ≥ 1 | 10 | 10 | 100 % | 5 | 9 | 2 | 2 |

Auffällige Tickets je Szenario:

- A: T-02, T-04, T-05, T-07, T-08, T-09
- B: T-05, T-08
- C: T-01 bis T-10

## Grenze dieser Abnahme

Die Oberfläche lädt nur die 20 Demotickets. Dieser Datensatz wird deshalb nicht in der Anwendung angezeigt, sondern mit `node --test` gegen dieselbe Regeldatei (`rules.js`) geprüft. Für eine vom automatischen Test unabhängige Abnahme die Tabelle oben von Hand nachrechnen und zusätzlich in der Anwendung Demotickets stichprobenartig gegen die Sollwerte in der README prüfen.

Hinweis: Szenario C verwendet eine Wartezeitgrenze von 0. Das ist nur im automatischen Test möglich; die Oberfläche verlangt eine Zahl größer als 0.
