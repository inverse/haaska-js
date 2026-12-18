'use strict';

const fs = require('node:fs');
const path = require('node:path');

class Configuration {
  constructor(filename = null, optsDict = null) {
    this._json = optsDict || {};
    if (filename) {
      try {
        this._json = JSON.parse(fs.readFileSync(filename, 'utf-8'));
      } catch (e) {
        if (e instanceof SyntaxError) {
          throw new Error(`Invalid JSON in config file ${filename}: ${e.message}`, { cause: e });
        }
        throw e;
      }
    }
    this.url = this.getUrl(this.get(['url', 'ha_url']));
    this.bearerToken = this.get(['bearer_token'], '');
    // Relative paths resolve against the config file's directory (the working directory for dict configs).
    const baseDir = filename ? path.dirname(filename) : process.cwd();
    const { cert, key } = this.get(['ssl_client'], {});
    this.sslClient = {
      cert: cert && path.resolve(baseDir, cert),
      key: key && path.resolve(baseDir, key),
    };
    this.debug = this.get(['debug'], false);
    this.validate();

  }

  get(keys, defaultValue = null) {
    const key = keys.find((k) => k in this._json);
    return key === undefined ? defaultValue : this._json[key];
  }

  getUrl(url) {
    if (!url) throw new Error('Property "url" is missing in config');
    return url.replaceAll('/api', '').replace(/\/+$/, '');
  }

  validate() {
    if (!this.bearerToken) throw new Error('Property "bearer_token" is missing in config');
    if (typeof this.debug !== 'boolean') throw new Error('Property "debug" must be a boolean');
    const { cert, key } = this.sslClient;
    if (!cert !== !key) throw new Error('Properties "ssl_client.cert" and "ssl_client.key" must be set together');
    for (const [name, file] of Object.entries(this.sslClient)) {
      if (file && !fs.existsSync(file)) throw new Error(`File for "ssl_client.${name}" not found: ${file}`);
    }
  }
}

module.exports = { Configuration };
