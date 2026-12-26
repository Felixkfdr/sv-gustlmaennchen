/* --------------------------------------------------------------------
   Vereinsserver des SV Gustlmännchen — Fassung für Node.

   Dieselbe Schnittstelle wie server/worker.js, nur zum Selberlaufenlassen:
   auf einem kleinen Server, einem Raspberry Pi — oder auf dem eigenen
   Rechner, um die Seite auszuprobieren.

   Starten:
     VEREINSPASSWORT=Gustl2026 node server/server.mjs
     (Port über PORT=8787, Ablage über DATEI=/pfad/stand.json)

   Braucht nichts installiert zu werden — nur Node selbst.
   -------------------------------------------------------------------- */

import { createServer } from 'node:http';
import { readFile, writeFile, rename } from 'node:fs/promises';

const PORT     = Number(process.env.PORT || 8787);
const DATEI    = process.env.DATEI || new URL('./stand.json', import.meta.url).pathname;
const PASSWORT = process.env.VEREINSPASSWORT || '';
const MAX_BYTES = 512 * 1024;

const kopf = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, PUT, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '86400',
};

function senden(res, daten, code = 200) {
  res.writeHead(code, kopf);
  res.end(JSON.stringify(daten));
}

async function lesen() {
  try {
    return JSON.parse(await readFile(DATEI, 'utf8'));
  } catch {
    return { rev: '0', state: null };
  }
}

// Erst daneben schreiben, dann umbenennen: so bleibt bei einem Absturz
// mitten im Schreiben der alte Stand heil.
async function schreiben(stand) {
  const tmp = DATEI + '.tmp';
  await writeFile(tmp, JSON.stringify(stand), 'utf8');
  await rename(tmp, DATEI);
}

function gleich(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Schreibzugriffe nacheinander abarbeiten, damit zwei gleichzeitige
// Anfragen sich nicht gegenseitig überschreiben.
let kette = Promise.resolve();
const nacheinander = (fn) => (kette = kette.then(fn, fn));

const server = createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, kopf);
    res.end();
    return;
  }

  if (req.method === 'GET') {
    lesen().then((stand) => senden(res, stand));
    return;
  }

  if (req.method !== 'PUT') {
    senden(res, { fehler: 'Methode nicht vorgesehen' }, 405);
    return;
  }

  let roh = '';
  let zuViel = false;
  req.on('data', (stueck) => {
    roh += stueck;
    if (roh.length > MAX_BYTES && !zuViel) {
      zuViel = true;
      senden(res, { fehler: 'zu groß' }, 413);
      req.destroy();
    }
  });

  req.on('end', () => {
    if (zuViel) return;

    let eingang;
    try {
      eingang = JSON.parse(roh);
    } catch {
      senden(res, { fehler: 'kein JSON' }, 400);
      return;
    }

    if (!PASSWORT) {
      senden(res, { fehler: 'VEREINSPASSWORT ist nicht gesetzt' }, 500);
      return;
    }
    if (typeof eingang.pw !== 'string' || !gleich(eingang.pw, PASSWORT)) {
      senden(res, { fehler: 'Passwort stimmt nicht' }, 401);
      return;
    }
    if (!eingang.state || typeof eingang.state !== 'object') {
      senden(res, { fehler: 'kein Stand mitgeschickt' }, 400);
      return;
    }

    nacheinander(async () => {
      const jetzt = await lesen();
      if (String(eingang.rev) !== String(jetzt.rev)) {
        senden(res, jetzt, 409);              // jemand war schneller
        return;
      }
      const neu = { rev: String(Number(jetzt.rev) + 1), state: eingang.state };
      await schreiben(neu);
      senden(res, neu);
    });
  });
});

server.listen(PORT, () => {
  console.log('Vereinsserver läuft auf http://localhost:' + PORT);
  console.log('Ablage: ' + DATEI);
  if (!PASSWORT) console.log('ACHTUNG: VEREINSPASSWORT ist nicht gesetzt — Schreiben wird abgelehnt.');
});
