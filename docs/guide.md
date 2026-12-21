# Airspace operating and development guide

Airspace draws a north-up radar and original aircraft profiles on a 1920 × 1080 webOS graphics surface. Radar, Portrait and Ambient share the same traffic, location and filters. The app is intended for personal use on the LG C4. See the [worksheet](worksheet.md) for installation and verification evidence.

The app uses Europe/London for reporting times, daily summaries, artwork changes, night mode and replay dates, regardless of the TV's region. Times follow GMT in winter and BST in summer. Postcards retain a separate airport-local comparison. OpenSky requests and elapsed durations use absolute timestamps.

## Getting started

The first launch uses **Sample traffic**. Press **Blue → Use live OpenSky traffic** to request a snapshot. If the top right shows OpenSky and a GMT or BST timestamp, the live feed is selected. **Account** confirms an authenticated request, while **Anonymous** uses the public allowance. Blue shows the interval and remaining credits when OpenSky supplies them. Press **Green → Ambient** to try it immediately. Press an arrow to return.

| Remote | Keyboard | Action |
| --- | --- | --- |
| Red | R | Flights and radar |
| Green | G | Preview all ten dashboards, or close the switcher |
| Yellow | Y | Manage saved locations and startup choice |
| Blue | B | Source, coverage, filters, Portrait and Ambient, reduced motion |
| Hold OK | Hold Enter | Open the main menu without colour keys |
| Up / Down | Up / Down | Select a flight on radar or change the Portrait composition |
| Left / Right | Left / Right | Change radar range or browse Portrait subjects |
| OK | Enter | Open flight details, reveal Portrait information or confirm a choice |
| Back | Escape | Cancel a panel or return to radar from Portrait |

On radar, point at a flight or choose a board row to see its details. Each row shows the airline and journey when available. Routes are callsign matches. OK shows reported coordinates, altitude readings, vertical rate, squawk and position source when available. The cottage marks the active radar centre. Use **Pin in Portrait** to follow it. The wheel moves through flights. Clicking open radar space opens coverage. In a menu, arrows move focus. In the Portrait editor, use Left and Right on the top row to choose the settings page, then Up and Down to move between settings. Left and Right change each value. Green saves and Back discards.

### Sky Quiz · Flight Academy

Choose Green → Sky Quiz. Move up and down with the remote and change Mode, Pilot or Topic with Left and Right. Solo has five rounds. Family Flight Night and Team Cockpit give Little Explorer, Flight Cadet, World Traveller and Plane Spotter two turns each. Pass the remote on Ready. Ambient reveals answers automatically. Each pilot has a flight passport and a separate difficulty for each topic. Read aloud prefers a local English system voice. If none is available, fails or stalls on startup, it plays speech generated locally by the bundled British English voice. This works without a network connection and does not use the AI allowance. Ambient quiz mode stays silent.

Planes, World, Overhead, Science, Size, Detective and Cats work offline. Overhead freezes the current observation during each question. UK displays use miles, mph, feet, inches and metres. Playing Sky Quiz automatically requests batches of up to four scored questions from GPT-6.2-SOL using topic and difficulty, including during practice and Ambient quiz play. Questions already displayed stay fixed. The local bank fills gaps while requests run or when the service is unavailable. Generated questions are labelled AI QUESTION. Answers can contain mistakes. Overhead is always calculated locally. The optional AI explain button sends the question, correct answer, short fact and reading band to OpenAI, including in practice mode. It uses the shared generation allowance and saves the last 40 packs locally. Two bonus questions are for discussion and do not change the score.

### Family dashboards

Press Green from any dashboard. Move across the two columns to preview a view and see its controls. OK opens it. Back or Green cancels without losing the current activity. Red returns to Radar.

Storyteller uses the reading level in Blue settings. Sky Quiz offers five rounds and uses practice flights when the sky is quiet. Cat Mode has Aristotle and Primrose watching the runway. Flight and Cat Chat show origin and destination, airline, flight number, callsign and measurements when available. Cat Chat shuffles 30 original conversations and one flight-aware or quiet-sky exchange. Each conversation lasts 30 seconds. The library works offline and needs no AI credits. Use Up or Down to choose a cat or activity, OK to play and Left or Right to browse flights. Treat alternates between cats. Start Yarn, then press OK when the paw appears to return the ball. The view button cycles Flight, Cat chat and Art only. In Cat chat, press Down once from the view button and OK to switch Voices on or off. Aristotle and Primrose take turns speaking the captions using separate offline voices. Voices start off and the TV remembers this choice independently of Sky Quiz. Display choice and best rally are saved. The coastal backdrop is original ImageGen artwork.

Bedtime Report is an evening bulletin hosted by Aristotle and Primrose. It counts unique aircraft observed today at the active location while Airspace had live traffic. Left and Right change stories. Up and Down choose controls. OK starts or pauses playback with the centre button focused. The two offline voices start automatically each time you open the report. Press 1 or choose Sound to mute or unmute this edition. Clips provide commentary and the total count. The callsigns, distances, altitude and times appear on screen. Rebuild the optional clips with scripts/bulletin.ps1 on Windows. Flight atlas opens saved postcards by country. Occasional stories in Ambient are off by default. Enable them in the Ambient settings for a brief story every two and a half minutes.

### Postcard flight times

Postcards show aircraft type and the local date and time at each airport alongside UK time (Europe/London). The album keeps the original flight for each of the latest 400 distinct destinations. When local storage fills up, regenerable story copies are evicted first. A warning identifies changes that could not be saved. A dash means unavailable. Older cards lack the position needed to calculate times.

New cards estimate take-off and landing at the time the flight was spotted. These are rough estimates using great-circle distance, cruise speed and slower climb and approach speeds, rounded to five minutes. They cannot account for diversions, winds, holds or delays. On first viewing a recent card the app makes at most one OpenSky track request for the aircraft and observation time. “Took off” uses the first airborne report after a nearby ground report within 90 seconds at the origin. The app stores the resulting times locally. Sample times are illustrative.

The offline airport index uses [airportsdata](https://github.com/mborsetti/airportsdata), including its [licence](../app/airports-LICENSE.txt). Rebuild with `python scripts/import-airports.py`.

### Locations and traffic

Home starts at 25 miles with all eight sectors enabled. The centre comes from the ignored `app/home.local.js` in the personal IPK. A checkout without that file defaults to Heathrow. Yellow lets you add a postcode or decimal latitude and longitude, rename a location or set it as the startup choice. A postcode lookup sends that postcode to [Postcodes.io](https://postcodes.io/docs/postcode/lookup/). Live requests send the bounding box to [OpenSky](https://openskynetwork.github.io/opensky-api/rest.html). The app retains profiles and settings in local storage on the TV. Clearing app data or reinstalling can reset them.

In **Tracking area**, Left and Right move around the compass, OK toggles a sector and Up and Down adjust the radius. Green or holding OK saves the preview. You can also click sectors, use the wheel over the compass for range and click Save. Sector and filter changes are local. Default altitude limits are 500–45,000 feet. Ground traffic starts hidden. Aircraft without a reported altitude remain eligible. The ground switch bypasses altitude limits for ground contacts. Category filters still apply.

The board sorts by distance. The amber marker is selected. The extra white ring indicates an airborne contact within one mile. A square indicates ground traffic and a circle indicates missing heading. Trails retain up to four reports from the last five minutes. An ≈ marks a position estimated from speed and track for up to 15 seconds, then held until the next report. Approaching uses changes in distance when there is history, otherwise the reported track. Positions can be delayed, incomplete or missing. Do not use this display for navigation.

### Artwork and OLED settings

- **Blue → Portrait & Ambient → Sky artwork** changes both views for the current location. Moon chase uses gold ink, Frost uses pale blue and Plain restores the original aircraft presentation. In the two illustrated skies a paper plane loops between the constellations of Aristotle and Primrose. The sky changes with the lead aircraft. The crescent is decorative. Gentle movement controls the animation, and Reduce motion overrides it. Ambient stays black when empty. You can hide all text independently of the artwork.
- Portrait has Solo, Passing Sky and Tail Gallery. Solo can frame a full profile, flight deck, wing or tail. Select Nearest, Approaching, Overhead, Rotation, Pinned or Fleet. A pin falls back to the nearest aircraft when its subject leaves. Fleet uses reference aircraft even without live traffic.
- Set information to None, Minimal, Standard, Detailed or Custom. Custom lets you choose individual fields. Portrait with None hides hints and captions. OK temporarily reveals details. Each location stores its own appearance and selection settings.
- Ambient starts after two minutes of inactivity by default. The default Nearby composition places the closest eligible aircraft near the centre. Up to five more fan outward by distance rank. Position indicates rank, not compass bearing. Set the maximum from one to six on the Ambient page. The Nearby fields page lets you hide all text or toggle flight number, origin, destination, altitude, ground speed, distance and aircraft type independently. Aircraft type appears by default when known. Existing artwork-only profiles stay text-free. Black, 70% brightness and gentle movement are the defaults. You can disable automatic entry, rotate compositions, use a night schedule or change the interval. With no eligible flights, the default is a completely black canvas. Wake the dashboard to check feed status.
- Reduce motion disables position estimates, movement and crossfades. The app respects the browser reduced-motion preference too.

For live route matching, the service sends airline-style callsigns to [ADSBDB](https://www.adsbdb.com/). The service caches matches and sends no location or OpenSky credentials with those lookups. Airport pairs are callsign matches and can differ from today's actual route. Radar shows “Route unavailable” for missing journeys, Ambient leaves missing airports blank and the callsign substitutes for an unavailable flight number. Offline examples use illustrative routes.

### Storyteller and Postcards

Green opens the gallery. Choose Storyteller for an illustrated six-page flight story. Choose Postcards for a collection of destinations seen in route matches. Postcards and Flight Atlas share 36 offline travel illustrations generated with ImageGen. A dated airport stamp and printed title frame each scene. The artwork is illustrative. Existing cards pick up the new artwork by airport code. Destinations outside the collection use the earlier vector scenes or runway approach. Sample mode has its own offline stories and five example cards, separate from the live collection.

Left and Right or the Magic Remote wheel turn Storyteller pages or browse Postcards. Up and Down move between controls and OK activates one. Play advances Postcards every 10 seconds. In Storyteller, each page lasts 15 seconds. After six pages the next aircraft appears. Use Previous flight and Next flight to skip ahead, or Scenery to change the illustration without changing the story. The Ambient drawer has manual page turns. Controls hide after six seconds. Back closes the dashboard. In Ambient, OK opens a side drawer over the aircraft. Back returns to the same Ambient view. Radar flight details also offer **Tell me about this flight**.

To change what plays automatically, open Blue → Portrait and Ambient → Ambient → Idle dashboard. The normal Ambient composition stays selected by default. Choosing Storyteller or Postcards allows automatic requests when idle. Radar makes no automatic story requests. Ambient requests stories only when occasional stories are enabled.

In live mode the app looks up airline callsigns for the current six radar rows or nearest six visible flights in Portrait through ADSBDB and keeps one card per matched destination airport in local storage. The collection is shared across saved locations. Card dates reflect when the app first saw the route. Callsign records may be stale and a match is not proof of arrival.

Live story and postcard text uses the [OpenAI Responses API](https://developers.openai.com/api/docs/quickstart) with storage disabled for responses. Story requests include reading band, an optional fixed question, aircraft type, rounded altitude and speed and matched destination details. The TV does not send home coordinates, callsign, registration or personal details to OpenAI. AI-generated text can contain errors. When generation fails the display falls back to offline aviation facts or the recorded destination. Browsing the collection works without an OpenAI key.

Storyteller and postcards use `gpt-6.2-sol`. The app allows 500 successful new generations per rolling 24 hours across views. Failed requests and cache hits do not use this allowance. The service separately limits attempts to six per minute and 500 per rolling 24 hours, including failed generation attempts. The TV service stores request windows and cooldowns across restarts. Access tokens stay in memory. Automatic stories and postcard rotations can only use the first 100 attempts in the same window. Ambient Quiz uses local questions. After a damaged limits record, the service keeps a private diagnostic copy and pauses flight requests for 15 minutes and paid generation for 24 hours. These limits cannot guarantee a billing total. Generated postcards persist with the album. No image API is used.

For developer testing only, the local server accepts `AIRSPACE_OPENAI_API_KEY`. To provision a private key on the TV, pipe the key from a protected source to `node scripts/provision-opensky.mjs --openai`. The `--openai --check` option tests the transfer with a marker and `--openai --remove` deletes only the OpenAI credential. OpenAI uses a separate `openai.json` beside the OpenSky file with the same Developer Mode account restrictions. Never paste a key into the shell command or chat.

### Traffic and credentials

The app polls only while visible. A small anonymous area normally refreshes every four minutes. A standard authenticated area starts at 24 seconds and higher allowances can reach 15 seconds. Large areas and low credits slow the feed. Cached data can be reused on returning to a location. After five minutes, expired snapshots are removed. An authentication failure, outage or rate limit is reported separately from an empty sky.

For local development use Node 24, `npm ci`, then `npm run dev` and open http://127.0.0.1:9527. Set `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET` in the server environment for authenticated requests. These variables stay on the development machine.

For optional TV authentication, the private provisioning tool accepts piped OpenSky JSON with `clientId` and `clientSecret` or their snake_case equivalents. Keep the JSON outside this checkout. On Windows, with an existing private file, run `Get-Content -Raw -LiteralPath $privateFile | node scripts/provision-opensky.mjs`. Never paste credentials into a command, commit them or put them in the package. Run `node scripts/provision-opensky.mjs --check` to test the protected transfer with a harmless marker. The tool uses Developer Mode SSH and stores the JSON outside the IPK in `/media/developer/apps/usr/palm/services/.com.ncoll.flightradarwebos/opensky.json`. The directory is mode 0700 and the file is mode 0600. These permissions restrict access to the Developer Mode account and privileged processes. Other code running under that same account can read it. Only use trusted development packages on the TV. For initial personal setup, run `node scripts/transfer.mjs public` after provisioning, then `npm run package`. The ignored installer.pub binds the package to the TV installer signing key. After installation and on credential changes the installer signs and encrypts the accounts for the running Luna service, which stores its private copy under its own UID. Run `node scripts/transfer.mjs install` to retry. Blue → Connections checks model access and account configuration. Check the Account indicator after a successful live refresh. Use `node scripts/provision-opensky.mjs --remove` to return to anonymous access and verify synchronisation. Remove credentials before transferring the TV or disabling Developer Mode. The credentials can persist across package updates.

## Development and maintenance

Run `npm test` to exercise the client against scripted responses and the app against local data in headless Microsoft Edge. Set `AIRSPACE_BROWSER=chrome` to use Chrome, or `AIRSPACE_CAPTURE=1` to retain local review images under dist. Tests use a fresh browser profile and spend no credits.

The original vectors are in [app/fleet](../app/fleet). Aircraft types select a family and proportions. Registration matches take priority, followed by operator and supported callsign prefixes. Inferred operators are labelled in flight details. The illustrations are representative and special liveries may differ. No third-party artwork is bundled.

The optional personal index uses [tar1090-db](https://github.com/wiedehopf/tar1090-db) for aircraft types and registrations and [PlaneSlate](https://github.com/PlaneSlate/liveries) for confirmed operator assignments. Run `npm run aircraft:import` with Python 3.9+ to regenerate the ignored binary. The importer pins sources and verifies checksums. To update it, review the data format and usage terms, then update the pinned versions and checksums together. The app works without the index. Keep the index and personal IPKs private.

## Build and install

**`npm run package` installs the successful build on the configured TV automatically.** This project uses the existing Developer Mode device `myTV`. Set `WEBOS_DEVICE` to override it. The versioned IPK is in `dist/`. A failed installation is reported separately from packaging.

- Turn on the target TV and check Developer Mode before installing. The package script does not control power.
- `npm run install:tv` retries installation of the existing package.
- `npm run launch:tv` opens Airspace on the TV and interrupts the foreground app.

Use the [LG CLI guide](https://webostv.developer.lge.com/develop/tools/cli-dev-guide) to configure the TV profile and Developer Mode on a new machine. Keep device keys and passphrases outside the project.

### Runway cats

Green → Runway cats opens the viewing terrace. OK opens the airport list. Press Up from the first airport to search by city, name, IATA or ICAO code. Left and Right change flights. Hide details leaves the painting and aircraft alone. Press a key to restore controls. Cat Mode remains a separate dashboard.

The terrace defaults to Cardiff and remembers the airport independently of radar coverage. Live mode replays OpenSky departures from the previous two complete UK calendar days, in first-seen order. Destinations are estimates. The aircraft and flight details advance together every nine seconds. A landscape icon marks the [thirteen illustrated airports](runway-cats-art.md). All other airports keep the original terrace. The painted views, aircraft models, liveries and timing are illustrative. Sample flights are labelled when records are unavailable or live mode is off. The airport directory uses the same source and licence as the postcard index.

### Postcard storage

The TV keeps destination text in the local album for each reading level until the app data is cleared. Older postcards keep their existing text for the first level that reads them. A new reading level can request its own version. Storyteller requests one six-page book per new combination of flight, aircraft type, reading level and route, with up to 256 recent responses stored locally. Whole books replace earlier one-line responses on first use. Matching postcard entries can also retain books. Page turns, scenery changes, clock changes and new speed or altitude reports do not request a rewrite. New flights and reading levels can still use AI. Clearing app data clears the library. Reading cached text uses no generation allowance. An archived airport takes precedence if a callsign later changes route.

### Speech playback

Sky Quiz and Cat Chat use Web Audio for generated WAVs. The LG C4 rejects temporary WAV URLs in the media player. All voices use normal speed (1×), including native speech, offline quiz narration, both Cat Chat characters and Bedtime Report recordings. The quiz timers and dashboard rotations are unchanged.

### Offline quiz and cat voices

The predev, pretest and prepackage hooks build the local voice worker using [meSpeak 2.0.2](https://www.npmjs.com/package/mespeak) (GPL, Norbert Landsteiner, based on speak.js and eSpeak). Only the English voice is bundled. The app loads the engine on demand. The generated file is ignored by Git. Run `node scripts/quiz-voice.mjs` before opening index.html directly on a fresh checkout.

### Storyteller

Each book opens with a puzzle about the aircraft, explores its design history, visits the departure area, follows the history of the air link, visits the destination and ends with something to spot. Airport matches are estimates. Where a route is missing, the story can cover airfields or navigation instead. AI-generated historical details are not independently verified. The 35 [storybook scenes](story-art.md) are imaginative settings independent of the flight’s position. The aircraft and telemetry are separate from the backgrounds.
