# Vereinsserver — damit alle denselben Stand sehen

Ohne Server läuft die Seite zwar, speichert aber nur im Browser, in dem sie
gerade offen ist: Jeder sieht nur seine eigenen Termine und Stimmen. Mit
Server liegen Kader, Termine, Stimmen und Strafkatalog an einer Stelle, und
alle sehen dasselbe.

Der Server ist absichtlich winzig: Er hält **einen** JSON-Stand und eine
Revisionsnummer, sonst nichts. Keine Datenbank, kein Login, keine Benutzer.

---

## Variante A — Cloudflare Workers (kostenlos, nichts zu installieren)

Rund zehn Minuten, danach läuft es ohne weiteres Zutun.

1. Auf <https://dash.cloudflare.com> anmelden (kostenloses Konto genügt,
   keine Kreditkarte nötig).
2. **Storage & Databases → KV → Create** — Name z. B. `gustl-kv`.
3. **Compute (Workers) → Create → Start from Hello World** — Name z. B.
   `gustl-server`. Den vorgegebenen Beispielcode im Editor komplett durch den
   Inhalt von [`worker.js`](worker.js) ersetzen und **Deploy** drücken.
4. Beim Worker unter **Settings → Bindings → Add → KV namespace**:
   * Variable name: `GUSTL`  ← genau so schreiben
   * KV namespace: `gustl-kv`
5. Unter **Settings → Variables and Secrets → Add → Secret**:
   * Name: `VEREINSPASSWORT`
   * Value: das Vereinspasswort (dasselbe, das die Spieler eingeben)
6. Die Adresse des Workers steht oben auf der Worker-Seite, etwa
   `https://gustl-server.dein-name.workers.dev`. Diese Adresse in
   `konfig.js` eintragen:

   ```js
   window.SVG_SERVER = 'https://gustl-server.dein-name.workers.dev';
   ```

7. Seite neu laden. Oben im Kopf muss **„gemeinsam"** mit grünem Punkt stehen.

Zum Prüfen ohne Browser:

```sh
curl https://gustl-server.dein-name.workers.dev
# {"rev":"0","state":null}   ← so sieht ein noch leerer Server aus
```

---

## Variante B — eigener Rechner, Raspberry Pi, kleiner Server

Braucht nur Node, sonst nichts:

```sh
VEREINSPASSWORT=DeinPasswort node server/server.mjs
# Vereinsserver läuft auf http://localhost:8787
```

Einstellungen über Umgebungsvariablen:

| Variable           | Standard           | Bedeutung                          |
| ------------------ | ------------------ | ---------------------------------- |
| `VEREINSPASSWORT`  | —                  | muss gesetzt sein, sonst kein Schreiben |
| `PORT`             | `8787`             | Port                               |
| `DATEI`            | `server/stand.json`| wo der Stand liegt                 |

Damit die Seite ihn erreicht, muss der Server aus dem Internet erreichbar
sein (eigene Domain, Portfreigabe oder ein Tunneldienst) und HTTPS sprechen,
sobald die Seite selbst über HTTPS läuft — Browser verbieten sonst die
Verbindung. Für die Mannschaft ist Variante A deshalb meist der kürzere Weg.

---

## Die Schnittstelle

Zwei Aufrufe, mehr nicht:

```
GET  /            → 200 { "rev": "7", "state": { … } }
                    leerer Server: { "rev": "0", "state": null }

PUT  /            Rumpf: { "rev": "7", "pw": "…", "state": { … } }
                  → 200 { "rev": "8", "state": { … } }   gespeichert
                  → 409 { "rev": "9", "state": { … } }   jemand war schneller
                  → 401                                  Passwort falsch
```

Bei `409` nimmt die Seite den mitgeschickten fremden Stand, trägt ihre
eigenen offenen Änderungen dort noch einmal auf und schickt erneut. Deshalb
geht keine Stimme verloren, auch wenn zwei gleichzeitig tippen.

Wer den Server lieber woanders betreibt, muss nur diese zwei Aufrufe
nachbauen — an der Seite ändert sich dann nichts außer der Adresse in
`konfig.js`.

---

## Was der Server schützt und was nicht

* **Geschützt:** Schreiben. Ohne das richtige `VEREINSPASSWORT` nimmt der
  Server nichts an.
* **Nicht geschützt:** Lesen. Wer die Adresse des Servers kennt, kann den
  Stand abrufen — also Kader, Termine und Strafkatalog sehen. Für eine
  Hobbymannschaft ist das in Ordnung; vertrauliche Dinge gehören nicht
  hinein.
* Das Passwort steht **nicht** im Repo, sondern nur als Secret beim Server
  und als Prüfsumme in `index.html`. Die Prüfsumme hält Neugierige von der
  Anzeige fern — ein echter Zugangsschutz ist sie nicht, denn die Seite läuft
  im Browser des Betrachters.
* Zum Ändern des Passworts: Secret beim Server austauschen **und** die
  Prüfsumme in `index.html` erneuern (siehe Haupt-README).

## Sicherung

Der ganze Vereinsstand ist eine JSON-Antwort. Eine Sicherung ist also:

```sh
curl https://gustl-server.dein-name.workers.dev > sicherung.json
```
