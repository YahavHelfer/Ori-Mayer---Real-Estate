const { readFile, rename, unlink, writeFile } = require('node:fs/promises');
const { randomUUID } = require('node:crypto');

const maxAgeMs = 48 * 60 * 60 * 1000;

function fileSnapshot(path) {
  return {
    async read() {
      const stored = JSON.parse(await readFile(path, 'utf8'));
      const age = Date.now() - stored.savedAt;
      if (!Number.isFinite(age) || age < 0 || age > maxAgeMs) throw new Error('Expired snapshot');
      return stored.properties;
    },
    async write(properties) {
      const tempPath = path + '.' + randomUUID() + '.tmp';
      try {
        await writeFile(tempPath, JSON.stringify({ savedAt: Date.now(), properties }), { mode: 0o600, flag: 'wx' });
        await rename(tempPath, path);
      } finally {
        await unlink(tempPath).catch(() => {});
      }
    },
  };
}

module.exports = { fileSnapshot };
