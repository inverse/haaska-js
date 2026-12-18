'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Configuration } = require('../src/config.js');

test('config get', () => {
  const c = new Configuration(null, {
    url: 'http://localhost:8123', bearer_token: 'test_token', debug: false, ssl_client: {},
  });

  assert.equal(c.get(['debug']), false);
  assert.equal(c.get(['test']), null);
  assert.equal(c.get(['test'], 'default'), 'default');
});

test('config get_url', () => {
  const c = new Configuration(null, {
    url: 'http://localhost:8123', bearer_token: 'test_token', debug: false, ssl_client: {},
  });


  for (const u of ['http://hass.example.com:8123', 'http://hass.example.app']) {
    assert.equal(c.getUrl(u + '/'), u);
    assert.equal(c.getUrl(u + '/api'), u);
    assert.equal(c.getUrl(u + '/api/'), u);
  }
  assert.throws(() => new Configuration(null, {}), /"url" is missing/);
});
