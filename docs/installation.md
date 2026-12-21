# Install Airspace on an LG webOS TV

[Back to Airspace](../README.md) · [Claude Code](#install-with-claude-code) · [Manual CLI setup](#install-with-the-lg-cli) · [API keys](#add-or-change-api-keys)

You need a supported LG webOS TV, a computer on the same network and an LG Developer account. **No flight data or AI key is required to try Airspace.** The TV pairing passphrase is separate from both API keys.

## Install with Claude Code

Clone this repository and open its folder in Claude Code. If you trust the checkout, ask Claude Code in full access mode to run the included [installation skill](../.claude/skills/install-airspace/SKILL.md). You can paste this directly into Claude Code.

```text
/install-airspace Install Airspace on my LG webOS TV using the alias myTV.
Install Node 24 if needed and the project's pinned LG webOS CLI.
Guide me through Developer Mode and private pairing. Start with sample
traffic, preserve any existing keys, build and install the app, verify
the installed version and leave the TV's current app open.
```

For optional live accounts, add “Set up OpenSky and OpenAI using the private file paths I provide.” Give Claude **paths only**. Enter the TV passphrase in your local terminal. Full access lets Claude run commands on your machine. You can also use normal approval mode and review each command. See [Claude Code project skills](https://code.claude.com/docs/en/skills).

## Install with the LG CLI

**1. Install the tools.** Install [Node.js 24](https://nodejs.org/en/download) and Git. In a terminal with access to this repository, run the following. Skip the first two lines if you are already in the checkout.

```sh
git clone https://github.com/bts-ncollins/airspace-lg-webos-flight-tracker.git
cd airspace-lg-webos-flight-tracker
npm ci --include=dev
npx --no-install ares-install --version
```

This installs the pinned `@webos-tools/cli` locally. Run all remaining commands from the project root. On Windows, use `npm.cmd` and `npx.cmd` if PowerShell blocks the script launchers.

**2. Prepare the TV.** Install **Developer Mode** from the LG Content Store, sign in with your LG Developer account and enable **Dev Mode Status**. After the TV restarts, reopen Developer Mode and note the TV’s IP address. Keep the developer session active. See [LG’s Developer Mode guide](https://webostv.developer.lge.com/develop/getting-started/developer-mode-app).

**3. Pair once.** Run the device setup wizard. Skip adding a device if you already have a working profile.

```sh
npx --no-install ares-setup-device
```

Choose **add**. Use the name `myTV`, the TV’s IP address, port `9922` and SSH user `prisoner`. Save the profile. Turn on **Key Server** in the TV’s Developer Mode app, then run

```sh
npx --no-install ares-novacom --device myTV --getkey
npx --no-install ares-device --device myTV --system-info
```

Type the passphrase shown on the TV when prompted. If you use another alias, replace `myTV` in the CLI commands and set `$env:WEBOS_DEVICE = 'yourAlias'` in PowerShell or `export WEBOS_DEVICE=yourAlias` in Bash for the entire session.

**4. Optional account setup.** If you plan to use OpenSky or OpenAI credentials, run these two commands **before building**. They check the private transfer path and bind the build to this TV’s installer signing key. Only the public part is copied into the project. Repeat this step when switching TVs.

```sh
node scripts/provision-opensky.mjs --check
node scripts/transfer.mjs public
```

**5. Build and install.** This one command builds the IPK and automatically calls LG’s installer against the selected TV.

```sh
npm run package
```

> [!IMPORTANT]
> A successful build starts installation immediately. Check the target first. Personal IPKs in `dist/` can contain home coordinates and a local aircraft index. Keep them private.

**6. Verify and launch.** Check for `com.ncoll.flightradarwebos` in the installed apps. The second command opens Airspace and replaces the current foreground app.

```sh
npx --no-install ares-install --device myTV --list
npm run launch:tv
```

<details>
<summary>Install an existing IPK directly with ares-install</summary>

For the 1.1.1 build, the equivalent LG CLI commands are below. Substitute the actual filename in `dist/` for newer versions. Skip installation if the package command already succeeded.

```sh
npx --no-install ares-install --device myTV dist/com.ncoll.flightradarwebos_1.1.1_all.ipk
npx --no-install ares-launch --device myTV com.ncoll.flightradarwebos
```

For a bound build, run `node scripts/transfer.mjs install` after the direct install and before launching. Alternatively, `npm run install:tv` retries installation and includes the account sync.

</details>

## Add or change API keys

Start with the optional account setup in step 4 and complete the install. If you skipped that step, repeat steps 4 and 5 once. Each service is independent.

| Service | What to obtain | File outside the checkout |
| --- | --- | --- |
| [OpenSky](https://openskynetwork.github.io/opensky-api/rest.html) | Sign in to OpenSky, create an API client in your account and download its credentials. | `opensky.json` containing `client_id` and `client_secret`. Use the client credentials, not your login password. |
| [OpenAI](https://platform.openai.com/api-keys) | Create a project API key with access to the configured model. Generation may incur charges. | `openai-key.txt` containing only the key on one line, without quotes or JSON. |

Store the files where only your account can read them. These examples use a private folder called `.airspace` in your home directory. Run only the command for the service you want. Never paste secrets into chat, the command line or a tracked file.

**PowerShell**

```powershell
Get-Content -Raw -LiteralPath "$HOME/.airspace/opensky.json" | node scripts/provision-opensky.mjs
Get-Content -Raw -LiteralPath "$HOME/.airspace/openai-key.txt" | node scripts/provision-opensky.mjs --openai
```

**Bash or zsh**

```sh
node scripts/provision-opensky.mjs < "$HOME/.airspace/opensky.json"
node scripts/provision-opensky.mjs --openai < "$HOME/.airspace/openai-key.txt"
```

The scripts send credentials over the paired connection and sync the installed service. On the TV open **Blue → Connections**. For live flights select **Blue → Use live OpenSky traffic** and look for **Account** after the first successful refresh. **Anonymous** works without credentials. For OpenAI look for **Model accessible**. Desktop environment variables do not configure the TV.

To rotate a key, repeat its provisioning command. To remove OpenSky access use `node scripts/provision-opensky.mjs --remove`. To remove OpenAI access use `node scripts/provision-opensky.mjs --openai --remove`. Verify the result in Connections.

### Credential storage and recovery

The provisioning tool uses Developer Mode SSH and stores the JSON outside the IPK in `/media/developer/apps/usr/palm/services/.com.ncoll.flightradarwebos/opensky.json`. The directory is mode 0700 and the file is mode 0600. These permissions restrict access to the Developer Mode account and privileged processes. Other code running under that same account can read it. Only use trusted development packages on the TV.

The installer signs and encrypts the account transfer to the TV service, which stores its own private copy. If only the account sync failed, retry `node scripts/transfer.mjs install`. Credentials can persist across updates. Remove them before transferring the TV or disabling Developer Mode.

## Optional desktop credentials

For [local development](../README.md#run-locally), set these environment variables before starting the development server. They stay on the computer.

- **OpenSky** — `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET` enable authenticated requests. Anonymous live traffic also works.
- **OpenAI** — `AIRSPACE_OPENAI_API_KEY` enables paid generation with `gpt-6.2-sol`. Review [usage limits and caching](guide.md#storyteller-and-postcards) before enabling automatic stories.
