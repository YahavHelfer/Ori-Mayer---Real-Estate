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
  let attemptedDiskRead = false;
  return async function getCatalog() {
    if (snapshot && now() < refreshAt) return snapshot;
    if (!pending) {
      pending = Promise.resolve().then(load).then(async properties => {
        snapshot = indexCatalog(properties);
        if (storage) await storage.write(properties).catch(() => console.warn("Catalog snapshot could not be saved"));
        refreshAt = now() + freshnessMs;
        return snapshot;
      }).catch(async error => {
        if (!snapshot && storage && !attemptedDiskRead) {
          attemptedDiskRead = true;
          try { snapshot = indexCatalog(await storage.read()); } catch {}
        }
        if (!snapshot) throw error;
        snapshot = { ...snapshot, stale: true };
        refreshAt = now() + retryMs;
        return snapshot;
      }).finally(() => { pending = undefined; });
    }
    return pending;
  };
}

const snapshotPath = process.env.CATALOG_SNAPSHOT_PATH;
const getCatalog = createCatalogLoader(() => require('./crmService').fetchAndProcessProperties(), {
  storage: snapshotPath ? fileSnapshot(snapshotPath) : undefined,
});

module.exports = { indexCatalog, lookupListing, createCatalogLoader, getCatalog };
