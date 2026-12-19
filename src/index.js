const DEFAULT_BASE_URL = 'https://payrail.foundersoffice.co';

export class PayRailError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = 'PayRailError';
    this.status = status;
    this.body = body;
  }
}

export class PayRail {
  /**
   * @param {object} [options]
   * @param {string} [options.baseUrl] defaults to https://payrail.foundersoffice.co
   * @param {string} [options.apiKey] optional; the open endpoint takes no key
   * @param {typeof fetch} [options.fetch] injectable fetch, for tests or older runtimes
   */
  constructor({ baseUrl = DEFAULT_BASE_URL, apiKey, fetch: fetchImpl } = {}) {
    this.baseUrl = String(baseUrl).replace(/\/+$/, '');
    this.apiKey = apiKey;
    this.fetch = fetchImpl ?? globalThis.fetch;
    if (typeof this.fetch !== 'function') {
      throw new PayRailError('No fetch available: use Node 18+, or pass one as { fetch }.');
    }
  }

  async request(path, init = {}) {
    const headers = { accept: 'application/json' };
    if (init.body) headers['content-type'] = 'application/json';
    if (this.apiKey) headers.authorization = `Bearer ${this.apiKey}`;

    const response = await this.fetch(`${this.baseUrl}${path}`, { ...init, headers });
    const text = await response.text();

    let body = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }

    if (!response.ok) {
      throw new PayRailError(`PayRail answered ${response.status} on ${path}`, {
        status: response.status,
        body,
      });
    }
    return body;
  }

  /**
   * Validate one payment identifier and return the verdict with rail reachability.
   * A verdict with valid: false is still a 200: the request was well formed, the identifier is not.
   * @param {import('./index.d.ts').ValidateRequest} input
   * @returns {Promise<import('./index.d.ts').Verdict>}
   */
  validate(input) {
    if (!input || typeof input !== 'object') {
      throw new PayRailError('validate() needs an object, for example { ifsc: "HDFC0000001" }.');
    }
    return this.request('/v1/validate', { method: 'POST', body: JSON.stringify(input) });
  }

  /** Every data source with its release, effective date and age in days. */
  dataSources() {
    return this.request('/v1/data-sources');
  }

  /** Liveness. */
  health() {
    return this.request('/healthz');
  }
}

export default PayRail;
