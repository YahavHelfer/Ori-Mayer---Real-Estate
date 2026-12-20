import assert from 'node:assert/strict';
import test from 'node:test';
import { filterProperties, readFilters } from '../src/lib/catalog.ts';

test('shared links reproduce combined filters and sort price', () => {
  const filters = readFilters(new URLSearchParams('city=Tel+Aviv&neighborhood=North&rooms=5%2B&minPrice=100&sort=price-desc'));
  const listings = [
    { id: '1', city: 'Tel Aviv', neighborhood: 'North', rooms: 5, price: 120 },
    { id: '2', city: 'Tel Aviv', neighborhood: 'North', rooms: 6, price: 200 },
    { id: '3', city: 'Tel Aviv', neighborhood: 'South', rooms: 6, price: 200 },
    { id: '4', city: 'Tel Aviv', neighborhood: 'North', rooms: 6, price: null },
  ];
  assert.deepEqual(filterProperties(listings, filters).map(listing => listing.id), ['2', '1']);
});
