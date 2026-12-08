const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

class Sheet {
  constructor(name) {
    this.name = name;
    this.rows = [];
    this.maxColumns = 26;
    this.failMoveAfter = 0;
    this.moveCount = 0;
    this.columnWidths = new Map();
    this.wrappedColumns = new Set();
    this.backgrounds = new Map();
  }
  getName() { return this.name; }
  getLastRow() {
    let last = this.rows.length;
    while (last && !this.rows[last - 1].some(v => v !== '')) last--;
    return last;
  }
  getLastColumn() {
    let last = this.maxColumns;
    while (last && this.rows.every(row => row[last - 1] === undefined || row[last - 1] === '')) last--;
    return last;
  }
  getMaxRows() { return Math.max(100, this.rows.length); }
  getRange(row, col, height = 1, width = 1) {
    const sheet = this;
    return {
      col,
      getValues() {
        return Array.from({length: height}, (_, y) =>
          Array.from({length: width}, (_, x) => sheet.rows[row + y - 1]?.[col + x - 1] ?? ''));
      },
      getValue() { return this.getValues()[0][0]; },
      setValues(values) {
        sheet.maxColumns = Math.max(sheet.maxColumns, col + width - 1);
        values.forEach((valuesRow, y) => {
          while (sheet.rows.length < row + y) sheet.rows.push([]);
          valuesRow.forEach((value, x) => { sheet.rows[row + y - 1][col + x - 1] = value; });
        });
        return this;
      },
      setValue(value) { return this.setValues([[value]]); },
      setBackground(color) {
        sheet.backgrounds.set(`${row}:${col}`, color);
        return this;
      },
      setBackgrounds(colors) {
        colors.forEach((colorsRow, y) => colorsRow.forEach((color, x) => {
          sheet.backgrounds.set(`${row + y}:${col + x}`, color);
        }));
        return this;
      },
      setWrap(wrap) {
        if (row === 1 && height === 1 && width === 1 && wrap) sheet.wrappedColumns.add(col);
        return this;
      },
    };
  }
  setColumnWidth(column, width) { this.columnWidths.set(column, width); }
  setFrozenRows() {}
  hideColumns() {}
  getMaxColumns() { return this.maxColumns; }
  deleteColumn(col) { this.rows.forEach(row => row.splice(col - 1, 1)); this.maxColumns--; }
  insertColumnsAfter(col, count) {
    this.rows.forEach(row => row.splice(col, 0, ...Array(count).fill('')));
    this.maxColumns += count;
  }
  insertColumnBefore(col) { this.insertColumnsAfter(col - 1, 1); }
  moveColumns(range, destination) {
    this.moveCount++;
    const source = range.col;
    const values = this.rows.map(row => row.splice(source - 1, 1)[0] ?? '');
    const index = destination - 1;
    this.rows.forEach((row, i) => row.splice(index, 0, values[i]));
    if (this.failMoveAfter && this.moveCount === this.failMoveAfter) {
      this.failMoveAfter = 0;
      throw new Error('Simulated interrupted column move.');
    }
  }
  deleteRow(row) { this.rows.splice(row - 1, 1); }
}

function legacyRoster(h, initial = false) {
  const headers = [
    'Character', 'Main character', 'Role', 'Spec / build', 'Notes', 'Class', 'Level', 'Primary professions',
    'Fire resistance', 'Frost resistance', 'Nature resistance', 'Shadow resistance', 'Arcane resistance',
    initial ? 'Onyxia progress' : 'Onyxia attuned', initial ? 'Onyxia readiness' : 'Onyxia status',
    'Profile status', 'Profile updated', 'Gear status', 'Gear updated', 'Professions status',
    'Professions updated', 'Row ID', 'Request ID', 'Imported name', 'Character ID', 'Onyxia updated',
  ];
  const currentHeaders = h.roster.rows[0];
  const rows = h.roster.rows.map((row, i) => headers.map(header => {
    if (header === 'Onyxia status' || header === 'Onyxia readiness') return i ? 'Fresh' : header;
    const currentHeader = header === 'Onyxia progress' || header === 'Onyxia attuned'
      ? 'Onyxia Attuned' : header === 'Level' ? 'lvl' : header === 'Spec / build' ? 'Spec/build' : header;
    return row[currentHeaders.indexOf(currentHeader)] ?? '';
  }));
  h.roster.rows = rows;
  h.roster.maxColumns = 26;
}

function col(roster, header) {
  const index = roster.rows[0].indexOf(header);
  assert.notEqual(index, -1, `Missing header ${header}`);
  return index + 1;
}

function value(roster, row, header) {
  return roster.getRange(row, col(roster, header)).getValues()[0][0];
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
  h.roster.getRange(2, 1, 1, 8).setValues([['Example Name', '', '', '', 'Tank', 'Build', 'Notes', 'Main Name']]);
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(ticket, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:00:00Z');
  assert.equal(h.roster.backgrounds.get(`${2}:${col(h.roster, 'Class')}`), '#69CCF0');
  assert.deepEqual(h.roster.getRange(2, 1, 1, 8).getValues()[0],
    ['Example Name', 60, 'Mage', 'Unknown', 'Tank', 'Build', 'Notes', 'Main Name']);
  assert.deepEqual(h.roster.rows[0], [
    'Character', 'lvl', 'Class', 'Onyxia Attuned', 'Role', 'Spec/build', 'Notes',
    'Main character', 'Primary professions', 'Fire resistance', 'Frost resistance',
    'Nature resistance', 'Shadow resistance', 'Arcane resistance',
    'Profile status', 'Profile updated', 'Gear status', 'Gear updated',
    'Professions status', 'Professions updated', 'Onyxia updated',
    'Row ID', 'Request ID', 'Imported name', 'Character ID',
  ]);
});

test('setup keeps level and resistance columns compact and wraps resistance headers', () => {
  const h = harness();
  assert.equal(h.roster.columnWidths.get(col(h.roster, 'lvl')), 40);
  for (const header of [
    'Fire resistance', 'Frost resistance', 'Nature resistance', 'Shadow resistance', 'Arcane resistance',
  ]) {
    const column = col(h.roster, header);
    assert.equal(h.roster.columnWidths.get(column), 64);
    assert.equal(h.roster.wrappedColumns.has(column), true);
  }
});

test('setup colors existing class cells with the in-game class colors', () => {
  const h = harness();
  const classColumn = col(h.roster, 'Class');
  h.roster.getRange(2, classColumn).setValue('Warlock');
  h.roster.getRange(3, classColumn).setValue('Warrior');
  h.roster.getRange(4, classColumn).setValue('Unknown');
  h.roster.getRange(5, classColumn).setValue('toString');
  h.store.setup();
  assert.equal(h.roster.backgrounds.get(`2:${classColumn}`), '#9482C9');
  assert.equal(h.roster.backgrounds.get(`3:${classColumn}`), '#C79C6E');
  assert.equal(h.roster.backgrounds.get(`4:${classColumn}`), null);
  assert.equal(h.roster.backgrounds.get(`5:${classColumn}`), null);
});

test('gear cells show item rarity colors and clear colors when rarity is unknown', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  const update = {
    section: 'equipment', ok: true, value: {HEAD: 'Legendary Helm', CHEST: 'Epic Robe'},
    rarities: {HEAD: 'LEGENDARY', CHEST: 'EPIC'}, resistances: [0, 0, 0, 0, 0],
  };
  h.store.commit(ticket, update, '2026-12-07T00:00:00Z');
  assert.equal(h.gear.backgrounds.get('2:3'), '#FF8000');
  assert.equal(h.gear.backgrounds.get('2:7'), '#A335EE');
  h.store.commit(ticket, {...update, rarities: {HEAD: null, CHEST: 'NOT_A_RARITY'}}, '2026-12-07T00:01:00Z');
  assert.equal(h.gear.backgrounds.get('2:3'), null);
  assert.equal(h.gear.backgrounds.get('2:7'), null);
});

test('rename clears imported data and stale writes cannot attach to the new name', () => {
  const h = harness();
  h.roster.getRange(2, 1, 1, 8).setValues([['Old Name', '', '', '', 'Tank', '', 'keep', '']]);
  const old = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(old, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:00:00Z');
  const equipment = {section: 'equipment', ok: true, value: {HEAD: 'Hat'}, resistances: [0, 0, 0, 10, 0]};
  h.store.commit(old, equipment, '2026-12-07T00:00:00Z');
  h.roster.getRange(2, 1).setValue('New Name');
  const current = h.store.prepare(2, Date.parse('2026-12-07T00:01:00Z'));
  assert.equal(value(h.roster, 2, 'Class'), 'Unknown');
  assert.equal(h.roster.backgrounds.get(`${2}:${col(h.roster, 'Class')}`), null);
  assert.equal(h.store.commit(old, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:02:00Z'), false);
  assert.equal(h.store.commit(old, equipment, '2026-12-07T00:02:00Z'), false);
  assert.deepEqual(h.roster.getRange(2, 10, 1, 5).getValues()[0], Array(5).fill('Unknown'));
  assert.notEqual(current.requestId, old.requestId);
  assert.equal(value(h.roster, 2, 'Notes'), 'keep');
});

test('a changed character ID clears previously imported resistance subtotals', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(ticket, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:00:00Z');
  h.store.commit(ticket, {section: 'equipment', ok: true, value: {HEAD: 'Hat'}, resistances: [0, 0, 0, 10, 0]}, '2026-12-07T00:00:00Z');
  h.store.commit(ticket, {section: 'attunement', ok: true, value: true}, '2026-12-07T00:00:00Z');
  h.store.commit(ticket, {section: 'profile', ok: true, value: {id: 43, className: 'Mage', level: 60}}, '2026-12-07T00:01:00Z');
  assert.deepEqual(h.roster.getRange(2, 10, 1, 5).getValues()[0], Array(5).fill('Unknown'));
  assert.equal(value(h.roster, 2, 'Onyxia Attuned'), 'Unknown');
  assert.equal(h.gear.getLastRow(), 1);
});

test('profile expiry clears level and class without overwriting Onyxia Attuned', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-11-01T00:00:00Z'));
  h.store.commit(ticket, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-11-01T00:00:00Z');
  h.store.commit(ticket, {section: 'attunement', ok: true, value: true}, '2026-11-20T00:00:00Z');
  h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  assert.equal(value(h.roster, 2, 'lvl'), 'Unknown');
  assert.equal(value(h.roster, 2, 'Class'), 'Unknown');
  assert.equal(value(h.roster, 2, 'Onyxia Attuned'), true);
});

test('legacy roster is migrated without overwriting existing columns', () => {
  const h = harness();
  legacyRoster(h, true);
  h.roster.getRange(2, 1).setValue('Example Name');
  h.roster.getRange(2, 5).setValue('keep');
  h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  assert.equal(value(h.roster, 1, 'Onyxia Attuned'), 'Onyxia Attuned');
  assert.equal(value(h.roster, 1, 'Profile status'), 'Profile status');
  assert.equal(value(h.roster, 1, 'Onyxia updated'), 'Onyxia updated');
  assert.equal(value(h.roster, 2, 'Notes'), 'keep');
});

test('empty legacy roster migrates without a zero-height range', () => {
  const h = harness();
  legacyRoster(h);
  h.store.setup();
  assert.deepEqual(h.roster.rows[0].slice(0, 6), [
    'Character', 'lvl', 'Class', 'Onyxia Attuned', 'Role', 'Spec/build',
  ]);
});

test('legacy roster migration preserves an adjacent custom column', () => {
  const h = harness();
  legacyRoster(h, true);
  h.roster.getRange(2, 1).setValue('Example Name');
  h.roster.getRange(2, 27).setValue('keep');
  h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  assert.equal(value(h.roster, 1, 'Onyxia Attuned'), 'Onyxia Attuned');
  assert.equal(h.roster.getRange(2, 26).getValues()[0][0], 'keep');
});

test('a queued legacy request migrates the roster before writing its result', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  legacyRoster(h);
  h.store.commit(ticket, {section: 'attunement', ok: true, value: true}, '2026-12-07T00:00:00Z');
  assert.equal(value(h.roster, 1, 'Onyxia Attuned'), 'Onyxia Attuned');
  assert.equal(value(h.roster, 2, 'Onyxia Attuned'), true);
});

test('migration converts resistance values and preserves gear and custom columns', () => {
  const h = harness();
  h.roster.getRange(2, 1, 1, 8).setValues([['Example Name', '', '', '', 'Tank', '', 'keep', '']]);
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(ticket, {section: 'equipment', ok: true, value: {HEAD: 'Hat'}, resistances: [0, 5, null, 10, 0]}, '2026-12-07T00:00:00Z');
  legacyRoster(h);
  h.roster.getRange(2, 9, 1, 5).setValues([['~0', '~5', 'Unknown', '~10', '~0']]);
  h.roster.getRange(2, col(h.roster, 'Onyxia status')).setValue('Stale: Quest unavailable');
  h.roster.getRange(2, col(h.roster, 'Profile status')).setValue('Fresh');
  h.roster.getRange(1, 27).setValue('Custom');
  h.roster.getRange(2, 27).setValue('keep');
  h.store.cleanOrphanGear();
  assert.equal(h.gear.getLastRow(), 2);
  assert.deepEqual(h.roster.getRange(2, 10, 1, 5).getValues()[0], [0, 5, 'Unknown', 10, 0]);
  assert.equal(h.roster.getRange(1, 26).getValues()[0][0], 'Custom');
  assert.equal(h.roster.getRange(2, 26).getValues()[0][0], 'keep');
  assert.equal(value(h.roster, 2, 'Profile status'), 'Stale: Onyxia: Quest unavailable');
});

test('interrupted migration retains old Onyxia status and can be retried', () => {
  const h = harness();
  legacyRoster(h);
  h.roster.getRange(2, 1).setValue('Example Name');
  h.roster.getRange(2, col(h.roster, 'Onyxia status')).setValue('Stale: Quest unavailable');
  h.roster.getRange(2, col(h.roster, 'Profile status')).setValue('Fresh');
  h.roster.failMoveAfter = 2;
  assert.throws(() => h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z')), /interrupted/);
  h.store.setup();
  assert.equal(value(h.roster, 2, 'Profile status'), 'Stale: Onyxia: Quest unavailable');
  assert.equal(value(h.roster, 1, 'Onyxia Attuned'), 'Onyxia Attuned');
});

test('profile status reports quest failure without hiding profile errors', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(ticket, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:00:00Z');
  assert.match(value(h.roster, 2, 'Profile status'), /^Pending/);
  h.store.commit(ticket, {section: 'attunement', ok: false, message: 'Quest lookup failed'}, '2026-12-07T00:00:00Z');
  assert.match(value(h.roster, 2, 'Profile status'), /^Error: Onyxia: Quest lookup failed/);
  h.store.commit(ticket, {section: 'attunement', ok: true, value: true}, '2026-12-07T00:00:00Z');
  assert.equal(value(h.roster, 2, 'Profile status'), 'Fresh');
  h.store.commit(ticket, {section: 'profile', ok: false, message: 'Profile lookup failed'}, '2026-12-07T00:01:00Z');
  h.store.commit(ticket, {section: 'attunement', ok: false, message: 'Profile unavailable.'}, '2026-12-07T00:01:00Z');
  assert.match(value(h.roster, 2, 'Profile status'), /Profile lookup failed/);
});

test('attunement uses boolean cells, retains stale results, and clears on expiry or rename', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-11-01T00:00:00Z'));
  h.store.commit(ticket, {section: 'attunement', ok: true, value: true}, '2026-11-01T00:00:00Z');
  assert.equal(value(h.roster, 2, 'Onyxia Attuned'), true);
  h.store.commit(ticket, {section: 'attunement', ok: false, message: 'Temporary failure'}, '2026-11-02T00:00:00Z');
  assert.equal(value(h.roster, 2, 'Onyxia Attuned'), true);
  assert.match(value(h.roster, 2, 'Profile status'), /^Stale: Onyxia:/);
  h.store.commit(ticket, {section: 'attunement', ok: false, message: 'Temporary failure'}, '2026-12-07T00:00:00Z');
  assert.equal(value(h.roster, 2, 'Onyxia Attuned'), 'Unknown');
  const current = h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  h.store.commit(current, {section: 'attunement', ok: true, value: false}, '2026-12-07T00:00:00Z');
  assert.equal(value(h.roster, 2, 'Onyxia Attuned'), false);
  h.roster.getRange(2, 1).setValue('New Name');
  h.store.prepare(2, Date.parse('2026-12-07T00:01:00Z'));
  assert.equal(value(h.roster, 2, 'Onyxia Attuned'), 'Unknown');
  assert.equal(h.store.commit(current, {section: 'attunement', ok: true, value: true}, '2026-12-07T00:02:00Z'), false);
});

test('deleted rows are not recreated and expired values are cleared', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const old = h.store.prepare(2, Date.parse('2026-11-01T00:00:00Z'));
  h.store.commit(old, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-11-01T00:00:00Z');
  h.store.prepare(2, Date.parse('2026-12-07T00:00:00Z'));
  assert.equal(value(h.roster, 2, 'Class'), 'Unknown');
  h.roster.deleteRow(2);
  assert.equal(h.store.commit(old, {section: 'profile', ok: true, value: {id: 42, className: 'Mage', level: 60}}, '2026-12-07T00:00:00Z'), false);
  assert.equal(h.roster.getLastRow(), 1);
});

test('section failures retain fresh data as stale but expire old gear', () => {
  const h = harness();
  h.roster.getRange(2, 1).setValue('Example Name');
  const ticket = h.store.prepare(2, Date.parse('2026-11-01T00:00:00Z'));
  h.store.commit(ticket, {section: 'equipment', ok: true, value: {HEAD: 'Hat'}, resistances: [0, 5, null, 10, 0]}, '2026-11-01T00:00:00Z');
  assert.deepEqual(h.roster.getRange(2, 10, 1, 5).getValues()[0], [0, 5, 'Unknown', 10, 0]);
  h.store.commit(ticket, {section: 'equipment', ok: false, message: 'Temporary failure'}, '2026-11-02T00:00:00Z');
  assert.equal(value(h.roster, 2, 'Gear status'), 'Stale: Temporary failure');
  assert.equal(h.roster.getRange(2, 13).getValues()[0][0], 10);
  assert.equal(h.gear.getLastRow(), 2);
  h.store.commit(ticket, {section: 'equipment', ok: false, message: 'Temporary failure'}, '2026-12-07T00:00:00Z');
  assert.equal(value(h.roster, 2, 'Gear status'), 'Error: Temporary failure');
  assert.deepEqual(h.roster.getRange(2, 10, 1, 5).getValues()[0], Array(5).fill('Unknown'));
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
    assert.equal(value(h.roster, 2, 'Request ID'), ticket.requestId);
  }), true);
  assert.equal(called, true);
});
