# SV Gustlmännchen

Die Vereinsseite der Hobbyliga-Truppe: Trainingstermine eintragen, gemeinsam
abstimmen, wer kann — und den Strafkatalog vor Augen haben.

Kein Build, keine Abhängigkeiten. Die ganze Seite ist `index.html`, dazu das
Wappen `wappen.svg`, die Serveradresse in `konfig.js` und der Ordner
`spieler/` mit den Fotos. Die Schrift Inter kommt von Google Fonts; ohne Netz
fällt die Seite auf Systemschriften zurück und bleibt bedienbar.

Die Seite hat zwei Ebenen:

* **Startseite** — für alle sichtbar: Begrüßung, die Mannschaft mit 18 Plätzen,
  „Über den Verein", „Dritte Halbzeit" und die Anmeldung.
* **Interner Bereich** — erst nach der Anmeldung: Kader, Kalender, Abstimmung,
  Strafkatalog.

---

## Gemeinsam oder nur auf diesem Gerät

Oben im Kopf steht immer, was gerade gilt:

| Anzeige | Bedeutung |
| --- | --- |
| **gemeinsam** (grün) | Kader, Termine, Stimmen und Strafen liegen auf dem Vereinsserver. Alle sehen denselben Stand. |
| **nur auf diesem Gerät** | In `konfig.js` ist kein Server eingetragen. Die Seite funktioniert, aber jeder sieht nur seine eigenen Eintragungen. |
| **Server nicht erreichbar** | Ein Server ist eingetragen, antwortet aber nicht. Eintragungen bleiben solange lokal. |
| **Passwort abgelehnt** | Der Server nimmt das eingegebene Vereinspasswort nicht an. |

Zum Einschalten die Adresse des Servers in `konfig.js` eintragen:

```js
window.SVG_SERVER = 'https://gustl-server.dein-name.workers.dev';
```

Wie dieser Server in rund zehn Minuten entsteht — kostenlos bei Cloudflare
oder auf einem eigenen Rechner — steht in [`server/README.md`](server/README.md).
Der fertige Code dafür liegt daneben: [`server/worker.js`](server/worker.js)
und [`server/server.mjs`](server/server.mjs).

Die Seite hält Änderungen zusammen, auch wenn zwei gleichzeitig tippen: Sie
schickt ihren Stand samt der Revision mit, auf der er beruht. Antwortet der
Server mit `409`, nimmt sie den fremden Stand und trägt ihre eigenen offenen
Änderungen dort noch einmal auf.

---

## Benutzen

1. **Anmelden** — Name (Rückennummer optional) und das **Vereinspasswort**.
   Erst danach erscheinen Kader, Kalender, Abstimmung und Strafkatalog.

   > Die Sperre auf der Seite ist ein Sichtschutz, kein Zugangsschutz: Die
   > Seite läuft im Browser des Betrachters, wer den Quelltext liest, kommt
   > an die Anzeige. Was der Server schützt, ist das **Schreiben** — ohne das
   > richtige Passwort nimmt er nichts an.
2. **Kalender** — Tag anklicken, Uhrzeit eintragen, fertig; der Ort ist
   freiwillig. Wer einen Termin einträgt, steht automatisch auf „dabei". Ein
   blaues Feld zeigt, dass an dem Tag etwas ansteht, die Zahl darin die
   Zusagen; wird es grün, findet das Training statt.
3. **Abstimmung** — zu jedem Termin *Bin dabei*, *Vielleicht* oder *Kann
   nicht*. Nochmal auf dieselbe Antwort klicken nimmt sie zurück. Kommen
   genug Zusagen zusammen, springt der Termin auf **Training findet statt**.
   Die Schwelle steht oben in der Abstimmung, Standard sind 8.
4. **Strafkatalog** — gerechnet wird in **Halben** und **Kästen**:

   > 1 Halbe = 1 Gustl = 1,48 € · 1 Kasten = 20 Halbe = 29,60 €

   Jede Zeile zeigt das passende Zeichen, die Anzahl und klein darunter den
   Eurowert. Neue Zeilen gibt man mit Anzahl und Einheit ein; löschen über
   das ×. Zu spät zum Training kostet 1 Halbe je angefangene 5 Minuten,
   höchstens 5 Halbe.

---

## Die Mannschaft: 18 Plätze

Die Plätze stehen in `MANNSCHAFT` oben im `<script>`-Block. Ein gefüllter
Platz sieht so aus:

```js
{ nr: 7, name: 'Sepp', pos: 'Mittelfeld', bild: 'spieler/sepp.jpg',
  bier: 'Radler', stark: 'Freistöße', seit: 2026,
  spruch: 'Steht unten auf dem Spickzettel.' },
```

`name` und `pos` stehen auf dem Platz, der Rest landet im Spickzettel, der
beim Überfahren mit der Maus aufklappt und bei einem Klick (oder Tipp am
Handy) stehen bleibt. Alles außer `nr` darf fehlen; ein Eintrag ohne `name`
bleibt ein freier Platz.

Fotos kommen nach `spieler/` — quadratisch, etwa 400 × 400 Pixel. Fehlt die
Datei, zeigt der Platz die Initialen. Mehr dazu in `spieler/README.md`.

---

## Vereinspasswort ändern

Das Passwort steht an **zwei** Stellen und muss an beiden gleich sein:

1. Beim Server als Secret `VEREINSPASSWORT` (siehe `server/README.md`).
2. In `index.html` als Prüfsumme. Dafür die Seite im Browser öffnen, die
   Entwicklerkonsole aufmachen (F12), `pruefsumme('neuesPasswort')` eingeben
   und den achtstelligen Rückgabewert bei `var PASSWORT = '…'` eintragen.

**Das Passwort selbst gehört nicht ins Repo** — weder in die README noch in
einen Commit. Sagt es der Mannschaft beim Training.

---

## Anpassen

Oben im `<script>`-Block:

| Konstante | Bedeutung |
| --- | --- |
| `GUSTL_EUR` | was eine Halbe in Euro kostet (1,48) |
| `KASTEN_HALBE` | wie viele Halbe in einen Kasten gehen (20) |
| `STRAFEN_START` | Strafkatalog, mit dem eine frische Seite startet: `['Text', Anzahl, 'halbe'\|'kasten']` |
| `MANNSCHAFT` | die 18 Plätze (siehe oben) |
| `PASSWORT` | Prüfsumme des Vereinspassworts (siehe oben) |
| `SCHLUESSEL_DATEN` | Schlüssel im `localStorage` (dient als Zwischenspeicher) |

### Farben und Schrift

Das Aussehen hängt an den Farbtokens ganz oben im `<style>`-Block. Die Seite
ist bewusst sparsam: neutrales Grau trägt alles, dazu drei Akzente —
Vereinsgrün (`--green`), das Blau des Kastens (`--blue`) und das Bernstein
der Halben (`--beer`). Dieselben Tokens stehen zweimal für die dunkle
Darstellung: einmal nach Systemeinstellung, einmal für
`<html data-theme="dark">`. Komponenten greifen nur auf Tokens zu, eine Farbe
ändert man also an genau einer Stelle.

Schrift: Inter, in 400/500/600.

### Die Zeichen für Kasten und Halbe

Beide stecken als `<symbol>` ganz oben im `<body>` (`#i-kasten`, `#i-halbe`)
und sind absichtlich knapp gehalten: ein blauer Kasten mit fünf Flaschenhälsen,
ein Krug mit Schaum. Sie färben sich über dieselben Tokens und passen sich
hell/dunkel an.

Wer ein eigenes Markenzeichen aufs Kastenband legen will, ersetzt im Symbol
`#i-kasten` das helle Rechteck `<rect class="k-band" …>` durch

```html
<image href="marke.svg" x="10.5" y="12" width="13" height="8"
       preserveAspectRatio="xMidYMid meet"/>
```

und legt `marke.svg` daneben. Fremde Markenzeichen gehören nur dorthin, wenn
ihr sie verwenden dürft — auf einer öffentlichen Seite ist das nicht
selbstverständlich.

### Wappen

`wappen.svg`, aus der Vorlage `FINAL_GUSTLMÄNNERS.pdf` verlustfrei als Vektor
übernommen. Die Größe regelt `.wappen { width: … }` im `<style>`-Block.

---

## Daten

Mit Server liegt der Stand dort; der `localStorage` dient nur noch als
Zwischenspeicher, damit die Seite auch offline etwas anzeigt. Ohne Server ist
der `localStorage` alles, was es gibt.

Immer lokal bleiben zwei Dinge: **wer ich bin** (damit jedes Gerät seine
eigene Stimme hat) und das eingegebene Vereinspasswort (damit man sich nicht
bei jedem Besuch neu anmelden muss). Beides steht unter dem Schlüssel
`svg-ich-v2`. Wer das nicht möchte, meldet sich über *Abmelden* ab — damit
ist beides gelöscht.

Im privaten Modus mancher Browser ist `localStorage` gesperrt; dann
funktioniert alles wie gewohnt, der Zwischenspeicher fehlt nur.

## Lizenz

MIT
