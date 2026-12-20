// src/pages/sitemap.xml.ts

import { GetServerSideProps } from 'next';

const generateSiteMap = (propertyIds: string[]) => {
  const baseUrl = 'https://www.omrealestate.co.il';
  
  // הוסף כאן את כל העמודים הסטטיים שלך
  const staticPages = [
    '/',
    '/about',
    '/contact',
    '/sales',
    '/rentals',
    '/sold',
    '/testimonials',
    '/media',
    '/community-support',
    '/community-support-en',
    '/reservist-support'
  ];

  const staticUrls = staticPages.map(page => `${baseUrl}${page}`);
  
  const propertyUrls = propertyIds.map(id => `${baseUrl}/properties/${id}`);

  const allUrls = [...new Set([...staticUrls, ...propertyUrls])];

  return `<?xml version="1.0" encoding="UTF-8"?>
   <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
     ${allUrls
       .map((url) => {
         return `
           <url>
               <loc>${url}</loc>
           </url>
         `;
       })
       .join('')}
   </urlset>
 `;
};

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  let propertyIds: string[];

  try {
    // קריאה ל-backend כדי לקבל את כל מזהי הנכסים
    const request = await fetch(`${apiUrl}/api/properties/all-ids`, { signal: AbortSignal.timeout(14000) });
    if (!request.ok) throw new Error('Catalog unavailable');
    const ids: unknown = await request.json();
    if (!Array.isArray(ids)) throw new Error('Invalid catalog identifiers');
    propertyIds = ids.filter((id): id is string => typeof id === 'string' && /^(?:(?:sale|rent)-)?\d+$/.test(id));
  } catch {
    res.statusCode = 503;
    res.setHeader("Retry-After", "60");
    res.end();
    return { props: {} };
  }

  const sitemap = generateSiteMap(propertyIds);

  res.setHeader('Content-Type', 'text/xml');
  res.write(sitemap);
  res.end();

  return {
    props: {},
  };
};

// Next.js דורש ייצוא ברירת מחדל, גם אם הוא ריק
const Sitemap = () => {};
export default Sitemap;
