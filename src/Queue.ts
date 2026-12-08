namespace Queue {
  export const LEASE_MS = 7 * 60 * 1000;
  const MAX_ATTEMPTS = 3;
  export interface State {
    pending: {ticket: Store.Ticket; attempts: number}[];
    lease: {worker: string; ticket: Store.Ticket; expires: number} | null;
    watchdog: string;
    status: 'queued' | 'running' | 'complete' | 'error';
    error: string;
  }

  export function empty(): State {
    return {pending: [], lease: null, watchdog: '', status: 'complete', error: ''};
  }

  export function add(state: State, tickets: Store.Ticket[]): void {
    for (const ticket of tickets) {
      state.pending = state.pending.filter(item => item.ticket.rowId !== ticket.rowId);
      state.pending.unshift({ticket, attempts: 0});
    }
    if (tickets.length && state.status !== 'error') state.status = 'queued';
  }

  export function claim(state: State, now: number, worker: string): {ticket: Store.Ticket} | null {
    if (state.status === 'error') return null;
    if (state.lease && state.lease.expires > now) return null;
    state.lease = null;
    const item = state.pending[0];
    if (!item) {
      state.status = 'complete';
      return null;
    }
    if (item.attempts >= MAX_ATTEMPTS) {
      state.status = 'error';
      state.error = 'A character refresh was interrupted repeatedly; retry manually.';
      return null;
    }
    item.attempts++;
    state.lease = {worker, ticket: item.ticket, expires: now + LEASE_MS};
    state.status = 'running';
    return {ticket: item.ticket};
  }

  export function finish(state: State, worker: string): boolean {
    if (!state.lease || state.lease.worker !== worker) return false;
    const ticket = state.lease.ticket;
    state.pending = state.pending.filter(item => item.ticket.requestId !== ticket.requestId);
    state.lease = null;
    state.status = state.pending.length ? 'queued' : 'complete';
    return true;
  }
}
