'use strict';

const fs = require('node:fs');

const DEFAULT_TIMEOUT_SECONDS = 30;
const debug = (...args) => { if (debug.enabled) console.debug(...args); };
debug.enabled = false;

class HomeAssistant {
  constructor(config) {
    this.config = config;
    this.headers = {
      Authorization: `Bearer ${config.bearerToken}`,
      'content-type': 'application/json',
      'User-Agent': this.getUserAgent(),
    };
  }

  buildUrl(endpoint) {
    return `${this.config.url}/api/${endpoint}`;
  }

  getUserAgent() {
    return `Home Assistant Alexa Smart Home Skill - ${process.env.AWS_DEFAULT_REGION} - node/${process.versions.node}`;
  }

  async _dispatcher() {
    const { cert, key } = this.config.sslClient;
    if (!cert) return undefined;
    this._agent ||= new (await import('undici')).Agent({
      connect: { cert: fs.readFileSync(cert), key: fs.readFileSync(key) },
    });
    return this._agent;
  }


  async _request(endpoint, init) {
    const dispatcher = await this._dispatcher();
    const r = await fetch(this.buildUrl(endpoint), { ...init, headers: this.headers, dispatcher });
    if (!r.ok) throw new Error(`${r.status} ${r.statusText} for url: ${r.url}`);
    return r.json();
  }

  get(endpoint) {
    return this._request(endpoint, { method: 'GET' });
  }

  async post(endpoint, event, timeoutSeconds = DEFAULT_TIMEOUT_SECONDS) {
    try {
      debug('calling %s with %o', endpoint, event);
      const signal = timeoutSeconds == null ? undefined : AbortSignal.timeout(timeoutSeconds * 1000);
      return await this._request(endpoint, { method: 'POST', body: JSON.stringify(event), signal });
    } catch (e) {
      if (e && e.name === 'TimeoutError') {
        debug('request for %s sent without waiting for response', endpoint);
        return null;
      }
      throw e;
    }
  }
}

module.exports = { HomeAssistant, DEFAULT_TIMEOUT_SECONDS, debug };
