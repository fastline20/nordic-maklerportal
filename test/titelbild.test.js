import { test } from 'node:test';
import assert from 'node:assert/strict';
import { titelbildQuelle, musterSvg, motiv } from '../src/lib/titelbild.js';

const o = { id: 'NI-1042', art: 'Einfamilienhaus', titel: 'Einfamilienhaus mit Ostseeblick' };

test('Quelle: eigenes Titelbild vor Exposé-Bild vor Musterbild', () => {
  assert.deepEqual(titelbildQuelle({ ...o, titelbild: 'f1' }, { 'NI-1042': { bilder: ['f9'] } }), { art: 'foto', id: 'f1', herkunft: 'Titelbild' });
  assert.deepEqual(titelbildQuelle(o, { 'NI-1042': { bilder: ['f9', 'f8'] } }), { art: 'foto', id: 'f9', herkunft: 'Exposé' });
  assert.deepEqual(titelbildQuelle(o, { 'NI-1042': { bilder: [] } }), { art: 'muster' });
  assert.equal(titelbildQuelle(null), null);
});

test('Motiv folgt der Objektart', () => {
  assert.equal(motiv({ art: 'Etagenwohnung' }), 'wohnung');
  assert.equal(motiv({ art: 'Grundstück' }), 'grundstueck');
  assert.equal(motiv({ art: 'Doppelhaushälfte' }), 'doppelhaus');
  assert.equal(motiv({ art: 'Reihenendhaus' }), 'reihenende');
  assert.equal(motiv({ art: 'Reihenmittelhaus' }), 'reihenmitte');
  assert.equal(motiv({ art: 'Einfamilienhaus' }), 'haus');
});

test('Musterbild ist gleichbleibend, zeigt Wasser nur am Wasser und unterscheidet Objekte', () => {
  assert.equal(musterSvg(o), musterSvg(o));
  assert.match(musterSvg(o), /#7CC4CB/);
  assert.doesNotMatch(musterSvg({ ...o, titel: 'Haus am Feld' }), /#7CC4CB/);
  assert.notEqual(musterSvg(o), musterSvg({ ...o, id: 'NI-1047', art: 'Doppelhaushälfte' }));
  assert.match(musterSvg(o), /^<svg xmlns/);
});
