const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

function harness({credentialsError = false, longNames = false} = {}) {
  const properties = new Map([['BLIZZARD_CLIENT_ID', 'dummy'], ['BLIZZARD_CLIENT_SECRET', 'dummy']]);
  const triggers = [];
  const prepared = [];
  const refreshed = [];
  const statuses = [];
  let nextId = 0;
  const store = {
    locked: fn => fn(),
    prepareAndApply(row, _now, apply) {
      prepared.push(row);
      const ticket = {rowId: `row-${row}`, name: longNames ? `Example${row} ${'é😀'.repeat(100)}` : `Example${row} Name`, requestId: `request-${row}`};
      apply(ticket);
      return true;
    },
    commit() { return true; },
    status: (state, detail) => statuses.push([state, detail]),
    cleanOrphanGear() {},
    rowCount: () => 0,
  };
  class RequestError extends Error {
    constructor(category, message) { super(message); this.category = category; }
  }
  const context = vm.createContext({
    Store: store,
    PropertiesService: {getScriptProperties: () => ({
      getProperty: key => properties.get(key) || null,
      setProperty(key, value) {
        assert.ok(Buffer.byteLength(value) <= 9000, `Property ${key} exceeds the limit`);
        properties.set(key, value);
      },
      deleteProperty: key => properties.delete(key),
    })},
    Utilities: {getUuid: () => `id-${++nextId}`},
    ScriptApp: {
      getProjectTriggers: () => triggers.slice(),
      deleteTrigger: trigger => triggers.splice(triggers.indexOf(trigger), 1),
      newTrigger(handler) {
        return {
          timeBased() { return this; }, after() { return this; },
          create() {
            const id = `trigger-${++nextId}`;
            const trigger = {getUniqueId: () => id, getHandlerFunction: () => handler};
            triggers.push(trigger);
            return trigger;
          },
        };
      },
    },
    Blizzard: {
      RequestError,
      client() {
        if (credentialsError) throw new RequestError('credentials', 'bad credentials');
        return {};
      },
    },
    Refresh: {character(_client, name) { refreshed.push(name); }},
  });
  for (const file of ['Queue', 'App']) vm.runInContext(readFileSync(`dist/${file}.js`, 'utf8'), context);
  function state() {
    const pointer = JSON.parse(properties.get('REFRESH_QUEUE'));
    return JSON.parse(Array.from({length: pointer.count}, (_, i) =>
      properties.get(`REFRESH_QUEUE_${pointer.generation}_${i}`)).join(''));
  }
  return {context, properties, triggers, prepared, refreshed, statuses, state};
}

test('multi-cell name edits queue every row and process a bounded first batch', () => {
  const h = harness();
  h.context.handleRosterEdit({range: {
    getSheet: () => ({getName: () => 'Roster'}),
    getColumn: () => 1, getLastColumn: () => 2, getRow: () => 2, getLastRow: () => 6,
  }});
  assert.deepEqual(h.prepared, [2, 3, 4, 5, 6]);
  assert.equal(h.refreshed.length, 3);
  assert.equal(h.triggers.length, 1);
  h.context.continueRefresh({triggerUid: h.triggers[0].getUniqueId()});
  assert.equal(h.refreshed.length, 5);
  assert.equal(h.triggers.length, 0);
});

test('invalid credentials halt the queue and remove the continuation', () => {
  const h = harness({credentialsError: true});
  assert.throws(() => h.context.handleRosterEdit({range: {
    getSheet: () => ({getName: () => 'Roster'}),
    getColumn: () => 1, getLastColumn: () => 1, getRow: () => 2, getLastRow: () => 2,
  }}), /credentials/);
  assert.equal(h.triggers.length, 0);
  assert.equal(h.state().status, 'error');
  assert.equal(h.statuses.at(-1)[0], 'Error');
});

test('edits outside the character-name column do not start a refresh', () => {
  const h = harness();
  h.context.handleRosterEdit({range: {
    getSheet: () => ({getName: () => 'Roster'}),
    getColumn: () => 3, getLastColumn: () => 5, getRow: () => 2, getLastRow: () => 3,
  }});
  assert.equal(h.prepared.length, 0);
  assert.equal(h.triggers.length, 0);
});

test('name edits still clear and enqueue the row while a failed run is paused', () => {
  const h = harness({credentialsError: true});
  const edit = row => ({range: {
    getSheet: () => ({getName: () => 'Roster'}),
    getColumn: () => 1, getLastColumn: () => 1, getRow: () => row, getLastRow: () => row,
  }});
  assert.throws(() => h.context.handleRosterEdit(edit(2)));
  assert.throws(() => h.context.handleRosterEdit(edit(3)), /paused/);
  assert.deepEqual(h.prepared, [2, 3]);
  const state = h.state();
  assert.equal(state.pending.length, 2);
  assert.equal(state.status, 'error');
  assert.equal(h.triggers.length, 0);
});

test('a 60-character queue with long Unicode names fits per-property limits', () => {
  const h = harness({longNames: true});
  h.context.handleRosterEdit({range: {
    getSheet: () => ({getName: () => 'Roster'}),
    getColumn: () => 1, getLastColumn: () => 1, getRow: () => 2, getLastRow: () => 61,
  }});
  assert.equal(h.refreshed.length, 3);
  assert.equal(h.state().pending.length, 57);
  assert.ok(h.state().pending.every(item => item.ticket.name.endsWith('é😀'.repeat(100))));
  assert.equal(h.triggers.length, 1);
});
