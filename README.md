# Panikzähler

Addon für [HypeRate Desktop](https://www.hyperate.io). Überschreitet dein Puls die eingestellte Grenze, steigt der Zähler einmal. Erst wenn der Puls wieder **unter** die Grenze gefallen ist, kann die nächste Überschreitung zählen.

Das Overlay zeigt beispielsweise: **„Heute 8-mal die Fassung verloren.“**

## Unter Windows installieren

1. ZIP entpacken. Den enthaltenen Ordner `panic-counter` öffnen.
2. Mit **Windows + R** diesen Pfad öffnen:
   `%APPDATA%\HypeRate Desktop Beta\addons\panic-counter`
3. Die Dateien aus dem entpackten `panic-counter`-Ordner direkt dort hineinkopieren. Gleichnamige Addon-Dateien ersetzen. `addon.json` und `main.js` müssen direkt in diesem Ordner liegen, nicht in einem zweiten Unterordner.
4. In [HypeRate Desktop](https://www.hyperate.io) unter **Integrations → Panikzähler** einschalten und die angezeigten Berechtigungen bestätigen. Die App erkennt Dateiänderungen selbst; nach Änderungen fragt sie erneut nach Freigabe.
5. Das HypeRate-Overlay einschalten. Der Panikzähler erscheint daneben und kann wie das Puls-Widget verschoben und in der App skaliert werden. Bei Spielen den randlosen Fenstermodus verwenden, falls im exklusiven Vollbild kein Overlay erscheint.

Die Dateien bestehen aus einfachem JavaScript, HTML und CSS. Es ist keine zusätzliche Installation, kein Node.js und kein Build-Schritt nötig. Sie können auf einem anderen Betriebssystem vorbereitet und anschließend auf den Windows-PC kopiert werden.

## Bedienung

Alle Bedienelemente befinden sich auf der Addon-Seite in der App. Das Overlay dient nur zur Anzeige und zum Verschieben; es hat keine anklickbaren Schaltflächen.

| Einstellung | Funktion |
| --- | --- |
| Pulsgrenze (BPM) | Standard: 120. Werte **über** der Grenze zählen. Ein Wert **unter** der Grenze macht den Zähler wieder bereit. Genau auf der Grenze wird weder gezählt noch nach einem Treffer neu freigegeben. |
| Auswertung anzeigen / Zählen pausieren | Zeigt den heutigen Endstand im Overlay und pausiert die Zählung. Zum Fortsetzen wieder ausschalten. Am Ende deiner Session selbst einschalten. |
| Zähler zurücksetzen | Beim Einschalten einmal auf 0 setzen. Vor einem weiteren Reset aus- und wieder einschalten. Ein eingeschaltet gelassener Reset-Schalter löscht beim Neustart nicht nochmals den Stand. |
| Akzentfarbe | Farbe der Zahl und des linken Randes. |
| Ergebnistext | Eigener Text; `{count}` steht für die Anzahl. Lange Texte können im kleinen Overlay abgeschnitten werden. |
| Test | Zeigt sofort eine Test-Auswertung mit 8 Treffern. Der echte Tagesstand bleibt erhalten; die echte Zählung pausiert, solange dieser Schalter an ist. |

## Sofort ausprobieren

- **Schnelle Vorschau:** Overlay einschalten, auf der Addon-Seite **Test** einschalten. Es erscheinen die Zahl **8**, der Ergebnistext und die Kennzeichnung **Test**. Anschließend wieder ausschalten.
- **Zähllogik testen:** **Test** und **Auswertung anzeigen / Zählen pausieren** ausschalten. Pulsgrenze auf **120** lassen. Unter **Try it out → Through the zones** starten. Beim Anstieg von 60 auf 185 BPM muss der Testzähler genau einmal auf **1** steigen. Solange der simulierte Puls oben bleibt, zählt er nicht weiter.
- Die simulierten Pulsereignisse werden in einem getrennten Testzähler verarbeitet. Sobald echte Pulsdaten zurückkommen, erscheint wieder der echte Tagesstand. **Heart rate rises** erreicht bei niedrigem Ausgangspuls eventuell keine 120 BPM; dafür vorübergehend eine niedrigere Grenze wählen oder **Through the zones** verwenden.

## Zählverhalten

- Nach dem Start und nach einer Datenpause von mindestens 60 Sekunden muss zuerst ein Wert unterhalb der Grenze ankommen. Ein bereits hoher erster Messwert erzeugt keinen künstlichen Treffer.
- Eine Änderung der Pulsgrenze erzeugt allein keinen Treffer. Ebenso zählt das Fortsetzen nach einer Pause keinen bereits hohen Puls nachträglich.
- Der echte Tagesstand wird lokal gespeichert und übersteht einen Neustart der App. Um Mitternacht nach der lokalen Uhr des PCs beginnt ein neuer Tageszähler. Der Schalter zur Auswertung bleibt entsprechend deiner Einstellung an oder aus.
- Beispiel bei 120 BPM Grenze: `110 → 125 → 130 → 120 → 125` zählt **1**. Erst `119 → 125` erhöht auf **2**.
- Beim Schließen der App endet auch das Addon. Die Auswertung wird vorher über die Einstellung aktiviert; es gibt keine automatische Erkennung eines Stream-Endes.

## Berechtigungen

| Berechtigung | Zweck |
| --- | --- |
| `heartRate` | Pulsdaten und die simulierten Testereignisse empfangen. |
| `storage` | Den Tageszähler, das Datum und den Zustand des Reset-Schalters lokal speichern. Es wird kein Pulsverlauf gespeichert. |
| `overlay` | Zähler, Ergebnistext und Status anzeigen. |

**Hosts / Netzwerk:** keine. Das Addon versendet keine Daten und verwendet keine externen Pakete, Fonts oder Dienste.

## Dateien und Prüfung

`addon.json`, `main.js`, `overlay.html`, `overlay.js` und `overlay.css` bilden das Addon. `AGENTS.md` ist die unveränderte mitgelieferte Anleitung.

Die Zähllogik wurde mit einer nachgebildeten dokumentierten HypeRate-Schnittstelle getestet, darunter Grenzwerte, Absinken, Neustart, Einstellungen, Tageswechsel und simulierte Daten. Ein Test in der tatsächlichen Windows-Beta ist hier nicht möglich. Fehlermeldungen stehen auf der Addon-Seite zusammen mit dem Neustart-Button.

Made for [HypeRate Desktop](https://www.hyperate.io), your heart rate in games and streams.
