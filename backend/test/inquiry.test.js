const assert = require('node:assert/strict');
const test = require('node:test');
const { validateInquiry, createRateLimiter } = require('../services/inquiry');

test('normalizes contact details and accepts a property reference', () => {
  assert.equal(validateInquiry({ name: ' אורי ', email: 'test@example.com', phone: '+972-50-1234567',
    message: 'שלום', propertyId: '55' }).name, 'אורי');
  assert.equal(validateInquiry({ name: 'אורי', email: 'invalid', phone: '1', message: 'שלום' }), null);
});

test('rate limit isolates clients and recovers after the window', () => {
  let time = 0;
  const allow = createRateLimiter({ now: () => time, limit: 1, windowMs: 10 });
  assert.equal(allow('a'), true);
  assert.equal(allow('a'), false);
  assert.equal(allow('b'), true);
  time = 10;
  assert.equal(allow('a'), true);
});
