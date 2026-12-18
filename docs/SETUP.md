# haaska-js Setup Guide

This guide walks you through setting up **haaska-js**, a Node.js Lambda bridge between Home Assistant and Alexa Smart Home.

> This guide is adapted from the [haaska wiki](https://github.com/mike-grant/haaska/wiki), updated for the Node.js version with modern deployment via Serverless Framework.

## Prerequisites

Before starting, ensure you have:

### Tooling
- **Node.js 26** and npm (matches the `nodejs26.x` Lambda runtime; `.mise.toml` pins it)
- **AWS credentials** configured locally for the Serverless Framework (`aws configure`, SSO, or the `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` environment variables)

### Home Assistant
- **Version**: Home Assistant 0.78 or newer
- **API**: Enable the Alexa Smart Home API component in `configuration.yaml` (`api:` is already included in `default_config`):
  ```yaml
  api:
  
  alexa:
    smart_home:
  ```
- **Reachable URL**: Home Assistant must be reachable from the internet over HTTPS

### Network & Security
- **HTTPS/SSL**: Required by Amazon (non-negotiable). The Lambda calls your Home Assistant URL from the internet, so it needs a publicly trusted certificate.

Pick one way to expose Home Assistant:

- **Recommended: Cloudflare Tunnel** via the [Cloudflared app](https://github.com/homeassistant-apps/app-cloudflared). No port forwarding or dynamic DNS, and Cloudflare handles TLS. It can also enforce mutual TLS (client certificates) at Cloudflare; if you enable that, configure `ssl_client` (see Step 2). Requires a domain whose DNS is on Cloudflare; see the app's [docs](https://github.com/homeassistant-apps/app-cloudflared/blob/main/cloudflared/DOCS.md) and [Cloudflare's mTLS docs](https://developers.cloudflare.com/ssl/client-certificates/).
- **Port forwarding**: forward port 8123 (or your HA port) on your router, with [Let's Encrypt and DuckDNS](https://www.home-assistant.io/blog/2017/09/27/effortless-encryption-with-lets-encrypt-and-duckdns/) for the certificate and dynamic DNS.

> **Self-Signed Certificates**: Not supported. Use a trusted certificate such as Let's Encrypt. (`ssl_client` is for mutual TLS client certificates, not for trusting a self-signed server certificate.)

### Developer Accounts
- **Amazon Developer Account**: Free signup at [developer.amazon.com](https://developer.amazon.com)
- **AWS Account**: Free signup at [aws.amazon.com](https://aws.amazon.com) (Lambda free tier includes 1M requests/month)

**⚠️ Set up AWS billing alerts**: Go to [Billing Console](https://console.aws.amazon.com/billing/home) and set a budget, just in case.

---

## Step 1: Create a Long-Lived Token in Home Assistant

1. Log in to Home Assistant
2. Click your user icon (top left) → **Profile**
3. Scroll to "Long-Lived Access Tokens" → **CREATE TOKEN**
4. Name it `haaska` → **OK**
5. **Copy the token** and save it somewhere safe (you'll need it later)

---

## Step 2: Configure haaska-js Locally

1. Clone or download haaska-js:
   ```bash
   git clone https://github.com/inverse/haaska-js.git
   cd haaska-js
   ```

2. Copy the example config:
   ```bash
   cp config.json.example config/config.json
   ```

3. Edit `config/config.json`:
   ```json
   {
     "url": "https://your-home-assistant-url.com:8123",
     "bearer_token": "your-long-lived-token-here",
     "debug": false
   }
   ```

   | Key | Meaning | Required |
   |-----|---------|----------|
   | `url` | Your Home Assistant base URL (trailing `/api` and `/` are stripped) | Yes |
   | `bearer_token` | Long-lived token from step 1 | Yes |
   | `ssl_client` | Optional: `{"cert": "client.pem", "key": "client.key"}` mutual-TLS client certificate; files live in `config/`; omit to disable | No |
   | `debug` | Enable verbose logging | No |

4. Install dependencies:
   ```bash
   npm install
   ```

---

## Step 3: Set Up Login With Amazon

1. Go to [Amazon Developer Console](https://developer.amazon.com/home.html) → Sign in
2. Click **Login With Amazon** (top nav)
3. Click **Create a New Security Profile**
   - Name: `haaska` (or whatever you prefer)
   - Description: `haaska for my Home Assistant`
   - Privacy URL: `https://your-domain.com`
4. Click **Save**
5. Click the gear icon on your profile → **Web Settings**
6. **Copy your Client ID and Client Secret** and save them (you'll need these soon)
7. Keep this window open

---

## Step 4: Create an Alexa Smart Home Skill

1. Open a **new browser window** (keep Login with Amazon window open)
2. Go to [Alexa Developer Console](https://developer.amazon.com/alexa/console/ask)
3. Click **Create Skill**
   - Skill Name: `haaska`
   - Language: Choose your Alexa language (e.g., `English (US)`)
   - Model: Select **Smart Home**
   - Hosting: Select **Provision your own**
4. Click **Create Skill**
5. **Copy the Skill ID** (format: `amzn1.ask.skill.xxxxx...`) and save it
6. Keep this window open

---

## Step 5: Select the Correct AWS Region ⚠️ IMPORTANT

Amazon requires your Lambda function to be in a specific region based on your Alexa language:

| Alexa Language | AWS Region | `--region` |
|---|---|---|
| English (US), English (CA) | **US East (N. Virginia)** | `us-east-1` |
| English (UK), English (IN), French, German, Italian, Spanish | **EU (Ireland)** | `eu-west-1` |
| Japanese, English (AU) | **US West (Oregon)** | `us-west-2` |

Note the `--region` value for the next step. The default is `eu-west-1`.

---

## Step 6: Deploy to AWS Lambda

haaska-js uses the Serverless Framework (installed locally by `npm install`) for one-command deployment. It also creates the IAM role with CloudWatch Logs permissions for you.

1. Set your Skill ID as an environment variable:
   ```bash
   export ALEXA_SKILL_ID=amzn1.ask.skill.xxxxx
   ```

2. Deploy with the region from Step 5 (omit `--region` only for `eu-west-1`):
   ```bash
   npm run deploy -- --region us-east-1
   ```

   `deploy` first runs lint, `npm run validate` and `npm ci`. It fails if `ALEXA_SKILL_ID` is unset or `config/config.json` is missing or invalid.

3. Open the [Lambda console](https://console.aws.amazon.com/lambda/home) in that region, click the function `haaska-js-prod-haaska`, and **copy its ARN** (top right, like `arn:aws:lambda:us-east-1:123456789:function:haaska-js-prod-haaska`)

> **What just happened**: The Serverless Framework created your Lambda function, uploaded the code, configured it to trigger on Alexa Smart Home requests, and linked it to your Skill ID.

---

## Step 7: Link Lambda to Your Alexa Skill

1. Go back to the **Alexa Developer Console** window (from Step 4)
2. Under **Build** (left nav), scroll down to **Smart Home Skill Configuration**
3. Under **Default endpoint**, paste your Lambda ARN
4. Under **Endpoint regions**, check the region matching your Alexa language (from Step 5)
5. Paste the ARN into that region's field too
6. Click **Save**

---

## Step 8: Set Up Account Linking

This connects Amazon's login with your Home Assistant instance.

1. Scroll down on the Alexa Developer Console to **Account Linking**
2. Click **Setup Account Linking**
3. Fill in the following fields:

   | Field | Value |
   |-------|-------|
   | Authorization URI | `https://www.amazon.com/ap/oa` |
   | Access Token URI | `https://api.amazon.com/auth/o2/token` |
   | Client ID | Your Client ID from Login with Amazon (Step 3) |
   | Client Secret | Your Client Secret from Login with Amazon (Step 3) |
   | Client Authentication Scheme | `HTTP Basic (Recommended)` |
   | Scope | Click `+ Add Scope` and enter: `profile` |

4. Click **Save**
5. You'll see **Redirect URIs** listed. **Copy all of them** (usually 2–3 URLs)
6. Keep this window open

---

## Step 9: Add Redirect URIs to Login with Amazon

1. Go back to the **Login with Amazon** window (from Step 3)
2. Click **Edit** (bottom right)
3. Under **Allowed Return URLs**, click **Add another** until you have enough lines for all Redirect URIs from Step 8
4. Paste each Redirect URI into a separate line
5. Click **Save**

---

## Step 10: Test Your Setup

### In the Lambda Console

1. Go to [AWS Lambda Console](https://console.aws.amazon.com/lambda/home)
2. Click your `haaska-js-prod-haaska` function
3. Click **Test** (top right)
4. Create a test event and paste this JSON:

   ```json
   {
     "directive": {
       "header": {
         "namespace": "Alexa.Discovery",
         "name": "Discover",
         "payloadVersion": "3",
         "messageId": "1bd5d003-31b9-476f-ad03-71d471922820"
       },
       "payload": {
         "scope": {
           "type": "BearerToken",
           "token": "access-token-from-skill"
         }
       }
     }
   }
   ```

5. Click **Test** and you should see a green checkmark ✓
6. The response should list your Home Assistant devices

### In the Alexa App

1. Open the **Alexa app** (mobile or web)
2. Go to **Skills** → **Your Skills** → Search for your skill name
3. Click on your skill → **Enable**
4. Follow the Amazon login flow (you'll authorize with your Home Assistant)
5. After login, click **Discover Devices** (or say "Alexa, discover my devices")
6. Alexa should discover all your Home Assistant devices

---

## Step 11: Use Voice Commands

Once devices are discovered, try these:

- "Alexa, turn on the **living room light**"
- "Alexa, set the **kitchen light** to 50 percent"
- "Alexa, unlock the **front door**"

---

## Troubleshooting

### Lambda test fails or returns empty device list
- Check `config/config.json`: URL and token are correct
- Run `npm run logs` to see Lambda logs
- Verify Home Assistant's Alexa integration is enabled in `configuration.yaml`

### Devices don't appear in Alexa app
- Try **Forget All Devices** in Alexa app (Settings → Smart Home)
- Run **Discover Devices** again
- Ensure Home Assistant `emulated_hue` is **not** enabled (can cause duplicates)

### SSL/TLS certificate errors
- If using Let's Encrypt + DuckDNS, verify cert is valid: `openssl s_client -connect your-url:8123`

### Client certificate errors
- Ensure both `client.pem` and `client.key` files exist in `config/` directory
- Both files must be present and valid
- Run `npm run validate` to check for certificate issues

### Deploy fails, or Lambda doesn't trigger
- `npm run deploy` runs `npm run validate`, which fails if `ALEXA_SKILL_ID` is unset or `config/config.json` is missing or invalid
- Verify `ALEXA_SKILL_ID` environment variable was set before deploy
- Check Lambda function's trigger: should show Alexa Smart Home with correct Skill ID
- In Alexa Developer Console, verify Skill ID in Default endpoint matches

### Account linking fails
- Verify Redirect URIs are added to Login with Amazon's "Allowed Return URLs"
- Check Client ID and Client Secret match between both consoles

---

## Customization

### Custom Entity Names
In Home Assistant `configuration.yaml`, customize names displayed to Alexa:

```yaml
alexa:
  smart_home:
    entity_config:
      light.kitchen:
        name: Kitchen Lights
        display_categories: LIGHT
```

### Hide Entities from Alexa
```yaml
alexa:
  smart_home:
    filter:
      exclude_entities:
        - light.bedroom
        - sensor.temperature
```

---

## Deployment Management

| Command | What it does |
|---------|--------------|
| `npm run deploy` | Deploy or update your Lambda function |
| `npm run remove` | Delete the Lambda function and all resources |
| `npm run logs` | Stream recent Lambda logs (Ctrl+C to stop) |
| `npm run validate` | Check config and certificate files (also requires `ALEXA_SKILL_ID`) |

---

## Next Steps

- **Monitor logs**: `npm run logs`
- **Update config**: Edit `config/config.json` → `npm run deploy` again
- **Add client certificates**: Place `client.pem` and `client.key` in `config/` → add `ssl_client` to config → `npm run deploy`

---

## Need Help?

- [Home Assistant Community - haaska Tag](https://community.home-assistant.io/tags/c/third-party/haaska)
- [GitHub Issues](https://github.com/inverse/haaska-js/issues)
- [AWS Lambda Docs](https://docs.aws.amazon.com/lambda/)

