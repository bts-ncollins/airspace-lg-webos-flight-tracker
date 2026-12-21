# FlightRadarWebOS

## Project workflow

- Keep the slice results in `docs/worksheet.md` current. The original vector A350 in `app/fleet/a35k.js` is the approved artwork benchmark.
- Use `npm run package` for IPK builds. The owner requested automatic installation after each successful build on the T3WebOS developer target `myTV` (LG OLED55C4). The postpackage hook performs the install. Keep launching separate.
- The owner's Home coordinates are in ignored `app/home.local.js`. Keep this file and personal IPKs private. Avoid printing raw device lists, which can include pairing codes.

## Agent skills

- Use `.agents/skills/webos-tv-app/SKILL.md` for LG webOS TV app architecture, D-pad interaction, performance, packaging, and device development.
- Use `.agents/skills/antialgorithm/SKILL.md` for open creative decisions such as visual direction and interface design.

Claude skill links are mirrored from `.agents/skills` in `.claude/skills`.

## Documentation tools

- Use the available Context7 MCP to check current library and framework documentation before implementing code that depends on a library API.
- For emulator or simulator interaction, use the available T3 Code device tools and keep snapshots/screenshots visible for review.
