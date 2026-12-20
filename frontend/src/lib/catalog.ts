import type { Property } from '../types';

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.omrealestate.co.il';
export const filterNames = ['location', 'city', 'neighborhood', 'propertyType', 'rooms', 'minPrice', 'maxPrice', 'sort'] as const;
export type FilterName = typeof filterNames[number];
export type CatalogFilters = Partial<Record<FilterName, string>>;

export function readFilters(params: URLSearchParams): CatalogFilters {
  const filters: CatalogFilters = {};
  for (const name of filterNames) {
    const value = params.get(name)?.trim().slice(0, 100);
    if (value) filters[name] = value;
  }
  return filters;
}

function numeric(value?: string) {
  if (!value || !/^\d+(\.\d+)?$/.test(value)) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function normalize(value?: string | null) {
  return (value || '').normalize('NFKC').toLocaleLowerCase('he').trim().replace(/\s+/g, ' ');
}

export function filterProperties(properties: Property[], filters: CatalogFilters) {
  const location = normalize(filters.location);
  const city = normalize(filters.city);
  const neighborhood = normalize(filters.neighborhood);
  const min = numeric(filters.minPrice);
  const max = numeric(filters.maxPrice);
  const rooms = numeric(filters.rooms);
  const results = properties.filter(property => {
    if (location && ![property.fullAddress, property.city, property.neighborhood, property.street]
      .some(value => normalize(value).includes(location))) return false;
    if (city && normalize(property.city) !== city) return false;
    if (neighborhood && normalize(property.neighborhood) !== neighborhood) return false;
    if (filters.propertyType && normalize(property.propertyType) !== normalize(filters.propertyType)) return false;
    if (rooms !== undefined && property.rooms !== rooms) return false;
    if (filters.rooms === '5+' && (property.rooms ?? 0) < 5) return false;
    if (min !== undefined && (property.price == null || property.price < min)) return false;
    if (max !== undefined && (property.price == null || property.price > max)) return false;
    return true;
  });
  if (filters.sort === 'price-asc' || filters.sort === 'price-desc') {
    const direction = filters.sort === 'price-asc' ? 1 : -1;
    results.sort((a, b) => a.price == null ? (b.price == null ? 0 : 1) : b.price == null ? -1 : direction * (a.price - b.price));
  }
  return results;
}

export async function loadProperties(path = ''): Promise<Property[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    if (process.env.CATALOG_FIXTURE === '1') return [];
    throw new Error('Catalog API is not configured');
  }
  const response = await fetch(`${apiUrl}/api/properties${path}`, { signal: AbortSignal.timeout(14000) });
  if (!response.ok) throw new Error('Catalog temporarily unavailable');
  const properties: unknown = await response.json();
  if (!Array.isArray(properties)) throw new Error('Unexpected catalog response');
  return properties;
}
