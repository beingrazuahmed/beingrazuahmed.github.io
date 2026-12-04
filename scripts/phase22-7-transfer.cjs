'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {promisify} = require('node:util');
const http = require('node:http');
const unzip = promisify(require('node:zlib').gunzip);

const files = ['research-discovery.html', 'documents/data-hub-v1.json', 'documents/research-discovery-v1.json'];
const concurrency = 4;
const root = resolve(__dirname, '..');
function request(file, encoding) {
  return new Promise((resolve, reject) => {
    const q = http.get({
      hostname: '127.0.0.1', port: 8765, path: '/' + file,
      headers: {'Accept-Encoding': encoding}, signal: AbortSignal.timeout(4000)
    }, r => {
      const parts = [];
      let bytes = 0;
      r.on('data', b => {
        bytes += b.length;
        if (bytes > 512 * 1024) r.destroy(Error('response exceeded cap'));
        else parts.push(b);
      });
      r.on('error', reject);
      r.on('end', () => resolve({code: r.statusCode, headers: r.headers, body: Buffer.concat(parts)}));
    });
    q.on('error', reject);
  });
}
async function main() {
  const results = [];
  for (const file of files) {
    const expected = readFileSync(resolve(root, file));
    const stats = {};
    for (const encoding of ['identity', 'gzip']) {
      const sameFile = await Promise.all(Array.from({length: concurrency}, async () => {
        const actual = await request(file, encoding);
        assert.equal(actual.code, 200, file);
        assert.equal(actual.headers['content-encoding'], encoding === 'gzip' ? 'gzip' : undefined);
        assert.equal(Number(actual.headers['content-length']), actual.body.length);
        assert.match(actual.headers.vary, /Accept-Encoding/i);
        assert.deepEqual(encoding === 'gzip' ? await unzip(actual.body) : actual.body, expected);
        return actual.body.length;
      }));
      assert.equal(new Set(sameFile).size, 1);
      stats[encoding] = sameFile[0];
    }
    assert(stats.gzip < stats.identity);
    results.push({file, identityBytes: stats.identity, gzipBytes: stats.gzip});
  }
  const plain = results.reduce((sum, row) => sum + row.identityBytes, 0);
  const gzip = results.reduce((sum, row) => sum + row.gzipBytes, 0);
  console.log(JSON.stringify({origin: 'loopback benchmark only', concurrency,
    requestsPassed: files.length * concurrency * 2, results,
    oneSample: {identityBytes: plain, gzipBytes: gzip, savedBytes: plain - gzip}}, null, 2));
}
main().catch(error => {console.error(error.message);process.exitCode = 1;});
