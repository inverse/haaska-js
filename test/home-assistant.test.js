'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { HomeAssistant } = require('../src/home-assistant.js');
const { Configuration } = require('../src/config.js');

const mk = () => new Configuration(null, {
  url: 'http://localhost:8123', bearer_token: 'test_token', debug: false, ssl_client: {},
});

test('ha build_url', () => {
  assert.equal(new HomeAssistant(mk()).buildUrl('test'), 'http://localhost:8123/api/test');
});

test('get_user_agent', () => {
  process.env.AWS_DEFAULT_REGION = 'test';
  assert.match(new HomeAssistant(mk()).getUserAgent(), /^Home Assistant Alexa Smart Home Skill - test - node\//);
});

test('post sends bearer + json, returns body', async (t) => {
  const f = t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: 1 }));
  const ha = new HomeAssistant(new Configuration(null, { url: 'http://h/api/', bearer_token: 'tok' }));
  assert.deepEqual(await ha.post('alexa/smart_home', { a: 1 }), { ok: 1 });
  const [url, init] = f.mock.calls[0].arguments;
  assert.equal(url, 'http://h/api/alexa/smart_home');
  assert.equal(init.headers.Authorization, 'Bearer tok');
  assert.equal(init.body, '{"a":1}');
});

test('post returns null on timeout, throws on HTTP error', async (t) => {
  const f = t.mock.method(globalThis, 'fetch', async () => {
    throw new DOMException('t', 'TimeoutError');
  });
  const ha = new HomeAssistant(mk());
  assert.equal(await ha.post('x', {}), null);
  f.mock.mockImplementation(async () => new Response('no', { status: 500 }));
  await assert.rejects(ha.post('x', {}), /500/);
});
