// Die zehn Automationen. Jede Regel liest den Stand und schlägt Entwürfe oder Aufgaben vor.
// Nach außen geht nichts von selbst: jeder Entwurf wartet auf Neles Freigabe. Ein „ref“ verhindert Doppelte.
import { freieFenster, objektHinweise, offeneTreffer } from './dashboard.js';
import { tageZwischen, addTage, eur, vorname, eigentuemerbericht, alleFristen, anlaesse, morgenbriefing } from './extras.js';

export const AUTOMATIONEN = [
  { key: 'anfrage', name: 'Anfrage-Sofortantwort', text: 'Portal-Anfrage: persönliches Exposé mit Terminvorschlägen als Entwurf, Nele bestätigt nur noch.', wann: 'bei jeder neuen Anfrage' },
  { key: 'feedback', name: 'Besichtigungs-Feedback', text: 'Zwei Stunden nach einer Besichtigung eine kurze Feedbackfrage per WhatsApp; die Antwort landet am Objekt.', wann: '2 Std. nach dem Termin' },
  { key: 'bericht', name: 'Wöchentlicher Eigentümerbericht', text: 'Jeden Montag je Objekt in Vermarktung zusammengestellt, an alle Eigentümer einer Partei.', wann: 'montags 07:00' },
  { key: 'preis', name: 'Preis-Alarm', text: 'Viele Aufrufe, wenige Anfragen: Vorschlag für Preis- oder Exposé-Update an die Eigentümer.', wann: 'täglich' },
  { key: 'offmarket', name: 'Suchkunden zuerst (Off-Market)', text: 'Neues Objekt in Aufbereitung: passende Suchkunden bekommen es vor der Portal-Veröffentlichung.', wann: 'bei neuem Objekt' },
  { key: 'erinnerung', name: 'Termin-Erinnerungen', text: 'Am Vortag an Interessenten, mit Bestätigen und Absagen; eine Absage gibt den Termin frei.', wann: 'am Vortag 17:00' },
  { key: 'fristen', name: 'Fristenwächter', text: 'Reservierung, Finanzierungszusage, Notartermin und Übergabe; was hängt, wird zur Aufgabe.', wann: 'täglich' },
  { key: 'anlaesse', name: 'Geburtstage und Kauf-Jubiläen', text: 'Persönliche Glückwünsche als Entwurf, gut fürs Empfehlungsgeschäft.', wann: 'morgens am Tag' },
  { key: 'dokumente', name: 'Dokumenten-Eingang', text: 'Anhänge aus Mail und WhatsApp erkennen, benennen, verschlüsselt ablegen und dem Objekt zuordnen.', wann: 'bei jedem Anhang' },
  { key: 'briefing', name: 'Morgenbriefing', text: 'Um 7 Uhr der Tag in fünf Zeilen an Nele: Termine, Wetter, wer wartet, das Wichtigste zuerst.', wann: 'täglich 07:00' }
];

const kontakt = (s, id) => s.contacts.find((c) => c.id === id);
const eigentuemerVon = (s, o) => o.beteiligte.filter((b) => b.rolle === 'Eigentümer').flatMap((b) => (b.ref.startsWith('p') ? (s.parties.find((p) => p.id === b.ref)?.members || []).map((m) => m.contactId) : [b.ref]));
const dTag = (t) => new Date(t + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit' });

const REGELN = {
  anfrage(s, h) {
    const out = [];
    for (const th of s.threads) {
      const nn = th.nachrichten.filter((n) => n.dir !== 'sys');
      const erste = nn[0];
      if (!th.contactId || !th.objektId || !erste || erste.dir !== 'in' || nn.some((n) => n.dir === 'out')) continue;
      const o = s.objects.find((x) => x.id === th.objektId); const c = kontakt(s, th.contactId);
      if (!o || !c || !['Interessent', 'Suchkunde'].includes(c.typ)) continue;
      const v = s.settings?.vertretung;
      const weg = v?.aktiv && h >= v.von && h <= v.bis;
      const slots = freieFenster(s.events, addTage(weg ? v.bis : h, 1), { tage: 4, dauer: 45 }).slice(0, 3);
      out.push({ ref: 'anfrage:' + th.id, kanal: erste.kanal === 'WhatsApp' ? 'WhatsApp' : 'Mail', an: c.id, objektId: o.id, betreff: `Ihr Interesse an ${o.titel} in ${o.ort}`,
        text: `Guten Tag ${c.name.replace(/^(Dr\.\s*)?/, '$1')},\n\nvielen Dank für Ihre Anfrage zu ${o.titel} in ${o.ort}. Anbei das Exposé mit Widerrufsbelehrung.\n\n${weg ? 'Ich bin bis zum ' + new Date(v.bis + 'T12:00').toLocaleDateString('de-DE') + ' im Urlaub; danach hätte ich diese Zeiten frei:' : 'Für eine Besichtigung hätte ich diese Zeiten frei:'}\n${slots.map((x) => `• ${dTag(x.tag)} ab ${x.von} Uhr`).join('\n')}\n\nPasst Ihnen davon etwas? Dann trage ich Sie gleich ein.\n\nViele Grüße\nNele Nordic Immobilien` });
    }
    return out;
  },
  feedback(s, h) {
    const out = [];
    for (const e of s.events.filter((x) => x.typ === 'Besichtigung' && x.status !== 'abgesagt' && x.tag <= h && tageZwischen(x.tag, h) <= 3)) {
      const ende = new Date(`${e.tag}T${e.start}:00`); ende.setMinutes(ende.getMinutes() + e.dauer + 120);
      if (e.tag === h && new Date() < ende) continue; // noch keine zwei Stunden vorbei
      const proto = (s.besichtigungsProtokolle || []).find((p) => p.eventId === e.id);
      const ids = proto ? proto.personen.filter((x) => x.da).map((x) => x.contactId) : (e.teilnehmer || []);
      for (const cid of ids) {
        const c = kontakt(s, cid); if (!c) continue;
        out.push({ ref: `feedback:${e.id}:${cid}`, kanal: 'WhatsApp', an: cid, objektId: e.objektId, betreff: 'Feedback zur Besichtigung',
          text: `Hallo ${vorname(c.name)}, danke für Ihren Besuch bei der Besichtigung in ${s.objects.find((o) => o.id === e.objektId)?.ort || ''}! Wie hat Ihnen das Haus gefallen? Eine kurze Antwort reicht, gern auch eine Zahl von 1 (gar nicht) bis 5 (sehr). Viele Grüße, Nele`, aktion: { art: 'feedback', eventId: e.id } });
      }
    }
    return out;
  },
  bericht(s, h, { erzwingen } = {}) {
    const montag = new Date(h + 'T12:00').getDay() === 1;
    if (!montag && !erzwingen) return [];
    const kw = (() => { const d = new Date(h + 'T12:00'); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const w1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7); })();
    return s.objects.filter((o) => ['Vermarktung', 'Besichtigung', 'Reserviert'].includes(o.status)).flatMap((o) => eigentuemerVon(s, o).map((cid) => ({
      ref: `bericht:${o.id}:${cid}:${h.slice(0, 4)}-${kw}`, kanal: 'Mail', an: cid, objektId: o.id, betreff: `Wochenbericht ${o.titel}, KW ${kw}`, text: eigentuemerbericht(s, o, h).replace(/^/, `Guten Tag ${kontakt(s, cid)?.name},\n\n`)
    })));
  },
  preis(s, h) {
    return objektHinweise(s, h).filter((x) => /Aufrufe|Tage am Markt/.test(x.text)).flatMap((x) => eigentuemerVon(s, x.o).slice(0, 1).map((cid) => ({
      ref: `preis:${x.o.id}:${h.slice(0, 7)}`, kanal: 'Mail', an: cid, objektId: x.o.id, betreff: `Vorschlag zur Vermarktung ${x.o.titel}`,
      text: `Guten Tag ${kontakt(s, cid)?.name},\n\n${x.text.replace(/:.*/, '')}. Das ist ein Zeichen, dass Preis oder Auftritt nicht ganz zur Nachfrage passen.\n\nMein Vorschlag: neues Titelbild und überarbeiteter Text in dieser Woche; wenn das nach 14 Tagen nichts ändert, ein Angebotspreis von ${eur(Math.round((x.o.preis * 0.96) / 1000) * 1000)} statt ${eur(x.o.preis)}.\n\nSollen wir dazu kurz telefonieren?\n\nViele Grüße\nNele`
    })));
  },
  offmarket(s) {
    const angeboten = new Set(s.angebote || []);
    const out = [];
    for (const o of s.objects.filter((x) => x.status === 'Aufbereitung' && x.preis)) {
      for (const p of s.suchprofile.filter((x) => x.aktiv)) {
        const t = offeneTreffer({ ...s, objects: [{ ...o, status: 'Vermarktung' }] }).find((x) => x.p.id === p.id);
        if (!t || angeboten.has(p.contactId + ':' + o.id)) continue;
        const c = kontakt(s, p.contactId);
        out.push({ ref: `offmarket:${o.id}:${c.id}`, kanal: 'Mail', an: c.id, objektId: o.id, betreff: `Vorab für Sie: ${o.titel} in ${o.ort}`,
          text: `Guten Tag ${c.name},\n\nbevor es auf die Portale geht, zeige ich es zuerst meinen Suchkunden: ${o.art} in ${o.ort}, ${o.wf} m², ${o.zimmer} Zimmer, ${eur(o.preis)}. Es passt zu Ihrem Suchprofil (${t.punkte} %).\n\nMöchten Sie es sich ansehen, bevor es öffentlich wird?\n\nViele Grüße\nNele`, aktion: { art: 'angebot', objektId: o.id, contactId: c.id } });
      }
    }
    return out;
  },
  erinnerung(s, h) {
    const morgen = addTage(h, 1);
    return s.events.filter((e) => e.tag === morgen && e.typ === 'Besichtigung' && e.status !== 'abgesagt').flatMap((e) => (e.teilnehmer || []).map((cid) => ({
      ref: `erinnerung:${e.id}:${cid}`, kanal: 'WhatsApp', an: cid, objektId: e.objektId, betreff: 'Erinnerung an die Besichtigung',
      text: `Hallo ${vorname(kontakt(s, cid)?.name)}, kurze Erinnerung: morgen um ${e.start} Uhr Besichtigung in ${e.ort}. Bitte kurz bestätigen: 1 = ich komme, 2 = ich muss absagen. Viele Grüße, Nele`, aktion: { art: 'erinnerung', eventId: e.id, contactId: cid }
    })));
  },
  fristen(s, h) {
    return alleFristen(s, h).filter((f) => ['überfällig', 'dringend'].includes(f.stufe)).map((f) => ({
      ref: `fristen:${f.o.id}:${f.id}:${f.stufe}`, typ: 'aufgabe', objektId: f.o.id, betreff: `Frist ${f.stufe}: ${f.titel} (${f.o.id})`,
      text: `${f.titel} ${f.tage < 0 ? `ist seit ${-f.tage} Tagen überfällig` : f.tage === 0 ? 'ist heute fällig' : `ist in ${f.tage} Tagen fällig`}. ${f.wer ? 'Zuständig: ' + f.wer + '.' : ''} Nachhaken oder Frist im Objekt anpassen.`
    }));
  },
  anlaesse(s, h) {
    return anlaesse(s, h, 3).map((a) => ({
      ref: `anlass:${a.art}:${a.c.id}:${a.datum}`, kanal: a.c.phones.length ? 'WhatsApp' : 'Mail', an: a.c.id, objektId: a.o?.id || null, betreff: a.art === 'Geburtstag' ? 'Alles Gute zum Geburtstag' : `${a.jahre} Jahr${a.jahre > 1 ? 'e' : ''} im neuen Zuhause`,
      text: a.art === 'Geburtstag' ? `Liebe(r) ${vorname(a.c.name)}, herzlichen Glückwunsch zum Geburtstag! Ich wünsche Ihnen einen schönen Tag. Viele Grüße, Nele` : `Hallo ${vorname(a.c.name)}, heute vor ${a.jahre} Jahr${a.jahre > 1 ? 'en' : ''} haben Sie ${a.o.titel} in ${a.o.ort} übernommen. Ich hoffe, Sie fühlen sich weiter wohl! Wenn in Ihrem Umfeld jemand verkaufen möchte, freue ich mich über eine Empfehlung. Viele Grüße, Nele`, sendeAm: a.datum
    }));
  },
  dokumente() { return []; }, // läuft beim Ablegen (Dateien, Nachrichten) und protokolliert dort
  briefing() { return []; } // geht an Nele selbst, kein Entwurf nötig
};

// Führt eine Regel aus und gibt nur neue Vorschläge zurück.
export function vorschlaege(s, key, h, opt) {
  const bekannt = new Set((s.entwuerfe || []).map((e) => e.ref));
  return (REGELN[key]?.(s, h, opt) || []).filter((v) => !bekannt.has(v.ref)).map((v) => ({ ...v, auto: key }));
}

export { morgenbriefing };
