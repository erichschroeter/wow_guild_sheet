namespace Core {
  export const UNKNOWN = 'Unknown';
  export const TTL_MS = 30 * 24 * 60 * 60 * 1000;
  export const SLOTS = [
    'HEAD', 'NECK', 'SHOULDER', 'BACK', 'CHEST', 'SHIRT', 'TABARD',
    'WRIST', 'HANDS', 'WAIST', 'LEGS', 'FEET', 'FINGER_1', 'FINGER_2',
    'TRINKET_1', 'TRINKET_2', 'MAIN_HAND', 'OFF_HAND', 'RANGED',
  ] as const;
  const RESISTANCE_TYPES = [
    'FIRE_RESISTANCE', 'FROST_RESISTANCE', 'NATURE_RESISTANCE',
    'SHADOW_RESISTANCE', 'ARCANE_RESISTANCE',
  ] as const;
  export type Resistances = [number | null, number | null, number | null, number | null, number | null];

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
    const items = equipmentItems(data);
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

  export function equipmentRarities(data: unknown): Record<string, string | null> {
    const result: Record<string, string | null> = {};
    for (const slot of SLOTS) result[slot] = null;
    for (const value of equipmentItems(data)) {
      const item = object(value);
      const slot = object(item?.slot)?.type;
      if (typeof slot === 'string' && Object.prototype.hasOwnProperty.call(result, slot)) {
        result[slot] = equipmentQuality(item?.quality);
      }
    }
    return result;
  }

  export interface EquipmentItemReference {reference: unknown; identity: string | null}

  export function equipmentItemReferences(data: unknown): Record<string, EquipmentItemReference> {
    const result: Record<string, EquipmentItemReference> = {};
    for (const value of equipmentItems(data)) {
      const item = object(value);
      const slot = object(item?.slot)?.type;
      if (typeof slot === 'string' && SLOTS.some(known => known === slot)) {
        const reference = item?.item;
        const id = object(reference)?.id;
        const context = item?.context;
        const bonuses = item?.bonus_list;
        const validContext = context === undefined || typeof context === 'string' ||
          (typeof context === 'number' && Number.isSafeInteger(context));
        const validBonuses = bonuses === undefined ||
          (Array.isArray(bonuses) && bonuses.every(bonus => Number.isSafeInteger(bonus)));
        const identity = typeof id === 'number' && Number.isSafeInteger(id) && id > 0 &&
          validContext && validBonuses ? JSON.stringify([id, context ?? null, bonuses ?? []]) : null;
        result[slot] = {reference, identity};
      }
    }
    return result;
  }

  function equipmentQuality(value: unknown): string | null {
    if (typeof value === 'string' && value.trim()) return value.trim().toUpperCase();
    const quality = object(value);
    const type = quality?.type;
    if (typeof type === 'string' && type.trim()) return type.trim().toUpperCase();
    const name = label(quality?.name);
    return name === UNKNOWN ? null : name.toLocaleUpperCase('en-US').replace(/\s+/g, '_');
  }

  function equipmentItems(data: unknown): unknown[] {
    const items = object(data)?.equipped_items;
    if (!Array.isArray(items)) throw new MappingError('Equipment response is incomplete.');
    return items;
  }

  export function gearResistances(data: unknown): Resistances {
    const items = object(data)?.equipped_items;
    if (!Array.isArray(items)) throw new MappingError('Equipment response is incomplete.');
    const totals: Resistances = [0, 0, 0, 0, 0];
    let hasStats = false;
    for (const value of items) {
      const stats = object(value)?.stats;
      if (!Array.isArray(stats)) continue;
      hasStats = true;
      for (const entry of stats) {
        const stat = object(entry);
        const type = object(stat?.type)?.type;
        const index = RESISTANCE_TYPES.findIndex(expected => expected === type);
        if (index < 0 || totals[index] === null) continue;
        const amount = stat?.value;
        const current = totals[index];
        if (typeof amount !== 'number' || !Number.isFinite(amount) || current === null ||
            !Number.isFinite(current + amount)) {
          totals[index] = null;
        } else {
          totals[index] = current + amount;
        }
      }
    }
    return hasStats ? totals : [null, null, null, null, null];
  }

  export function onyxiaAttuned(data: unknown): boolean {
    const quests = object(data)?.quests;
    if (!Array.isArray(quests) || quests.some(quest => {
      const id = object(quest)?.id;
      return typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0;
    })) throw new MappingError('Completed quests response is incomplete.');
    return quests.some(quest => {
      const id = object(quest)?.id;
      return id === 6502 || id === 6602;
    });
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
