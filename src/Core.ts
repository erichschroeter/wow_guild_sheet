namespace Core {
  export const UNKNOWN = 'Unknown';
  export const TTL_MS = 30 * 24 * 60 * 60 * 1000;
  export const SLOTS = [
    'HEAD', 'NECK', 'SHOULDER', 'BACK', 'CHEST', 'SHIRT', 'TABARD',
    'WRIST', 'HANDS', 'WAIST', 'LEGS', 'FEET', 'FINGER_1', 'FINGER_2',
    'TRINKET_1', 'TRINKET_2', 'MAIN_HAND', 'OFF_HAND', 'RANGED',
  ] as const;

  type ObjectValue = Record<string, unknown>;

  export class MappingError extends Error {}

  function object(value: unknown): ObjectValue | undefined {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? value as ObjectValue : undefined;
  }

  function label(value: unknown): string {
    const text = typeof value === 'string' ? value : object(value)?.en_US;
    return typeof text === 'string' && text.trim() ? text.trim() : UNKNOWN;
  }

  export function sheetText(value: string): string {
    return /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
  }

  export function slug(name: string): string {
    const parts = name.trim().split(/\s+/);
    if (parts.length !== 2 || parts.some(part => !part || part.includes('-'))) {
      throw new MappingError('Enter a full character name with two parts.');
    }
    return parts.map(part => encodeURIComponent(part.toLocaleLowerCase('en-US'))).join('-');
  }

  export function profile(data: unknown): {id: number; className: string; level: number | string} {
    const source = object(data);
    const id = source?.id;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) {
      throw new MappingError('Profile has no valid character identity.');
    }
    if (label(object(source?.ruleset)?.name).toLowerCase() !== 'normal') {
      throw new MappingError('Profile ruleset is not verified as Normal.');
    }
    const level = source?.level;
    return {
      id,
      className: label(object(source?.character_class)?.name),
      level: typeof level === 'number' && Number.isInteger(level) && level > 0 ? level : UNKNOWN,
    };
  }

  export function professions(data: unknown): string {
    const primaries = object(data)?.primaries;
    if (!Array.isArray(primaries) || !primaries.length) return UNKNOWN;
    return primaries.map(entry => {
      const item = object(entry);
      const name = label(object(item?.profession)?.name);
      const tiers = item?.tiers;
      const tier = Array.isArray(tiers) && tiers.length ? object(tiers[tiers.length - 1]) : undefined;
      const points = tier?.skill_points;
      return name + ' ' + (typeof points === 'number' && Number.isFinite(points) ? points : UNKNOWN);
    }).join(', ');
  }

  export function equipment(data: unknown): Record<string, string> {
    const items = object(data)?.equipped_items;
    if (!Array.isArray(items)) throw new MappingError('Equipment response is incomplete.');
    const result: Record<string, string> = {};
    for (const slot of SLOTS) result[slot] = UNKNOWN;
    for (const value of items) {
      const item = object(value);
      const slot = object(item?.slot)?.type;
      if (typeof slot === 'string' && Object.prototype.hasOwnProperty.call(result, slot)) {
        result[slot] = label(item?.name);
      }
    }
    return result;
  }

  export function httpCategory(status: number): 'credentials' | 'transient' | 'missing' | 'error' {
    if (status === 401 || status === 403) return 'credentials';
    if (status === 429 || status >= 500) return 'transient';
    if (status === 404) return 'missing';
    return 'error';
  }

  export function expired(timestamp: string, now: number): boolean {
    const time = Date.parse(timestamp);
    return !Number.isFinite(time) || time > now || now - time >= TTL_MS;
  }
}
