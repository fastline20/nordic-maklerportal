import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../src/seed.js';
import { merkmale, titelVorschlaege, umschreiben, stilPruefung, ausstattungAusDaten, lageAusDaten, highlights, kurzfassung, socialPost, bildReihenfolge, bildMotiv } from '../src/lib/exposeKi.js';

const s = seed();
const o = s.objects.find((x) => x.id === 'NI-1042');

test('Merkmale kommen aus der Beschreibung', () => {
  const m = merkmale(o).map((x) => x.stich);
  assert.ok(m.includes('Garten mit Terrasse') && m.includes('Blick auf die Ostsee') && m.includes('Strand zu Fuß erreichbar'));
});

test('Titel: mehrere verschiedene, alle kurz genug', () => {
  const t = titelVorschlaege(o);
  assert.ok(t.length >= 4); assert.equal(new Set(t).size, t.length); assert.ok(t.every((x) => x.length <= 70));
  assert.ok(t.some((x) => x.includes('Ostseeblick')));
});

test('Umschreiben: kürzer ist kürzer, sachlicher entfernt Füllwörter, lebendiger ergänzt Bilder aus den Merkmalen', () => {
  const lang = 'Das Haus ist wirklich hell. Der Garten liegt nach Süden. Der Strand ist nah. Das Dach wurde 2019 erneuert.';
  assert.ok(umschreiben(lang, 'kuerzer', o).length < lang.length);
  assert.equal(umschreiben('Ein traumhaftes Haus!', 'sachlicher', o), 'Ein Haus.');
  assert.ok(umschreiben('Das Haus ist hell.', 'lebendiger', o).includes('Garten'));
  assert.notEqual(umschreiben(lang, 'neu', o), lang);
});

test('Stilprüfung findet Superlative und überlange Sätze', () => {
  const r = stilPruefung({ einleitung: 'Einzigartiges Traumhaus in Toplage!' });
  assert.ok(r.length >= 3);
  assert.ok(r.every((x) => x.feld === 'einleitung' && x.hinweis));
  assert.equal(stilPruefung({ lage: 'Eckernförde liegt an der Ostsee.' }).length, 0);
});

test('Ausstattung, Lage, Highlights, Kurzfassung, Social-Post aus den Daten', () => {
  assert.match(ausstattungAusDaten(o), /• 5 Zimmer auf 142 m² Wohnfläche/);
  assert.match(lageAusDaten(o), /Eckernförde/);
  assert.ok(highlights(o).length === 3);
  assert.match(kurzfassung(o, 'en'), /Detached house in Eckernförde\nLiving space 142 m², 5 rooms/);
  assert.match(kurzfassung(o, 'da'), /Parcelhus i Eckernförde/);
  assert.match(socialPost(o, { titel: 'Haus am Meer' }), /Neu bei uns: Haus am Meer/);
  assert.match(socialPost(o, {}), /#Eckernförde /);
});

test('Bilder: Außenansicht zuerst, Grundriss zuletzt', () => {
  const namen = ['grundriss_eg.jpg', 'kueche.jpg', 'IMG_1.jpg', 'fassade-sued.jpg', 'garten.jpg'];
  assert.deepEqual(bildReihenfolge(namen).map((i) => namen[i]), ['fassade-sued.jpg', 'kueche.jpg', 'garten.jpg', 'IMG_1.jpg', 'grundriss_eg.jpg']);
  assert.equal(bildMotiv('Wohnzimmer_2.jpg'), 'Wohnzimmer');
});
