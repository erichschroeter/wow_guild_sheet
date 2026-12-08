namespace Automation {
  const QUEUE_KEY = 'REFRESH_QUEUE';
  const CHUNK_SIZE = 2000;
  const CONTINUATION = 'continueRefresh';
  const BATCH_SIZE = 3;
  const MAX_RUN_MS = 4 * 60 * 1000;

  function properties(): GoogleAppsScript.Properties.Properties {
    return PropertiesService.getScriptProperties();
  }

  function load(): Queue.State {
    const raw = properties().getProperty(QUEUE_KEY);
    if (!raw) return Queue.empty();
    const pointer = JSON.parse(raw) as {generation: string; count: number};
    if (typeof pointer.generation !== 'string' || !Number.isSafeInteger(pointer.count) || pointer.count < 1) {
      throw new Error('Refresh queue pointer is invalid; inspect the script properties before retrying.');
    }
    let data = '';
    for (let i = 0; i < pointer.count; i++) {
      const chunk = properties().getProperty(`${QUEUE_KEY}_${pointer.generation}_${i}`);
      if (chunk === null) throw new Error('Refresh queue data is incomplete; inspect the script properties.');
      data += chunk;
    }
    const value = JSON.parse(data) as Queue.State;
    if (!Array.isArray(value.pending) || typeof value.status !== 'string') {
      throw new Error('Refresh queue is invalid; inspect the script properties before retrying.');
    }
    return value;
  }

  function save(state: Queue.State): void {
    const props = properties();
    const old = props.getProperty(QUEUE_KEY);
    const previous = old ? JSON.parse(old) as {generation: string; count: number} : null;
    const data = JSON.stringify(state);
    const chunks: string[] = [];
    for (let start = 0; start < data.length;) {
      let end = Math.min(start + CHUNK_SIZE, data.length);
      const last = data.charCodeAt(end - 1);
      if (end < data.length && last >= 0xD800 && last <= 0xDBFF) end--;
      chunks.push(data.slice(start, end));
      start = end;
    }
    const generation = Utilities.getUuid();
    let written = 0;
    try {
      for (const chunk of chunks) {
        props.setProperty(`${QUEUE_KEY}_${generation}_${written}`, chunk);
        written++;
      }
      props.setProperty(QUEUE_KEY, JSON.stringify({generation, count: chunks.length}));
    } catch (error) {
      for (let i = 0; i < written; i++) props.deleteProperty(`${QUEUE_KEY}_${generation}_${i}`);
      throw error;
    }
    if (previous) {
      for (let i = 0; i < previous.count; i++) {
        props.deleteProperty(`${QUEUE_KEY}_${previous.generation}_${i}`);
      }
    }
  }

  function changeUnlocked<T>(work: (state: Queue.State) => T): T {
    const state = load();
    const result = work(state);
    save(state);
    return result;
  }

  function change<T>(work: (state: Queue.State) => T): T {
    return Store.locked(() => changeUnlocked(work));
  }

  function inspect(): Queue.State {
    return Store.locked(() => load());
  }

  function removeTrigger(id: string): void {
    if (!id) return;
    const trigger = ScriptApp.getProjectTriggers().find(item => item.getUniqueId() === id);
    if (trigger) ScriptApp.deleteTrigger(trigger);
  }

  function manageWatchdog(firedId = ''): void {
    try {
      change(state => {
        if (firedId) {
          removeTrigger(firedId);
          if (state.watchdog === firedId) state.watchdog = '';
        }
        if (!state.pending.length || state.status === 'error') {
          removeTrigger(state.watchdog);
          state.watchdog = '';
          return;
        }
        const exists = ScriptApp.getProjectTriggers().some(item => item.getUniqueId() === state.watchdog);
        if (!exists) {
          state.watchdog = ScriptApp.newTrigger(CONTINUATION).timeBased().after(60 * 1000).create().getUniqueId();
        }
      });
    } catch (error) {
      Store.status('Error', 'Unable to schedule or manage refresh continuation; retry manually.');
      throw error;
    }
  }

  function updateStatus(): void {
    const state = inspect();
    if (state.status === 'error') Store.status('Error', state.error);
    else if (!state.pending.length) Store.status('Complete', new Date().toISOString());
    else Store.status('In progress', `${state.pending.length} character(s) remaining; last activity ${new Date().toISOString()}`);
  }

  function fail(message: string): void {
    change(state => {
      state.status = 'error';
      state.error = message;
      state.lease = null;
    });
    manageWatchdog();
    Store.status('Error', message);
  }

  class Obsolete extends Error {}

  export function work(firedId = ''): void {
    manageWatchdog(firedId);
    const started = Date.now();
    let client: ReturnType<typeof Blizzard.client> | undefined;
    for (let count = 0; count < BATCH_SIZE && Date.now() - started < MAX_RUN_MS; count++) {
      const worker = Utilities.getUuid();
      const claim = change(state => Queue.claim(state, Date.now(), worker));
      if (!claim) {
        manageWatchdog();
        updateStatus();
        return;
      }
      try {
        if (!client) {
          client = Blizzard.client(
            properties().getProperty('BLIZZARD_CLIENT_ID') || '',
            properties().getProperty('BLIZZARD_CLIENT_SECRET') || '',
          );
        }
        Refresh.character(client, claim.ticket.name, update => {
          if (!Store.commit(claim.ticket, update, new Date().toISOString())) throw new Obsolete();
        });
      } catch (error) {
        if (error instanceof Obsolete) {
          change(state => Queue.finish(state, worker));
          continue;
        }
        if (error instanceof Blizzard.RequestError && error.category === 'credentials') {
          for (const section of ['profile', 'equipment', 'professions', 'attunement'] as const) {
            Store.commit(claim.ticket, {section, ok: false, message: 'Credentials unavailable.'}, new Date().toISOString());
          }
          fail('Blizzard credentials are invalid or unavailable; fix them and run resumeRefresh.');
          throw error;
        }
        fail('Refresh failed unexpectedly; inspect Apps Script execution history before retrying.');
        throw error;
      }
      change(state => Queue.finish(state, worker));
      updateStatus();
    }
    manageWatchdog();
    updateStatus();
  }

  export function addRows(first: number, last: number): void {
    try {
      for (let row = first; row <= last; row++) {
        const queued = Store.prepareAndApply(row, Date.now(), ticket =>
          changeUnlocked(state => Queue.add(state, [ticket])));
        if (queued) manageWatchdog();
      }
    } catch (error) {
      Store.status('Error', 'Unable to queue refresh work; inspect execution history and retry.');
      throw error;
    }
    updateStatus();
    if (inspect().status === 'error') {
      throw new Error('Refresh is paused; fix the error and run resumeRefresh.');
    }
    work();
  }

  export function resume(): void {
    change(state => {
      if (state.lease && state.lease.expires > Date.now()) {
        throw new Error('A refresh is still running; wait before resuming.');
      }
      state.lease = null;
      state.pending.forEach(item => { item.attempts = 0; });
      state.error = '';
      state.status = state.pending.length ? 'queued' : 'complete';
    });
    manageWatchdog();
    work();
  }
}

function setupGuildSheet(): void {
  Store.setup();
  Store.status('Not started', 'Install triggers and configure credentials before refreshing.');
}

function installGuildTriggers(): void {
  const handlers = ['handleRosterEdit', 'handleRosterChange', 'refreshAll'];
  for (const trigger of ScriptApp.getProjectTriggers()) {
    if (handlers.includes(trigger.getHandlerFunction())) ScriptApp.deleteTrigger(trigger);
  }
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book) throw new Error('No bound spreadsheet is available.');
  ScriptApp.newTrigger('handleRosterEdit').forSpreadsheet(book).onEdit().create();
  ScriptApp.newTrigger('handleRosterChange').forSpreadsheet(book).onChange().create();
  ScriptApp.newTrigger('refreshAll').timeBased().atHour(0).everyDays(1).inTimezone('America/Chicago').create();
}

function refreshAll(): void {
  Store.cleanOrphanGear();
  Automation.addRows(2, Store.rowCount() + 1);
}

function resumeRefresh(): void {
  Automation.resume();
}

function continueRefresh(event?: {triggerUid?: string}): void {
  Automation.work(event?.triggerUid || '');
}

function handleRosterEdit(event: {range: GoogleAppsScript.Spreadsheet.Range}): void {
  const range = event.range;
  if (range.getSheet().getName() !== 'Roster' || range.getColumn() > 1 || range.getLastColumn() < 1) return;
  Automation.addRows(Math.max(2, range.getRow()), range.getLastRow());
}

function handleRosterChange(): void {
  Store.cleanOrphanGear();
}
