// frontend/src/components/Layout.tsx
import React, { ReactNode } from 'react';
import TopBanner from './TopBanner';
import Navbar from './Navbar';
import Footer from './Footer';
import CookieBanner from './CookieBanner'; // Importing CookieBanner
import FloatingWhatsAppButton from './FloatingWhatsAppButton'; // <<< ייבוא הכפתור הצף


type LayoutProps = {
  children: ReactNode;
};

const Layout = ({ children }: LayoutProps) => {
  return (
    <div className="flex flex-col min-h-screen">
      <a href="#main-content" className="sr-only z-[60] bg-white px-4 py-2 text-black focus:not-sr-only focus:fixed focus:top-2 focus:right-2">דילוג לתוכן הראשי</a>
      <TopBanner />
      <Navbar />
      {/* הסרנו את "container mx-auto" מה-main כאן.
        main עכשיו תופס את כל הרוחב.
        כל עמוד (למשל, index.tsx) ידאג לעטוף את החלקים הפנימיים שלו 
        שצריכים להיות מוגבלים ברוחבם ב-div עם "container mx-auto".
      */}
      <main id="main-content" className="flex-grow w-full" tabIndex={-1}> {/* main עדיין תופס את כל הגובה הפנוי */}
        {children}
      </main>
      <CookieBanner />
      <Footer />
      <FloatingWhatsAppButton /> {/* <<< הוספת הכפתור כאן */}

    </div>
  );
};

export default Layout;
