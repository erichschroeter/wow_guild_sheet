namespace Blizzard {
  export interface ItemLevel {level: number; source: 'forever' | 'classic-era'}

  export class RequestError extends Error {
    constructor(public readonly category: 'credentials' | 'transient' | 'missing' | 'error',
                message: string) {
      super(message);
      this.name = 'RequestError';
    }
  }

  function request(url: string, options: GoogleAppsScript.URL_Fetch.URLFetchRequestOptions): unknown {
    for (let attempt = 0; attempt < 3; attempt++) {
      let response: GoogleAppsScript.URL_Fetch.HTTPResponse;
      try {
        response = UrlFetchApp.fetch(url, {...options, muteHttpExceptions: true});
      } catch {
        if (attempt < 2) {
          Utilities.sleep(1000 * (2 ** attempt));
          continue;
        }
        throw new RequestError('transient', 'Blizzard network request failed.');
      }
      const code = response.getResponseCode();
      if (code >= 200 && code < 300) {
        try {
          return JSON.parse(response.getContentText()) as unknown;
        } catch {
          throw new RequestError('error', 'Blizzard returned invalid JSON.');
        }
      }
      const category = Core.httpCategory(code);
      if (category === 'transient' && attempt < 2) {
        Utilities.sleep(1000 * (2 ** attempt));
        continue;
      }
      throw new RequestError(category, `Blizzard request failed (HTTP ${code}).`);
    }
    throw new RequestError('transient', 'Blizzard request failed after retries.');
  }

  export function client(clientId: string, clientSecret: string): {
    get(name: string, path: string): unknown;
    itemLevel(reference: unknown): ItemLevel;
  } {
    if (!clientId || !clientSecret) {
      throw new RequestError('credentials', 'Blizzard credentials are not configured.');
    }
    const response = request('https://oauth.battle.net/token', {
      method: 'post',
      contentType: 'application/x-www-form-urlencoded',
      payload: 'grant_type=client_credentials',
      headers: {Authorization: 'Basic ' + Utilities.base64Encode(clientId + ':' + clientSecret)},
    });
    const token = response !== null && typeof response === 'object'
      ? (response as Record<string, unknown>).access_token : undefined;
    if (typeof token !== 'string' || !token) {
      throw new RequestError('credentials', 'Blizzard token response is invalid.');
    }
    const itemLevels = new Map<string, ItemLevel | RequestError>();
    return {
      get(name: string, path: string): unknown {
        if (!['', '/equipment', '/professions', '/quests/completed'].includes(path)) {
          throw new RequestError('error', 'Unsupported Blizzard endpoint.');
        }
        const url = 'https://us.api.blizzard.com/profile/wow/character/' +
          Core.slug(name) + path + '?namespace=profile-forever-us';
        return request(url, {method: 'get', headers: {Authorization: 'Bearer ' + token}});
      },
      itemLevel(reference: unknown): ItemLevel {
        if (reference === null || typeof reference !== 'object' || Array.isArray(reference)) {
          throw new RequestError('error', 'Equipment item reference is missing.');
        }
        const item = reference as Record<string, unknown>;
        const key = item.key !== null && typeof item.key === 'object' && !Array.isArray(item.key)
          ? item.key as Record<string, unknown> : undefined;
        const href = key?.href;
        const match = typeof href === 'string'
          ? /^https:\/\/us\.api\.blizzard\.com\/data\/wow\/item\/([1-9]\d*)\?namespace=(static-[a-zA-Z0-9._-]+-forever-us)$/.exec(href)
          : null;
        if (typeof href !== 'string' || typeof item.id !== 'number' || !Number.isSafeInteger(item.id) || item.id <= 0 ||
            !match || String(item.id) !== match[1]) {
          throw new RequestError('error', 'Equipment item reference is invalid.');
        }
        const cached = itemLevels.get(href);
        if (cached instanceof RequestError) throw cached;
        if (cached !== undefined) return cached;
        let data: unknown;
        let source: ItemLevel['source'] = 'forever';
        const options: GoogleAppsScript.URL_Fetch.URLFetchRequestOptions = {
          method: 'get', followRedirects: false, headers: {Authorization: 'Bearer ' + token},
        };
        try {
          data = request(href, options);
        } catch (error) {
          if (!(error instanceof RequestError) || error.category !== 'missing') throw error;
          source = 'classic-era';
          try {
            data = request(`https://us.api.blizzard.com/data/wow/item/${item.id}?namespace=static-classic1x-us`, options);
          } catch (fallbackError) {
            if (fallbackError instanceof RequestError && fallbackError.category === 'missing') {
              itemLevels.set(href, fallbackError);
            }
            throw fallbackError;
          }
        }
        const response = data !== null && typeof data === 'object' && !Array.isArray(data)
          ? data as Record<string, unknown> : undefined;
        const level = response?.level;
        if ((source === 'classic-era' || response?.id !== undefined) && response?.id !== item.id) {
          throw new RequestError('error', 'Item response identity does not match the equipment.');
        }
        if (typeof level !== 'number' || !Number.isSafeInteger(level) || level < 0) {
          throw new RequestError('error', 'Item response has no valid level.');
        }
        const result: ItemLevel = {level, source};
        itemLevels.set(href, result);
        return result;
      },
    };
  }
}
