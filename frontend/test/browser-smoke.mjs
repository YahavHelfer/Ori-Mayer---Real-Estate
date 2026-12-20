import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';

for (const engine of [chromium, webkit]) {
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
    console.log(engine.name() + ': mobile home, search, property and gallery passed');
  } finally {
    await browser.close();
  }
}
