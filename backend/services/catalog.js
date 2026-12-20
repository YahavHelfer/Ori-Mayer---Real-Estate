const { legacyConflicts, transactionCategory } = require('./listingIdentity');
const { fileSnapshot } = require('./catalogSnapshot');

function indexCatalog(properties) {
  if (!Array.isArray(properties) || !properties.length) throw new Error('Empty catalog snapshot');
  const counts = new Map();
  for (const property of properties) {
    if (property.id) counts.set(property.id, (counts.get(property.id) || 0) + 1);
  }
  const conflicts = new Set([...legacyConflicts, ...[...counts].filter(([, count]) => count > 1).map(([id]) => id)]);
  for (const property of properties) {
    if (property.ambiguousSerial) conflicts.add(property.ambiguousSerial);
  }
  const byId = new Map();
  const listings = properties.map(property => {
    if (!property.id || conflicts.has(property.id)) return { ...property, images: [], linkUnavailable: true };
    byId.set(property.id, property);
    return property;
  });
  if (!byId.size) throw new Error('Catalog has no uniquely identified properties');
  return { listings, byId, conflicts };
}

function lookupListing(catalog, id) {
  const property = catalog.byId.get(id);
  if (property) return { status: 200, body: property };
  if (catalog.conflicts.has(id)) {
    const choices = ['sale', 'rent']
      .map(category => catalog.byId.get(category + '-' + id))
      .filter(Boolean)
      .map(({ id, fullAddress, transactionType, price, isSoldOrRented }) =>
        ({ id, fullAddress, transactionType, price, isSoldOrRented }));
    return { status: 409, body: { message: 'Property identifier is ambiguous', choices } };
  }
  if (catalog.stale) return { status: 503, body: { message: 'Catalog temporarily unavailable' } };
  const alias = /^(sale|rent)-(\d+)$/.exec(id);
  const unique = alias && catalog.byId.get(alias[2]);
  if (unique && transactionCategory(unique.transactionType) === alias[1]) {
    return { status: 308, body: { canonicalId: unique.id } };
  }
  return { status: 404, body: { message: 'Property not found' } };
}

function createCatalogLoader(load, { now = Date.now, freshnessMs = 30 * 60_000, retryMs = 60_000, storage } = {}) {
  let snapshot;
  let pending;
  let refreshAt = 0;
  let lastSyncedAt = null;
  let lastRefreshFailed = false;
  let lastSnapshotWriteFailed = false;
  async function getCatalog() {
    if (now() < refreshAt) {
      if (snapshot) return snapshot;
      throw new Error("Catalog unavailable during retry interval");
    }
    if (!pending) {
      pending = Promise.resolve().then(load).then(async properties => {
        snapshot = indexCatalog(properties);
        lastSyncedAt = now();
        if (storage) {
          try {
            await storage.write(properties, lastSyncedAt);
            lastSnapshotWriteFailed = false;
          } catch {
            lastSnapshotWriteFailed = true;
            console.warn('Catalog snapshot write failed');
          }
        }
        if (lastRefreshFailed) console.info('Catalog feed recovered');
        lastRefreshFailed = false;
        refreshAt = now() + freshnessMs;
        return snapshot;
      }).catch(async error => {
        if (!lastRefreshFailed) console.warn('Catalog refresh failed');
        lastRefreshFailed = true;
        if (!snapshot && storage) {
          try {
            if (storage.readRecord) {
              const record = await storage.readRecord();
              snapshot = indexCatalog(record.properties);
              lastSyncedAt = record.savedAt;
            } else {
              snapshot = indexCatalog(await storage.read());
            }
          } catch {}
        }
        refreshAt = now() + retryMs;
        if (!snapshot) throw error;
        snapshot = { ...snapshot, stale: true };
        return snapshot;
      }).finally(() => { pending = undefined; });
    }
    return pending;
  }
  getCatalog.status = () => ({
    available: Boolean(snapshot),
    source: snapshot ? (snapshot.stale ? 'snapshot' : 'crm') : null,
    lastSyncedAt: lastSyncedAt === null ? null : new Date(lastSyncedAt).toISOString(),
    snapshotConfigured: Boolean(storage),
    snapshotWriteFailed: lastSnapshotWriteFailed,
    refreshFailed: lastRefreshFailed,
  });
  return getCatalog;
}

const snapshotPath = process.env.CATALOG_SNAPSHOT_PATH;
function loadCatalog() {
  if (process.env.PREVIEW_USE_SYNTHETIC_CATALOG === '1') {
    return require('../../frontend/test/preview-api.cjs');
  }
  return require('./crmService').fetchAndProcessProperties();
}
const getCatalog = createCatalogLoader(loadCatalog, {
  storage: snapshotPath ? fileSnapshot(snapshotPath) : undefined,
});

module.exports = { indexCatalog, lookupListing, createCatalogLoader, getCatalog };
