import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';

const evidence = process.env.ORI_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, { recursive: true });
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto('http://localhost:3000/');
    await page.getByRole('combobox', { name: 'עסקה' }).selectOption('rentals');
    await page.getByRole('textbox', { name: 'עיר, שכונה או רחוב' }).fill('תל אביב');
    await page.getByRole('button', { name: 'חיפוש נכסים' }).click();
    await page.waitForURL('**/rentals?*');
    assert.equal(new URL(page.url()).searchParams.get('location'), 'תל אביב');
    await page.locator('a[href="/properties/102"]').click();
    await page.waitForURL('**/properties/102');
    assert.match(await page.title(), /להשכרה/);
    await page.getByRole('button', { name: 'פתיחת גלריית תמונות' }).click();
    await page.getByRole('button', { name: 'Close' }).waitFor();
    const response = await page.goto('http://localhost:3000/properties/55');
    assert.match(response.headers()['x-robots-tag'], /noindex/);
    assert.equal(await page.locator('a[href="/properties/sale-55"]').count(), 1);
    assert.equal(await page.locator('a[href="/properties/rent-55"]').count(), 1);
    const redirect = await page.request.get('http://localhost:3000/properties/sale-101', { maxRedirects: 0 });
    assert.equal(redirect.status(), 301);
    assert.equal(redirect.headers().location, '/properties/101');
    if (engine === chromium) {
      for (const [slug, path] of Object.entries({ home: '/', sale: '/sales', rent: '/rentals', archive: '/sold', property: '/properties/102', about: '/about', contact: '/contact', legacy: '/properties/55' })) {
        await page.goto('http://localhost:3000' + path);
        for (const width of [360, 390, 430, 768, 1024, 1440, 1920]) {
          await page.setViewportSize({ width, height: 900 });
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), slug + ' overflows at ' + width);
          if (evidence && [390, 1440].includes(width)) await page.screenshot({ path: evidence + '/' + slug + '-' + width + '.png' });
        }
      }
    }
    console.log(engine.name() + ': mobile home, search, property and gallery passed');
  } finally {
    await browser.close();
  }
}
