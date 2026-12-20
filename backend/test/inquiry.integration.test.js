const assert = require('node:assert/strict');
const test = require('node:test');
const net = require('node:net');
const express = require('express');

function listen(server) {
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}

test('general inquiry succeeds only after the isolated SMTP sink accepts it', async t => {
  const delivered = [];
  let rejectMessage = false;
  const smtp = net.createServer(socket => {
    socket.setEncoding('utf8');
    socket.write('220 test-sink SMTP\r\n');
    let buffer = '';
    let body = null;
    socket.on('data', chunk => {
      buffer += chunk;
      const lines = buffer.split('\r\n');
      buffer = lines.pop();
      for (const line of lines) {
        if (body !== null) {
          if (line === '.') {
            if (!rejectMessage) delivered.push(body.join('\n'));
            body = null;
            socket.write(rejectMessage ? '451 retry later\r\n' : '250 queued in memory\r\n');
          } else body.push(line);
        } else if (line.startsWith('EHLO')) socket.write('250-test-sink\r\n250 AUTH PLAIN\r\n');
        else if (line.startsWith('AUTH PLAIN')) socket.write('235 accepted\r\n');
        else if (line === 'DATA') {
          body = [];
          socket.write('354 enter data\r\n');
        } else if (line === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  const smtpPort = await listen(smtp);
  t.after(() => smtp.close());
  Object.assign(process.env, {
    SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtpPort), SMTP_SECURE: 'false', SMTP_USER: 'test',
    SMTP_PASS: 'test', EMAIL_FROM_ADDRESS: 'site@example.test', RECIPIENT_EMAIL: 'sink@example.test',
  });

  const feed = require('node:http').createServer((req, res) => {
    res.end('<NewDataSet><Properties><serial>55</serial><mainaction>מכירה</mainaction><street>רחוב בדיקה</street></Properties><Properties><serial>55</serial><mainaction>השכרה</mainaction><street>רחוב ניסוי</street></Properties></NewDataSet>');
  });
  const feedPort = await listen(feed);
  t.after(() => { feed.closeAllConnections(); feed.close(); });
  process.env.CRM_XML_URL = 'http://127.0.0.1:' + feedPort;

  const app = express();
  app.use(express.json());
  app.use('/api', require('../routes/inquiryRoutes'));
  const http = require('node:http').createServer(app);
  const port = await listen(http);
  t.after(() => { http.closeAllConnections(); http.close(); });
  const submit = (extra = {}) => fetch('http://127.0.0.1:' + port + '/api/send-inquiry', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Test', email: 'sender@example.test', phone: '+972501234567', message: 'Synthetic inquiry', ...extra }),
  });
  const [response, duplicate] = await Promise.all([submit(), submit()]);
  assert.equal(response.status, 200);
  assert.equal(duplicate.status, 200);
  assert.equal((await response.json()).success, true);
  assert.equal(delivered.length, 1);
  assert.match(delivered[0], /Content-Type: text\/plain/i);
  assert.equal((await submit({ propertyId: '55' })).status, 409);
  assert.equal((await submit({ propertyId: 'rent-55' })).status, 200);
  assert.equal(delivered.length, 2);
  assert.match(delivered[1], /rent-55/);
  assert.doesNotMatch(delivered[1], /sale-55/);
  assert.equal((await submit({ website: 'filled' })).status, 400);
  assert.equal((await submit({ email: 'invalid' })).status, 400);
  assert.equal((await submit({ propertyId: 'sale-55' })).status, 200);
  assert.match(delivered[2], /sale-55/);
  assert.doesNotMatch(delivered[2], /rent-55/);
  rejectMessage = true;
  assert.equal((await submit({ message: 'Temporary SMTP failure' })).status, 503);
  assert.equal(delivered.length, 3);
});
