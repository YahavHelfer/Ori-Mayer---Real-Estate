/* eslint-disable @typescript-eslint/no-require-imports -- this fixture is executed directly as CommonJS */
const { createServer } = require('node:http');

const sale = { id: '101', transactionType: 'מכירה', propertyType: 'דירה', city: 'תל אביב', neighborhood: 'נווה אביבים', street: 'דירה לדוגמה', rooms: 4, area: 100, price: 4500000, images: ['/hero-images/hero1.jpg'] };
const rental = { ...sale, id: '102', transactionType: 'השכרה', price: 12000 };
const sold = { ...sale, id: '103', isSoldOrRented: true };
const responses = {
  '/api/properties': [sale, rental],
  '/api/properties/sale': [sale],
  '/api/properties/rent': [rental],
  '/api/properties/sold': [sold],
  '/api/properties/all-ids': [sale.id, rental.id, sold.id],
  '/api/properties/101': sale,
  '/api/properties/102': rental,
  '/api/properties/103': sold,
};
createServer((request, response) => {
  response.setHeader('Content-Type', 'application/json');
  const data = responses[request.url];
  response.statusCode = data ? 200 : 404;
  response.end(JSON.stringify(data || {}));
}).listen(3001, '127.0.0.1');
