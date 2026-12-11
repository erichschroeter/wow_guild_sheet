const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

function harness(responses) {
  const calls = [];
  const sleeps = [];
  const context = vm.createContext({
    UrlFetchApp: {
      fetch(url, options) {
        calls.push({url, options});
        assert.ok(responses.length, 'Unexpected outbound request');
        const {status, body} = responses.shift();
        return {getResponseCode: () => status, getContentText: () => JSON.stringify(body)};
      }
    },
    Utilities: {base64Encode: () => 'encoded', sleep: ms => sleeps.push(ms)},
  });
  for (const file of ['Core', 'Api']) {
    vm.runInContext(readFileSync(`dist/${file}.js`, 'utf8'), context);
  }
  return {api: context.Blizzard, calls, sleeps};
}

test('uses client credentials and bearer authorization without token in URL', () => {
  const h = harness([
    {status: 200, body: {access_token: 'test-token'}},
    {status: 200, body: {id: 1}}
  ]);
  const client = h.api.client('dummy-id', 'dummy-secret');
  assert.equal(client.get('Example Name', '').id, 1);
  assert.equal(h.calls[1].options.headers.Authorization, 'Bearer test-token');
  assert.match(h.calls[1].url, /example-name\?namespace=profile-forever-us/);
  assert.doesNotMatch(h.calls[1].url, /test-token/);
});

test('retries transient errors with a bound and does not retry missing data', () => {
  const h = harness([
    {status: 200, body: {access_token: 'test-token'}},
    {status: 429, body: {}}, {status: 503, body: {}}, {status: 404, body: {}},
  ]);
  assert.throws(() => h.api.client('id', 'secret').get('Example Name', '/equipment'),
    error => error.category === 'missing');
  assert.equal(h.calls.length, 4);
  assert.deepEqual(h.sleeps, [1000, 2000]);
});

test('fetches completed quests through the Forever profile endpoint', () => {
  const h = harness([
    {status: 200, body: {access_token: 'test-token'}},
    {status: 200, body: {quests: [{id: 6502}]}},
  ]);
  assert.equal(h.api.client('id', 'secret').get('Example Name', '/quests/completed').quests[0].id, 6502);
  assert.match(h.calls[1].url, /example-name\/quests\/completed\?namespace=profile-forever-us/);
});

test('invalid credentials are classified without exposing response bodies', () => {
  const h = harness([{status: 401, body: {message: 'secret-leak'}}]);
  assert.throws(() => h.api.client('id', 'secret'),
    error => error.category === 'credentials' && !error.message.includes('secret-leak'));
});

test('fetches and caches levels only from matching Forever item links', () => {
  const h = harness([
    {status: 200, body: {access_token: 'test-token'}},
    {status: 200, body: {id: 42, level: 123}},
  ]);
  const client = h.api.client('id', 'secret');
  const reference = {id: 42, key: {href: 'https://us.api.blizzard.com/data/wow/item/42?namespace=static-1.60.1_70399-forever-us'}};
  assert.equal(client.itemLevel(reference), 123);
  assert.equal(client.itemLevel(reference), 123);
  assert.equal(h.calls.length, 2);
  assert.equal(h.calls[1].options.headers.Authorization, 'Bearer test-token');
  assert.equal(h.calls[1].options.followRedirects, false);
  for (const bad of [
    {id: 43, key: reference.key},
    {id: 42, key: {href: 'https://example.com/data/wow/item/42?namespace=static-1-forever-us'}},
    {id: 42, key: {href: 'https://us.api.blizzard.com/data/wow/item/42?namespace=static-1-forever-us&other=1'}},
  ]) {
    assert.throws(() => client.itemLevel(bad), error => error.category === 'error');
  }
  assert.equal(h.calls.length, 2);
});

test('preserves a numeric zero item level', () => {
  const h = harness([
    {status: 200, body: {access_token: 'test-token'}},
    {status: 200, body: {id: 42, level: 0}},
  ]);
  const client = h.api.client('id', 'secret');
  assert.equal(client.itemLevel({id: 42, key: {
    href: 'https://us.api.blizzard.com/data/wow/item/42?namespace=static-1-forever-us',
  }}), 0);
});

test('item lookup reports missing and malformed levels without exposing response data', () => {
  const h = harness([
    {status: 200, body: {access_token: 'test-token'}},
    {status: 404, body: {}},
    {status: 200, body: {id: 43, level: 'bad'}},
    {status: 200, body: {id: 99, level: 10}},
  ]);
  const client = h.api.client('id', 'secret');
  const ref = id => ({id, key: {href: `https://us.api.blizzard.com/data/wow/item/${id}?namespace=static-1-forever-us`}});
  assert.throws(() => client.itemLevel(ref(42)), error => error.category === 'missing');
  assert.throws(() => client.itemLevel(ref(42)), error => error.category === 'missing');
  assert.throws(() => client.itemLevel(ref(43)), /valid level/);
  assert.throws(() => client.itemLevel(ref(44)), /identity/);
  assert.equal(h.calls.length, 4);
});
