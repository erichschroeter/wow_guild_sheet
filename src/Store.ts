namespace Store {
  export interface Ticket {rowId: string; name: string; requestId: string}
  const ROSTER_HEADERS = [
    'Character', 'lvl', 'Class', 'Onyxia Attuned', 'Role', 'Spec/build', 'Notes',
    'Main character', 'Primary professions', 'Fire resistance', 'Frost resistance',
    'Nature resistance', 'Shadow resistance', 'Arcane resistance', 'Profile status', 'Profile updated',
    'Gear status', 'Gear updated', 'Professions status', 'Professions updated', 'Onyxia updated',
    'Row ID', 'Request ID', 'Imported name', 'Character ID',
  ];
  const GEAR_HEADERS = ['Row ID', 'Character', ...Core.SLOTS, 'Updated'];
  const STATUS_HEADERS = ['Refresh status', 'Details'];
  const COL = {name: 0, level: 1, className: 2, attuned: 3, role: 4, spec: 5, notes: 6, main: 7,
    professions: 8, resistances: 9, profileStatus: 14, profileAt: 15, gearStatus: 16, gearAt: 17,
    professionsStatus: 18, professionsAt: 19, attunementAt: 20, rowId: 21, requestId: 22,
    importedName: 23, characterId: 24};

  function ensureRosterSchema(target: GoogleAppsScript.Spreadsheet.Sheet): void {
    const lastColumn = target.getLastColumn();
    const headers = target.getRange(1, 1, 1, lastColumn).getValues()[0] as string[];
    const aliases: Record<string, string> = {
      'Level': 'lvl', 'Onyxia progress': 'Onyxia Attuned',
      'Onyxia attuned': 'Onyxia Attuned', 'Spec / build': 'Spec/build',
    };
    const obsolete = new Set(['Onyxia status', 'Onyxia readiness']);
    if (ROSTER_HEADERS.every((header, i) => headers[i] === header) &&
        !headers.slice(ROSTER_HEADERS.length).some(header => obsolete.has(header))) return;

    const positions = new Map<string, number>();
    let finalKnownColumn = 0;
    for (let i = 0; i < headers.length; i++) {
      if (obsolete.has(headers[i])) continue;
      const header = aliases[headers[i]] || headers[i];
      if (header && ROSTER_HEADERS.includes(header)) {
        if (positions.has(header)) throw new Error(`Duplicate Roster header "${header}"; no changes made.`);
        positions.set(header, i + 1);
        finalKnownColumn = i + 1;
      }
    }
    const missing = ROSTER_HEADERS.filter(header => header !== 'Onyxia updated' && !positions.has(header));
    const unknown = headers.slice(0, finalKnownColumn).some((header, i) =>
      header && !obsolete.has(header) && !ROSTER_HEADERS.includes(aliases[header] || header));
    if (missing.length || unknown) {
      throw new Error(`Roster already exists with different headers (${missing.join(', ') || 'unrecognized column'}); no changes made.`);
    }

    const obsoleteColumns = headers.flatMap((header, i) => obsolete.has(header) ? [i + 1] : []);
    const rowCount = target.getLastRow() - 1;
    const onyxiaStatuses = rowCount > 0
      ? obsoleteColumns.map(column => target.getRange(2, column, rowCount, 1).getValues().map(row => String(row[0] || '')))
      : [];
    for (let i = 0; i < headers.length; i++) {
      const canonical = aliases[headers[i]];
      if (canonical) target.getRange(1, i + 1).setValue(canonical);
    }
    obsoleteColumns.slice().reverse().forEach(column => target.deleteColumn(column));

    if (!positions.has('Onyxia updated')) {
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
      for (let school = 0; school < 5; school++) {
        const cell = target.getRange(i + 2, COL.resistances + school + 1);
        const value = cell.getValue();
        if (typeof value === 'string' && /^~-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value)) {
          const number = Number(value.slice(1));
          if (Number.isFinite(number)) cell.setValue(number);
        }
      }
      const onyxiaStatus = onyxiaStatuses.map(statuses => statuses[i] || '')
        .find(status => /^(Stale|Error): /.test(status)) ||
        onyxiaStatuses.map(statuses => statuses[i] || '').find(Boolean) || '';
      const profileStatus = String(target.getRange(i + 2, COL.profileStatus + 1).getValue() || '');
      if (onyxiaStatus && onyxiaStatus !== 'Fresh' && !/^(Stale|Error): /.test(profileStatus)) {
        const status = /^(Stale|Error): /.test(onyxiaStatus)
          ? onyxiaStatus.replace(/^(Stale|Error): /, '$1: Onyxia: ') : 'Pending: Onyxia';
        target.getRange(i + 2, COL.profileStatus + 1).setValue(status);
      }
    }
    target.getRange(1, 1, 1, ROSTER_HEADERS.length).setValues([ROSTER_HEADERS]);
    if (target.getMaxColumns() < ROSTER_HEADERS.length) {
      target.insertColumnsAfter(target.getMaxColumns(), ROSTER_HEADERS.length - target.getMaxColumns());
    }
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
    return result;
  }

  function makeSheet(name: string, headers: string[]): GoogleAppsScript.Spreadsheet.Sheet {
    const book = spreadsheet();
    let result = book.getSheetByName(name);
    if (!result) result = book.insertSheet(name);
    if (result.getLastRow() === 0) {
      result.getRange(1, 1, 1, headers.length).setValues([headers]);
      result.setFrozenRows(1);
    } else if (name === 'Roster') {
      ensureRosterSchema(result);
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
      makeSheet('Gear', GEAR_HEADERS);
      makeSheet('Refresh status', STATUS_HEADERS);
      roster.hideColumns(COL.rowId + 1, 4);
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
      if (entries[i][0] === id) gear.deleteRow(i + 2);
    }
  }

  function clearSection(target: GoogleAppsScript.Spreadsheet.Sheet, row: number, section: Refresh.Section, id: string): void {
    if (section === 'profile') {
      write(target, row, COL.level, [Core.UNKNOWN]);
      write(target, row, COL.className, [Core.UNKNOWN]);
      write(target, row, COL.characterId, ['']);
      write(target, row, COL.profileStatus, ['Unknown', '']);
    } else if (section === 'equipment') {
      deleteGear(id);
      write(target, row, COL.resistances, Array(5).fill(Core.UNKNOWN) as string[]);
      write(target, row, COL.gearStatus, ['Unknown', '']);
    } else if (section === 'professions') {
      write(target, row, COL.professions, [Core.UNKNOWN]);
      write(target, row, COL.professionsStatus, ['Unknown', '']);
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
    for (const [section, at] of [
      ['profile', COL.profileAt], ['equipment', COL.gearAt], ['professions', COL.professionsAt], ['attunement', COL.attunementAt],
    ] as const) {
      if (changed || Core.expired(String(row[at] || ''), now)) clearSection(roster, rowNumber, section, id);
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

  function updateGear(ticket: Ticket, values: Record<string, string>, timestamp: string): void {
    const gear = sheet('Gear');
    const entries = rows(gear, GEAR_HEADERS.length);
    const matches = entries.map((entry, i) => entry[0] === ticket.rowId ? i + 2 : 0).filter(Boolean);
    if (matches.length > 1) throw new Error('Duplicate gear row IDs detected.');
    const row = matches[0] || gear.getLastRow() + 1;
    write(gear, row, 0, [ticket.rowId, ticket.name, ...Core.SLOTS.map(slot => values[slot] || Core.UNKNOWN), timestamp]);
  }

  export function commit(ticket: Ticket, update: Refresh.Update, timestamp: string): boolean {
    return locked(() => {
      const roster = sheet('Roster');
      ensureRosterSchema(roster);
      const rowNumber = locate(roster, ticket.rowId);
      if (!rowNumber) return false;
      const row = readRow(roster, rowNumber);
      if (String(row[COL.name]).trim() !== ticket.name || row[COL.requestId] !== ticket.requestId) return false;
      const status = update.section === 'profile' ? COL.profileStatus :
        update.section === 'equipment' ? COL.gearStatus :
        update.section === 'professions' ? COL.professionsStatus : COL.profileStatus;
      const at = update.section === 'attunement' ? COL.attunementAt : status + 1;
      if (!update.ok) {
        const fresh = !Core.expired(String(row[at] || ''), Date.parse(timestamp));
        if (!fresh) clearSection(roster, rowNumber, update.section, ticket.rowId);
        const profileFailed = update.section === 'attunement' &&
          /^(Stale|Error): /.test(String(row[COL.profileStatus] || '')) &&
          !String(row[COL.profileStatus]).includes(': Onyxia: ');
        if (!profileFailed) {
          write(roster, rowNumber, status, [(fresh ? 'Stale: ' : 'Error: ') +
            (update.section === 'attunement' ? 'Onyxia: ' : '') + update.message]);
        }
      } else if (update.section === 'profile') {
        if (row[COL.characterId] && Number(row[COL.characterId]) !== update.value.id) {
          clearSection(roster, rowNumber, 'equipment', ticket.rowId);
          clearSection(roster, rowNumber, 'professions', ticket.rowId);
          clearSection(roster, rowNumber, 'attunement', ticket.rowId);
        }
        write(roster, rowNumber, COL.level, [update.value.level]);
        write(roster, rowNumber, COL.className, [update.value.className]);
        write(roster, rowNumber, COL.characterId, [update.value.id]);
        write(roster, rowNumber, status, ['Pending: Onyxia', timestamp]);
      } else if (update.section === 'equipment') {
        updateGear(ticket, update.value, timestamp);
        write(roster, rowNumber, COL.resistances, update.resistances.map(value => value === null ? Core.UNKNOWN : value));
        write(roster, rowNumber, status, ['Fresh', timestamp]);
      } else if (update.section === 'professions') {
        write(roster, rowNumber, COL.professions, [update.value]);
        write(roster, rowNumber, status, ['Fresh', timestamp]);
      } else {
        write(roster, rowNumber, COL.attuned, [update.value]);
        write(roster, rowNumber, COL.attunementAt, [timestamp]);
        write(roster, rowNumber, COL.profileStatus, ['Fresh']);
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
        if (entries[i][0] && !rosterIds.has(String(entries[i][0]))) gear.deleteRow(i + 2);
      }
    });
  }
}
