// Nachfassen: Glückwünsche und Terminerinnerungen je nach Kontakt-Einstellung, Fristenwächter mit fertigem
// Nachhak-Text an die zuständige Stelle, Bitte um Google-Bewertung nach dem Notartermin, und der simulierte
// automatische Versand für Entwürfe, die Nele ausdrücklich auf „geht automatisch“ gestellt hat.
import { form, brief, dasObjekt, wann, uhr, datumLang, empfehlungText } from './texte.js';
import { alleFristen, tageZwischen, addTage } from './extras.js';

export const GLUECK_MODI = [['entwurf', 'nur Entwurf'], ['automatisch', 'automatisch senden'], ['anruf', 'Anruf-Erinnerung (sehr gute Kunden)']];
export const glueckwunschModus = (c) => (GLUECK_MODI.some(([k]) => k === c?.glueckwunsch) ? c.glueckwunsch : 'entwurf');

// Einen Nachrichtenvorschlag nach der Einstellung am Kontakt umbauen
export function nachModus(v, c, { anlass = 'Anlass', sendeAb } = {}) {
  const m = glueckwunschModus(c);
  if (m === 'anruf') {
    return { ref: v.ref + ':anruf', typ: 'aufgabe', auto: v.auto, objektId: v.objektId || null, betreff: `Anrufen: ${anlass} ${c.name}`,
      text: `${c.name} lieber persönlich anrufen statt schreiben (${anlass.toLowerCase()}).${c.phones?.[0] ? ' Telefon ' + c.phones[0] + '.' : ''} Vorschlag für den Einstieg:\n${v.text.split('\n').slice(2, 4).join(' ').trim()}`, sendeAm: v.sendeAm };
  }
  if (m === 'automatisch') return { ...v, autoVersand: true, sendeAb: sendeAb || v.sendeAb };
  return v;
}

// Terminerinnerung 24 Stunden vorher für Termine, die keine Besichtigung sind
export function terminErinnerungText({ c, e, o, h }) {
  const f = form(c);
  const was = e.typ === 'Notar' ? 'den Notartermin' : e.typ === 'Bewertung' ? 'unseren Termin zur Bewertung' : 'unseren Termin';
  const wo = e.typ === 'Notar' ? ` beim Notariat in ${e.ort || 'Kiel'}` : o ? ` in ${o.ort}` : e.ort ? ` in ${e.ort}` : '';
  const mitbringen = e.typ === 'Notar' ? f.v('Denken Sie bitte an Ihren Personalausweis.', 'Denk bitte an deinen Personalausweis.', 'Denkt bitte an eure Personalausweise.') : e.typ === 'Bewertung' ? f.v('Wenn Sie Grundrisse oder Rechnungen von Modernisierungen zur Hand haben, legen Sie sie gern bereit.', 'Wenn du Grundrisse oder Rechnungen von Modernisierungen zur Hand hast, leg sie gern bereit.', 'Wenn ihr Grundrisse oder Rechnungen von Modernisierungen zur Hand habt, legt sie gern bereit.') : '';
  return brief(c, [
    `kurz zur Erinnerung an ${was} ${wann(e.tag, h)} um ${uhr(e.start)}${wo}. Ich freue mich!`,
    mitbringen,
    f.v('Falls Ihnen etwas dazwischenkommt, geben Sie mir einfach kurz Bescheid.', 'Falls dir etwas dazwischenkommt, sag mir einfach kurz Bescheid.', 'Falls euch etwas dazwischenkommt, sagt mir einfach kurz Bescheid.')
  ], { kanal: 'WhatsApp' });
}

// 24 Stunden vor Terminbeginn, als „YYYY-MM-DDTHH:MM“
export const sendeAbVorTermin = (e) => `${addTage(e.tag, -1)}T${e.start}`;

// Fristenwächter: wer ist für die Frist zuständig? Bank, Notariat, Käufer, Finanzberater
export function stelleFuer(s, o, f) {
  const wer = (f.wer || '').toLowerCase();
  if (!wer || wer === 'nele') return null;
  const partner = s.contacts.filter((c) => c.typ === 'Partner' && !c.anonymisiert);
  if (/bank/.test(wer)) {
    const bank = (o.kaufvertrag?.bank || '').toLowerCase().replace(/\s*\(.*\)/, '');
    return (partner.find((c) => bank && c.name.toLowerCase().includes(bank.split(' ').slice(0, 2).join(' '))) || partner.find((c) => (c.tags || []).some((t) => /bank/i.test(t))))?.id || null;
  }
  if (/käufer|kaeufer/.test(wer)) {
    const b = (o.beteiligte || []).find((x) => x.rolle === 'Käufer');
    if (b) return b.ref.startsWith('p') ? s.parties.find((p) => p.id === b.ref)?.members[0]?.contactId || null : b.ref;
    const name = (o.kaufvertrag?.kaeufer || '').toLowerCase();
    return s.contacts.find((c) => name && c.name.toLowerCase() === name)?.id || null;
  }
  const wort = wer.replace(/^(dr\.|notariat)\s*/, '').split(/\s+/)[0];
  return (partner.find((c) => c.name.toLowerCase().includes(wer)) || partner.find((c) => wort.length > 2 && c.name.toLowerCase().includes(wort)) || (/notar/.test(wer) ? partner.find((c) => (c.tags || []).includes('Notar')) : null))?.id || null;
}

// Fertiger Nachhak-Text an die zuständige Stelle
export function nachhakText({ c, o, f, h, notar }) {
  const fv = form(c);
  const bis = f.tage < 0 ? `Vereinbart war der ${datumLang(f.datum)}` : f.tage === 0 ? 'Fällig ist sie heute' : `Fällig ist sie ${wann(f.datum, h)}`;
  const nt = notar && notar.datum > h ? ` Der Notartermin ist ${wann(notar.datum, h)}, deshalb wäre es gut, wenn alles vorher beim Notariat liegt.` : '';
  let worum;
  if (/löschung/i.test(f.titel)) worum = `für den Verkauf von ${dasObjekt(o)} in ${o.ort} fehlt uns noch die Löschungsbewilligung für die eingetragene Grundschuld. ${bis}.${nt}`;
  else if (/finanzierung/i.test(f.titel)) worum = `für ${dasObjekt(o)} in ${o.ort} warte ich noch auf ${/nachweis/i.test(f.titel) ? 'den Finanzierungsnachweis' : 'die Finanzierungszusage'}. ${bis}.${nt}`;
  else if (/kaufpreis/i.test(f.titel)) worum = `beim Verkauf von ${dasObjekt(o)} in ${o.ort} steht die Kaufpreiszahlung an. ${bis}.`;
  else worum = `ich melde mich wegen ${dasObjekt(o)} in ${o.ort}: ${f.titel}. ${bis}.${nt}`;
  return brief(c, [
    worum,
    fv.v('Können Sie mir kurz sagen, wie der Stand ist und bis wann ich damit rechnen kann? Wenn noch etwas von uns fehlt, schicke ich es sofort.', 'Kannst du mir kurz sagen, wie der Stand ist und bis wann ich damit rechnen kann? Wenn noch etwas von uns fehlt, schicke ich es sofort.', 'Könnt ihr mir kurz sagen, wie der Stand ist? Wenn noch etwas fehlt, schicke ich es sofort.'),
    fv.v('Vielen Dank für Ihre Hilfe!', 'Danke dir!', 'Danke euch!')
  ]);
}

export function fristMailVorschlaege(s, h) {
  return alleFristen(s, h).filter((f) => ['überfällig', 'dringend'].includes(f.stufe) && !/^notartermin$/i.test(f.titel)).flatMap((f) => {
    const an = stelleFuer(s, f.o, f);
    const c = s.contacts.find((x) => x.id === an);
    if (!c) return [];
    const notar = (f.o.fristen || []).find((x) => /notartermin/i.test(x.titel) && !x.erledigt);
    return [{ ref: `fristmail:${f.o.id}:${f.id}:${f.stufe}`, anlass: 'nachhaken', kanal: c.mails?.length ? 'Mail' : 'WhatsApp', an, objektId: f.o.id,
      betreff: `${f.titel}: kurze Nachfrage zu ${f.o.titel}`, text: nachhakText({ c, o: f.o, f, h, notar }) }];
  });
}

// Bitte um Google-Bewertung X Tage nach dem Notartermin, einmal je Partei
export function notarDatum(o, h) {
  const fr = (o.fristen || []).find((f) => /notartermin/i.test(f.titel));
  if (fr && (fr.erledigt || fr.datum <= h)) return fr.datum;
  if (fr) return null; // Notartermin steht noch aus
  return (o.phasen || []).find((p) => p.phase === 'Notar')?.ab || o.verkauftAm || null;
}
export function bewertungVorschlaege(s, h) {
  const nach = s.settings?.bewertungNachTagen ?? 7;
  const out = [];
  for (const o of s.objects.filter((x) => ['Notar', 'Verkauft'].includes(x.status))) {
    const nd = notarDatum(o, h);
    if (!nd || tageZwischen(nd, h) < nach) continue;
    for (const b of (o.beteiligte || []).filter((x) => ['Eigentümer', 'Käufer'].includes(x.rolle))) {
      const mitglieder = b.ref.startsWith('p') ? (s.parties.find((p) => p.id === b.ref)?.members || []).map((m) => m.contactId) : [b.ref];
      if (mitglieder.some((cid) => s.empfehlungen?.[cid] && s.empfehlungen[cid].status !== 'offen')) continue; // schon gefragt oder abgeschlossen
      if ((s.entwuerfe || []).some((e) => /^bewertung/.test(e.ref || '') && mitglieder.includes(e.an) && e.status !== 'verworfen')) continue;
      const cid = mitglieder.find((x) => s.contacts.some((c) => c.id === x && !c.anonymisiert));
      const c = s.contacts.find((x) => x.id === cid);
      if (!c) continue;
      out.push({ ref: `bewertung:${o.id}:${b.ref}`, anlass: 'bewertung', kanal: c.phones?.length ? 'WhatsApp' : 'Mail', an: c.id, objektId: o.id,
        betreff: `Bitte um Bewertung (${c.name})`, text: empfehlungText({ c, o, rolle: b.rolle, link: s.settings?.bewertungsLink || '' }), aktion: { art: 'bewertung', contactIds: mitglieder } });
    }
  }
  return out;
}

// Simulierter Versand: genau wie „Freigeben und senden“, nur ohne Klick, weil Nele es so eingestellt hat
const stempel = (d = new Date()) => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const id = (p) => p + Math.random().toString(36).slice(2, 8);
export function versendeSimuliert(n, e, zeit = stempel()) {
  if (e.status !== 'offen' || e.typ === 'aufgabe') return false;
  let th = n.threads.find((t) => t.contactId === e.an);
  if (!th) { th = { id: id('th'), contactId: e.an, ordner: 'Posteingang', ungelesen: false, objektId: e.objektId, nachrichten: [] }; n.threads.unshift(th); }
  th.nachrichten.push({ id: id('n'), kanal: e.kanal, dir: 'out', zeit, text: (e.kanal === 'Mail' ? e.betreff + '\n\n' : '') + e.text + (e.anhang ? `\n\n📎 ${e.anhang}` : ''), simuliert: true });
  e.status = 'freigegeben'; e.freigegeben = zeit; e.automatisch = true;
  if (e.aktion?.art === 'bewertung') for (const cid of e.aktion.contactIds || []) (n.empfehlungen ||= {})[cid] = { status: 'gefragt', datum: jetztIso().slice(0, 10) };
  n.aktivitaeten.unshift({ t: zeit, text: `Automatisch gesendet: ${e.betreff} (Versand simuliert)`, ref: ['kommunikation', th.id] });
  return true;
}
// Offene Entwürfe mit „geht automatisch“, deren Zeitpunkt erreicht ist
export function faelligeAutoVersand(n, jetztIso) {
  let k = 0;
  for (const e of n.entwuerfe || []) if (e.status === 'offen' && e.autoVersand && (!e.sendeAb || e.sendeAb <= jetztIso)) k += versendeSimuliert(n, e) ? 1 : 0;
  return k;
}
export const jetztIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${d.toTimeString().slice(0, 5)}`;
