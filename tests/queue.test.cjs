const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const context = vm.createContext({});
vm.runInContext(readFileSync('dist/Queue.js', 'utf8'), context);
const q = context.Queue;
const item = (rowId, requestId) => ({rowId, name: 'Example Name', requestId});

test('new edits supersede pending work without losing other rows', () => {
  const state = q.empty();
  q.add(state, [item('a', 'old'), item('b', 'one')]);
  q.add(state, [item('a', 'new')]);
  assert.deepEqual(Array.from(state.pending, x => x.ticket.requestId), ['new', 'one']);
});

test('leases prevent concurrent workers and expired work can be retried', () => {
  const state = q.empty();
  q.add(state, [item('a', 'one')]);
  const claim = q.claim(state, 1000, 'worker-1');
  assert.equal(claim.ticket.rowId, 'a');
  assert.equal(q.claim(state, 2000, 'worker-2'), null);
  const retry = q.claim(state, 1000 + q.LEASE_MS, 'worker-2');
  assert.equal(retry.ticket.rowId, 'a');
  assert.equal(q.finish(state, 'worker-1'), false);
  assert.equal(q.finish(state, 'worker-2'), true);
  assert.equal(state.pending.length, 0);
});

test('a completed old request cannot remove a newer request for the same row', () => {
  const state = q.empty();
  q.add(state, [item('a', 'old')]);
  q.claim(state, 1000, 'worker');
  q.add(state, [item('a', 'new')]);
  q.finish(state, 'worker');
  assert.equal(state.pending[0].ticket.requestId, 'new');
});

test('repeated interruptions halt instead of scheduling forever', () => {
  const state = q.empty();
  q.add(state, [item('a', 'one')]);
  for (let i = 0; i < 3; i++) q.claim(state, i * q.LEASE_MS, `worker-${i}`);
  assert.equal(q.claim(state, 3 * q.LEASE_MS, 'four'), null);
  assert.equal(state.status, 'error');
});
