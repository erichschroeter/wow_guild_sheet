namespace Refresh {
  export type Section = 'profile' | 'equipment' | 'professions' | 'attunement';
  export type Update =
    | {section: 'profile'; ok: true; value: {id: number; className: string; level: number | string}}
    | {
      section: 'equipment';
      ok: true;
      value: Record<string, string>;
      rarities: Record<string, string | null>;
      resistances: Core.Resistances;
    }
    | {section: 'professions'; ok: true; value: string}
    | {section: 'attunement'; ok: true; value: boolean}
    | {section: Section; ok: false; message: string};

  function failure(section: Section, error: unknown, emit: (update: Update) => void): void {
    const message = error instanceof Blizzard.RequestError || error instanceof Core.MappingError
      ? error.message : 'Response could not be interpreted.';
    emit({section, ok: false, message});
    if (error instanceof Blizzard.RequestError && error.category === 'credentials') throw error;
  }

  function verifyIdentity(data: unknown, id: number): void {
    if (data === null || typeof data !== 'object') return;
    const character = (data as Record<string, unknown>).character;
    if (character === null || typeof character !== 'object') return;
    const actual = (character as Record<string, unknown>).id;
    if (actual !== undefined && actual !== id) {
      throw new Blizzard.RequestError('error', 'Section identity does not match the profile.');
    }
  }

  export function character(
    client: {get(name: string, path: string): unknown},
    name: string,
    emit: (update: Update) => void,
  ): void {
    let profile: ReturnType<typeof Core.profile>;
    try {
      profile = Core.profile(client.get(name, ''));
    } catch (error) {
      failure('profile', error, emit);
      emit({section: 'equipment', ok: false, message: 'Profile unavailable.'});
      emit({section: 'professions', ok: false, message: 'Profile unavailable.'});
      emit({section: 'attunement', ok: false, message: 'Profile unavailable.'});
      return;
    }
    emit({section: 'profile', ok: true, value: profile});

    let equipment: Record<string, string> | undefined;
    let rarities: Record<string, string | null> | undefined;
    let resistances: Core.Resistances | undefined;
    try {
      const data = client.get(name, '/equipment');
      verifyIdentity(data, profile.id);
      equipment = Core.equipment(data);
      rarities = Core.equipmentRarities(data);
      resistances = Core.gearResistances(data);
    } catch (error) {
      failure('equipment', error, emit);
    }
    if (equipment && rarities && resistances) {
      emit({section: 'equipment', ok: true, value: equipment, rarities, resistances});
    }

    let professions: string | undefined;
    try {
      const data = client.get(name, '/professions');
      verifyIdentity(data, profile.id);
      professions = Core.professions(data);
    } catch (error) {
      failure('professions', error, emit);
    }
    if (professions !== undefined) emit({section: 'professions', ok: true, value: professions});

    let attuned: boolean | undefined;
    try {
      const data = client.get(name, '/quests/completed');
      verifyIdentity(data, profile.id);
      attuned = Core.onyxiaAttuned(data);
    } catch (error) {
      failure('attunement', error, emit);
    }
    if (attuned !== undefined) emit({section: 'attunement', ok: true, value: attuned});
  }
}
