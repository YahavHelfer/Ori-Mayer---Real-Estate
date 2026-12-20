const assert = require('node:assert/strict');
const test = require('node:test');
const { indexCatalog, createCatalogLoader } = require('../services/catalog');

test('never links an ambiguous serial to a listing or its pictures', () => {
  const snapshot = indexCatalog([
    { id: '55', images: ['sale'] }, { id: '55', images: ['rent'] }, { id: '42', images: ['unique'] },
  ]);
  assert.deepEqual([...snapshot.byId.keys()], ['42']);
  assert.equal(snapshot.conflicts.has('55'), true);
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
  assert.equal((await loader()).byId, first.byId);
  assert.equal((await loader()).stale, true);
  assert.equal(calls, 2);
  time = 18;
  assert.deepEqual([...(await loader()).byId.keys()], ['3']);
});

test('recovers after restart from the configured last valid snapshot', async () => {
  const loader = createCatalogLoader(async () => { throw new Error('Feed down'); }, {
    storage: { async read() { return [{ id: '42' }]; } },
  });
  const snapshot = await loader();
  assert.equal(snapshot.stale, true);
  assert.equal(snapshot.byId.has('42'), true);
});

test('CRM action separates duplicate serials and preserves existing unique URLs', () => {
  const { photoGroup, resolveListings } = require('../services/listingIdentity');
  const rows = [
    { serial: '55', mainaction: 'מכירה' },
    { serial: '55', mainaction: 'השכרה' },
    { serial: '57', mainaction: 'השכרה' },
    { serial: '42', mainaction: 'מכירה' },
  ];
  const identities = resolveListings(rows);
  assert.deepEqual(identities.map(r => r.id), ['sale-55', 'rent-55', 'rent-57', '42']);
  assert.notEqual(photoGroup('מכירה', '55'), photoGroup('השכרה', '55'));
  assert.equal(photoGroup('להשכרה', '55'), photoGroup('השכרה', '55'));
  const snapshot = indexCatalog(identities);
  assert.equal(snapshot.byId.has('55'), false);
  assert.equal(snapshot.conflicts.has('55'), true);
  assert.equal(snapshot.byId.has('rent-55'), true);
});

test('legacy collisions offer only their own choices and aliases never cross transaction types', () => {
  const { lookupListing } = require('../services/catalog');
  const c = indexCatalog([
    { id: 'sale-55', fullAddress: 'Sale', transactionType: 'מכירה' },
    { id: 'rent-55', fullAddress: 'Rental', transactionType: 'השכרה' },
    { id: '101', transactionType: 'מכירה' },
  ]);
  assert.deepEqual(lookupListing(c, '55').body.choices.map(choice => choice.id), ['sale-55', 'rent-55']);
  assert.equal(lookupListing(c, 'sale-101').body.canonicalId, '101');
  assert.equal(lookupListing(c, 'rent-101').status, 404);
  assert.equal(lookupListing({ ...c, stale: true }, 'sale-101').status, 503);
});

test('closing a sale or rental keeps the corresponding composite listing ID', () => {
  const { resolveListings } = require('../services/listingIdentity');
  for (const [open, closed] of [['מכירה', 'נמכר'], ['השכרה', 'הושכר']]) {
    assert.equal(resolveListings([{ serial: 55, mainaction: open }])[0].id,
      resolveListings([{ serial: 55, mainaction: closed }])[0].id);
  }
});
