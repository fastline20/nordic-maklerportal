// Suchkunden-Abgleich: Punkte je Kriterium, mit Begründung
export function passung(profil, o) {
  if (!o.preis && o.art !== 'Grundstück') return null;
  const gruende = []; let punkte = 0; let ko = false;
  if (profil.arten.includes(o.art)) { punkte += 30; gruende.push(['Objektart passt', true]); } else { ko = true; gruende.push([`Objektart ${o.art} nicht gesucht`, false]); }
  if (profil.orte.includes(o.ort)) { punkte += 25; gruende.push([`Ort ${o.ort} passt`, true]); } else { gruende.push([`Ort ${o.ort} nicht im Suchgebiet`, false]); punkte -= 10; }
  if (o.preis) {
    const q = o.preis / profil.preisMax;
    if (q <= 1) { punkte += 25; gruende.push([`Preis im Budget (${Math.round(q * 100)} %)`, true]); }
    else if (q <= 1.07) { punkte += 10; gruende.push([`Preis ${Math.round((q - 1) * 100)} % über Budget, verhandelbar`, null]); }
    else { ko = true; gruende.push([`Preis ${Math.round((q - 1) * 100)} % über Budget`, false]); }
  }
  if (o.wf >= profil.wfMin) { punkte += 10; gruende.push([`${o.wf} m² ≥ ${profil.wfMin} m²`, true]); } else if (o.wf) gruende.push([`nur ${o.wf} m² statt ${profil.wfMin} m²`, false]);
  if (o.zimmer >= profil.zimmerMin) { punkte += 10; gruende.push([`${o.zimmer} Zimmer`, true]); } else if (o.zimmer) gruende.push([`nur ${o.zimmer} Zimmer`, false]);
  return { punkte: ko ? Math.min(punkte, 35) : Math.max(0, Math.min(100, punkte)), gruende, ko };
}

export function treffer(s, profil) {
  return s.objects.map((o) => ({ o, p: passung(profil, o) })).filter((x) => x.p && x.p.punkte >= 40).sort((a, b) => b.p.punkte - a.p.punkte);
}
