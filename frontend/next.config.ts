import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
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
