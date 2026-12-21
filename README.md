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

Enable Developer Mode and configure the target using the [LG webOS CLI guide](https://webostv.developer.lge.com/develop/tools/cli-dev-guide). The default device alias is `myTV`. Set `WEBOS_DEVICE` to use another profile. For authenticated TV access, follow the [provisioning steps](docs/guide.md#traffic-and-credentials) before packaging.

> [!IMPORTANT]
> **`npm run package` also installs the IPK on the configured TV.** Launching is separate. Keep personal IPKs private because they can contain home coordinates and a local aircraft index.

| Command | Purpose |
| --- | --- |
| `npm run package` | Build in `dist/` and install on the TV |
| `npm run install:tv` | Retry installation of the existing build |
| `npm run launch:tv` | Open Airspace on the TV |

## Development

Run `npm test` with Microsoft Edge installed, or set `AIRSPACE_BROWSER=chrome`. Tests use scripted service responses and a fresh browser profile. They exercise remote navigation, rendering, storage failures, rate limits, speech and an hour of simulated Ambient playback.

- [App](app/) · Dashboards, controls, original aircraft and local artwork
- [webOS service](service/com.ncoll.flightradarwebos.service/) · Flight data, credentials and story generation
- [Operating and development guide](docs/guide.md) · Setup, privacy, data sources, credits and troubleshooting
- [Story artwork](docs/story-art.md) · [Runway artwork](docs/runway-cats-art.md) · [Implementation worksheet](docs/worksheet.md)
