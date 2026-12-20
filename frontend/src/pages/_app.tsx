// frontend/src/pages/_app.tsx
import type { AppProps } from 'next/app';
import Layout from '../components/Layout'; // ייבוא מהתיקייה שיצרנו
import 'leaflet/dist/leaflet.css'; // <<< הוסף את השורה הזו
import '../styles/globals.css'; // ודא שהנתיב לקובץ ה-CSS הגלובלי שלך נכון
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";



function MyApp({ Component, pageProps }: AppProps) {
  return (
    <Layout>
      <Component {...pageProps} />
    </Layout>
  );
}

export default MyApp;
