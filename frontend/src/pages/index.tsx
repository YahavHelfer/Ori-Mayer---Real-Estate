// frontend/src/pages/index.tsx
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { FaCity, FaHome, FaGem, FaSearch, FaClipboardList, FaHandshake, FaCheckCircle } from 'react-icons/fa';
import PropertyCard from '../components/PropertyCard';
import HeroSlider, { FilterValues } from '../components/HeroSlider';
import AboutBlock from '../components/AboutBlock';
import ServicesBlock from '../components/ServicesBlock';
import FeaturedTestimonials from '../components/FeaturedTestimonials';
import CallToActionBlock from '../components/CallToActionBlock';
import { GetStaticProps } from 'next'; // <<< שינוי כאן
import type { Property } from '../types';
import { useRouter } from 'next/router';
import { loadProperties } from '../lib/catalog';

interface HomePageProps {
  initialProperties: Property[];
}

function SectionDivider({ withAccent = false }: { withAccent?: boolean }) {
  return (
    <div className="container mx-auto px-4 py-4 md:py-6" aria-hidden="true">
      <div className="relative">
        <div className="h-px bg-gradient-to-l from-transparent via-black/10 to-transparent" />
        {withAccent && (
          <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-custom-gold/60" />
        )}
      </div>
    </div>
  );
}

export const getStaticProps: GetStaticProps<HomePageProps> = async () => ({
  props: { initialProperties: await loadProperties() },
  revalidate: 600,
});

export default function HomePage({ initialProperties }: HomePageProps) {
  const router = useRouter();
  const featuredProperties = initialProperties.filter(property => !property.linkUnavailable && property.images?.length).slice(0, 4);
  const quickDiscoveryCards = [
    {
      title: 'דירות בתל אביב',
      description: 'לצפייה בדירות באחד האזורים המבוקשים בארץ',
      href: '/sales?city=תל אביב&propertyType=דירה',
      icon: FaCity,
      image: '/quick-discovery/tel-aviv.png',
    },
    {
      title: 'בתים פרטיים',
      description: 'בתים עם מרחב, פרטיות ואופי',
      href: '/sales?propertyType=בית פרטי',
      icon: FaHome,
      image: '/quick-discovery/private-home.png',
    },
    {
      title: 'נכסים בתל אביב',
      description: 'למכירה ברחבי העיר',
      href: '/sales?city=תל אביב',
      icon: FaGem,
      image: '/quick-discovery/luxury-apartment.png',
    },
  ];
  const processSteps = [
    {
      title: 'מאפיינים את הצורך',
      description: 'מתחילים בהבנת הצרכים, התקציב והאזור המתאים ביותר עבורכם.',
      icon: FaSearch,
    },
    {
      title: 'בוחרים נכסים מתאימים',
      description: 'מציגים אפשרויות רלוונטיות ומדויקות בהתאם למה שחשוב לכם באמת.',
      icon: FaClipboardList,
    },
    {
      title: 'מלווים לאורך התהליך',
      description: 'זמינות, שקיפות וליווי אישי בכל שלב – משיחת ההיכרות ועד ההחלטה.',
      icon: FaHandshake,
    },
    {
      title: 'סוגרים בביטחון',
      description: 'מנהלים את התהליך במקצועיות כדי שתוכלו להתקדם בראש שקט ובביטחון.',
      icon: FaCheckCircle,
    },
  ];

  const handlePropertySearch = (filters: FilterValues, transaction: 'sales' | 'rentals') => {
    void router.push({ pathname: '/' + transaction, query: { ...filters } });
  };

  return (
    <div>
      <Head>
        <title>אורי מאיר נדל&quot;ן - מתווך הבית שלך בתל אביב</title>
        <meta name="description" content="רשימת נכסים עדכנית למכירה ולהשכרה בתל אביב והסביבה. אורי מאיר - המומחה שלך לנדלן." />
        <meta property="og:title" content='אורי מאיר נדל"ן - מתווך הבית שלך'  />
        <meta property="og:description" content="רשימת נכסים עדכנית למכירה ולהשכרה בתל אביב והסביבה." />
        <meta property="og:image" content="https://www.omrealestate.co.il/share-image.jpg" />
        <meta property="og:url" content="https://www.omrealestate.co.il/" />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://www.omrealestate.co.il/" />
      
      </Head>

      <HeroSlider onSearch={handlePropertySearch} heightClass="min-h-[560px] md:min-h-[640px]" />

      <section className="py-12 md:py-16 bg-white">
        <div className="container mx-auto px-4" dir="rtl">
          <div className="text-center mb-8 md:mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">אולי יעניין אתכם</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              בחרו אזור או סוג נכס והתחילו לחפש בצורה נוחה ומהירה
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {quickDiscoveryCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  className="group relative overflow-hidden rounded-2xl border border-black/10 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-custom-gold/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-custom-gold/50"
                >
                  <Image
                    src={card.image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/35" />
                  <div className="relative z-10 p-6 text-white h-full flex flex-col justify-between min-h-[220px]">
                    <div>
                      <div className="text-custom-gold text-2xl mb-3">
                        <Icon />
                      </div>
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <h3 className="text-xl font-semibold text-white">{card.title}</h3>
                        <span className="text-custom-gold text-lg transition-transform duration-300 group-hover:-translate-x-0.5">
                          ←
                        </span>
                      </div>
                    </div>
                    <p className="text-white/85 leading-relaxed">{card.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <SectionDivider withAccent />

      <section className="py-12 md:py-16 bg-gray-50">
        <div className="container mx-auto px-4" dir="rtl">
          <div className="text-center mb-8 md:mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">נכסים נבחרים</h2>
            <p className="text-gray-600">הנכסים הבולטים של אורי מאיר נדל״ן</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProperties.map((property, index) => (
              <PropertyCard key={`${property.id}-${index}`} property={property} />
            ))}
          </div>

          <div className="mt-8 md:mt-10 text-center">
            <Link
              href="/sales"
              className="inline-flex items-center justify-center rounded-lg bg-custom-gold px-7 py-3 font-semibold text-custom-black transition-colors hover:bg-opacity-90"
            >
              לכל הנכסים למכירה
            </Link>
            <Link href="/rentals" className="mx-5 underline">לכל הנכסים להשכרה</Link>
          </div>
        </div>
      </section>

      <AboutBlock />
      <ServicesBlock />

      <SectionDivider />

      <section className="py-12 md:py-16 bg-gray-50">
        <div className="container mx-auto px-4" dir="rtl">
          <div className="text-center mb-8 md:mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">איך התהליך עובד</h2>
            <p className="text-gray-600 max-w-3xl mx-auto">
              ליווי מקצועי, אישי ומדויק – משלב החיפוש ועד סגירת העסקה
            </p>
          </div>

          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="pointer-events-none absolute left-12 right-12 top-10 z-0 hidden lg:block h-[2px] bg-custom-gold/20" />
            {processSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="group relative z-10 rounded-2xl border border-black/10 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-custom-gold/60 bg-custom-gold text-custom-black text-base font-bold shadow-sm transition-all duration-300 motion-safe:group-hover:scale-105 motion-safe:group-hover:-translate-y-0.5 group-hover:shadow-md">
                      {index + 1}
                    </div>
                    <Icon className="text-custom-gold text-lg" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{step.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <SectionDivider withAccent />

      <FeaturedTestimonials />

      <CallToActionBlock />
    </div>
  );
}
