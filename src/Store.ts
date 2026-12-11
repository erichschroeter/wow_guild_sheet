namespace Store {
  export interface Ticket {rowId: string; name: string; requestId: string}
  const ROSTER_FIELDS = [
    {key: 'name', header: 'Character'},
    {key: 'level', header: 'lvl'},
    {key: 'className', header: 'Class'},
    {key: 'attuned', header: 'Onyxia Attuned'},
    {key: 'role', header: 'Role'},
    {key: 'spec', header: 'Spec/build'},
    {key: 'notes', header: 'Notes'},
    {key: 'main', header: 'Main character'},
    {key: 'professions', header: 'Primary professions'},
    {key: 'fireResistance', header: 'Fire resistance'},
    {key: 'frostResistance', header: 'Frost resistance'},
    {key: 'natureResistance', header: 'Nature resistance'},
    {key: 'shadowResistance', header: 'Shadow resistance'},
    {key: 'arcaneResistance', header: 'Arcane resistance'},
    {key: 'profileStatus', header: 'Profile status'},
    {key: 'profileAt', header: 'Profile updated'},
    {key: 'gearStatus', header: 'Gear status'},
    {key: 'gearAt', header: 'Gear updated'},
    {key: 'professionsStatus', header: 'Professions status'},
    {key: 'professionsAt', header: 'Professions updated'},
    {key: 'attunementAt', header: 'Onyxia updated'},
    {key: 'rowId', header: 'Row ID'},
    {key: 'requestId', header: 'Request ID'},
    {key: 'importedName', header: 'Imported name'},
    {key: 'characterId', header: 'Character ID'},
  ] as const;
  type RosterField = typeof ROSTER_FIELDS[number]['key'];
  const ROSTER_HEADERS = ROSTER_FIELDS.map(field => field.header);
  const ROSTER_HEADER_SET = new Set<string>(ROSTER_HEADERS);
  const COL = ROSTER_FIELDS.reduce((columns, field, index) => {
    columns[field.key] = index;
    return columns;
  }, {} as Record<RosterField, number>);
  const RESISTANCE_FIELDS = [
    'fireResistance', 'frostResistance', 'natureResistance', 'shadowResistance', 'arcaneResistance',
  ] as const;
  const COMPACT_COLUMN_WIDTHS = {level: 40, resistance: 64};
  const CLASS_COLORS: Record<string, string> = {
    Warrior: '#C79C6E',
    Paladin: '#F58CBA',
    Hunter: '#ABD473',
    Rogue: '#FFF569',
    Priest: '#FFFFFF',
    Shaman: '#0070DE',
    Mage: '#69CCF0',
    Warlock: '#9482C9',
    Druid: '#FF7D0A',
  };
  function classColor(className: unknown): string | null {
    const name = String(className);
    return Object.prototype.hasOwnProperty.call(CLASS_COLORS, name) ? CLASS_COLORS[name] : null;
  }
  const INTERNAL_FIELDS = ['rowId', 'requestId', 'importedName', 'characterId'] as const;
  const SECTION_COLUMNS = {
    profile: {status: 'profileStatus', updatedAt: 'profileAt'},
    equipment: {status: 'gearStatus', updatedAt: 'gearAt'},
    professions: {status: 'professionsStatus', updatedAt: 'professionsAt'},
    attunement: {status: 'profileStatus', updatedAt: 'attunementAt'},
  } as const satisfies Record<Refresh.Section, {status: RosterField; updatedAt: RosterField}>;
  const GEAR_SCORE = 'iLvl est.';
  const GEAR_STATE = 'Item state';
  const GEAR_HEADERS = ['Character', GEAR_SCORE, ...Core.SLOTS.flatMap(slot => [slot, 'lvl']), 'Updated', 'Row ID', GEAR_STATE];
  const GEAR_ROW_ID = GEAR_HEADERS.indexOf('Row ID');
  const GEAR_STATE_COLUMN = GEAR_HEADERS.indexOf(GEAR_STATE);
  const GEAR_ITEM_START_COLUMN = GEAR_HEADERS.indexOf(Core.SLOTS[0]) + 1;
  const RARITY_COLORS: Record<string, string> = {
    POOR: '#9D9D9D',
    COMMON: '#FFFFFF',
    UNCOMMON: '#1EFF00',
    RARE: '#0070DD',
    EPIC: '#A335EE',
    LEGENDARY: '#FF8000',
    ARTIFACT: '#E6CC80',
    HEIRLOOM: '#00CCFF',
  };
  const CLASSIC_FALLBACK_COLOR = '#FFF2CC';
  const STATUS_HEADERS = ['Refresh status', 'Details'];

  interface RosterMigration {
    aliases: {column: number; header: string}[];
    obsoleteColumns: number[];
    addAttunementTimestamp: boolean;
    profileStatusColumn: number;
  }

  function planRosterMigration(headers: string[]): RosterMigration | null {
    const aliases: Record<string, string> = {
      'Level': 'lvl', 'Onyxia progress': 'Onyxia Attuned',
      'Onyxia attuned': 'Onyxia Attuned', 'Spec / build': 'Spec/build',
    };
    const obsolete = new Set(['Onyxia status', 'Onyxia readiness']);
    if (ROSTER_HEADERS.every((header, i) => headers[i] === header) &&
        !headers.some(header => obsolete.has(header))) return null;
    const positions = new Map<string, number>();
    let finalKnownColumn = 0;
    for (let i = 0; i < headers.length; i++) {
      if (obsolete.has(headers[i])) continue;
      const header = aliases[headers[i]] || headers[i];
      if (header && ROSTER_HEADER_SET.has(header)) {
        if (positions.has(header)) throw new Error(`Duplicate Roster header "${header}"; no changes made.`);
        positions.set(header, i + 1);
        finalKnownColumn = i + 1;
      }
    }
    const missing = ROSTER_HEADERS.filter(header => header !== 'Onyxia updated' && !positions.has(header));
    const unknown = headers.slice(0, finalKnownColumn).some((header, i) =>
      header && !obsolete.has(header) && !ROSTER_HEADER_SET.has(aliases[header] || header));
    if (missing.length || unknown) {
      throw new Error(`Roster already exists with different headers (${missing.join(', ') || 'unrecognized column'}); no changes made.`);
    }
    return {
      aliases: headers.flatMap((header, i) => aliases[header] ? [{column: i + 1, header: aliases[header]}] : []),
      obsoleteColumns: headers.flatMap((header, i) => obsolete.has(header) ? [i + 1] : []),
      addAttunementTimestamp: !positions.has('Onyxia updated'),
      profileStatusColumn: positions.get('Profile status') || 0,
    };
  }

  function migrateRosterSchema(
    target: GoogleAppsScript.Spreadsheet.Sheet,
    migration: RosterMigration,
  ): void {
    const rowCount = target.getLastRow() - 1;
    const onyxiaStatuses = rowCount > 0
      ? migration.obsoleteColumns.map(column =>
        target.getRange(2, column, rowCount, 1).getValues().map(row => String(row[0] || '')))
      : [];
    for (let i = 0; i < rowCount; i++) {
      const onyxiaStatus = onyxiaStatuses.map(statuses => statuses[i] || '')
        .find(status => /^(Stale|Error): /.test(status)) ||
        onyxiaStatuses.map(statuses => statuses[i] || '').find(Boolean) || '';
      const profileStatus = String(target.getRange(i + 2, migration.profileStatusColumn).getValue() || '');
      if (onyxiaStatus && onyxiaStatus !== 'Fresh' && !/^(Stale|Error): /.test(profileStatus)) {
        const status = /^(Stale|Error): /.test(onyxiaStatus)
          ? onyxiaStatus.replace(/^(Stale|Error): /, '$1: Onyxia: ') : 'Pending: Onyxia';
        target.getRange(i + 2, migration.profileStatusColumn).setValue(status);
      }
    }
    migration.aliases.forEach(alias => target.getRange(1, alias.column).setValue(alias.header));
    migration.obsoleteColumns.slice().reverse().forEach(column => target.deleteColumn(column));
    if (migration.addAttunementTimestamp) {
      target.insertColumnBefore(COL.attunementAt + 1);
      target.getRange(1, COL.attunementAt + 1).setValue('Onyxia updated');
    }

    const count = target.getLastRow() - 1;
    for (let i = 0; i < ROSTER_HEADERS.length; i++) {
      const current = target.getRange(1, 1, 1, target.getLastColumn()).getValues()[0] as string[];
      const source = current.indexOf(ROSTER_HEADERS[i]) + 1;
      if (!source) throw new Error(`Missing Roster header "${ROSTER_HEADERS[i]}" during migration.`);
      if (source !== i + 1) target.moveColumns(target.getRange(1, source, target.getMaxRows(), 1), i + 1);
    }
    for (let i = 0; i < count; i++) {
      for (const field of RESISTANCE_FIELDS) {
        const cell = target.getRange(i + 2, COL[field] + 1);
        const value = cell.getValue();
        if (typeof value === 'string' && /^~-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value)) {
          const number = Number(value.slice(1));
          if (Number.isFinite(number)) cell.setValue(number);
        }
      }
    }
    target.getRange(1, 1, 1, ROSTER_HEADERS.length).setValues([ROSTER_HEADERS]);
    if (target.getMaxColumns() < ROSTER_HEADERS.length) {
      target.insertColumnsAfter(target.getMaxColumns(), ROSTER_HEADERS.length - target.getMaxColumns());
    }
  }

  function ensureRosterSchema(target: GoogleAppsScript.Spreadsheet.Sheet): void {
    const lastColumn = target.getLastColumn();
    const headers = target.getRange(1, 1, 1, lastColumn).getValues()[0] as string[];
    const migration = planRosterMigration(headers);
    if (migration) migrateRosterSchema(target, migration);
  }

  function ensureGearSchema(target: GoogleAppsScript.Spreadsheet.Sheet): void {
    const headers = target.getRange(1, 1, 1, target.getLastColumn()).getValues()[0] as string[];
    if (GEAR_HEADERS.every((header, i) => headers[i] === header)) {
      initializeGearStates(target);
      ensureGearFormulas(target);
      return;
    }
    const legacy = headers[0] === 'Row ID';
    const updated = headers.indexOf('Updated');
    const normalized = legacy && updated > 0
      ? [...headers.slice(1, updated + 1), 'Row ID', ...headers.slice(updated + 1)] : headers;
    const hasScore = normalized[1] === GEAR_SCORE;
    let position = 0;
    const invalid = (): never => { throw new Error('Gear already exists with different headers; no changes made.'); };
    if (normalized[position++] !== 'Character') invalid();
    if (normalized[position] === GEAR_SCORE) {
      position++;
    } else if (normalized[position] === '') {
      const column = position + 1 + (legacy ? 1 : 0);
      const count = target.getLastRow() - 1;
      if (count > 0 && target.getRange(2, column, count, 1).getValues().some(row => row[0] !== '')) invalid();
      position++;
    }
    for (const slot of Core.SLOTS) {
      if (normalized[position++] !== slot) invalid();
      if (normalized[position] === 'lvl') {
        position++;
      } else if (normalized[position] === '') {
        const column = position + 1 + (legacy ? 1 : 0);
        const count = target.getLastRow() - 1;
        if (count > 0 && target.getRange(2, column, count, 1).getValues().some(row => row[0] !== '')) invalid();
        position++;
      }
    }
    if (normalized[position++] !== 'Updated' || normalized[position++] !== 'Row ID') invalid();
    if (!hasScore && normalized[position] === GEAR_STATE) invalid();
    if (normalized[position] === '' && position < normalized.length) {
      const column = position + 1;
      const count = target.getLastRow() - 1;
      if (count > 0 && target.getRange(2, column, count, 1).getValues().some(row => row[0] !== '')) invalid();
    }
    if (legacy) target.moveColumns(target.getRange(1, 2, target.getMaxRows(), updated), 1);
    const currentScore = target.getRange(1, 2).getValue();
    if (currentScore !== GEAR_SCORE) {
      if (currentScore !== '') target.insertColumnBefore(2);
      target.getRange(1, 2).setValue(GEAR_SCORE);
    }
    for (const slot of Core.SLOTS) {
      const current = target.getRange(1, 1, 1, target.getLastColumn()).getValues()[0] as string[];
      const column = current.indexOf(slot) + 2;
      if (current[column - 1] === 'lvl') continue;
      if (current[column - 1] !== '') target.insertColumnBefore(column);
      target.getRange(1, column).setValue('lvl');
    }
    const current = target.getRange(1, 1, 1, target.getLastColumn()).getValues()[0] as string[];
    const stateColumn = current.indexOf('Row ID') + 2;
    if (current[stateColumn - 1] !== GEAR_STATE) {
      if (stateColumn > target.getMaxColumns()) {
        target.insertColumnsAfter(target.getMaxColumns(), stateColumn - target.getMaxColumns());
      } else if (current[stateColumn - 1]) {
        target.insertColumnBefore(stateColumn);
      }
      target.getRange(1, stateColumn).setValue(GEAR_STATE);
    }
    setGearColumnWidths(target);
    target.hideColumns(GEAR_STATE_COLUMN + 1);
    initializeGearStates(target);
    ensureGearFormulas(target);
  }

  function setGearColumnWidths(target: GoogleAppsScript.Spreadsheet.Sheet): void {
    target.setColumnWidth(2, 70);
    Core.SLOTS.forEach((_, index) =>
      target.setColumnWidth(GEAR_ITEM_START_COLUMN + index * 2 + 1, COMPACT_COLUMN_WIDTHS.level));
  }

  function columnName(column: number): string {
    let result = '';
    for (let value = column; value > 0; value = Math.floor((value - 1) / 26)) {
      result = String.fromCharCode(65 + (value - 1) % 26) + result;
    }
    return result;
  }

  function gearScoreFormula(row: number): string {
    const state = `${columnName(GEAR_STATE_COLUMN + 1)}${row}`;
    const terms = Core.SLOTS.flatMap((slot, index) => {
      if (slot === 'SHIRT' || slot === 'TABARD') return [];
      const level = `${columnName(GEAR_ITEM_START_COLUMN + index * 2 + 1)}${row}`;
      const occupied = `IFERROR(SEARCH("|${slot}|",${state})>0,FALSE)`;
      return [{count: `IF(${occupied},1,0)`, level: `IF(${occupied},IF(ISNUMBER(${level}),${level},0),0)`}];
    });
    return `=IFERROR(ROUND((${terms.map(term => term.level).join('+')})/(${terms.map(term => term.count).join('+')}),1),"")`;
  }

  function ensureGearFormulas(target: GoogleAppsScript.Spreadsheet.Sheet): void {
    const count = target.getLastRow() - 1;
    if (count <= 0) return;
    const formulas = target.getRange(2, 2, count, 1).getFormulas();
    const states = target.getRange(2, GEAR_STATE_COLUMN + 1, count, 1).getValues();
    formulas.forEach((row, index) => {
      if (!states[index][0]) return;
      const expected = gearScoreFormula(index + 2);
      if (row[0] !== expected) target.getRange(index + 2, 2).setFormula(expected);
    });
  }

  function initializeGearStates(target: GoogleAppsScript.Spreadsheet.Sheet): void {
    const count = target.getLastRow() - 1;
    if (count <= 0) return;
    const entries = target.getRange(2, 1, count, GEAR_HEADERS.length).getValues();
    entries.forEach((entry, index) => {
      if (entry[GEAR_STATE_COLUMN] !== '' || (!entry[0] && !entry[GEAR_ROW_ID])) return;
      const state: Record<string, ItemState> = {};
      for (const slot of Core.SLOTS) {
        const column = GEAR_HEADERS.indexOf(slot);
        const name = entry[column];
        const level = entry[column + 1];
        if (typeof name !== 'string' || !name || name === Core.UNKNOWN) continue;
        if (level !== '' && (typeof level !== 'number' || !Number.isSafeInteger(level) || level < 0)) {
          throw new Error(`Manual item level for ${slot} must be a non-negative integer.`);
        }
        state[slot] = {identity: null, name, value: level === '' ? null : level as number, manual: false};
      }
      target.getRange(index + 2, GEAR_STATE_COLUMN + 1).setValue(encodeItemState(state));
    });
  }

  export function locked<T>(work: () => T): T {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const result = work();
      SpreadsheetApp.flush();
      return result;
    } finally {
      lock.releaseLock();
    }
  }

  function spreadsheet(): GoogleAppsScript.Spreadsheet.Spreadsheet {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    if (!book) throw new Error('No bound spreadsheet is available.');
    return book;
  }

  function sheet(name: string): GoogleAppsScript.Spreadsheet.Sheet {
    const result = spreadsheet().getSheetByName(name);
    if (!result) throw new Error(`Missing ${name} sheet; run setup first.`);
    if (name === 'Gear') ensureGearSchema(result);
    return result;
  }

  function makeSheet(name: string, headers: string[]): GoogleAppsScript.Spreadsheet.Sheet {
    const book = spreadsheet();
    let result = book.getSheetByName(name);
    if (!result) result = book.insertSheet(name);
    if (result.getLastRow() === 0) {
      if (result.getMaxColumns() < headers.length) {
        result.insertColumnsAfter(result.getMaxColumns(), headers.length - result.getMaxColumns());
      }
      result.getRange(1, 1, 1, headers.length).setValues([headers]);
      result.setFrozenRows(1);
    } else if (name === 'Roster') {
      ensureRosterSchema(result);
    } else if (name === 'Gear') {
      ensureGearSchema(result);
    } else {
      const existing = result.getRange(1, 1, 1, headers.length).getValues()[0];
      if (headers.some((header, i) => existing[i] !== header)) {
        throw new Error(`${name} already exists with different headers; no changes made.`);
      }
    }
    return result;
  }

  export function setup(): void {
    locked(() => {
      const roster = makeSheet('Roster', ROSTER_HEADERS);
      const gear = makeSheet('Gear', GEAR_HEADERS);
      setGearColumnWidths(gear);
      gear.hideColumns(GEAR_STATE_COLUMN + 1);
      makeSheet('Refresh status', STATUS_HEADERS);
      roster.setColumnWidth(COL.level + 1, COMPACT_COLUMN_WIDTHS.level);
      RESISTANCE_FIELDS.forEach(field => {
        const column = COL[field] + 1;
        roster.setColumnWidth(column, COMPACT_COLUMN_WIDTHS.resistance);
        roster.getRange(1, column).setWrap(true);
      });
      const classRowCount = roster.getLastRow() - 1;
      if (classRowCount > 0) {
        const classCells = roster.getRange(2, COL.className + 1, classRowCount, 1);
        classCells.setBackgrounds(classCells.getValues().map(([name]) => [classColor(name)]));
      }
      roster.hideColumns(COL[INTERNAL_FIELDS[0]] + 1, INTERNAL_FIELDS.length);
    });
  }

  export function status(state: string, detail: string): void {
    locked(() => sheet('Refresh status').getRange(2, 1, 1, 2)
      .setValues([[Core.sheetText(state), Core.sheetText(detail)]]));
  }

  function rows(target: GoogleAppsScript.Spreadsheet.Sheet, width: number): unknown[][] {
    const count = target.getLastRow() - 1;
    return count > 0 ? target.getRange(2, 1, count, width).getValues() as unknown[][] : [];
  }

  function readRow(target: GoogleAppsScript.Spreadsheet.Sheet, row: number): unknown[] {
    return target.getRange(row, 1, 1, ROSTER_HEADERS.length).getValues()[0] as unknown[];
  }

  function write(target: GoogleAppsScript.Spreadsheet.Sheet, row: number, col: number, values: (string | number | boolean)[]): void {
    target.getRange(row, col + 1, 1, values.length)
      .setValues([values.map(value => typeof value === 'string' ? Core.sheetText(value) : value)]);
  }

  function writeSectionStatus(
    target: GoogleAppsScript.Spreadsheet.Sheet,
    row: number,
    section: Refresh.Section,
    status: string,
    timestamp?: string,
  ): void {
    const columns = SECTION_COLUMNS[section];
    write(target, row, COL[columns.status], [status]);
    if (timestamp !== undefined) write(target, row, COL[columns.updatedAt], [timestamp]);
  }

  function colorClassCell(target: GoogleAppsScript.Spreadsheet.Sheet, row: number, className: string): void {
    target.getRange(row, COL.className + 1).setBackground(classColor(className));
  }

  function locate(target: GoogleAppsScript.Spreadsheet.Sheet, id: string): number | undefined {
    const matches = rows(target, ROSTER_HEADERS.length)
      .map((row, i) => row[COL.rowId] === id ? i + 2 : 0).filter(Boolean);
    if (matches.length > 1) throw new Error('Duplicate row IDs detected; resolve copied metadata before refreshing.');
    return matches[0];
  }

  function deleteGear(id: string): void {
    const gear = sheet('Gear');
    const entries = rows(gear, GEAR_HEADERS.length);
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i][GEAR_ROW_ID] === id) gear.deleteRow(i + 2);
    }
  }

  function clearSection(target: GoogleAppsScript.Spreadsheet.Sheet, row: number, section: Refresh.Section, id: string): void {
    if (section === 'profile') {
      write(target, row, COL.level, [Core.UNKNOWN]);
      write(target, row, COL.className, [Core.UNKNOWN]);
      colorClassCell(target, row, Core.UNKNOWN);
      write(target, row, COL.characterId, ['']);
      writeSectionStatus(target, row, section, 'Unknown');
      write(target, row, COL.profileAt, ['']);
    } else if (section === 'equipment') {
      deleteGear(id);
      write(target, row, COL[RESISTANCE_FIELDS[0]], Array(RESISTANCE_FIELDS.length).fill(Core.UNKNOWN) as string[]);
      writeSectionStatus(target, row, section, 'Unknown');
      write(target, row, COL.gearAt, ['']);
    } else if (section === 'professions') {
      write(target, row, COL.professions, [Core.UNKNOWN]);
      writeSectionStatus(target, row, section, 'Unknown');
      write(target, row, COL.professionsAt, ['']);
    } else {
      write(target, row, COL.attuned, [Core.UNKNOWN]);
      write(target, row, COL.attunementAt, ['']);
    }
  }

  function prepareUnlocked(rowNumber: number, now: number): Ticket | null {
    const roster = sheet('Roster');
    ensureRosterSchema(roster);
    if (rowNumber < 2 || rowNumber > roster.getLastRow()) return null;
    const row = readRow(roster, rowNumber);
    const name = typeof row[COL.name] === 'string' ? String(row[COL.name]).trim() : '';
    let id = typeof row[COL.rowId] === 'string' ? String(row[COL.rowId]) : '';
    if (id && locate(roster, id) !== rowNumber) throw new Error('Row identity is inconsistent.');
    if (!id && !name) return null;
    if (!id) {
      id = Utilities.getUuid();
      write(roster, rowNumber, COL.rowId, [id]);
    }
    const changed = row[COL.importedName] !== name;
    for (const section of ['profile', 'equipment', 'professions', 'attunement'] as const) {
      const updatedAt = COL[SECTION_COLUMNS[section].updatedAt];
      if (changed || Core.expired(String(row[updatedAt] || ''), now)) clearSection(roster, rowNumber, section, id);
    }
    if (changed) {
      write(roster, rowNumber, COL.importedName, [name]);
    }
    const requestId = Utilities.getUuid();
    write(roster, rowNumber, COL.requestId, [requestId]);
    if (!name) return null;
    write(roster, rowNumber, COL.profileStatus, ['Pending']);
    write(roster, rowNumber, COL.gearStatus, ['Pending']);
    write(roster, rowNumber, COL.professionsStatus, ['Pending']);
    return {rowId: id, name, requestId};
  }

  export function prepare(rowNumber: number, now: number): Ticket | null {
    return locked(() => prepareUnlocked(rowNumber, now));
  }

  export function prepareAndApply(rowNumber: number, now: number, apply: (ticket: Ticket) => void): boolean {
    return locked(() => {
      const ticket = prepareUnlocked(rowNumber, now);
      if (!ticket) return false;
      SpreadsheetApp.flush();
      apply(ticket);
      return true;
    });
  }

  function rarityColor(rarity: string | null | undefined): string | null {
    return rarity && Object.prototype.hasOwnProperty.call(RARITY_COLORS, rarity) ? RARITY_COLORS[rarity] : null;
  }

  interface ItemState {identity: string | null; name: string; value: number | null; manual: boolean}

  function encodeItemState(state: Record<string, ItemState>): string {
    return `|${Object.keys(state).join('|')}|\n${JSON.stringify(state)}`;
  }

  function readItemState(value: unknown): Record<string, ItemState> {
    if (value === '' || value === undefined) return {};
    if (typeof value !== 'string' || !value.includes('\n')) throw new Error('Gear item state is invalid.');
    let parsed: unknown;
    try {
      parsed = JSON.parse(value.slice(value.indexOf('\n') + 1)) as unknown;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new Error('Gear item state is invalid.');
    }
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Gear item state is invalid.');
    }
    if (value.slice(0, value.indexOf('\n')) !== `|${Object.keys(parsed).join('|')}|`) {
      throw new Error('Gear item state is invalid.');
    }
    const result: Record<string, ItemState> = {};
    for (const [slot, entry] of Object.entries(parsed)) {
      if (!Core.SLOTS.some(known => known === slot) || entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
        throw new Error('Gear item state is invalid.');
      }
      const item = entry as Record<string, unknown>;
      if ((item.identity !== null && typeof item.identity !== 'string') || typeof item.name !== 'string' ||
          (item.value !== null && (typeof item.value !== 'number' || !Number.isSafeInteger(item.value) || item.value < 0)) ||
          typeof item.manual !== 'boolean') {
        throw new Error('Gear item state is invalid.');
      }
      result[slot] = {identity: item.identity, name: item.name, value: item.value, manual: item.manual};
    }
    return result;
  }

  function updateGear(
    ticket: Ticket,
    values: Record<string, string>,
    timestamp: string,
    rarities: Record<string, string | null> = {},
    levels: Record<string, number> = {},
    identities: Record<string, string | null> = {},
    classicFallbackSlots: string[] = [],
  ): number {
    const gear = sheet('Gear');
    const entries = rows(gear, GEAR_HEADERS.length);
    const matches = entries.map((entry, i) => entry[GEAR_ROW_ID] === ticket.rowId ? i + 2 : 0).filter(Boolean);
    if (matches.length > 1) throw new Error('Duplicate gear row IDs detected.');
    const row = matches[0] || gear.getLastRow() + 1;
    const old = matches.length ? entries[row - 2] : [];
    const previous = readItemState(old[GEAR_STATE_COLUMN]);
    const state: Record<string, ItemState> = {};
    const displayLevels: Record<string, number> = {};
    const fallbacks = new Set(classicFallbackSlots);
    const displayedFallbacks = new Set<string>();
    for (const slot of Core.SLOTS) {
      if (!Object.prototype.hasOwnProperty.call(identities, slot)) continue;
      const name = values[slot] || Core.UNKNOWN;
      const identity = identities[slot];
      const prior = previous[slot];
      const oldName = old[GEAR_HEADERS.indexOf(slot)];
      const oldValue = old[GEAR_HEADERS.indexOf(slot) + 1];
      const sameItem = prior && (identity !== null && prior.identity !== null
        ? identity === prior.identity : name !== Core.UNKNOWN && name === prior.name);
      let level = levels[slot] ?? null;
      let manual = false;
      if (sameItem) {
        if (oldValue !== '' && oldValue !== undefined &&
            (typeof oldValue !== 'number' || !Number.isSafeInteger(oldValue) || oldValue < 0)) {
          throw new Error(`Manual item level for ${slot} must be a non-negative integer.`);
        }
        const displayed = oldValue === '' || oldValue === undefined ? null : oldValue as number;
        if (displayed !== null && (prior.manual || displayed !== prior.value ||
            prior.identity === null && (level === null || level !== displayed))) {
          level = displayed;
          manual = true;
        }
      } else if (!prior && oldName === name && name !== Core.UNKNOWN &&
          typeof oldValue === 'number' && Number.isSafeInteger(oldValue) && oldValue >= 0 &&
          (level === null || level !== oldValue)) {
        level = oldValue;
        manual = true;
      }
      if (level !== null) displayLevels[slot] = level;
      if (level !== null && !manual && fallbacks.has(slot)) displayedFallbacks.add(slot);
      state[slot] = {identity: identity ?? (sameItem ? prior.identity : null), name, value: level, manual};
    }
    const encodedState = encodeItemState(state);
    write(gear, row, 0, [ticket.name, '', ...Core.SLOTS.flatMap(slot =>
      [values[slot] || Core.UNKNOWN, displayLevels[slot] ?? '']), timestamp, ticket.rowId, encodedState]);
    gear.getRange(row, 2).setFormula(gearScoreFormula(row));
    gear.getRange(row, GEAR_ITEM_START_COLUMN, 1, Core.SLOTS.length * 2)
      .setBackgrounds([Core.SLOTS.flatMap(slot =>
        [rarityColor(rarities[slot]), displayedFallbacks.has(slot) ? CLASSIC_FALLBACK_COLOR : null])]);
    return displayedFallbacks.size;
  }

  export function commit(ticket: Ticket, update: Refresh.Update, timestamp: string): boolean {
    return locked(() => {
      const roster = sheet('Roster');
      ensureRosterSchema(roster);
      const rowNumber = locate(roster, ticket.rowId);
      if (!rowNumber) return false;
      const row = readRow(roster, rowNumber);
      if (String(row[COL.name]).trim() !== ticket.name || row[COL.requestId] !== ticket.requestId) return false;
      const sectionColumns = SECTION_COLUMNS[update.section];
      const at = COL[sectionColumns.updatedAt];
      if (!update.ok) {
        const fresh = !Core.expired(String(row[at] || ''), Date.parse(timestamp));
        if (!fresh) clearSection(roster, rowNumber, update.section, ticket.rowId);
        const profileFailed = update.section === 'attunement' &&
          /^(Stale|Error): /.test(String(row[COL.profileStatus] || '')) &&
          !String(row[COL.profileStatus]).includes(': Onyxia: ');
        if (!profileFailed) {
          writeSectionStatus(roster, rowNumber, update.section, (fresh ? 'Stale: ' : 'Error: ') +
            (update.section === 'attunement' ? 'Onyxia: ' : '') + update.message);
        }
      } else if (update.section === 'profile') {
        if (row[COL.characterId] && Number(row[COL.characterId]) !== update.value.id) {
          clearSection(roster, rowNumber, 'equipment', ticket.rowId);
          clearSection(roster, rowNumber, 'professions', ticket.rowId);
          clearSection(roster, rowNumber, 'attunement', ticket.rowId);
        }
        write(roster, rowNumber, COL.level, [update.value.level]);
        write(roster, rowNumber, COL.className, [update.value.className]);
        colorClassCell(roster, rowNumber, update.value.className);
        write(roster, rowNumber, COL.characterId, [update.value.id]);
        writeSectionStatus(roster, rowNumber, update.section, 'Pending: Onyxia', timestamp);
      } else if (update.section === 'equipment') {
        const fallbackCount = updateGear(ticket, update.value, timestamp, update.rarities,
          update.levels, update.itemIdentities, update.classicFallbackSlots);
        write(roster, rowNumber, COL[RESISTANCE_FIELDS[0]],
          update.resistances.map(value => value === null ? Core.UNKNOWN : value));
        const issues: string[] = [];
        if (update.itemLevelFailures) issues.push(`item levels unavailable (${update.itemLevelFailures})`);
        if (fallbackCount) issues.push(`Classic Era fallback (${fallbackCount}); yellow lvl is unverified`);
        writeSectionStatus(roster, rowNumber, update.section, issues.length
          ? `Partial: ${issues.join('; ')}` : 'Fresh', timestamp);
      } else if (update.section === 'professions') {
        write(roster, rowNumber, COL.professions, [update.value]);
        writeSectionStatus(roster, rowNumber, update.section, 'Fresh', timestamp);
      } else {
        write(roster, rowNumber, COL.attuned, [update.value]);
        writeSectionStatus(roster, rowNumber, update.section, 'Fresh', timestamp);
      }
      return true;
    });
  }

  export function rowCount(): number {
    return Math.max(0, sheet('Roster').getLastRow() - 1);
  }

  export function cleanOrphanGear(): void {
    locked(() => {
      const roster = sheet('Roster');
      ensureRosterSchema(roster);
      const rosterIds = new Set(rows(roster, ROSTER_HEADERS.length)
        .map(row => String(row[COL.rowId] || '')).filter(Boolean));
      const gear = sheet('Gear');
      const entries = rows(gear, GEAR_HEADERS.length);
      for (let i = entries.length - 1; i >= 0; i--) {
        const id = entries[i][GEAR_ROW_ID];
        if (id && !rosterIds.has(String(id))) gear.deleteRow(i + 2);
      }
    });
  }
}
