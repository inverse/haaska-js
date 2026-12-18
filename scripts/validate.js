#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const { Configuration } = require('../src/config');

const errors = [];

// Check ALEXA_SKILL_ID
if (!process.env.ALEXA_SKILL_ID) {
  errors.push('Error: ALEXA_SKILL_ID environment variable not set');
}

// Check config file exists
const configPath = path.join(__dirname, '..', 'config', 'config.json');
let sslClient;
if (!fs.existsSync(configPath)) {
  errors.push(`Error: config file not found at ${configPath}`);
} else {
  try {
    sslClient = new Configuration(configPath).sslClient;
  } catch (e) {
    errors.push(`Error: ${e.message}`);
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log('✓ Validation passed');
if (sslClient.cert) {
  console.log(`✓ Client certificate found: ${sslClient.cert}`);
  console.log(`✓ Client key found: ${sslClient.key}`);
} else {
  console.log('- No client certificate configured');
}
