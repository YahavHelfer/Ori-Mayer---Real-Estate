// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { getCatalog } = require('./services/catalog');

const app = express();
const PORT = process.env.PORT || process.env.BACKEND_PORT || 3001;

const origins = new Set(['https://www.omrealestate.co.il', 'https://omrealestate.co.il']);
if (process.env.NODE_ENV !== 'production') origins.add('http://localhost:3000');
if (process.env.PREVIEW_ORIGIN) origins.add(process.env.PREVIEW_ORIGIN);

const proxyHops = Number(process.env.TRUST_PROXY_HOPS);
if (Number.isInteger(proxyHops) && proxyHops > 0) app.set('trust proxy', proxyHops);
app.use(helmet());
app.use((req, res, next) => {
  if (req.headers.origin && !origins.has(req.headers.origin)) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  next();
});
app.use(cors({ origin: [...origins] }));
app.use(express.json({ limit: '16kb' }));

app.get('/api/health', async (req, res) => {
  try {
    await getCatalog();
  } catch {
    // Readiness is based on the last verified catalog state.
  }
  const status = getCatalog.status();
  res.set('Cache-Control', 'no-store').status(status.available ? 200 : 503).json(status);
});

app.get('/api', (req, res) => {
    res.json({ message: "Welcome to the Real Estate API!" });
});

// נתיבים קיימים (למשל, לנכסים)
const propertyRoutes = require('./routes/propertyRoutes');
app.use('/api/properties', propertyRoutes);

// --- הוספת הנתיבים החדשים לטיפול בפניות ---
const inquiryRoutes = require('./routes/inquiryRoutes');
// כדי שהנתיב ב-Frontend '/api/send-inquiry' יעבוד,
// והקובץ inquiryRoutes.js יגדיר את הנתיב '/send-inquiry',
// אנחנו צריכים שה-base path כאן יהיה '/api'.
app.use('/api', inquiryRoutes); 

app.use((req, res, next) => {
  res.status(404).json({ error: 'Not Found' });
}); // 404 handler

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status === 400 || err.status === 413 ? err.status : 500;
  return res.status(status).json({ error: status === 500 ? 'Internal error' : 'Invalid request' });
});

app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
});
