# Serviceprozessanalyse

Findet in Servicetickets mögliche Schwachstellen bei der Bearbeitung: lange Wartezeiten, häufige Weiterleitungen, fehlende Bearbeiter und Wiedereröffnungen.

Die Anwendung ist ein Prototyp, kein Ticketsystem. **Alle Personen, Vorgänge und Unternehmensdaten sind frei erfunden.** Die Prüfung folgt festen Regeln und läuft ohne KI, entwickelt wurde sie mit KI-Unterstützung.

[Anwendung ausprobieren](https://julionzonene.github.io/service-process-analyzer/Serviceprozessanalyse.html)

## Aufbau der Seite

1. **Ergebnis der Analyse:** vier Kennzahlen und die Auffälligkeiten nach Art
2. **Auffällige Tickets:** Liste mit Filtern, je Ticket mit empfohlener Untersuchung
3. **Selbst testen:** Grenzwerte ändern und die Wirkung sehen

## Die vier Regeln

| Regel | Auffällig, wenn | Grenzwert änderbar |
|---|---|---|
| Häufige Weiterleitung | mindestens 3 Weiterleitungen | ja |
| Lange Wartezeit | mehr als 24 Stunden Wartezeit | ja |
| Fehlende Bearbeiterzuweisung | Ticket nicht abgeschlossen und ohne Bearbeiter | nein |
| Wiedereröffnung | mindestens 1-mal erneut geöffnet | ja |

Ungültige Eingaben werden gemeldet. Bis zur Korrektur gilt der letzte gültige Wert.

## Beispieldaten

| Grenzwert Wartezeit | Tickets | Ohne / mit Auffälligkeiten | Prüfbefunde | Weiterleitung / Wartezeit / Bearbeiter / Wiedereröffnung |
|---|---|---|---|---|
| 24 Stunden (Standard) | 20 | 8 / 12 | 20 | 5 / 6 / 4 / 5 |
| 48 Stunden | 20 | 10 / 10 | 15 | 5 / 1 / 4 / 5 |

Einige Tickets liegen absichtlich an einer Grenze:

- 104822: genau 3 Weiterleitungen, wird markiert
- 104823: genau 24 Stunden, wird nicht markiert
- 104824: 24,1 Stunden, wird markiert
- 104826: genau 1 Wiedereröffnung, wird markiert
- 104829: ohne Bearbeiter, aber abgeschlossen, wird nicht markiert
- 104832: genau 48 Stunden, bei 24 Stunden markiert, bei 48 Stunden nicht

## Tests

Mit Node.js in diesem Ordner:

```
node --test
```

Die Tests in `tests/rules.test.js` prüfen die Regeln, Grenzfälle, Kennzahlen, Filter und Seiten. [`tests/ABNAHME_TESTDATEN.md`](tests/ABNAHME_TESTDATEN.md) enthält zusätzlich zehn Tickets mit von Hand abgeleiteten Sollwerten.

## Grenzen

- Kein Import, Export oder Speichern. Nach dem Neuladen gelten die Standardwerte.
- Die Wartezeit ist vorgegeben. Arbeitszeiten und Wartegründe werden nicht berechnet.
- Keine Bewertung von Dringlichkeit, Ursachen oder Mitarbeitenden.
- Die Regel zum fehlenden Bearbeiter hat keine Frist.

## Aufbau des Codes

`Serviceprozessanalyse.html`, `styles.css` und `app.js` bilden die Oberfläche, `rules.js` enthält die Regeln, `data.js` die Beispieltickets. Ohne Frameworks und ohne Netzzugriff. Zum lokalen Ansehen genügt ein Doppelklick auf die HTML-Datei.

Icons: [Lucide](https://lucide.dev), Lizenz in [`LICENSE-lucide.txt`](LICENSE-lucide.txt).
