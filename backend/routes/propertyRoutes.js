const express = require('express');
const { getCatalog, lookupListing } = require('../services/catalog');

const router = express.Router();

router.use(async (req, res, next) => {
  try {
    req.catalog = await getCatalog();
    next();
  } catch {
    res.set('Retry-After', '60').status(503).json({ message: 'Catalog temporarily unavailable' });
  }
});

router.get('/all-ids', (req, res) => res.json([...req.catalog.byId.keys()]));
router.get('/', (req, res) => res.json(req.catalog.listings.filter(property => !property.isSoldOrRented)));
router.get('/rent', (req, res) => res.json(req.catalog.listings.filter(property =>
  !property.isSoldOrRented && property.transactionType.includes('שכרה'))));
router.get('/sale', (req, res) => res.json(req.catalog.listings.filter(property =>
  !property.isSoldOrRented && property.transactionType.includes('מכירה'))));
router.get('/sold', (req, res) => res.json(req.catalog.listings.filter(property => property.isSoldOrRented)));
router.get('/:id', (req, res) => {
  const result = lookupListing(req.catalog, req.params.id);
  if (result.status === 503) res.set('Retry-After', '60');
  if (result.status === 308) res.set('Location', '/api/properties/' + result.body.canonicalId);
  return res.status(result.status).json(result.body);
});

module.exports = router;
