const legacyConflicts = new Set(['55', '57']);
const categories = new Map([
  ['מכירה', 'sale'], ['למכירה', 'sale'],
  ['השכרה', 'rent'], ['להשכרה', 'rent'],
  ['נמכר', 'sale'], ['הושכר', 'rent'],
]);

function serialOf(value) {
  const serial = String(value ?? '').trim();
  return /^\d+$/.test(serial) ? serial : null;
}

function transactionCategory(action) {
  return categories.get(String(action ?? '').trim());
}

function photoGroup(action, serial) {
  if (!serial) return null;
  const label = String(action ?? '').trim();
  return JSON.stringify([categories.get(label) || label, serial]);
}

function resolveListings(properties) {
  const counts = new Map();
  for (const property of properties) {
    const serial = serialOf(property.serial);
    if (serial) counts.set(serial, (counts.get(serial) || 0) + 1);
  }
  return properties.map(property => {
    const serial = serialOf(property.serial);
    const category = transactionCategory(property.mainaction);
    const ambiguous = serial && (legacyConflicts.has(serial) || counts.get(serial) > 1);
    return {
      id: ambiguous ? (category ? category + '-' + serial : null) : serial,
      ambiguousSerial: ambiguous ? serial : null,
    };
  });
}

module.exports = { legacyConflicts, photoGroup, resolveListings, serialOf, transactionCategory };
