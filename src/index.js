'use strict';

const path = require('node:path');
const { Configuration } = require('./config');
const { HomeAssistant, debug } = require('./home-assistant');

async function handler(event, _context) {
  const config = new Configuration(path.join(__dirname, '..', 'config', 'config.json'));
  debug.enabled = !!config.debug;
  debug('Handler invoked');
  return new HomeAssistant(config).post('alexa/smart_home', event);
}

module.exports = { handler };
