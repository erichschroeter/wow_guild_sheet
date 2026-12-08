const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

test('deployment bundle loads and exposes Apps Script entry points', () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync('build/Code.js', 'utf8'), context);
  for (const name of ['setupGuildSheet', 'installGuildTriggers', 'refreshAll',
    'resumeRefresh', 'continueRefresh', 'handleRosterEdit', 'handleRosterChange']) {
    assert.equal(typeof context[name], 'function');
  }
});
