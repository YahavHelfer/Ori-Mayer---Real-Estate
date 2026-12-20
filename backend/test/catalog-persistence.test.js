const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { mkdtemp, mkdir, copyFile, rm, readFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const test = require('node:test');

const exec = promisify(execFile);
const script = String.raw`
const { createCatalogLoader } = require('./catalog');
const { fileSnapshot } = require('./catalogSnapshot');
(async () => {
  const feed = JSON.parse(process.argv[2]);
  const load = async () => {
    if (feed === null) throw new Error('CRM unavailable');
    return feed;
  };
  const getCatalog = createCatalogLoader(load, { storage: fileSnapshot(process.argv[1]) });
  const result = await getCatalog();
  console.log(JSON.stringify({ rows: result.listings, health: getCatalog.status() }));
})().catch(() => { process.exitCode = 1; });
`;

test('disk snapshot survives fresh processes and replacement of the executable directory', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'ori-catalog-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const snapshot = join(directory, 'volume.json');
  const build = async name => {
    const target = join(directory, name);
    await mkdir(target);
    await Promise.all(['catalog.js', 'catalogSnapshot.js', 'listingIdentity.js'].map(file =>
      copyFile(resolve(__dirname, '../services', file), join(target, file))));
    return target;
  };
  const firstBuild = await build('build-one');
  const listings = [
    { id: 'sale-55', transactionType: 'מכירה', price: 2500000, images: ['https://example.test/sale.jpg'] },
    { id: 'rent-55', transactionType: 'השכרה', price: 6500, images: ['https://example.test/rent.jpg'] },
    { id: '11', isSoldOrRented: true, images: [] },
  ];
  const start = async (cwd, feed) => {
    const { stdout } = await exec(process.execPath, ['-e', script, snapshot, JSON.stringify(feed)], { cwd });
    return JSON.parse(stdout.trim().split('\n').at(-1));
  };
  const initial = await start(firstBuild, listings);
  assert.equal(initial.health.source, 'crm');
  const saved = await readFile(snapshot, 'utf8');
  assert.deepEqual(JSON.parse(saved).properties, listings);

  const restarted = await start(firstBuild, null);
  assert.equal(restarted.health.source, 'snapshot');
  assert.equal(restarted.health.lastSyncedAt, initial.health.lastSyncedAt);
  assert.deepEqual(restarted.rows, listings);

  await rm(firstBuild, { recursive: true });
  const secondBuild = await build('build-two');
  const redeployed = await start(secondBuild, []);
  assert.deepEqual(redeployed.rows, listings);
  assert.equal(await readFile(snapshot, 'utf8'), saved);

  const updated = [{ ...listings[0], price: 2650000 }, ...listings.slice(1)];
  const recovered = await start(secondBuild, updated);
  assert.equal(recovered.health.source, 'crm');
  assert.deepEqual(JSON.parse(await readFile(snapshot, 'utf8')).properties, updated);
});
