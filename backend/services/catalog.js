function indexCatalog(properties) {
  if (!Array.isArray(properties) || !properties.length) throw new Error('Empty catalog snapshot');
  const counts = new Map();
  for (const property of properties) {
    if (property.id) counts.set(property.id, (counts.get(property.id) || 0) + 1);
  }
  const conflicts = new Set([...counts].filter(([, count]) => count > 1).map(([id]) => id));
  const byId = new Map();
  const listings = properties.map(property => {
    if (!property.id || conflicts.has(property.id)) return { ...property, images: [], linkUnavailable: true };
    byId.set(property.id, property);
    return property;
  });
  if (!byId.size) throw new Error('Catalog has no uniquely identified properties');
  return { listings, byId, conflicts };
}

function createCatalogLoader(load, { now = Date.now, freshnessMs = 30 * 60_000, retryMs = 60_000 } = {}) {
  let snapshot;
  let pending;
  let refreshAt = 0;
  return async function getCatalog() {
    if (snapshot && now() < refreshAt) return snapshot;
    if (!pending) {
      pending = Promise.resolve().then(load).then(properties => {
        snapshot = indexCatalog(properties);
        refreshAt = now() + freshnessMs;
        return snapshot;
      }).catch(error => {
        if (!snapshot) throw error;
        refreshAt = now() + retryMs;
        return snapshot;
      }).finally(() => { pending = undefined; });
    }
    return pending;
  };
}

module.exports = { indexCatalog, createCatalogLoader, getCatalog: createCatalogLoader(() => require('./crmService').fetchAndProcessProperties()) };
