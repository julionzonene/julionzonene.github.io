# Serviceprozessanalyse (Portfolio-Demo)

Automatisierte Erkennung von Auffälligkeiten in Serviceprozessen. Prototyp, kein Ticketsystem. **Alle Personen, Vorgänge und Unternehmensdaten sind frei erfunden.** Die Grenzwerte sind Beispiele, keine allgemeingültigen Standards.

## Lokal starten

`Serviceprozessanalyse.html` per Doppelklick im Browser öffnen. Keine Installation, kein Server. Die eingebettete Vorschau mancher Werkzeuge lädt lokale Skriptdateien nicht; dann einen normalen Browser verwenden.

## Aufbau der Seite

1. Kopfbereich mit „Zurück zum Portfolio“ (relativ: `../index.html`)
2. Ergebnis der Analyse: vier Kennzahlen (geprüft, ohne, mit Auffälligkeiten, Prüfbefunde), gestapelter Balken, Zusammenfassung, Prozessauffälligkeiten absteigend nach betroffenen Tickets (Skala: alle Tickets), Schaltfläche „Auffällige Tickets anzeigen“ (setzt die Listenfilter auf die Startansicht)
3. Auswirkung eines Grenzwerts testen (24 → 48 Stunden; die anderen Grenzwerte gehen auf ihren Ausgangswert), Prüfregeln konfigurieren, „Grenzwerte zurücksetzen“
4. Ticketliste (fünf je Seite, Details aufklappbar): je Auffälligkeit Ticketwert, geltende Prüfgrenze und „Empfohlene Untersuchung“, dazu einmal die „Empfohlene organisatorische Klärung“
5. „Über das Projekt“ steht eingeklappt direkt unter dem Kopfbereich: Projektangaben, Methodik, Funktionsweise, darin Praxisbeispiel, Rollen und Zuständigkeiten, Datengrundlage

Die Liste zeigt beim Start auffällige Tickets, sortiert nach Anzahl der Auffälligkeiten, **nicht nach Dringlichkeit**. Filter ändern nie die Kennzahlen. Bei „Nur ohne Auffälligkeit“ ist der Filter „Art der Auffälligkeit“ gesperrt. „Filter zurücksetzen“ stellt die Startansicht der Liste her; Grenzwerte bleiben.

Den früheren Knopf „Beispieldaten laden“ gibt es nicht mehr: Die Beispieldaten sind fest und ändern sich nie.

## Farben

Schrift: reines Weiß (#FFFFFF) auf Dunkelblau, reines Schwarz (#000000) auf hellen Flächen. Farbige Schrift nur als Signal: Bernstein = erkannte Auffälligkeit, Blau = empfohlene Untersuchung, Rot = ungültige Eingabe. Grün (Fläche und Icon) = keine Prüfregel ausgelöst. Die Farben drücken **keine Dringlichkeit und kein Risiko** aus; jede Aussage steht auch als Text da.

Icons: [Lucide](https://lucide.dev), lokal eingebunden, ohne CDN; Linienbreite 2; 16 px in der Statusmarke, 20 px an Bedienelementen und Unterüberschriften, 24 px an Abschnittstiteln. Formen unverändert aus dem offiziellen Paket `lucide-static` 1.96.0.

## Abgrenzung

Die Anwendung erkennt Auffälligkeiten und bereitet deren Untersuchung vor. Sie führt keine Ursachenanalyse, Mitarbeiterbewertung, Dringlichkeitsbewertung oder Aufgabenzuweisung durch und empfiehlt keine einzelnen Personen.

## Rollen

| Begriff | Bedeutung |
|---|---|
| Ticketnummer | eindeutige sechsstellige Kennung |
| Anfragesteller | Person, die das Anliegen meldet |
| Anfragender Fachbereich | Fachbereich, aus dem die Meldung stammt |
| Aktuell zugewiesener Fachbereich | Fachbereich, dem das Ticket derzeit zugeordnet ist |
| Zuständiger Bearbeiter | konkret zugewiesene Person dieser Abteilung |
| Servicekoordination | beispielhafte Nutzerrolle der Anwendung |

Alle Namen stehen in einem Verzeichnis in `data.js`; jede Person gehört zu genau einem Fachbereich.

## Prüfregeln

| Code | Regel | In einfacher Sprache | Prüfwert (Standard) | Einstellbar |
|---|---|---|---|---|
| R1 | Häufige Weiterleitung | mindestens 3-mal weitergegeben | Weiterleitungen ≥ 3 | ganze Zahl ab 1 |
| R2 | Lange Wartezeit | insgesamt länger als 24 Stunden gewartet | Wartezeit > 24 h | Zahl größer als 0 |
| R3 | Fehlende Bearbeiterzuweisung | nicht abgeschlossen und niemandem zugewiesen | Status nicht „Abgeschlossen“ und kein Bearbeiter | nein |
| R4 | Wiedereröffnung | mindestens 1-mal erneut geöffnet | Wiedereröffnungen ≥ 1 | ganze Zahl ab 1 |

Die Prüfung läuft nach festen Regeln ohne KI. Entwickelt wurde die Anwendung mit KI-Unterstützung.

Ungültige Eingaben (null, negative Zahlen, Text) bleiben im Feld stehen und werden gemeldet. Gerechnet wird mit dem letzten gültigen Wert, bis das Feld wieder gültig ist.

## Beispieldaten und Sollwerte

20 Tickets, 12 auffällig (60 %), R1: 5, R2: 6, R3: 4, R4: 5. Bei 48 h: 10 auffällig (50 %), R2: 1.

| Ticket | Weiterl. / Std. / Wiedereröffn. | Besonderheit | Soll |
|---|---|---|---|
| 104821 | 0 / 1,5 / 0 | | – |
| 104822 | 3 / 6 / 0 | genau am Grenzwert R1 | R1 |
| 104823 | 2 / 24 / 0 | genau 24 h | – |
| 104824 | 0 / 24,1 / 0 | knapp über 24 h, Beispiel auf der Seite | R2 |
| 104825 | 0 / 2 / 0 | offen, kein Bearbeiter | R3 |
| 104826 | 1 / 12 / 1 | genau am Grenzwert R4 | R4 |
| 104827 | 5 / 72 / 2 | wartend, kein Bearbeiter | R1, R2, R3, R4 |
| 104828 | 3 / 30 / 0 | abgeschlossen | R1, R2 |
| 104829 | 1 / 5 / 0 | abgeschlossen, kein Bearbeiter | – |
| 104830 | 4 / 18 / 0 | offen, kein Bearbeiter | R1, R3 |
| 104831 | 2 / 20 / 2 | | R4 |
| 104832 | 1 / 48 / 0 | genau 48 h | R2 |
| 104833 | 1 / 8 / 0 | | – |
| 104834 | 4 / 40 / 1 | | R1, R2, R4 |
| 104835 | 0 / 3 / 0 | | – |
| 104836 | 0 / 16 / 0 | | – |
| 104837 | 1 / 10 / 0 | in Bearbeitung, kein Bearbeiter | R3 |
| 104838 | 2 / 22 / 0 | | – |
| 104839 | 2 / 30 / 1 | | R2, R4 |
| 104840 | 0 / 4 / 0 | | – |

## Dateien

| Datei | Inhalt |
|---|---|
| `Serviceprozessanalyse.html`, `styles.css`, `app.js` | Oberfläche und Bedienung |
| `rules.js` | Regeln, Kennzahlen, Eingabeprüfung, Filter, Sortierung, Seiten |
| `icons.js`, `LICENSE-lucide.txt` | dreizehn Line-Icons aus Lucide 1.96.0 (ISC, teils MIT) und Lizenztext; die Lizenzdatei muss mit veröffentlicht werden |
| `data.js` | 20 Beispieltickets und Personenverzeichnis |
| `tests/rules.test.js` | automatische Tests |
| `tests/dataset-100.js` | früherer Bestand mit 100 Tickets, nur für Tests |
| `tests/acceptance-data.js`, `tests/ABNAHME_TESTDATEN.md` | separater Abnahmedatensatz (eigene Kennungen T-01 bis T-10) |

## Tests

```powershell
node --test
```

### Tatsächliche Ergebnisse vom 24.12.2026

**Automatisch** (Node 26.14.0): 23 Tests, 23 bestanden. Darunter: eindeutige Ticketnummern 104821–104840, Zuordnung von Personen und Fachbereichen, Kennzahlen, Abgleich des Erklärbeispiels mit 104824.

**Im Browser** (eingebettete Vorschau über temporären lokalen Server, per Skript): Seiten, Filter einschließlich „Filter zurücksetzen“ und gesperrtem Filter, Sortierung, Grenzwerte, ungültige Eingabe, „Grenzwerte zurücksetzen“, Beispiel; keine alten Kennungen im sichtbaren Text; keine Konsolenmeldungen; Textkontraste in den geprüften Elementen mindestens 6,2:1 (223 Textelemente, Aufklapper geöffnet), Balken 4,2:1. Bei 375 px kein horizontales Scrollen, Seite 2750 px hoch (rund 3,4 Bildschirme). Balken: Breite entspricht dem Anteil bei 25, 30, 20, 25 % sowie 0, 5, 70 und 100 %; Filter ändern sie nicht.

**Doppelklick-Start:** Edge im Hintergrundmodus lud `index.html` (heute `Serviceprozessanalyse.html`) von der Festplatte (20 / 12 / 60 %).

**Nicht geprüft:** Firefox, Safari, echte Mobilgeräte, Screenreader, vollständige Tastaturbedienung, GitHub Pages, Verständlichkeit mit Testpersonen.

**Layoutrunde (WORK ORDER 008):** Kopfbereich zentriert; Grenzwertvergleich 24/48 Stunden als Gegenüberstellung; Eingabefelder einheitlich beschriftet und auf gleicher Höhe (schmal: untereinander); Rollen nach meldender Seite, bearbeitender Seite und Überblick gegliedert, Ticketnummer separat als Kennung. Geprüft bei 320, 375, 768 und 1280 px ohne horizontales Scrollen. Durch die Gegenüberstellung und die gestapelten Felder ist die Seite etwas länger als zuvor (Desktop 2095 statt 1957 px, Smartphone 2750 statt 2609 px, jeweils Startzustand).

## Grenzen

- Kein Import, Export oder Speichern; nach dem Neuladen gelten die Standardwerte.
- Die Wartezeit ist ein vorgegebener Wert; Geschäftszeiten und Wartegründe werden nicht modelliert.
- Keine Gewichtung nach Priorität, Auswirkung oder Alter.
- Die Texte zu den Beispielen nennen die Tickets 104824 und 104832 fest.
- Der Abnahmedatensatz lässt sich nicht in der Oberfläche anzeigen.

## UX-Überarbeitung vom 24.12.2026

Kopfbereich und Ergebnisübersicht an die Datenqualitätsprüfung angeglichen; Regeln, Grenzwerte und Daten unverändert, nur die Regelbeschreibungen neu formuliert. Automatisch: 24 Tests bestanden. Im Browser: 20 / 8 / 12 / 20 (60 %), bei 48 h 20 / 10 / 10 / 15; kein horizontales Scrollen bei 320, 375, 768, 1024 und 1440 px. Nicht geprüft: Screenreader, vollständiger Tastaturdurchlauf, Firefox, Safari, echte Mobilgeräte, Start per Doppelklick nach dieser Änderung. Aufnahmen: `../design-varianten/spa-ux-001/`; Stand davor: `../sicherung/service-process-analyzer-vor-ux-001/`. Frühere Angaben in diesem Dokument zu Seitenhöhe und Kontrastzählung gelten für den alten Stand.

## Begriffspräzisierung (Work Order 009, 24.12.2026)

Name auf Deutsch („Serviceprozessanalyse“), neue Einleitung, „Aktuell zugewiesener Fachbereich“, „Fehlende Bearbeiterzuweisung“, „Kein Bearbeiter zugewiesen“, „Gesamtwartezeit“, „Empfohlene organisatorische Klärung“ ohne verbindliche Zuständigkeit. Regeln, Daten und Kennzahlen unverändert. 24 Tests bestanden. Stand davor: `../sicherung/service-process-analyzer-vor-wo009/`.
