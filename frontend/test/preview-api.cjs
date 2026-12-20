/* eslint-disable @typescript-eslint/no-require-imports -- this fixture is executed directly as CommonJS */
const { createServer } = require('node:http');

const sale = { id: '101', transactionType: 'מכירה', propertyType: 'דירה', city: 'תל אביב', neighborhood: 'נווה אביבים', street: 'דירה לדוגמה', rooms: 4, area: 100, price: 4500000, images: ['/hero-images/hero1.jpg'] };
const rental = { ...sale, id: '102', transactionType: 'השכרה', price: 12000 };
const sold = { ...sale, id: '103', isSoldOrRented: true };
const splitSale = { ...sale, id: 'sale-55', street: 'דוגמת נכס למכירה' };
const splitRent = { ...rental, id: 'rent-55', street: 'דוגמת נכס להשכרה' };
const responses = {
  '/api/properties': [sale, rental, splitSale, splitRent],
  '/api/properties/sale': [sale, splitSale],
  '/api/properties/rent': [rental, splitRent],
  '/api/properties/sold': [sold],
  '/api/properties/all-ids': [sale.id, rental.id, sold.id, splitSale.id, splitRent.id],
  '/api/properties/101': sale,
  '/api/properties/102': rental,
  '/api/properties/103': sold,
  '/api/properties/sale-55': splitSale,
  '/api/properties/rent-55': splitRent,
};
module.exports = [sale, rental, sold, splitSale, splitRent];

if (require.main === module) createServer((request, response) => {
  response.setHeader('Content-Type', 'application/json');
  const data = responses[request.url];
  response.statusCode = request.url === '/api/properties/55' ? 409 : data ? 200 : 404;
  if (request.url === '/api/properties/55') {
    return response.end(JSON.stringify({ choices: [splitSale, splitRent] }));
  }
  if (request.url === '/api/properties/sale-101') {
    response.statusCode = 308;
    response.setHeader('Location', '/api/properties/101');
    return response.end(JSON.stringify({ canonicalId: '101' }));
  }
  response.end(JSON.stringify(data || {}));
}).listen(3001, '127.0.0.1');
