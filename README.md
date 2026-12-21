# Airspace for LG webOS

**Where’s that plane going?** Airspace turns the living-room TV into a flight tracker for the whole family. Pick an aircraft on the radar, follow its journey, or join Aristotle and Primrose on the airport terrace.

![Runway Cats at Preveza, with two cats watching a British Airways jet climb over the bay at sunset](docs/screenshots/runway-PVK.jpg)

[Run locally](#run-locally) · [Explore the dashboards](#ten-dashboards-one-remote) · [Install on a TV](#install-on-a-tv) · [Full guide](docs/guide.md)

Built for a **55-inch LG C4 OLED**. Airspace draws a 1920 × 1080 webOS interface on the 4K panel. The aircraft are [original vector illustrations](app/fleet/). All screenshots here are browser captures of the app using sample traffic.

## Start with the sky above you

![Airspace radar centred on Heathrow with a selected London to Vancouver flight and a board of nearby aircraft](docs/screenshots/radar.jpg)

Save a UK postcode or coordinates, choose a **5–100 mile radius**, then switch any of eight compass sectors on or off. Each location remembers its own coverage. Select a flight to see its airline, route, aircraft type, altitude and speed where available. Open the details for vertical rate, squawk and position source.

With the remote down, **Ambient** follows up to six aircraft nearest the radar centre. Choose the fields you want, or hide every label and let the aircraft cross an OLED-black sky.

![Six illustrated aircraft at different distances against a black sky with a crescent moon and cat constellations](docs/screenshots/ambient.jpg)

## Ten dashboards, one remote

**Radar** and **Ambient** share the same traffic. Press **Green** to explore the other eight views. Select any screenshot to see it at full resolution.

| Follow a flight | Explore its destination |
| --- | --- |
| [![Portrait showing three aircraft tails and their liveries](docs/screenshots/tails.jpg)](docs/screenshots/tails.jpg) | [![Vancouver postcard with a harbour illustration and flight times](docs/screenshots/postcards.jpg)](docs/screenshots/postcards.jpg) |
| **Portrait** · Pin a favourite, compare tail designs or watch aircraft pass by. | **Postcards** · Collect destinations and compare airport-local times with UK time. |
| [![Storyteller showing an Emirates A380 over snowy peaks](docs/screenshots/story.jpg)](docs/screenshots/story.jpg) | [![Flight Atlas gallery of illustrated destinations](docs/screenshots/atlas.jpg)](docs/screenshots/atlas.jpg) |
| **Storyteller** · Read a six-page story about the aircraft, route and places along the way. | **Flight Atlas** · Browse the places your passing aircraft have connected you to. |

| Pass the remote | Settle in for the evening |
| --- | --- |
| [![Sky Quiz with the Little Explorer pilot selected](docs/screenshots/quiz.jpg)](docs/screenshots/quiz.jpg) | [![Aristotle and Primrose presenting the Bedtime Report](docs/screenshots/bulletin.jpg)](docs/screenshots/bulletin.jpg) |
| **Sky Quiz** · Play solo or as a family, from Little Explorer to Plane Spotter. | **Bedtime Report** · Join two feline newsreaders for the day’s highlights. |
| [![Pixel-art cats watching a flight against the evening skyline](docs/screenshots/cats.jpg)](docs/screenshots/cats.jpg) | [![Runway Cats watching a departure in Dubai](docs/screenshots/runway-DXB.jpg)](docs/screenshots/runway-DXB.jpg) |
| **Cat Mode** · Meet the pixel-art crew, follow flights and turn on Cat Chat. | **Runway Cats** · Pick an airport for a painted terrace view. Live mode replays recent departures. |

## Run locally

Use **Node.js 24** and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open [127.0.0.1:9527](http://127.0.0.1:9527). **Sample traffic works without a TV or API keys.** A fresh checkout starts at Heathrow. Try **G** to open the dashboard switcher or **Y** to add a location.

| TV remote | Keyboard | Action |
| --- | --- | --- |
| Red | R | Return to radar |
| Green | G | Browse dashboards |
| Yellow | Y | Manage locations |
| Blue | B | Change settings, filters and traffic source |
| Arrows | Arrow keys | Move focus, select aircraft or adjust range |
| OK / hold OK | Enter / hold Enter | Select / open the main menu |
| Back | Esc | Close a panel or return |

### Live data and optional services

- **Flights** — Choose **Blue → Use live OpenSky traffic**. [OpenSky](https://openskynetwork.github.io/opensky-api/rest.html) supports anonymous access. For authenticated development, set `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET` in the server environment before starting it.
- **Routes and locations** — [ADSBDB](https://www.adsbdb.com/) matches callsigns to routes. [Postcodes.io](https://postcodes.io/) converts UK postcodes to coordinates. Routes may be missing or incorrect, and estimated times are labelled. UK times follow GMT and BST.
- **Stories and quizzes** — Set `AIRSPACE_OPENAI_API_KEY` in the development server environment to enable optional paid generation. The configured model is `gpt-6.2-sol`. Sample stories, local questions and offline speech work without a key. See [usage limits and caching](docs/guide.md#storyteller-and-postcards) before enabling automatic stories.

## Install on a TV

You need a supported LG webOS TV, a computer on the same network and an LG Developer account. **No flight data or AI key is required to try Airspace.** The TV pairing passphrase is separate from both API keys.

### Option A · Ask Claude Code

Clone this repository and open its folder in Claude Code. If you trust the checkout, ask Claude Code in full access mode to run the included [installation skill](.claude/skills/install-airspace/SKILL.md). You can paste this directly into Claude Code.

```text
/install-airspace Install Airspace on my LG webOS TV using the alias myTV.
Install Node 24 if needed and the project's pinned LG webOS CLI.
Guide me through Developer Mode and private pairing. Start with sample
traffic, preserve any existing keys, build and install the app, verify
the installed version and leave the TV's current app open.
```

For optional live accounts, add “Set up OpenSky and OpenAI using the private file paths I provide.” Give Claude **paths only**. Enter the TV passphrase in your local terminal. Full access lets Claude run commands on your machine. You can also use normal approval mode and review each command. See [Claude Code project skills](https://code.claude.com/docs/en/skills).

### Option B · Install with the LG CLI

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

### Add or change API keys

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

To rotate a key, repeat its provisioning command. To remove OpenSky access use `node scripts/provision-opensky.mjs --remove`. To remove OpenAI access use `node scripts/provision-opensky.mjs --openai --remove`. Verify the result in Connections. See [credential storage and recovery](docs/guide.md#traffic-and-credentials).

## Development

Run `npm test` with Microsoft Edge installed, or set `AIRSPACE_BROWSER=chrome`. Tests use scripted service responses and a fresh browser profile. They exercise remote navigation, rendering, storage failures, rate limits, speech and an hour of simulated Ambient playback.

- [App](app/) · Dashboards, controls, original aircraft and local artwork
- [webOS service](service/com.ncoll.flightradarwebos.service/) · Flight data, credentials and story generation
- [Operating and development guide](docs/guide.md) · Setup, privacy, data sources, credits and troubleshooting
- [Story artwork](docs/story-art.md) · [Runway artwork](docs/runway-cats-art.md) · [Implementation worksheet](docs/worksheet.md)
