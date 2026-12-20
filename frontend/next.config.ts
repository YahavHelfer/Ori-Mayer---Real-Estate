import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    if (process.env.CATALOG_FIXTURE !== "1") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  async rewrites() {
    if (process.env.CATALOG_FIXTURE !== '1') return [];
    return ['/api/send-inquiry', '/api/health'].map(source => ({
      source,
      destination: 'http://127.0.0.1:3001' + source,
    }));
  },
  images: {
    // 👇 --- זו ההגדרה שנוספה כדי למנוע קריסות --- 👇
    formats: ['image/avif', 'image/webp'],

    // הגדרת ה-remotePatterns נשארת כפי שהיא
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'webtiv.co.il',
        port: '',
        pathname: '/getPic.aspx',
      },
      // אם יש לך עוד hostnames שאתה רוצה לאשר, הוסף אותם כאן
    ],
  },
  
};

export default nextConfig;
