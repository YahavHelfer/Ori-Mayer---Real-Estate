const express = require('express');
const { getCatalog } = require('../services/catalog');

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
  const property = req.catalog.byId.get(req.params.id);
  if (property) return res.json(property);
  if (req.catalog.conflicts.has(req.params.id)) return res.status(409).json({ message: 'Property identifier is ambiguous' });
  if (req.catalog.stale) return res.set('Retry-After', '60').status(503).json({ message: 'Catalog temporarily unavailable' });
  return res.status(404).json({ message: 'Property not found' });
});

module.exports = router;
