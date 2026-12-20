const limits = { name: 100, email: 254, phone: 32, message: 4000 };

function validateInquiry(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const fields = {};
  for (const [name, limit] of Object.entries(limits)) {
    const value = typeof body[name] === 'string' ? body[name].trim() : '';
    if (!value || value.length > limit || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(value)) return null;
    fields[name] = value;
  }
  if (/[\r\n]/u.test(fields.name) || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(fields.email)) return null;
  if (!/^\+?[\d ().-]+$/u.test(fields.phone) || !/^\d{7,15}$/u.test(fields.phone.replace(/\D/gu, ''))) return null;
  if (body.propertyId != null && body.propertyId !== '') {
    if (typeof body.propertyId !== 'string' && !Number.isSafeInteger(body.propertyId)) return null;
    fields.propertyId = String(body.propertyId);
    if (!/^[\w-]{1,100}$/u.test(fields.propertyId)) return null;
  }
  if (body.topic === 'community-support' || fields.propertyId === 'community-support') {
    fields.topic = 'community-support';
    delete fields.propertyId;
  }
  return fields;
}

function createRateLimiter({ windowMs = 600_000, limit = 8, capacity = 10_000, now = Date.now } = {}) {
  const clients = new Map();
  let sweepAt = 0;
  return function allow(key) {
    const time = now();
    if (time >= sweepAt || clients.size >= capacity) {
      for (const [client, entry] of clients) {
        if (entry.end <= time) clients.delete(client);
      }
      sweepAt = time + windowMs;
    }
    const entry = clients.get(key);
    if (entry && entry.end > time) {
      if (entry.count >= limit) return false;
      entry.count++;
      return true;
    }
    if (!entry && clients.size >= capacity) return false;
    clients.set(key, { count: 1, end: time + windowMs });
    return true;
  };
}

module.exports = { validateInquiry, createRateLimiter };
