// Regelbasierte Assistentin für den Prototyp. Im Echtbetrieb übernimmt das Sonnet mit Werkzeugen;
// jede Änderung bleibt ein Entwurf, bis Nele bestätigt.
import { heute, addTage } from '../seed.js';
import { findeWissen } from './runde6.js';
import { erkenneAenderung } from './kontaktAenderung.js';

const TAGE = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];

export function datumAus(text) {
  const t = text.toLowerCase();
  const h = heute();
  if (/übermorgen|uebermorgen/.test(t)) return addTage(h, 2);
  if (/morgen/.test(t)) return addTage(h, 1);
  if (/heute/.test(t)) return h;
  if (/nächste woche|naechste woche/.test(t)) return addTage(h, 7);
  const m = t.match(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})?/);
  if (m) { const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : String(new Date().getFullYear()); return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
  for (let i = 0; i < 7; i++) if (t.includes(TAGE[i])) { const d = new Date(h + 'T12:00:00'); const diff = (i - d.getDay() + 7) % 7 || 7; return addTage(h, diff); }
  return null;
}

export function zeitAus(text) {
  const m = text.match(/(\d{1,2})(?::(\d{2}))?\s*uhr/i) || text.match(/\b(\d{1,2}):(\d{2})\b/);
  if (!m) return null;
  return `${m[1].padStart(2, '0')}:${(m[2] || '00')}`;
}

function objektAus(s, text) {
  const m = text.match(/NI-\d{4}/i);
  if (m) return s.objects.find((o) => o.id.toLowerCase() === m[0].toLowerCase());
  const t = text.toLowerCase();
  return s.objects.find((o) => t.includes(o.ort.toLowerCase()));
}

function kontaktAus(s, text) {
  const t = text.toLowerCase();
  return s.contacts.find((c) => { const teile = c.name.replace(/^(Dr\.|Familie|Ehepaar)\s*/, '').split(' '); const nach = teile[teile.length - 1].toLowerCase(); return nach.length > 2 && t.includes(nach); });
}

const sauber = (text) => text.replace(/^(bitte\s+)?(leg(e)?\s+)?(eine\s+)?(neue\s+)?/i, '').trim();

export function verstehe(text, s) {
  const t = text.toLowerCase().trim();
  if (!t) return { antwort: 'Ich habe nichts verstanden.' };

  // Kontaktänderung: nie sofort speichern, erst zurückfragen (Ja/Nein im Chat)
  if (!/^(aufgabe|todo|to-do|erinnere|erinnerung|termin|notiz)/.test(t)) {
    const k = erkenneAenderung(text, s);
    if (k) return { antwort: k.antwort, frage: k.frage || undefined, link: k.frage ? ['kontakte', k.frage.contactId] : undefined };
  }

  if (/was steht|was ist heute|tagesüberblick|überblick|briefing/.test(t)) {
    const h = heute();
    const ev = s.events.filter((e) => e.tag === h && e.status !== 'abgesagt').sort((a, b) => a.start.localeCompare(b.start));
    const ta = s.tasks.filter((x) => !x.erledigt && x.faellig <= h);
    const un = s.threads.filter((x) => x.ungelesen).length;
    return { antwort: `Heute: ${ev.length} Termine${ev.length ? ' (' + ev.map((e) => e.start + ' ' + e.titel).join(', ') + ')' : ''}.\n${ta.length} Aufgaben fällig: ${ta.map((x) => x.titel).join('; ') || 'keine'}.\n${un} ungelesene Unterhaltungen.` };
  }

  if (/^(aufgabe|todo|to-do|erinnere mich|erinnerung)/.test(t) || /aufgabe an/.test(t)) {
    const tag = datumAus(t) || heute();
    const o = objektAus(s, text); const c = kontaktAus(s, text);
    let titel = sauber(text).replace(/^(aufgabe|todo|to-do|erinnerung|erinnere mich( daran)?)[:,]?\s*/i, '').replace(/\b(bis|am|für)?\s*(heute|morgen|übermorgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|nächste woche|\d{1,2}\.\d{1,2}\.(\d{2,4})?)\b/gi, '').replace(/\s+/g, ' ').trim();
    titel = titel.charAt(0).toUpperCase() + titel.slice(1);
    const id = 't' + Date.now();
    return {
      antwort: `Aufgabe angelegt: „${titel}“, fällig ${new Date(tag + 'T12:00').toLocaleDateString('de-DE')}${o ? ', Objekt ' + o.id : ''}${c ? ', Kontakt ' + c.name : ''}.`,
      aendern: (n) => n.tasks.unshift({ id, titel, typ: 'allgemein', vorgangId: o ? (n.deals.find((d) => d.objektId === o.id) || {}).id : null, objektId: o?.id || null, contactId: c?.id || null, faellig: tag, quelle: 'Assistentin', erledigt: false, ki: '', schritte: [{ l: titel, d: false }], log: [{ t: 'jetzt', who: 'Assistentin', text: 'Aus Chat angelegt: ' + text }] }),
      link: ['aufgaben', id]
    };
  }

  if (/^(termin|besichtigung|trag.*ein|plan)/.test(t) || /termin/.test(t)) {
    const tag = datumAus(t); const start = zeitAus(t);
    if (!tag || !start) return { antwort: 'Für einen Termin brauche ich Tag und Uhrzeit, zum Beispiel: „Termin morgen 14 Uhr Besichtigung NI-1042 mit Möller“.' };
    const o = objektAus(s, text); const c = kontaktAus(s, text);
    const typ = /besichtig/.test(t) ? 'Besichtigung' : /notar/.test(t) ? 'Notar' : /bewert/.test(t) ? 'Bewertung' : /akquise/.test(t) ? 'Akquise' : 'Intern';
    const konflikt = s.events.find((e) => e.tag === tag && e.status !== 'abgesagt' && Math.abs(min(e.start) - min(start)) < Math.max(e.dauer, 60));
    const id = 'e' + Date.now();
    return {
      antwort: `Termin eingetragen: ${typ} am ${new Date(tag + 'T12:00').toLocaleDateString('de-DE')} um ${start}${o ? ', ' + o.titel + ' (' + o.id + ')' : ''}${c ? ' mit ' + c.name : ''}.${konflikt ? `\nAchtung: überschneidet sich mit „${konflikt.titel}“ um ${konflikt.start}.` : ''}`,
      aendern: (n) => n.events.push({ id, tag, start, dauer: typ === 'Besichtigung' ? 45 : 60, typ, titel: typ + (o ? ' ' + o.ort : ''), objektId: o?.id || '', mit: c?.name || '', ort: o?.ort || '', vorbereitung: 'Von der Assistentin angelegt.', status: 'bestätigt', erinnert: false }),
      link: ['kalender', tag]
    };
  }

  if (/^notiz/.test(t)) {
    const c = kontaktAus(s, text); const o = objektAus(s, text);
    const inhalt = text.replace(/^notiz( zu [^:]+)?:?\s*/i, '');
    if (!c && !o) return { antwort: 'Zu wem gehört die Notiz? Nenne einen Namen oder eine Objektnummer.' };
    return { antwort: `Notiz gespeichert bei ${c ? c.name : o.id}.`, aendern: (n) => { if (c) { const k = n.contacts.find((x) => x.id === c.id); k.notizen = (k.notizen ? k.notizen + '\n' : '') + new Date().toLocaleDateString('de-DE') + ': ' + inhalt; } else { const ob = n.objects.find((x) => x.id === o.id); ob.notizen = (ob.notizen ? ob.notizen + '\n' : '') + inhalt; } }, link: c ? ['kontakte', c.id] : ['objekte', o.id] };
  }

  if (/wert|bewert/.test(t)) {
    const o = objektAus(s, text);
    if (o && s.bewertungen[o.id]) return { antwort: `Die Wertermittlung für ${o.id} öffne ich dir. Dort siehst du jeden Rechenschritt mit Quelle.`, link: ['wertermittlung', o.id] };
    return { antwort: 'Die Wertermittlung öffne ich dir; für neue Objekte kannst du dort eine Bewertung anlegen.', link: ['wertermittlung'] };
  }

  if (/such|passt|wer passt|interessent/.test(t)) {
    const o = objektAus(s, text);
    if (o) return { antwort: `Ich öffne den Suchkunden-Abgleich für ${o.id}.`, link: ['suchkunden', o.id] };
  }

  const c = kontaktAus(s, text);
  if (c) return { antwort: `${c.name}: ${c.typ}, Status ${c.status}. ${c.phones[0] ? 'Telefon ' + c.phones[0] + '. ' : ''}${c.notizen || ''}`, link: ['kontakte', c.id] };
  const o = objektAus(s, text);
  if (o) return { antwort: `${o.id} ${o.titel}, ${o.ort}: Status ${o.status}${o.preis ? ', ' + o.preis.toLocaleString('de-DE') + ' €' : ''}.`, link: ['objekte', o.id] };

  const w = findeWissen(s.wissen, text);
  if (w) return { antwort: `Aus der Wissensbasis (${w.art}, „${w.titel}“):\n${w.text}`, link: ['wissen'] };

  return { antwort: 'Das kann ich im Prototyp noch nicht. Versuche zum Beispiel:\n• „Was steht heute an?“\n• „Aufgabe: Grundbuchauszug NI-1047 anfordern bis Freitag“\n• „Termin morgen 14 Uhr Besichtigung NI-1042 mit Möller“\n• „Notiz zu Jansen: möchte bis Januar verkaufen“\n• „Wer passt zu NI-1042?“\n• „Mit Lund sind wir jetzt per Du“ (ich frage vor dem Ändern nach)' };
}

export const min = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
