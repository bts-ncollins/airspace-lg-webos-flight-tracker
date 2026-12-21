---
name: install-airspace
description: Install or update Airspace on an LG webOS TV from this checkout, including Node, the pinned LG CLI, pairing, optional OpenSky and OpenAI credentials, packaging and verification. Use when the user requests a TV deployment.
---

# Install Airspace

Run from the directory containing package.json and scripts/tv.mjs. Read docs/installation.md and scripts/tv.mjs. Treat the user's arguments as deployment preferences. Do not run TV commands for a dry run. For an update, preserve the existing target and keys unless explicitly asked to change them.

## Prepare the workstation

1. Check `node --version` and `npm --version`. Prefer Node 24. If missing, install the official Node 24 release using an available trusted package manager or version manager (for example, `nvm install 24` then `nvm use 24` with nvm-sh). On Windows use an official signed Node 24 installer or an installed Windows version manager. Do not replace an unrelated system runtime. If interactive elevation is unavoidable, hand that step to the user.
2. Run `npm ci --include=dev` from the repo. This installs the locked webOS CLI. Verify `node -p "require('./node_modules/@webos-tools/cli/package.json').version"` against package.json. Use the installation guide's local CLI commands. Do not install a conflicting global CLI.
3. Use the requested device alias, defaulting to `myTV`. Set WEBOS_DEVICE in every shell used by the installer. Check the existing target with `npx --no-install ares-device --system-info --device myTV` substituting the chosen alias. Capture output privately and report only success or failure. Never print raw device lists, host addresses, pairing codes or keys. If the target is ambiguous, confirm which TV before deployment.

## Pair if necessary

Have the owner enable Developer Mode on the TV and sign in themselves. If an alias already exists, repair its connection instead of replacing it. For a new device use `npx --no-install ares-setup-device` interactively, select add, use the TV IP, port 9922 and user prisoner. When interactive prompts cannot be handed over safely, ask the user to run the pairing commands in their own terminal. With Key Server enabled, use `npx --no-install ares-novacom --device myTV --getkey` and let the user enter the TV passphrase privately. Never accept it in chat. Verify again with ares-device. Stop on wrong target or unresolved SSH failure.

## Credentials and deployment

- Default to sample/anonymous use for a fresh installation. Never remove credentials on an update without a specific request. Use only requested credentials. Ask for paths to owner-provided files outside the project, never secret values. Pipe directly to the installation guide's provisioning commands, without logging, displaying, copying or reading their contents into chat. OpenSky takes OAuth client JSON. OpenAI takes a raw key. Never write secrets into Git, the app or the IPK.
- For personal provisioning, run `node scripts/provision-opensky.mjs --check` then `node scripts/transfer.mjs public` before packaging. This prepares the signing identity even on an empty TV. Refresh the public file when targeting a different TV. If installer.pub exists for another TV, do not use it for an anonymous build. Resolve the target and refresh the binding first. Check for a personal app/home.local.js before deploying to someone else's TV and exclude personal files from that build using a clean checkout.
- Run `npm run package` once. Its postpackage hook installs the IPK and synchronises any existing bound account. Wait for completion. If installation alone failed, fix connectivity and use `npm run install:tv`. If only account transfer failed, retry `node scripts/transfer.mjs install` after resolving the cause.
- After a bound install, pipe each requested credential separately as documented. The script syncs it immediately. Never use --remove as a recovery step. Distinguish package success from installation and account sync.
- Capture `npx --no-install ares-install --device myTV --listfull` privately. Filter for the exact app ID from app/appinfo.json and compare its installed version to the manifest. If requested, launch with `npm run launch:tv` and check Blue → Connections. Otherwise leave the foreground app alone. Report version, verified steps, any unverified credentials and precise recovery instructions if needed. Do not claim a live feed or AI generation was tested solely from installation.
