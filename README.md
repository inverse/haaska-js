# haaska-js (Node.js)

Node.js port of [haaska](https://github.com/mike-grant/haaska): an AWS Lambda bridge between the
[Home Assistant Smart Home API](https://www.home-assistant.io/integrations/alexa.smart_home/) and the
Alexa Smart Home Skill API. The Lambda forwards each Alexa event to `POST <url>/api/alexa/smart_home`.

## Setup

**→ [Read the full setup guide](docs/SETUP.md)**

Quick start: Create a Smart Home Skill in the [Amazon Alexa Developer Console](https://developer.amazon.com/alexa/console/ask) and copy your **Skill ID** (format: `amzn1.ask.skill.xxxx`), then follow [docs/SETUP.md](docs/SETUP.md) for step-by-step instructions covering Home Assistant config, AWS Lambda deployment, account linking, and testing.

## Config

`cp config.json.example config/config.json` (gitignored) and edit:

| key | meaning |
|---|---|
| `url` (or `ha_url`) | Home Assistant base URL; a trailing `/api` and `/` are stripped |
| `bearer_token` | long-lived access token |
| `ssl_client` | optional `{"cert": "client.pem", "key": "client.key"}` client certificate; omit or leave empty to disable |
| `debug` | verbose logging |

`ssl_client` paths are relative to the `config/` directory (absolute paths also work). Put the certificate and key files in `config/` so they are packaged with the deploy (`serverless.yml` only ships `config/**`). Both must be set, and `npm run validate` (and startup) fails if either file is missing.

**Environment variable:**

| var | meaning |
|---|---|
| `ALEXA_SKILL_ID` | Skill ID from Amazon Developer Console (required for deployment) |

## Deploy

```bash
export ALEXA_SKILL_ID=amzn1.ask.skill.xxxx
npm run deploy
```

Override region:

```bash
npm run deploy -- --region us-east-1
```

| npm script | behavior |
|---|---|
| `npm run deploy` | deploy with defaults: `region=eu-west-1` |
| `npm run remove` | remove stack |
| `npm run logs` | tail function logs |

## Tests

```bash
npm test
```
