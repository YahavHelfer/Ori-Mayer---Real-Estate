// frontend/src/pages/properties/[id].tsx

import Link from 'next/link';
import Head from 'next/head';
import Image from 'next/image';
import { GetStaticProps, GetStaticPaths } from 'next';
import type { Property } from '../../types';
import { loadProperties } from '../../lib/catalog';
import { emitConversion } from '../../lib/conversions';
import PropertyCard from '../../components/PropertyCard';
import dynamic from 'next/dynamic';
import React, { useState } from 'react';

// ייבוא אייקונים
import { FaBed, FaCheckCircle, FaTimesCircle, FaWhatsapp, FaWarehouse, FaShieldAlt, FaPaintBrush, FaKey } from 'react-icons/fa';
import { LuRectangleVertical } from "react-icons/lu";
import { BsBuilding, BsCalendarCheck } from "react-icons/bs";
import { MdElevator, MdOutlineBalcony, MdOutlineLocalParking, MdAcUnit } from "react-icons/md";
import { GrAccessibility } from "react-icons/gr";

// ייבוא ל-Lightbox
const PropertyGallery = dynamic(() => import('../../components/PropertyGallery'), { ssr: false });
// ודא שה-CSS של Lightbox ו-Thumbnails מיובא בקובץ _app.tsx

// ייבוא דינמי של רכיב המפה והמודל
const MapDisplay = dynamic(() => import('../../components/MapDisplay'), { ssr: false });
const ContactPropertyModal = dynamic(() => import('../../components/ContactPropertyModal'), { ssr: false });

type ListingChoice = Pick<Property, 'id' | 'fullAddress' | 'transactionType' | 'price' | 'isSoldOrRented'>;

interface PropertyPageProps {
  choices?: ListingChoice[];
  property: Property | null;
  similarProperties?: Property[];
  coordinates?: { lat: number; lon: number } | null;
}

// ... (הפונקציות geocodeAddress, getStaticPaths, getStaticProps נשארות כפי שהן) ...
async function geocodeAddress(address: string, city?: string | null): Promise<{ lat: number; lon: number } | null> {
  let queryAddress = address;
  if (city && address && !address.toLowerCase().includes(city.toLowerCase())) {
    queryAddress = `${address}, ${city}`;
  }
  if (!queryAddress || queryAddress.trim() === '') return null;
  const finalQueryAddress = queryAddress.toLowerCase().includes('israel') ? queryAddress : `${queryAddress}, Israel`;
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(finalQueryAddress)}&format=json&limit=1&addressdetails=1`;

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(2500),
      headers: {
        'User-Agent': 'Ori Mayer Real Estate Website/1.0 (https://www.omrealestate.co.il ; orimayerealestate@gmail.com'
      }
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (data && data.length > 0) {
      const lat = parseFloat(data[0].lat);
      const lon = parseFloat(data[0].lon);
      if (lat >= 29 && lat <= 34 && lon >= 34 && lon <= 36) { // טווח גס לישראל
        return { lat, lon };
      }
      return null;
    }
    return null;
  } catch {
    return null;
  }
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps: GetStaticProps<PropertyPageProps> = async (context) => {
  const { id } = context.params || {};
  if (typeof id !== 'string') return { notFound: true };
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) throw new Error('Catalog API is not configured');
  const response = await fetch(`${apiUrl}/api/properties/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(14000), redirect: "manual" });
  if (response.status === 404) return { notFound: true, revalidate: 300 };
  if (response.status === 308) {
    const { canonicalId } = await response.json();
    if (typeof canonicalId !== 'string' || !/^\d+$/.test(canonicalId) || canonicalId === id) {
      throw new Error('Invalid canonical property ID');
    }
    return { redirect: { destination: '/properties/' + canonicalId, statusCode: 301 }, revalidate: 300 };
  }
  if (response.status === 409) {
    const payload = await response.json();
    const choices: ListingChoice[] = Array.isArray(payload.choices)
      ? payload.choices.filter((choice: ListingChoice) => choice?.id && /^(sale|rent)-\d+$/.test(choice.id))
      : [];
    return { props: { property: null, choices }, revalidate: 300 };
  }
  if (!response.ok) throw new Error('Catalog temporarily unavailable');
  const property: Property = await response.json();
  if (property.id !== id || property.linkUnavailable) throw new Error('Unexpected property identity');
  const catalogPath = property.transactionType?.includes('שכר') ? '/rent' : '/sale';
  const [coordinates, catalog] = await Promise.all([
    property.fullAddress && process.env.CATALOG_FIXTURE !== '1'
      ? geocodeAddress(property.fullAddress, property.city) : null,
    property.city && !property.isSoldOrRented ? loadProperties(catalogPath).catch(() => []) : [],
  ]);
  const similarProperties = catalog
    .filter(candidate => candidate.id && candidate.id !== property.id && !candidate.linkUnavailable && candidate.city === property.city)
    .sort((a, b) => Number(b.neighborhood === property.neighborhood) - Number(a.neighborhood === property.neighborhood))
    .slice(0, 3);
  return { props: { property, coordinates, similarProperties }, revalidate: 600 };
};

// רכיבי עזר
const DetailItem = ({ icon, text }: { icon?: React.ReactNode, text?: string | number | null | undefined }) => {
    if (text === null || text === undefined || String(text).trim() === '') return null;
    return (
        <div className="flex items-center text-gray-700">
            {icon && <span className="text-custom-gold ml-2 rtl:mr-0 rtl:ml-2">{icon}</span>}
            <span>{String(text)}</span>
        </div>
    );
};

const BooleanFeature = ({ label, value, icon }: { label: string, value?: boolean | null, icon?: React.ReactNode }) => {
    // לא מציגים כלום אם אין מידע (null/undefined)
    if (value === null || value === undefined) return null; 
    return (
        <div className="flex items-center text-gray-700">
            {icon && <span className="text-custom-gold ml-2 rtl:mr-0 rtl:ml-2">{icon}</span>}
            <span>{label}: </span>
            {value ? <FaCheckCircle className="text-green-500 mr-1 rtl:ml-0 rtl:mr-1" title="כן"/> : <FaTimesCircle className="text-red-500 mr-1 rtl:ml-0 rtl:mr-1" title="לא"/>}
        </div>
    );
};

const formatPhoneNumberForWhatsApp = (phone: string | null | undefined): string => {
  const defaultPhone = "972528367466";
  if (!phone) return defaultPhone;
  let cleanedPhone = phone.replace(/\D/g, ''); 
  if (cleanedPhone.startsWith("0")) {
    cleanedPhone = "972" + cleanedPhone.substring(1);
  } else if (!cleanedPhone.startsWith("972") && cleanedPhone.length === 9) {
    cleanedPhone = "972" + cleanedPhone;
  }
  return cleanedPhone.startsWith("972") && cleanedPhone.length >= 11 ? cleanedPhone : defaultPhone; 
};

// רכיב העמוד הראשי
export default function PropertyPage({ property, coordinates, similarProperties = [], choices = [] }: PropertyPageProps) {
  const [openLightbox, setOpenLightbox] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");

  if (!property) {
    return (
        <div className="container mx-auto p-8 text-center">
            <Head><meta name="robots" content="noindex,follow" /></Head>
            <h1 className="text-2xl font-semibold">{choices.length ? 'בחירת הנכס המבוקש' : 'לא ניתן להציג את פרטי הנכס בכתובת זו'}</h1>
            {choices.length > 0 && <ul className="mx-auto mt-6 grid max-w-3xl gap-3 text-right sm:grid-cols-2">
              {choices.map(choice => <li key={choice.id} className="rounded-xl border border-stone-200 p-5">
                <Link className="block underline" href={'/properties/' + choice.id}>
                  {choice.fullAddress || 'פרטי נכס'} · {choice.transactionType}
                  {choice.isSoldOrRented ? ' · בארכיון' : ''}
                  {choice.price != null ? ' · ₪' + choice.price.toLocaleString('he-IL') : ''}
                </Link>
              </li>)}
            </ul>}
            <Link className="mt-4 inline-block underline" href="/contact">בירור פרטים מול המשרד</Link>
        </div>
    );
  }

  const lightboxSlides = property.images?.filter(imgUrl => typeof imgUrl === 'string' && imgUrl.trim() !== '').map(imgUrl => ({ src: imgUrl as string })) || [];
  const rawPhoneForWhatsApp = property.agentPhone || property.officeDetails?.tel1 || '052-8367466';
  const realtorPhoneNumberForWhatsApp = formatPhoneNumberForWhatsApp(rawPhoneForWhatsApp);
  const propertyAddressForMessage = property.fullAddress || `${property.street || ''}, ${property.city || ''}`.replace(/^,|,$/g, '').trim() || `נכס ID: ${property.id}`;
  const whatsappMessage = `שלום אורי, אני מתעניין/ת בנכס ${property.transactionType || ""}: ${propertyAddressForMessage} (${property.id}). אשמח לפרטים נוספים. https://www.omrealestate.co.il/properties/${property.id}`;
  const realtorEmailForForm = property.officeDetails?.email || "orimayerealestate@gmail.com";

  // נתונים ל-SEO
  const transactionLabel = property.isSoldOrRented
    ? (property.transactionType?.includes('שכר') ? 'שהושכר' : 'שנמכר')
    : property.transactionType?.includes('שכר') ? 'להשכרה' : property.transactionType?.includes('מכיר') ? 'למכירה' : '';
  const pageTitle = `${property.propertyType || 'נכס'} ${property.rooms ? `${property.rooms} חדרים` : ''} ${transactionLabel} ב${property.street ? `${property.street},` : ''} ${property.city || 'תל אביב'} | אורי מאיר נדל"ן`;
  const pageDescription = property.description?.substring(0, 160) || `${transactionLabel} נכס במיקום: ${property.fullAddress}. פרטים נוספים באתר של אורי מאיר נדל"ן.`;
  const mainImageUrl = (lightboxSlides.length > 0) ? lightboxSlides[0].src : 'https://www.omrealestate.co.il/share-image.jpg';
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.omrealestate.co.il';
  const pageUrl = `${siteUrl}/properties/${property.id}`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: pageTitle,
    description: pageDescription,
    url: pageUrl,
    image: mainImageUrl,
  };

  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8" dir="rtl">
        <Head>
            {/* ... כל תגי ה-Head שלך ... */}
            <title>{pageTitle}</title>
            <meta name="description" content={pageDescription} />
            <meta property="og:title" content={pageTitle} />
            <meta property="og:description" content={pageDescription} />
            <meta property="og:image" content={mainImageUrl} />
            <meta property="og:url" content={pageUrl} />
            <link rel="canonical" href={pageUrl} />
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
              key="product-jsonld"
            />
        </Head>

        <article className="bg-white shadow-2xl rounded-xl overflow-hidden">
            <div className="lg:flex">
                <div className="lg:w-3/5 xl:w-2/3">
                    {/* ... גלריית תמונות ... */}
                    {lightboxSlides.length > 0 ? (
                      <button type="button" aria-label="פתיחת גלריית תמונות" className="relative block w-full h-[350px] sm:h-[450px] md:h-[550px] cursor-pointer group bg-gray-100" onClick={() => { setLightboxIndex(0); setOpenLightbox(true); }}>
                        <Image src={lightboxSlides[0].src} alt={`תמונה ראשית של ${property.street || 'הנכס'}`} fill style={{ objectFit: 'cover' }} className="group-hover:opacity-90 transition-opacity" priority sizes="(max-width: 768px) 100vw, 800px" />
                        {lightboxSlides.length > 1 && (<div className="absolute bottom-4 right-4 bg-black/60 text-white px-3 py-1.5 rounded-lg text-sm shadow-md">לחץ להצגת כל {lightboxSlides.length} התמונות</div>)}
                      </button>
                    ) : (
                      <div className="relative w-full h-[350px] sm:h-[450px] md:h-[550px] bg-gray-200 flex items-center justify-center text-gray-500">
                        <span>אין תמונה זמינה</span>
                      </div>
                    )}
                </div>

                <div className="lg:w-2/5 xl:w-1/3 p-6 flex flex-col bg-gray-50">
                    {/* ... פרטי הנכס העיקריים ... */}
                    <header className="mb-4">
                        <p className="mb-2 text-sm font-semibold text-stone-700">{transactionLabel}</p>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-800">{property.street || 'פרטי נכס'}</h1>
                        <p className="text-md text-gray-600">{property.neighborhood ? `${property.neighborhood}, ${property.city}` : property.city}</p>
                    </header>
                    <p className="text-4xl font-extrabold text-custom-gold mb-6">{property.price ? `₪${property.price.toLocaleString()}` : 'מחיר לא צוין'}</p>
                    <div className="space-y-3 text-lg text-gray-700 mb-6">
                        <DetailItem icon={<FaBed size="1.2em" />} text={property.rooms ? `${property.rooms} חדרים` : undefined} />
                        <DetailItem icon={<LuRectangleVertical size="1.2em" />} text={property.area ? `${property.area} מ"ר` : undefined} />
                        <DetailItem icon={<BsBuilding size="1.2em" />} text={property.floor !== null && property.floor !== undefined ? `קומה ${property.floor}${property.totalFloors ? ` מתוך ${property.totalFloors}` : ''}` : undefined} />
                        <BooleanFeature label="מעלית" value={property.hasElevator} icon={<MdElevator size="1.2em" />} />
                    </div>
                    <div className="mt-auto pt-6 border-t space-y-3">
                        {/* ... כפתורי יצירת קשר ... */}
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">לפרטים נוספים ותיאום:</h3>
                        <p className="text-md text-gray-800"><strong>{property.agentName || 'אורי מאיר'}</strong></p>
                        <a className="inline-block rounded-lg border border-stone-500 px-4 py-2 font-semibold" onClick={() => emitConversion("phone_click", property.id)} href={`tel:+${realtorPhoneNumberForWhatsApp}`}>התקשרו</a>
                        <button type="button" className="mx-3 underline" onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(pageUrl);
                            setCopyStatus('הקישור הועתק');
                          } catch {
                            setCopyStatus('לא ניתן להעתיק את הקישור');
                          }
                        }}>העתקת קישור</button>
                        <span role="status" className="block text-sm">{copyStatus}</span>
                        <button type="button" onClick={() => setIsContactModalOpen(true)} className="w-full inline-flex items-center justify-center bg-custom-gold text-white font-semibold py-3 px-6 rounded-lg hover:bg-opacity-80 transition-colors text-lg shadow-md">פנייה במייל לגבי הנכס</button>
                        <a onClick={() => emitConversion("whatsapp_click", property.id)} href={`https://wa.me/${realtorPhoneNumberForWhatsApp}?text=${encodeURIComponent(whatsappMessage)}`} target="_blank" rel="noopener noreferrer" className="w-full inline-flex items-center justify-center bg-green-500 text-white font-semibold py-3 px-6 rounded-lg hover:bg-green-600 transition-colors text-lg shadow-md">
                            <FaWhatsapp className="ml-2 rtl:mr-0 rtl:ml-2" size="1.3em" /> פנייה ב-WhatsApp
                        </a>
                    </div>
                </div>
            </div>

            <div className="p-6 md:p-8 space-y-10">
                {property.description && (
                    <section>
                        <h2 className="text-2xl font-semibold text-gray-800 mb-3 border-b pb-2">אודות הנכס</h2>
                        <div className="prose prose-sm sm:prose-base max-w-none text-gray-700 whitespace-pre-line leading-relaxed">{property.description}</div>
                    </section>
                )}

                {/* 👇 --- החלק המתוקן --- 👇 */}
                <section>
                    <h2 className="text-2xl font-semibold text-gray-800 mb-4 border-b pb-2">מאפייני הנכס</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4 text-gray-700">
                        <BooleanFeature label="מרפסת" value={property.hasBalcony} icon={<MdOutlineBalcony size="1.2em" />} />
                        <BooleanFeature label="חניה" value={property.hasParking} icon={<MdOutlineLocalParking size="1.2em" />} />
                        <BooleanFeature label="מיזוג" value={property.hasAirConditioning} icon={<MdAcUnit size="1.2em" />} />
                        <BooleanFeature label="מחסן" value={property.hasStorage} icon={<FaWarehouse size="1.2em" />} />
                        <BooleanFeature label='ממ"ד' value={property.hasSecureRoom} icon={<FaShieldAlt size="1.2em" />} />
                        <BooleanFeature label="נגישות" value={property.isAccessible} icon={<GrAccessibility size="1.2em" />} />
                        <BooleanFeature label="משופץ" value={property.isRenovated} icon={<FaPaintBrush size="1.2em" />} />
                        <BooleanFeature label="סורגים" value={property.hasBars} icon={<FaKey size="1.2em" />} />
                        
                        {/* שדות שאינם בוליאניים */}
                        <DetailItem icon={<BsCalendarCheck />} text={property.evacuationDate ? `פינוי: ${property.evacuationDate}` : undefined} />
                        <DetailItem text={property.directions ? `כיווני אוויר: ${property.directions}` : undefined} />
                        <DetailItem text={property.boiler ? `דוד: ${property.boiler}` : undefined} />
                    </div>
                </section>

                {coordinates && (
                    <section>
                        <h2 className="text-2xl font-semibold text-gray-800 mb-4 border-b pb-2">מיקום הנכס</h2>
                        {showMap ? <div className="h-80 md:h-96 w-full rounded-lg overflow-hidden shadow-lg border">
                            <MapDisplay latitude={coordinates.lat} longitude={coordinates.lon} popupText={property.fullAddress || 'מיקום הנכס'} />
                        </div> : <button type="button" className="underline" onClick={() => setShowMap(true)}>הצגת מפה</button>}
                    </section>
                )}
            </div>
        </article>

        {similarProperties.length > 0 && (
          <section className="py-10">
            <h2 className="mb-5 text-2xl font-semibold">נכסים דומים</h2>
            <div className="grid justify-items-center gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {similarProperties.map(candidate => <PropertyCard key={candidate.id} property={candidate} />)}
            </div>
          </section>
        )}
        <div className="sticky bottom-0 z-30 flex min-h-14 items-center gap-4 border-t bg-white px-4 pr-24 shadow-lg md:hidden">
          <a onClick={() => emitConversion("phone_click", property.id)} href={`tel:+${realtorPhoneNumberForWhatsApp}`} className="underline">התקשרו</a>
          <button type="button" className="rounded-md bg-custom-black px-5 py-2 text-white" onClick={() => setIsContactModalOpen(true)}>פנייה לגבי הנכס</button>
        </div>

        {openLightbox && <PropertyGallery slides={lightboxSlides} index={lightboxIndex} close={() => setOpenLightbox(false)} setIndex={setLightboxIndex} />}

        {property && (
            <ContactPropertyModal isOpen={isContactModalOpen} closeModal={() => setIsContactModalOpen(false)} property={property} realtorEmail={realtorEmailForForm} />
        )}
    </div>
  );
}
