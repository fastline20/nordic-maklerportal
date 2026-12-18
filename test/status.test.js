// Prüft docs/status.json: lesbar, jeder Bereich hat einen Bauplan, nur erlaubte Status, „Wartet auf“ gehört einer Rolle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const wurzel = new URL('../', import.meta.url);
const status = JSON.parse(readFileSync(new URL('docs/status.json', wurzel), 'utf8'));
const bereiche = status.gruppen.flatMap((g) => g.bereiche);
const STATUS = ['echt', 'prototyp', 'im-bau', 'offen'];

test('status.json ist lesbar und hat die Grundfelder', () => {
  for (const k of ['version', 'stand', 'projekt', 'rollen', 'gruppen', 'wartetAuf', 'pruefung', 'verlauf', 'stufen']) assert.ok(k in status, k);
  assert.ok(bereiche.length > 0);
});

test('jeder Bereich hat einen Bauplan unter docs/bereiche/<id>.md', () => {
  for (const b of bereiche) {
    assert.ok(existsSync(new URL(`docs/bereiche/${b.id}.md`, wurzel)), b.id);
    if (b.bauplan) assert.equal(b.bauplan, `docs/bereiche/${b.id}.md`);
  }
});

test('jeder Status ist erlaubt, jede Stufe bekannt, Feature-ids eindeutig', () => {
  const stufen = new Set(['', ...status.stufen.map((s) => s.id)]);
  const ids = new Set();
  for (const b of bereiche) for (const f of b.features) {
    assert.ok(STATUS.includes(f.status), `${f.id}: ${f.status}`);
    assert.ok(stufen.has(f.stufe ?? ''), `${f.id}: ${f.stufe}`);
    assert.ok(!ids.has(f.id), `doppelt: ${f.id}`);
    ids.add(f.id);
  }
});

test('jede Zeile in wartetAuf gehört einer Rolle, Bereiche existieren', () => {
  const rollen = new Set(status.rollen.map((r) => r.id));
  const ids = new Set(bereiche.map((b) => b.id));
  for (const w of status.wartetAuf) {
    assert.ok(rollen.has(w.wer), `${w.titel}: ${w.wer}`);
    for (const b of w.bereiche || []) assert.ok(ids.has(b), `${w.titel}: ${b}`);
  }
  for (const p of status.pruefung) for (const b of p.bereiche || []) assert.ok(ids.has(b), `${p.titel}: ${b}`);
});
