namespace Blizzard {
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

  export function client(clientId: string, clientSecret: string): {get(name: string, path: string): unknown} {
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
    return {
      get(name: string, path: string): unknown {
        if (!['', '/equipment', '/professions', '/quests/completed'].includes(path)) {
          throw new RequestError('error', 'Unsupported Blizzard endpoint.');
        }
        const url = 'https://us.api.blizzard.com/profile/wow/character/' +
          Core.slug(name) + path + '?namespace=profile-forever-us';
        return request(url, {method: 'get', headers: {Authorization: 'Bearer ' + token}});
      },
    };
  }
}
