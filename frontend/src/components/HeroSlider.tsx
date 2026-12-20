import Image from 'next/image';
import type { FormEvent } from 'react';

export interface FilterValues {
  location: string;
  propertyType: string;
  rooms: string;
  minPrice: string;
  maxPrice: string;
}

interface HeroProps {
  onSearch: (filters: FilterValues, transaction: 'sales' | 'rentals') => void;
  heightClass?: string;
}

export default function HeroSlider({ onSearch, heightClass = 'min-h-[560px]' }: HeroProps) {
  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSearch({
      location: String(data.get('location') || '').trim(),
      propertyType: String(data.get('propertyType') || ''),
      rooms: String(data.get('rooms') || ''),
      minPrice: String(data.get('minPrice') || ''),
      maxPrice: String(data.get('maxPrice') || ''),
    }, data.get('transaction') === 'rentals' ? 'rentals' : 'sales');
  }

  return (
    <section className={`relative isolate flex items-center overflow-hidden bg-custom-black text-white ${heightClass}`}>
      <Image src="/hero-images/hero1.jpg" alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-l from-black/90 via-black/65 to-black/30" />
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <p className="mb-3 text-sm font-semibold tracking-wide text-[#f6dfaa]">מכירה והשכרה בתל אביב והסביבה</p>
        <h1 className="mb-5 text-5xl font-bold leading-tight md:text-7xl">אורי מאיר נדל״ן</h1>
        <p className="mb-8 max-w-lg text-lg text-stone-100 md:text-xl">ליווי אישי במציאת הנכס הבא שלכם.</p>
        <form onSubmit={handleSearch} className="grid max-w-3xl grid-cols-2 gap-3 rounded-xl bg-white p-4 text-stone-950 sm:grid-cols-4 md:p-5">
          <label className="grid gap-1 text-sm font-semibold">עסקה
            <select name="transaction" className="rounded-md border border-stone-400 bg-white p-2">
              <option value="sales">מכירה</option><option value="rentals">השכרה</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold sm:col-span-2">עיר, שכונה או רחוב
            <input name="location" placeholder="לדוגמה, נווה אביבים" className="min-w-0 rounded-md border border-stone-400 p-2" />
          </label>
          <button type="submit" className="col-span-2 self-end rounded-md bg-custom-black px-5 py-2.5 font-semibold text-white sm:col-span-1">חיפוש נכסים</button>
        </form>
      </div>
    </section>
  );
}
