const assert = require('node:assert/strict');
const test = require('node:test');
const { indexCatalog, createCatalogLoader } = require('../services/catalog');

test('never links an ambiguous serial to a listing or its pictures', () => {
  const snapshot = indexCatalog([
    { id: '55', images: ['sale'] }, { id: '55', images: ['rent'] }, { id: '42', images: ['unique'] },
  ]);
  assert.deepEqual([...snapshot.byId.keys()], ['42']);
  assert.deepEqual([...snapshot.conflicts], ['55']);
  assert.deepEqual(snapshot.listings.map(property => property.images), [[], [], ['unique']]);
});

test('coalesces refreshes, retains the last valid snapshot and retries', async () => {
  let time = 0;
  let calls = 0;
  const loader = createCatalogLoader(async () => {
    calls++;
    if (calls === 2) return [];
    return [{ id: String(calls) }];
  }, { now: () => time, freshnessMs: 10, retryMs: 5 });
  const [first, second] = await Promise.all([loader(), loader()]);
  assert.equal(first, second);
  assert.equal(calls, 1);
  time = 12;
  assert.equal(await loader(), first);
  assert.equal(await loader(), first);
  assert.equal(calls, 2);
  time = 18;
  assert.deepEqual([...(await loader()).byId.keys()], ['3']);
});
