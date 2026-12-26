/* --------------------------------------------------------------------
   Vereinsserver des SV Gustlmännchen — Fassung für Cloudflare Workers.

   Der Server hält genau einen JSON-Stand. Wer schreiben will, schickt die
   Revision mit, auf der sein Stand beruht; stimmt sie nicht mehr, kommt
   409 samt dem aktuellen Stand zurück und die Seite trägt ihre Änderungen
   dort noch einmal auf. So geht keine Stimme verloren.

   Einrichtung (siehe server/README.md für die ausführliche Fassung):
     1. KV-Namespace anlegen, als KV an diesen Worker binden
        unter dem Namen  GUSTL
     2. Variable (Secret)  VEREINSPASSWORT  auf das Vereinspasswort setzen
     3. Diesen Code als Worker veröffentlichen
     4. Die Worker-Adresse in konfig.js eintragen
   -------------------------------------------------------------------- */

const SCHLUESSEL = 'stand';
const MAX_BYTES = 512 * 1024;        // ein Vereinskader wird nie so groß

const kopf = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, PUT, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '86400',
};

const antwort = (daten, code = 200) =>
  new Response(JSON.stringify(daten), { status: code, headers: kopf });

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: kopf });
    }

    if (!env.GUSTL) {
      return antwort({ fehler: 'KV-Namespace GUSTL ist nicht gebunden' }, 500);
    }

    if (request.method === 'GET') {
      const roh = await env.GUSTL.get(SCHLUESSEL);
      if (!roh) return antwort({ rev: '0', state: null });
      return new Response(roh, { status: 200, headers: kopf });
    }

    if (request.method === 'PUT') {
      const laenge = Number(request.headers.get('content-length') || 0);
      if (laenge > MAX_BYTES) return antwort({ fehler: 'zu groß' }, 413);

      let eingang;
      try {
        eingang = await request.json();
      } catch {
        return antwort({ fehler: 'kein JSON' }, 400);
      }

      const erwartet = env.VEREINSPASSWORT;
      if (!erwartet) {
        return antwort({ fehler: 'VEREINSPASSWORT ist nicht gesetzt' }, 500);
      }
      if (typeof eingang.pw !== 'string' || !gleich(eingang.pw, erwartet)) {
        return antwort({ fehler: 'Passwort stimmt nicht' }, 401);
      }
      if (!eingang.state || typeof eingang.state !== 'object') {
        return antwort({ fehler: 'kein Stand mitgeschickt' }, 400);
      }

      const roh = await env.GUSTL.get(SCHLUESSEL);
      const jetzt = roh ? JSON.parse(roh) : { rev: '0', state: null };

      if (String(eingang.rev) !== String(jetzt.rev)) {
        return antwort(jetzt, 409);           // jemand war schneller
      }

      const neu = { rev: String(Number(jetzt.rev) + 1), state: eingang.state };
      await env.GUSTL.put(SCHLUESSEL, JSON.stringify(neu));
      return antwort(neu);
    }

    return antwort({ fehler: 'Methode nicht vorgesehen' }, 405);
  },
};

// Vergleich ohne Zeitunterschied, damit das Passwort nicht Zeichen für
// Zeichen erraten werden kann.
function gleich(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
