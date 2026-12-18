'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { handler } = require('../src/index.js');

test('handler', async (t) => {
  const configJson = JSON.stringify({ url: 'http://h', bearer_token: 'tok', debug: false });
  t.mock.method(fs, 'readFileSync', () => configJson);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: 1 }));
  
  const result = await handler({ a: 1 });
  assert.deepEqual(result, { ok: 1 });
  
  const [url] = globalThis.fetch.mock.calls[0].arguments;
  assert.equal(url, 'http://h/api/alexa/smart_home');
});
