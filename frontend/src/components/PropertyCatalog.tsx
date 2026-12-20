import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { filterNames, filterProperties, readFilters, siteUrl } from '../lib/catalog';
import type { FilterName } from '../lib/catalog';
import type { Property } from '../types';
import PropertyCard from './PropertyCard';

const labels: Record<FilterName, string> = {
  location: 'רחוב או כתובת',
  city: 'עיר',
  neighborhood: 'שכונה',
  propertyType: 'סוג הנכס',
  rooms: 'מספר חדרים',
  minPrice: 'ממחיר',
  maxPrice: 'עד מחיר',
  sort: 'מיון תוצאות',
};

interface Props {
  properties: Property[];
  path: '/sales' | '/rentals' | '/sold';
  title: string;
  description: string;
}

export default function PropertyCatalog({ properties, path, title, description }: Props) {
  const router = useRouter();
  const query = router.isReady ? router.asPath.split('?')[1]?.split('#')[0] : '';
  const filters = readFilters(new URLSearchParams(query));
  const results = filterProperties(properties, filters);
  const options = {
    city: [...new Set(properties.flatMap(p => p.city ? [p.city] : []))].sort(),
    neighborhood: [...new Set(properties.flatMap(p => p.neighborhood ? [p.neighborhood] : []))].sort(),
    propertyType: [...new Set(properties.flatMap(p => p.propertyType ? [p.propertyType] : []))].sort(),
    rooms: [...new Set(properties.flatMap(p => p.rooms != null && p.rooms < 5 ? [String(p.rooms)] : []))].sort().concat('5+'),
  };
  const canonical = new URL(path, siteUrl).href;
  return (
    <div className="bg-stone-50">
      <Head>
        <title>{title} | אורי מאיר נדל״ן</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
      </Head>
      <section className="bg-custom-black px-5 py-12 text-white md:py-16">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-4xl font-bold md:text-5xl">{title}</h1>
          <p className="mt-3 text-stone-200">{description}</p>
          <nav aria-label="קטלוג נכסים" className="mt-5 flex flex-wrap gap-5 text-white">
            <Link href="/sales" aria-current={path === '/sales' ? 'page' : undefined}>למכירה</Link>
            <Link href="/rentals" aria-current={path === '/rentals' ? 'page' : undefined}>להשכרה</Link>
            <Link href="/sold" aria-current={path === '/sold' ? 'page' : undefined}>נמכרו והושכרו</Link>
          </nav>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-8">
        <form key={query} action={path} method="get" className="grid grid-cols-2 gap-4 rounded-xl border bg-white p-5 sm:grid-cols-4">
          {filterNames.map(name => (
            <label key={name} className="grid gap-1 text-sm font-medium text-stone-900">
              {labels[name]}
              {name === 'sort' ? (
                <select name={name} defaultValue={filters[name]} className="min-w-0 rounded-md border border-stone-400 bg-white p-2">
                  <option value="">סדר קטלוג</option>
                  <option value="price-asc">מחיר מהנמוך לגבוה</option>
                  <option value="price-desc">מחיר מהגבוה לנמוך</option>
                </select>
              ) : name === 'location' || name === 'minPrice' || name === 'maxPrice' ? (
                <input name={name} defaultValue={filters[name]} type={name === 'location' ? 'text' : 'number'}
                  min={name === 'location' ? undefined : 0} className="min-w-0 rounded-md border border-stone-400 p-2" />
              ) : (
                <select name={name} defaultValue={filters[name]} className="min-w-0 rounded-md border border-stone-400 bg-white p-2">
                  <option value="">הכול</option>
                  {options[name].map(value => <option key={value} value={value}>{value}</option>)}
                </select>
              )}
            </label>
          ))}
          <div className="col-span-full flex items-center gap-4">
            <button className="rounded-md bg-custom-black px-6 py-2 text-white" type="submit">סינון נכסים</button>
            <Link className="underline" href={path}>ניקוי מסננים</Link>
          </div>
        </form>
        <h2 className="my-6 text-xl font-semibold" aria-live="polite">{results.length} נכסים</h2>
        {results.length ? (
          <div className="grid justify-items-center gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((property, index) => (
              <PropertyCard key={property.linkUnavailable ? `unavailable-${index}` : property.id} property={property}
                statusLabel={path === '/sold' ? (property.transactionType?.includes('שכר') ? 'הושכר' : 'נמכר') : undefined} />
            ))}
          </div>
        ) : <p className="rounded-lg bg-white p-6">לא נמצאו נכסים מתאימים. אפשר לשנות את המסננים או לפנות אלינו.</p>}
      </section>
    </div>
  );
}
