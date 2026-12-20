const express = require('express');
const nodemailer = require('nodemailer');
const { validateInquiry, createRateLimiter, createInquiryDeduplicator } = require('../services/inquiry');
const { getCatalog } = require('../services/catalog');

const router = express.Router();
const allow = createRateLimiter();
const submitOnce = createInquiryDeduplicator();
let transporter;

router.post('/send-inquiry', async (req, res) => {
  if (!allow(req.ip)) {
    res.set('Retry-After', '600');
    return res.status(429).json({ success: false, message: 'בוצעו יותר מדי ניסיונות. נסו שוב מאוחר יותר.' });
  }

  const inquiry = validateInquiry(req.body);
  if (!inquiry || req.body.website) {
    return res.status(400).json({ success: false, message: 'יש לבדוק את פרטי הפנייה ולנסות שוב.' });
  }

  try {
    let property;
    if (inquiry.propertyId) {
      const { byId } = await getCatalog();
      property = byId.get(inquiry.propertyId);
      if (!property) {
        return res.status(409).json({ success: false, message: 'לא ניתן לשייך את הפנייה לנכס. אפשר לפנות אלינו דרך עמוד צור קשר.' });
      }
    }

    const { RECIPIENT_EMAIL, EMAIL_FROM_ADDRESS, SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;
    if (!RECIPIENT_EMAIL || !EMAIL_FROM_ADDRESS || !SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
      throw new Error('SMTP configuration missing');
    }
    transporter ??= nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT || 587),
      secure: SMTP_SECURE === 'true',
      requireTLS: SMTP_SECURE !== 'true' && !['127.0.0.1', '::1', 'localhost'].includes(SMTP_HOST),
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 7000,
      greetingTimeout: 7000,
      socketTimeout: 12000,
    });

    const siteUrl = process.env.SITE_URL || 'https://www.omrealestate.co.il';
    const propertyText = property
      ? '\nנכס: ' + (property.fullAddress || property.street) + ' · ' + (property.transactionType || '') + ' (' + property.id + ')\n'
        + new URL('/properties/' + encodeURIComponent(property.id), siteUrl).href + '\n'
      : '';
    await submitOnce(inquiry, async () => {
      const result = await transporter.sendMail({
        from: EMAIL_FROM_ADDRESS,
        to: RECIPIENT_EMAIL,
        replyTo: { name: '', address: inquiry.email },
        subject: property ? 'פנייה חדשה בנוגע לנכס'
          : inquiry.topic === 'community-support' ? 'פנייה חדשה בנושא ליווי קהילות' : 'פנייה חדשה מאתר הנדל״ן',
        text: 'שם: ' + inquiry.name + '\nאימייל: ' + inquiry.email + '\nטלפון: ' + inquiry.phone + '\n'
          + propertyText + '\n' + inquiry.message,
        disableFileAccess: true,
        disableUrlAccess: true,
      });
      if (!result.accepted?.length) throw new Error('SMTP recipient not accepted');
    });
    return res.json({ success: true, message: 'הפנייה התקבלה. ניצור איתך קשר בהקדם.' });
  } catch (error) {
    const code = ['EAUTH', 'ETLS', 'ETIMEDOUT', 'ECONNECTION', 'EENVELOPE', 'EMESSAGE'].includes(error?.code)
      ? error.code : 'UNKNOWN';
    console.error('Inquiry could not be accepted', { code });
    return res.status(503).json({ success: false, message: 'לא ניתן לשלוח כרגע. אפשר לנסות שוב או לפנות אלינו ישירות.' });
  }
});

module.exports = router;
