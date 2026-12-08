const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

class Sheet {
  constructor(name) { this.name = name; this.rows = []; this.maxColumns = 26; }
  getName() { return this.name; }
  getLastRow() {
    let last = this.rows.length;
    while (last && !this.rows[last - 1].some(v => v !== '')) last--;
    return last;
  }
  getRange(row, col, height = 1, width = 1) {
    const sheet = this;
    return {
      getValues() {
        return Array.from({length: height}, (_, y) =>
          Array.from({length: width}, (_, x) => sheet.rows[row + y - 1]?.[col + x - 1] ?? ''));
      },
      setValues(values) {
        values.forEach((valuesRow, y) => {
          while (sheet.rows.length < row + y) sheet.rows.push([]);
          valuesRow.forEach((value, x) => { sheet.rows[row + y - 1][col + x - 1] = value; });
        });
        return this;
      },
      setValue(value) { return this.setValues([[value]]); },
    };
  }
  setFrozenRows() {}
  hideColumns() {}
  getMaxColumns() { return this.maxColumns; }
  deleteColumn(col) { this.rows.forEach(row => row.splice(col - 1, 1)); this.maxColumns--; }
  insertColumnsAfter(col, count) {
    this.rows.forEach(row => row.splice(col, 0, ...Array(count).fill('')));
    this.maxColumns += count;
  }
  deleteRow(row) { this.rows.splice(row - 1, 1); }
}

function legacyRoster(h, initial = false) {
  h.roster.insertColumnsAfter(14, 1);
  h.roster.getRange(1, 15).setValue(initial ? 'Onyxia readiness' : 'Onyxia status');
  if (initial) {
    h.roster.getRange(1, 14).setValue('Onyxia progress');
    h.roster.getRange(1, 26).setValue('');
  }
}

function harness() {
  let uuid = 0;
  let locked = false;
  const sheets = new Map();
  const book = {
    getSheetByName: name => sheets.get(name) || null,
    insertSheet(name) { const sheet = new Sheet(name); sheets.set(name, sheet); return sheet; },
  };
  const context = vm.createContext({
    SpreadsheetApp: {getActiveSpreadsheet: () => book, flush() {}},
    LockService: {getScriptLock: () => ({
      waitLock() { assert.equal(locked, false); locked = true; },
      releaseLock() { locked = false; },
    })},
    Utilities: {getUuid: () => `uuid-${++uuid}`},
  });
  for (const file of ['Core', 'Store']) vm.runInContext(readFileSync(`dist/${file}.js`, 'utf8'), context);
  context.Store.setup();
  return {store: context.Store, roster: sheets.get('Roster'), gear: sheets.get('Gear'), isLocked: () => locked};
}

test('new names preserve manual cells and writes only the intended imported fields', () => {
  const h = harness();
  h.roster.getRange(2, 1, 1, 5).setValues([['Example Name', 'Main Name', 'Tank', 'Build', 'Notes']]);
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(ticket, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:00:00Z');
  assert.deepEqual(h.roster.getRange(2, 1, 1, 7).getValues()[0],
    ['Example Name', 'Main Name', 'Tank', 'Build', 'Notes', 'Mage', 60]);
});

test('rename clears imported data and stale writes cannot attach to the new name', () => {
  const h = harness();
  h.roster.getRange(2, 1, 1, 5).setValues([['Old Name', '', 'Tank', '', 'keep']]);
  const old = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(old, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:00:00Z');
  const equipment = {section: 'equipment', ok: true, value: {HEAD: 'Hat'}, resistances: [0, 0, 0, 10, 0]};
  h.store.commit(old, equipment, '2026-12-07T00:00:00Z');
  h.roster.getRange(2, 1).setValue('New Name');
  const current = h.store.prepare(2, Date.parse('2026-12-07T00:01:00Z'));
  assert.equal(h.roster.getRange(2, 6).getValues()[0][0], 'Unknown');
  assert.equal(h.store.commit(old, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:02:00Z'), false);
  assert.equal(h.store.commit(old, equipment, '2026-12-07T00:02:00Z'), false);
  assert.deepEqual(h.roster.getRange(2, 9, 1, 5).getValues()[0], Array(5).fill('Unknown'));
  assert.notEqual(current.requestId, old.requestId);
  assert.equal(h.roster.getRange(2, 5).getValues()[0][0], 'keep');
});

test('a changed character ID clears previously imported resistance subtotals', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(ticket, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:00:00Z');
  h.store.commit(ticket, {section: 'equipment', ok: true, value: {HEAD: 'Hat'}, resistances: [0, 0, 0, 10, 0]}, '2026-12-07T00:00:00Z');
  h.store.commit(ticket, {section: 'attunement', ok: true, value: true}, '2026-12-07T00:00:00Z');
  h.store.commit(ticket, {section: 'profile', ok: true, value: {id: 43, className: 'Mage', level: 60}}, '2026-12-07T00:01:00Z');
  assert.deepEqual(h.roster.getRange(2, 9, 1, 5).getValues()[0], Array(5).fill('Unknown'));
  assert.equal(h.roster.getRange(2, 14).getValues()[0][0], 'Unknown');
  assert.equal(h.gear.getLastRow(), 1);
});

test('legacy roster is migrated without overwriting existing columns', () => {
  const h = harness();
  legacyRoster(h, true);
  h.roster.getRange(2, 1, 1, 5).setValues([['Example Name', '', 'Tank', '', 'keep']]);
  h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  assert.deepEqual(h.roster.getRange(1, 14, 1, 2).getValues()[0], ['Onyxia attuned', 'Profile status']);
  assert.equal(h.roster.getRange(1, 25).getValues()[0][0], 'Onyxia updated');
  assert.equal(h.roster.getRange(2, 5).getValues()[0][0], 'keep');
});

test('legacy roster migration refuses to overwrite an occupied timestamp column', () => {
  const h = harness();
  legacyRoster(h, true);
  h.roster.getRange(2, 1).setValue('Example Name');
  h.roster.getRange(2, 26).setValue('keep');
  assert.throws(() => h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z')), /occupied migration column/);
  assert.deepEqual(h.roster.getRange(1, 14, 1, 2).getValues()[0], ['Onyxia progress', 'Onyxia readiness']);
  assert.equal(h.roster.getRange(2, 26).getValues()[0][0], 'keep');
});

test('a queued legacy request migrates the roster before writing its result', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  legacyRoster(h);
  h.store.commit(ticket, {section: 'attunement', ok: true, value: true}, '2026-12-07T00:00:00Z');
  assert.equal(h.roster.getRange(1, 14).getValues()[0][0], 'Onyxia attuned');
  assert.equal(h.roster.getRange(2, 14).getValues()[0][0], true);
});

test('migration converts resistance values and preserves gear and custom columns', () => {
  const h = harness();
  h.roster.getRange(2, 1, 1, 5).setValues([['Example Name', '', 'Tank', '', 'keep']]);
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(ticket, {section: 'equipment', ok: true, value: {HEAD: 'Hat'}, resistances: [0, 5, null, 10, 0]}, '2026-12-07T00:00:00Z');
  legacyRoster(h);
  h.roster.getRange(2, 9, 1, 5).setValues([['~0', '~5', 'Unknown', '~10', '~0']]);
  h.roster.getRange(2, 15, 1, 2).setValues([['Stale: Quest unavailable', 'Fresh']]);
  h.roster.getRange(1, 27).setValue('Custom');
  h.roster.getRange(2, 27).setValue('keep');
  h.store.cleanOrphanGear();
  assert.equal(h.gear.getLastRow(), 2);
  assert.deepEqual(h.roster.getRange(2, 9, 1, 5).getValues()[0], [0, 5, 'Unknown', 10, 0]);
  assert.equal(h.roster.getRange(1, 26).getValues()[0][0], 'Custom');
  assert.equal(h.roster.getRange(2, 26).getValues()[0][0], 'keep');
  assert.equal(h.roster.getRange(2, 15).getValues()[0][0], 'Stale: Onyxia: Quest unavailable');
});

test('profile status reports quest failure without hiding profile errors', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(ticket, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:00:00Z');
  assert.match(h.roster.getRange(2, 15).getValues()[0][0], /^Pending/);
  h.store.commit(ticket, {section: 'attunement', ok: false, message: 'Quest lookup failed'}, '2026-12-07T00:00:00Z');
  assert.match(h.roster.getRange(2, 15).getValues()[0][0], /^Error: Onyxia: Quest lookup failed/);
  h.store.commit(ticket, {section: 'attunement', ok: true, value: true}, '2026-12-07T00:00:00Z');
  assert.equal(h.roster.getRange(2, 15).getValues()[0][0], 'Fresh');
  h.store.commit(ticket, {section: 'profile', ok: false, message: 'Profile lookup failed'}, '2026-12-07T00:01:00Z');
  h.store.commit(ticket, {section: 'attunement', ok: false, message: 'Profile unavailable.'}, '2026-12-07T00:01:00Z');
  assert.match(h.roster.getRange(2, 15).getValues()[0][0], /Profile lookup failed/);
});

test('attunement uses boolean cells, retains stale results, and clears on expiry or rename', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-11-01T00:00:00Z'));
  h.store.commit(ticket, {section: 'attunement', ok: true, value: true}, '2026-11-01T00:00:00Z');
  assert.equal(h.roster.getRange(2, 14).getValues()[0][0], true);
  h.store.commit(ticket, {section: 'attunement', ok: false, message: 'Temporary failure'}, '2026-11-02T00:00:00Z');
  assert.equal(h.roster.getRange(2, 14).getValues()[0][0], true);
  assert.match(h.roster.getRange(2, 15).getValues()[0][0], /^Stale: Onyxia:/);
  h.store.commit(ticket, {section: 'attunement', ok: false, message: 'Temporary failure'}, '2026-12-07T00:00:00Z');
  assert.equal(h.roster.getRange(2, 14).getValues()[0][0], 'Unknown');
  const current = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(current, {section: 'attunement', ok: true, value: false}, '2026-12-07T00:00:00Z');
  assert.equal(h.roster.getRange(2, 14).getValues()[0][0], false);
  h.roster.getRange(2, 1).setValue('New Name');
  h.store.prepare(2, Date.parse('2026-12-07T00:01:00Z'));
  assert.equal(h.roster.getRange(2, 14).getValues()[0][0], 'Unknown');
  assert.equal(h.store.commit(current, {section: 'attunement', ok: true, value: true}, '2026-12-07T00:02:00Z'), false);
});

test('deleted rows are not recreated and expired values are cleared', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const old = h.store.prepare(2, Date.parse('2026-11-01T00:00:00Z'));
  h.store.commit(old, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-11-01T00:00:00Z');
  h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  assert.equal(h.roster.getRange(2, 6).getValues()[0][0], 'Unknown');
  h.roster.deleteRow(2);
  assert.equal(h.store.commit(old, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:00:00Z'), false);
  assert.equal(h.roster.getLastRow(), 1);
});

test('section failures retain fresh data as stale but expire old gear', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-11-01T00:00:00Z'));
  h.store.commit(ticket, {section: 'equipment', ok: true, value: {HEAD: 'Hat'}, resistances: [0, 5, null, 10, 0]}, '2026-11-01T00:00:00Z');
  assert.deepEqual(h.roster.getRange(2, 9, 1, 5).getValues()[0], [0, 5, 'Unknown', 10, 0]);
  h.store.commit(ticket, {section: 'equipment', ok: false, message: 'Temporary failure'}, '2026-11-02T00:00:00Z');
  assert.equal(h.roster.getRange(2, 17).getValues()[0][0], 'Stale: Temporary failure');
  assert.equal(h.roster.getRange(2, 12).getValues()[0][0], 10);
  assert.equal(h.gear.getLastRow(), 2);
  h.store.commit(ticket, {section: 'equipment', ok: false, message: 'Temporary failure'}, '2026-12-07T00:00:00Z');
  assert.equal(h.roster.getRange(2, 17).getValues()[0][0], 'Error: Temporary failure');
  assert.deepEqual(h.roster.getRange(2, 9, 1, 5).getValues()[0], Array(5).fill('Unknown'));
  assert.equal(h.gear.getLastRow(), 1);
});

test('copied metadata is rejected rather than attaching gear to another row', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  const copied = h.roster.getRange(2, 1, 1, 25).getValues();
  h.roster.getRange(3, 1, 1, 25).setValues(copied);
  assert.throws(() => h.store.prepare(3, Date.parse('2026-12-07T00:00:00Z')), /Duplicate row IDs/);
});

test('preparing and enqueueing a ticket share one script lock', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  let called = false;
  assert.equal(h.store.prepareAndApply(2, Date.parse('2026-12-07T00:00:00Z'), ticket => {
    called = true;
    assert.equal(h.isLocked(), true);
    assert.equal(h.roster.getRange(2, 22).getValues()[0][0], ticket.requestId);
  }), true);
  assert.equal(called, true);
});
