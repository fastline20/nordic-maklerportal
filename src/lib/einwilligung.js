// Einwilligung je Kanal prüfen, im Format des DSGVO-Cockpits:
// c.einwilligung = { datum, quelle, wortlaut, widerruf? }, dazu c.werbung (false = Werbung abgelehnt).
// Der Kanal steht im Wortlaut („per Mail und WhatsApp“). Rein rechnend und getestet.

export const KANAL_WORTE = { Mail: /e-?mail|\bmail\b/i, WhatsApp: /whats\s?app/i };

export function einwilligungFuer(c, kanal) {
  if (!c) return { ok: false, grund: 'Kontakt fehlt' };
  if (c.anonymisiert) return { ok: false, grund: 'Kontakt ist gelöscht' };
  if (c.werbung === false) return { ok: false, grund: 'hat Werbung abgelehnt' };
  const e = c.einwilligung;
  if (!e) return { ok: false, grund: 'keine Einwilligung hinterlegt' };
  if (e.widerruf) return { ok: false, grund: `Einwilligung widerrufen am ${new Date(e.widerruf + 'T12:00').toLocaleDateString('de-DE')}` };
  if (!KANAL_WORTE[kanal]?.test(e.wortlaut || '')) return { ok: false, grund: `Einwilligung gilt nicht für ${kanal}` };
  if (kanal === 'Mail' && !(c.mails || []).length) return { ok: false, grund: 'keine Mailadresse' };
  if (kanal === 'WhatsApp' && !(c.phones || []).length) return { ok: false, grund: 'keine Handynummer' };
  return { ok: true, grund: `Einwilligung vom ${new Date(e.datum + 'T12:00').toLocaleDateString('de-DE')} (${e.quelle})` };
}

// Bester erlaubter Kanal: der gewünschte zuerst, sonst der andere; sonst gesperrt mit Grund
export function kanalFuer(c, wunsch = 'Mail') {
  const reihe = wunsch === 'WhatsApp' ? ['WhatsApp', 'Mail'] : ['Mail', 'WhatsApp'];
  const pruef = reihe.map((k) => ({ kanal: k, ...einwilligungFuer(c, k) }));
  return pruef.find((p) => p.ok) || { kanal: null, ok: false, grund: pruef[0].grund };
}

// Sammelversand: wer darf, wer nicht und warum
export function sammelEmpfaenger(kandidaten, wunsch = 'Mail') {
  return kandidaten.map((k) => ({ ...k, ...kanalFuer(k.c, wunsch) }));
}
