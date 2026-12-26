import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { streetAt, unpack } from '../src/geo.js';
import { KINDS, NAMES, NOW, about, tally } from '../src/names.js';

const map = unpack(JSON.parse(readFileSync(new URL('../public/map.json', import.meta.url))));
const onMap = map.streets.map(s => s.name);

test('every researched name is a street on the map, once', () => {
  assert.equal(new Set(onMap).size, onMap.length);
  assert.deepEqual(Object.keys(NAMES).filter(k => !onMap.includes(k)), []);
});

test('every entry has a source, a story and valid fields', () => {
  for (const [k, e] of Object.entries(NAMES)) {
    assert.ok(e.sources.length && e.sources.every(([t, u]) => t && u.startsWith('https://')), k);
    assert.ok(KINDS[e.kind] && e.who && e.story, k);
    assert.ok(['known', 'likely', 'disputed'].includes(e.sure), k);
    assert.ok(e.year === null || (e.year >= 1853 && e.year <= NOW), k);
  }
});

test('streets without a source say nothing', () => {
  assert.equal(about('Pine Street'), null);
  const t = tally(onMap);
  assert.equal(t.women, 5);
  assert.equal(t.sourced, Object.keys(NAMES).length);
});

test('the pointer finds a street at the middle of each of its labels, and nothing in the bay', () => {
  for (const s of map.streets) for (const [x, z] of s.labels) assert.equal(map.streets[streetAt(map.streets, x, z)]?.name, s.name);
  assert.equal(streetAt(map.streets, -12, 12), -1);
});
