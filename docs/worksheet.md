# Airspace · TV feature worksheet

Personal LG C4 55-inch project. Use a 1920 × 1080 webOS graphics surface on the UHD panel. Radar and Portrait share one active location and one OpenSky feed. Use Postcodes.io for postcode lookup. Draw the fleet ourselves. PlaneSlate is an optional metadata source for personal use.

Record evidence in Result. A blank result means planned. The owner authorised installing each successful IPK build on the C4 using the T3WebOS alias myTV and waking that TV for installation whenever necessary. Launch is a separate action. Installation does not establish runtime behaviour.

## 1.1.0 · Moon chase

| Slice | Goal | Result |
| --- | --- | --- |
| 148 | Rework Ambient and Portrait | Added a hand-drawn crescent, flight-specific stars, two cat constellations and a looping paper glider. Choose gold Moon chase, icy blue Frost or Plain. The settings preview shares the artwork, and each location keeps its choice across both views. |
| 149 | Keep OLED black and motion controls | Tested empty Ambient at 100% opaque black and six-aircraft sample at 86.8% black canvas pixels in the release run. These are local pixel counts before compositing the moving glider. Checked glider position, dimming, cancellation, reduced motion, hidden fields and saved settings. |
| 150 | Install and verify | Full suite passed including the simulated hour and 80 local switches. Version 1.1.0 and night-sky.js verified on myTV. Service account provisioned. No remote launch or physical viewing test. |
| 151 | Storage and request limits | Latest 400 destinations, cache eviction, visible failed saves and persistent TV cooldowns. Restart, quota and anonymous account tests passed. |
| 152 | Importer and credential checks | Pinned airport data and licence reproduced. Simulated final replacement failure restored prior files. Vault tests cover owner, mode, links, expiry, replay and invalid signatures. |
| 153 | Dashboard and service boundaries | Explicit dashboard dependencies, count-based navigation and shared desktop and TV methods. Full 1.1.1 candidate suite passed including 2,100 quiz cases, 80 switches and one simulated hour. Opus confirmed the original eight fixes and graded C with two new findings. |
| 154 | Recovery and automatic stories | Added versioned and flushed limit writes, recovery holds, storage errors, local Ambient Quiz and a 100-attempt autoplay threshold. Full suite passed. The next C review identified idle entry and failure isolation gaps. |
| 155 | Idle playback and storage isolation | Live idle Storyteller sends an automatic first request. Radar and route cooldowns work in memory during storage failures while AI requires durable accounting. Disk failure, damaged read-only storage and idle entry regression tests passed. |
| 156 | Postcard retries and account writes | After a temporary track failure, preserve estimates and retry on a later visit. Recheck older unresolved cards within 30 days. Flush the new private account before replacement. Full suite passed including 429 recovery and simulated flush failure. |
| 157 | Connections diagnostics | Separate TV service availability, OpenSky credential errors, anonymous access, unreadable OpenAI keys and probe failures. Unreadable vault blocks legacy fallback. Full suite passed including service and browser diagnostics. |
| 158 | 1.1.1 release | Sixth independent Claude Code Opus 5.5 review graded A with zero findings across efficiency, resilience and architecture. Large files were sampled. Two additional service tests passed for account recovery and independent developer credentials. Installed 1.1.1 on myTV and provisioned the account. Verified version, service ping, OpenSky account configuration and GPT-6.2-SOL model access. No remote launch or live flight request. |
| 159 | GitHub documentation | Added 11 full-HD sample screenshots, README and linked operating guide. Checked local links, image dimensions and 24 ignore-rule cases in an isolated Git repository. Documentation only. |
| 160 | Installation guide and Claude Code | Added manual CLI pairing, build, install and key lifecycle instructions plus the install-airspace project skill. Clean staged export passed npm ci, local webOS CLI 3.2.6 verification and npm test. Skill metadata and README paths validated. No live TV changes. |
| 161 | Installation documentation | Moved CLI, Claude Code and API key setup into the [installation guide](installation.md). Updated README, operating guide and installer skill references. |

## 1.0.5 · Runway Cats in Preveza

| Slice | Goal | Result |
| --- | --- | --- |
| 146 | Illustrate Preveza (PVK, LGPZ) | Added [the Ionian terrace](runway-cats-art.md#pvk) to the picker. Both Preveza and PVK searches passed. Reviewed all 13 shortcut labels and the new scene with aircraft and captions locally. |
| 147 | C4 installation | Full suite passed. Confirmed 1.0.5 and all 13 airport images including PVK.jpg on myTV. Service provisioned. App left unlaunched. |

## 1.0.4 · Runway Cats at Gatwick, Dubai and Dublin

| Slice | Goal | Result |
| --- | --- | --- |
| 144 | Three more illustrated airports | Added LGW, DXB and DUB [scenes and prompts](runway-cats-art.md). Checked all 12 illustrated airports, icons and actual canvas draws, the standard BHX terrace and the full 7,714-airport directory. Reviewed the three new departure scenes locally. |
| 145 | C4 installation | Full suite passed. Verified 1.0.4 and all 12 JPEGs on myTV. Account provisioned. No app launch. |

## 1.0.3 · Cat Chat and flight details

| Slice | Goal | Result |
| --- | --- | --- |
| 141 | Expand Cat Chat | 30 new four-line conversations join the original flight-aware exchange. A shuffled round lasts 15½ minutes in uninterrupted playback. Checked 31 distinct selections and no repeat across the shuffle boundary. Works offline with or without flights. |
| 142 | Show the flight in Cat Mode | Flight and Cat Chat display the route, airline, flight number and callsign, with altitude, speed and distance. The visible aircraft gets priority for live route lookup. Checked sample, missing and partial routes plus Art only. |
| 143 | C4 installation | Full suite passed. Confirmed 1.0.3 and the new cat-chat.js library on myTV. Provisioning succeeded. App not relaunched. |

## 1.0.2 · Normal speech speed

| Slice | Goal | Result |
| --- | --- | --- |
| 139 | Restore speech to 1× everywhere | Sky Quiz uses 1× for both native utterances and offline synthesis. Cat Chat uses each character's base voice. Bedtime Report plays the original clips at 1×. Full suite passed, including rate checks for all three dashboards and the native fallback. |
| 140 | C4 installation | Verified 1.0.2 and speechSpeed=1 in the installed narrator on myTV. Account provisioned successfully. No app launch or speaker test. |

## 1.0.1 · UK time

| Slice | Goal | Result |
| --- | --- | --- |
| 136 | Show UK time throughout the app | Radar, details, Portrait, Runway Cats, story limits, Postcards, stamps and Bedtime Report use Europe/London. Ambient night settings and scene changes follow the UK clock. Postcards retain the separate airport clock. Empty-feed detection now uses report state. |
| 137 | Handle clock changes | Full suite passed with the dashboard browser set to Los Angeles. Verified both 2026 changes to the second, summer midnight rollover, and 47, 48 and 49-hour UK replay windows within the OpenSky request limit. |
| 138 | Install on myTV | Confirmed 1.0.1 installed, service account provisioned and Europe/London present in the installed clock module. No app launch. |

## 1.0.0 · Original worksheet review

All original slices 01–55 have implementations. Later changes supersede the original defaults where noted, including Nearby in Ambient, the ten-dashboard gallery and six-page Storyteller. The versioned sections preserve the evidence for each build.

The full local suite passed on the 1.0.0 source, including 2,100 quiz cases, 52 aircraft renders, the six-page story cache, all 35 backgrounds and the offline speech fallback. The display tests use the app's 1920 × 1080 graphics surface. They do not measure OLED light output.

The remaining in-room review is short. In Portrait, select Fleet and check the British Airways A350 in each framing. Open Green and check the Current label and focus from the sofa. In Ambient, check the unlit background and open a story with OK. Try the wheel and Back with the physical remote. This is a viewing check for the owner, separate from automated release checks.

## 0.1.0 · First C4 installation

Installed on OLED55C44LA, webOS SDK 9.2.4. The owner launched the app and confirmed live API traffic looked correct on the C4. Home uses a private centre. Portrait in this build was a static fleet study.

## 0.11.0 · Storyteller

| Slice | Goal | Result |
| --- | --- | --- |
| 132 | Tell a longer story | Six pages cover an opening puzzle, aircraft history, departure, route history, arrival and a spotting challenge. A local edition works without AI. |
| 133 | Reuse stories | Up to 256 recent responses in local storage, plus saved postcard books. Tested offline reload, shared requests, reading levels and changes to telemetry. |
| 134 | Rebuild the reading experience | Full-screen illustrated book with 15-second pages and a manual drawer. Checked extended text in both layouts. Decoded all 35 [scenes](story-art.md), including Aristotle and Primrose, with no extra AI requests. |
| 135 | Install and verify | Full suite passed. Verified version 0.11.0 and 35 artwork files on myTV. Live BAW117 service test returned an opening, five chapters and a postcard. Repeat returned cached true. TV UI not relaunched. |

## 0.10.12 · Runway cats airport scenes

| Slice | Goal | Result |
| --- | --- | --- |
| 129 | Double the departure speed | One 9-second clock drives both the aircraft and the flight caption. |
| 130 | Give nine airports their own artwork | [Illustrations and prompts](runway-cats-art.md) for CWL, LHR, BRS, CDG, JFK, AMS, MAN, EDI and MAD. The airport picker marks these with a landscape icon. Checked all nine selections and standard LGW, DXB and DUB views. All 7,714 entries retained. |
| 131 | C4 installation | Full suite passed. Timed a full local departure at 9.03 seconds. Verified 0.10.12 and all nine artwork files installed on myTV. |

## 0.10.11 · Bedtime Report sound

| Slice | Goal | Result |
| --- | --- | --- |
| 128 | Start with sound on | Local playback tests verified automatic narration at 1.5×, mute via 1 and Sound, and automatic sound on reopening. Full suite passed. Verified 0.10.11 installed on myTV. |

## 0.10.10 · Postcard slideshow

| Slice | Goal | Result |
| --- | --- | --- |
| 126 | Rotate Postcards every 10 seconds | Verified the 10-second boundary, Pause, Play, manual navigation resetting the timer and looping to the first card. Single-card albums avoid repeated requests. Storyteller retains 45 seconds. |
| 127 | C4 installation | Full test suite passed. Verified version 0.10.10 installed on myTV and service account provisioned. |

## 0.10.9 · C4 playback and speech speed

| Slice | Goal | Result |
| --- | --- | --- |
| 123 | Diagnose the physical TV | Zero system voices. The C4 rejected a generated WAV blob URL with media error 4. Web Audio decoded the same 206,652 bytes to 4.68 seconds. |
| 124 | Restore playback | Decode in Web Audio and cancel superseded lines. Set all speech to 1.5× base speed, retaining the packaged clip player for Bedtime Report. Local suite passed including real Web Audio sources, both cat voices and Bedtime playback rate. |
| 125 | C4 installation | Installed and launched 0.10.9. Muted playback in the C4 app completed a generated question and Primrose line at 1.5×. Speaker sound quality not assessed. |

## 0.10.8 · Cat Chat voices

| Slice | Goal | Result |
| --- | --- | --- |
| 120 | Give each cat an optional voice | Cat chat adds Voices off/on. Two local British English voice profiles alternate with the captions. The preference starts off and is saved separately from Sky Quiz. |
| 121 | Verify controls | Playback tests passed for both voices, D-pad selection, Art only, leaving Cat Mode, persisted choice and mute. |
| 122 | C4 installation | Installed and verified 0.10.8 on myTV. See 0.10.9 for the shared playback fix. |

## 0.10.7 · Sky Quiz read aloud

| Slice | Goal | Result |
| --- | --- | --- |
| 117 | Recover from unavailable system speech | The browser speech interface alone no longer determines availability. British English meSpeak worker renders offline audio when local voices are missing, fail or do not start. Ambient remains silent. |
| 118 | Test narration | Local playback tests passed with absent and failing speech engines. Greeting, questions, answers, disabling voice, dashboard menu and exit covered. |
| 119 | C4 installation | Confirmed version 0.10.7 on myTV. The installed voice generated a 145,464-byte RIFF clip on the C4 under Node. Speaker output in the TV app remains unverified. |

## 0.10.6 · Postcard story caching

| Slice | Goal | Result |
| --- | --- | --- |
| 114 | Keep generated text | Save destination text per reading level in the TV album. Persist up to 48 flight responses for the current clock hour. Use the original airport for archived callsigns whose routes have changed. |
| 115 | Verify reuse | Full suite passed. Reloaded offline with the daily limit reached and read both texts with zero calls. One new generation for Expert, none when returning to Junior. |
| 116 | C4 installation | Verified version 0.10.6 on myTV. OpenSky connected and OpenAI model accessible. |

## 0.10.5 · Runway cats

| Slice | Goal | Result |
| --- | --- | --- |
| 110 | Create the terrace | [Painted dusk airport](runway-cats-art.md), Aristotle and Primrose, moving vector aircraft, reduced motion and artwork-only view. |
| 111 | Choose an airport | Search 7,714 airport entries. Cardiff default and independent saved selection. C4 service returned 27 Cardiff departures for the test window. Replays use first-seen data and estimated destinations. Art and timing are illustrative. |
| 112 | Retire Ask the Sky | Removed menu and flight detail entry points. Legacy question logic retained internally. Runway cats takes its gallery position. Existing Cat Mode and games preserved. |
| 113 | C4 installation | Full local suite and delayed airport response test passed. Verified 0.10.5 installed on myTV and checked Cardiff departures after provisioning. Physical viewing review pending. |

## 0.10.4 · Destination prints

| Slice | Work | Result |
| --- | --- | --- |
| 107 | Match artwork to the album | 36 original travel illustrations covering the 25 airport codes observed in the live collection and additional destinations. |
| 108 | Postcards and Flight Atlas | Shared on-demand printed cards with city, country, date and airport stamp. All 36 source regions tested, sample previews inspected. |
| 109 | C4 installation | Local tests passed. Verified 0.10.4 installed on myTV, service account provisioned, OpenSky connected and OpenAI model accessible. |

## 0.10.3 · Dynamic Sky Quiz

| Slice | Work | Result |
| --- | --- | --- |
| 104 | Shared AI allowance | UI and service daily limits raised to 500. Tested rolling expiry and retained six attempts per minute. |
| 105 | Playable AI questions | Prefetch up to four by topic and skill, deduplicate and keep the local fallback. Overhead remains computed from observations. |
| 106 | TV verification | Installed 0.10.3 and provisioned. Full tests passed. Luna returned four fresh scored questions spanning Cats, Planes, World and Detective. |

## 0.10.2 · The bedtime broadcast

| Slice | Work | Result |
| --- | --- | --- |
| 100 | Cat Mode activities | Pet, alternate treats, play a yarn rally, follow flight chat or hide labels. Local tests checked controls, display choice and personal best. |
| 101 | Bedtime Report | Adapted T3WebOS presenter artwork, alternating stories, hourly chart, controls and quiet edition. Checked sample observations and empty notebook locally. |
| 102 | Offline voices | Two optional presenter voices with count clips. No cloud requests. |
| 103 | C4 installation | 0.10.2 installed. Luna confirmed OpenAI model access and OpenSky credentials. Full tests passed and both voice tracks played locally. TV playback unverified. |

## Service access and family games

| Slice | Work | Result |
| --- | --- | --- |
| 81 | Secure provisioning for the running Luna service | Signed encrypted transfer from Developer Mode to service-owned 0700 directory and 0600 file. Installer public key only in IPK. |
| 82 | TV connection diagnostics and live service verification | Blue → Connections. Luna returned Model accessible, generated answer and postcard and authenticated true for live traffic. |
| 83 | UK distances, speed and dimensions | Miles and mph on screen. Altitude in feet. Dimensions in metres and feet/inches. |
| 84 | Player profiles and independent difficulty | Five illustrated profiles with separate topic progress and two-answer difficulty adjustment. |
| 85 | Validated quiz engine | 2,100 generated cases passed. Frozen live readings and practice fallback. |
| 86 | Family Flight Night and cooperative play | Eight turns shared by four profiles. Individual scores or team total. |
| 87 | Guess the Plane | Planes topic uses aircraft and livery clues with illustrated fleet. |
| 88 | Where in the World | World topic with geography questions. |
| 89 | Over our house | Overhead uses snapshot comparisons, heights, distances, speed and track. |
| 90 | How does it fly | Science questions with explanations. |
| 91 | How big is that | Size includes windows, metres, feet, inches and miles. |
| 92 | Aviation Detective | Detective clue rounds. |
| 93 | Cached AI explanations and question packs | AI explain generates an explanation and two unscored reveal questions on demand. Last 40 packs saved. Live Luna response verified. |
| 94 | 8-bit Flight Academy | Flight Academy lobby, pixel pilots and aircraft. |
| 95 | Aristotle and Primrose adventures | Cats topic, runway scene and souvenirs. |
| 96 | Ambient quiz | Ambient mode in Sky Quiz. 16-second reveal and 11-second feedback. |
| 97 | Achievements and passports | Flight passports track stamps, stars and souvenirs. |
| 98 | Spoken questions | Optional UK speech synthesis when supported. TV audio unverified. |
| 99 | Regression and C4 installation | 0.10.0 and 0.10.1 installed. Final automated transfer succeeded. Full npm test passed. Verified via Luna without launching the TV UI. |

## 0.9.8 · Restore AI features

| Slice | Dashboard | Acceptance | Result |
| --- | --- | --- | --- |
| 78 | AI service | Diagnose the offline fallback and restore generation. | TV reproduced HTTP 400 for unsupported reasoning effort. Switched to low and increased response headroom. |
| 79 | Allowance | Retire the old attempt counter and count successful generations once. | Tests passed for migration, rejection, retry, cache and reset messaging. |
| 80 | C4 build | Install and verify live generation. | Verified 0.9.8 on myTV. Installed service module produced a real answer, story and postcard. TV UI not launched. |

## 0.9.7 · Postcard flight details

| Slice | Dashboard | Acceptance | Result |
| --- | --- | --- | --- |
| 75 | Airport clocks | Show airport and UK date/time for both events. | Offline index of 7,964 airports, daylight saving and overnight tests passed. |
| 76 | Flight details | Aircraft type, departures and expected arrivals without the collection caption. | Track transition checked against aircraft, callsign, airport and time. Labelled estimates from sighting when full track unavailable. Old cards retain missing times. Checked full and drawer behaviour. |
| 77 | C4 build | Test, install and verify. | Full suite passed with mocked track data. Verified 0.9.7 installed on myTV. Launch separate. |

## 0.9.6 · Ambient aircraft types

| Slice | Dashboard | Acceptance | Result |
| --- | --- | --- | --- |
| 73 | Ambient Nearby | Show known aircraft types by default and allow hiding them independently. | Checked six-aircraft spacing, saved profiles, artwork-only and explicit opt-out. |
| 74 | C4 build | Test, install and verify version. | Full npm test suite passed. Installed and verified 0.9.6 on myTV. Launch separate. |

## 0.9.5 · Flights in plain English

| Slice | Dashboard | Acceptance | Result |
| --- | --- | --- | --- |
| 70 | Route names | Keep both cities, airport names and airline from an exact callsign match. | Tested matched and missing routes. Verified BAW117 against live ADSBDB with London Heathrow, New York JFK and British Airways. |
| 71 | Family radar | Show the airline and journey on each visible row and in the selected profile. Keep callsigns and measurements. | All six radar rows show airline and journey, with callsign, range and altitude. Profile retains number, type and bearing. Missing journey explicitly labelled. Local tests and visual review passed. |
| 72 | C4 build | Verify and install. | 0.9.5 installed and verified on myTV. Packaged route module on the C4 returned British Airways BA117, London Heathrow to New York JFK. Full local suite passed. App launch separate. |

## 0.9.4 · Family dashboards

Work through 60–69 in order, then build and install together. The existing Nearby dashboard remains quiet by default.

| Slice | Dashboard | Acceptance | Result |
| --- | --- | --- | --- |
| 60 | Flight storyteller | Keep the flight illustration and story together. Choose reading level. | Three reading bands in Blue settings. Offline and OpenAI story paths updated. Service fixtures passed. |
| 61 | Ask the Sky | Pick an aircraft and a question by remote. No children's personal details sent. | Five fixed questions, flight selector and offline answers. Only the selected question index crosses the UI boundary. |
| 62 | 8-bit quiz | Three choices, feedback and difficulty adapted to performance. | Five-round pixel quiz with three choices, adaptive level, scored feedback and explicit practice mode when no airborne traffic qualifies. |
| 63 | Bedtime report | Use only locally observed contacts, with sample and live history separated. | Local calendar-day summary per location, unique ICAO addresses, first contact, closest and highest reports and hourly arrivals. Sample contacts excluded. |
| 64 | Postcard atlas | Browse collected destinations and countries, including previously spotted flights. | Added country-sorted album with airport stamps, totals and opening a chosen destination directly in Postcards. |
| 65 | Intelligent Ambient | Occasional contextual observations with a quiet return to Nearby. | Optional timed story drawer prioritises overhead and approaching contacts. It closes automatically and pauses when hidden. |
| 66 | Cat Mode | Aristotle and Primrose watching flights in a pixel-art lookout. | Original pixel sprites based on the first two T3WebOS coats, illustrated twilight runway, rotating traffic, pet reactions and idle choice. |
| 67 | Shared dashboard navigation | Open from every view, preserve the current dashboard on cancel and show per-view controls. | Green opens a two-column switcher focused on the active view with a large preview and remote guide. Tested cancel in Quiz and Ask, Cat Mode to Ask and Red to Radar. |
| 68 | Radar | Tie range and bearing to the selected aircraft profile and traffic board. | Twilight compass, cottage centre, illustrated contact, route and distance-sorted board. OK includes barometric and geometric heights, vertical rate, source, reported coordinates and squawk when available. |
| 69 | C4 build | Test navigation and data boundaries, install automatically, leave launch separate. | 0.9.4 installed and version verified on myTV. Tests passed, including 80 switches and one simulated hour. Model gpt-6.2-sol listed by TV key, costs access denied (403). No generation test. |

## 0.9.3 · Storyteller and Postcards

Installed automatically on myTV. Confirmed the version in the installed app list. The packaged service loaded on the C4 under Node 16 and resolved BA117 to JFK, New York, United States. OpenSky credentials were still present after the update.

| Slice | Work | Result |
| --- | --- | --- |
| 56 | Storyteller | Separate gallery dashboard, flight detail action, offline facts and child-friendly generated text. Mocked response, input privacy, error and usage cap tests passed. |
| 57 | Postcards | Local vector illustrations and one collected card per airport. Verified 45-second slideshow, stored destination, route matching and sample separation locally. |
| 58 | Ambient drawer | OK opens a side panel. Local Back check retained Ambient. Idle dashboard selection passed with a simulated clock. |
| 59 | OpenAI setup | Verified private transfer after fixing filename expansion in the host provisioning script. The installed C4 Node service module read the key and returned both a live OpenAI story and a JFK postcard for BAW117. The main app and Luna UI path have not been launched for this review. |

## 0.9.2 · Nearby Ambient

Installed and version verified on the C4. Nearby selects the first one to six filtered aircraft by range regardless of the radar selection or pin. The nearest appears largest near the centre. Further contacts occupy progressively more distant positions. Blue → Portrait and Ambient → Ambient sets the limit. Nearby fields controls the six caption fields or hides them together. This supersedes the original Solo default. The other compositions remain available.

Local tests covered six contacts, a five-aircraft limit, hidden origin, fallback callsigns, cached route responses, disabling lookups and a simulated hour of Ambient. The installed Node module returned BA117 and LHR → JFK for BAW117 on the C4. Callsign matches are indicative. Physical review of the new layout remains pending.

## 0.9.1 · Authenticated tracking

Installed automatically on 20 December 2026 and verified in the C4 package list. The TV's shared storage was read-only. A private directory beside the installed service passed the owner, permissions and test transfer checks. The private configuration survived the upgrade and is outside both IPKs. The C4's Node runtime loaded the installed 0.9.1 credentials reader and client. It authenticated with OpenSky, received three positions, enriched all three and returned a 24-second refresh interval. The new live status shows Account or Anonymous and Blue shows the interval. Verification through the foreground UI and its Luna service remains pending.

## 0.9.0 · Integrated C4 build

Built and automatically installed on 20 December 2026. The installed app list reported 0.9.0. Verified the installed aircraft index size of 11,836,672 bytes. The installed client ran in Developer Mode under the C4's Node 16.19.1 and enriched three live contacts in a public Heathrow test area. This exercised the packaged client independently of the foreground UI. No dashboard was launched remotely. A Luna ping from the developer shell produced no usable reply.

Local verification used npm test with scripted OpenSky responses and a new Edge profile. The timing simulation advances one hour of timers. The dashboard switching check measures synchronous UI work and counts attached canvases. Neither check measures GPU memory or frame pacing on the C4.

For the next physical review, open Green → Dashboards and compare the three layouts. Check the tail and engine crops from the sofa, then enter Ambient, wake with an arrow and switch locations with Yellow. Check the screen over an extended session for stutter or unwanted persistent text. Keep the installed development build available until those checks are recorded.

## 0.1 · Foundation

| Slice | Work | Acceptance check | Result |
| --- | --- | --- | --- |
| 01 | Agent setup | webOS and antialgorithm skills are discoverable | Present |
| 02 | Application scaffold | App manifest and entry point exist | Present |
| 03 | OpenSky client and Luna service | States, flights, tracks and ping methods registered | Live states confirmed on C4 by owner in 0.1.0 |
| 04 | Build tooling | Local CLI packages app, icons and service into one IPK. Install and launch use the selected device. | 0.1.0 built with CLI 3.2.6 and installed on myTV |
| 05 | Browser development | Representative traffic works offline. A local adapter can exercise the service. | Sample mode passed in Edge. Browser adapter shares the tested client |
| 06 | Authentication | Keep credentials outside the IPK. Renew tokens, recover from 401 and respect 429. | 401 and 429 fixtures passed. Authenticated live request passed under installed C4 Node client in 0.9.1 |
| 07 | Application shell | Browse dashboard previews with arrows or pointer. OK confirms, Back cancels. Restore the saved view and settings. | Gallery, pin, navigation and saved settings passed locally |

## 0.2 · Local tracking

| Slice | Work | Acceptance check | Result |
| --- | --- | --- | --- |
| 08 | Postcode lookup | Accept UK postcode or manual coordinates. Preserve previous location on lookup failure. | Initial postcode lookup confirmed. Manual fallback and error handling implemented |
| 09 | Location profiles | Add, edit, rename, delete and switch. Remember last active and allow a startup default. | Added startup override. Startup and per-location filters survived reload locally |
| 10 | Geography | Bearing, distance and bounding box agree at cardinal directions and range limits. | Cardinal bearings, 25-mile boundary and sector transitions passed locally |
| 11 | Coverage | Save 5, 10, 25, 50, 75 or 100 miles and eight independent compass sectors per location. | Implemented · per-location radius and sector mask |
| 12 | Live tracking | Normalise bounded OpenSky data. Discard missing positions and old location responses. | 0.1.0 confirmed by owner. 0.9.0 extended client returned live data under C4 Node. Old responses rejected locally |
| 13 | Request budget | One feed, credit-aware intervals, retry delays and suspension. Sector changes cost no credits. | Cache, pending request sharing, adaptive intervals, cooldown, single feed and visibility handling implemented. Fixture checks passed |
| 14 | Identification | Match ICAO24 to registration, type and operator where known. Leave uncertain fields blank. | 578,726 entries and 2,396 confirmed operator matches in a private index. Three of three live Heathrow contacts enriched in a C4 Node check |
| 15 | Motion | Show short trails and bounded position estimates. Stop extrapolating stale reports. | Four historical fixes, 15-second projection cap and five-minute expiry. Projection and history checks passed |

## 0.3 · Radar

| Slice | Work | Acceptance check | Result |
| --- | --- | --- | --- |
| 16 | Radar surface | North up, range rings, bearings and home marker without map tiles. | Implemented · 0.1.0 |
| 17 | Aircraft | Place and rotate silhouettes using distance, bearing and ground track. | Separate fixed-wing, light and rotorcraft symbols, missing heading ring and ground square |
| 18 | Sector editor | Left/right moves, OK toggles, up/down adjusts range. Preview before saving. | Implemented · preview, Green saves, Back cancels |
| 19 | Flight board | Keep board and radar selection synchronised when traffic changes. | Six rows per page. Selection survives dashboard changes by ID, including browsed Portrait subject |
| 20 | Details | Show available callsign, altitude, speed, heading, range, direction and metadata. | Telemetry, UK report time (GMT or BST), ICAO address, type, registration, operator and pin action where available |
| 21 | Filters | Apply per-location altitude limits, ground visibility and aircraft categories. | Altitude, ground and four category switches per profile. Ground switch persisted in local check |
| 22 | Overhead | Distinguish approaching, nearest and overhead aircraft by position history. | Measured closing distance or track fallback. One-mile overhead threshold. Local history fixture passed |

## 0.4 · First three portraits, then 0.6 · Fleet expansion

The approved British Airways A350-1000 is the visual benchmark. Use realistic proportions, layered livery shapes, detailed engines, crisp markings and restrained shading on OLED black. Review both full profiles and close-ups. Start the Ambient preview after the first three aircraft. Expand the catalogue in parallel with later features as local traffic warrants.

| Slice | Work | Acceptance check | Result |
| --- | --- | --- | --- |
| 23 | Vector renderer | Separate airframe, livery and registration. Redraw at requested size without bitmap enlargement. | Local path renderer with separate type, registration, colour and livery rules. 52 sample renders passed |
| 24 | British Airways A350-1000 | Match approved full profile, cockpit, wing, engine and tail views. | Approved geometry retained. All four 1920 × 1080 renderings passed checks for distinct coverage, light detail and opaque output on black. Physical appearance remains for the in-room review. |
| 25 | Emirates A380-800 | Two passenger decks and correct four-engine geometry. | Double-deck profile and four nacelles drawn. Full profile reviewed locally |
| 26 | easyJet A320neo | Narrow body, appropriate nacelles, winglets and orange markings. | Orange fin, aft fuselage, engines and winglets. Full profile reviewed locally |
| 27 | Catalogue | Prefer confirmed registration, then operator and variant, family, generic type and silhouette. | Three specific registrations, type aliases, supported operators, callsign inference and neutral fallbacks |
| 28 | Airbus | Cover A319, A320, A321, A330 and A350 variants. | Requested families plus A220 and A380 implemented with shared geometry |
| 29 | Boeing | Cover 737, 747, 757, 767, 777 and 787 families. | Requested families implemented with variant dimensions and 747 upper deck |
| 30 | Regional and general aviation | Cover Embraer, ATR, Cessna, Piper and helicopters. | Embraer, ATR, Cessna, Piper and helicopter profiles included |
| 31 | Airline variants | Prioritise airlines observed around saved profiles. Reuse geometry across operators. | 21 requested operator schemes. Further prioritisation depends on local observations |
| 32 | Generic fleet | Show neutral artwork when the operator or type is uncertain. | Neutral type and category fallbacks. Unknown silhouette rendered locally |

Initial operators include British Airways, easyJet, Ryanair, Jet2, Virgin Atlantic, Aer Lingus, TUI, Lufthansa, KLM, Air France, Wizz Air, SWISS, Iberia, Finnair, Emirates, Qatar Airways, Singapore Airlines, Turkish Airlines, Etihad, Cathay Pacific and American Airlines.

## 0.5 · Portrait

| Slice | Work | Acceptance check | Result |
| --- | --- | --- | --- |
| 33 | Solo | One large side profile for the selected aircraft. | Live or sample selection, pinned subjects, four framings. Pin check passed |
| 34 | Passing Sky | Multiple aircraft stay legible without overlapping. | Staggered rows for up to three subjects, local layout navigation passed |
| 35 | Tail Gallery | Show close-ups with legible details and optional captions. | Up to three tail panels with configurable captions |
| 36 | Information | None, Minimal, Standard, Detailed and Custom. Hide every field independently. | All five presets and 12 individually selectable fields |
| 37 | Selection | Nearest, approaching, overhead, rotation and pinned modes handle departing aircraft. | All five policies plus reference Fleet mode. Pin and rotation exercised locally |
| 38 | Appearance | Retain backgrounds, typography, scale and position per profile. | Location-specific colour, typeface, size and placement with preview |
| 39 | Transitions | Prepare next artwork before changing subjects. Respect reduced motion. | Prepared canvas and fading prior frame. Reduced motion disables fades and drift |

## 0.7 · OLED Ambient

| Slice | Work | Acceptance check | Result |
| --- | --- | --- | --- |
| 40 | Pure black | Black pixels outside aircraft and enabled text. | Verified every pixel of an empty 1920 × 1080 Ambient canvas is opaque black in Edge |
| 41 | Automatic entry | Configurable idle delay, initially two minutes. Directional input returns to the dashboard. | Simulated 119,999 ms idle, entry at 120,000 ms and directional wake passed |
| 42 | Quiet Sky | Black screen when no aircraft qualify. Distinguish feed failure on wake. | Black empty canvas verified. Feed errors surface on return |
| 43 | Movement | Gently vary position and reflect direction of travel. | Gentle track-directed movement without mirroring text |
| 44 | Night mode | Adjust artwork brightness independently and schedule dimming. | Separate brightness and local night schedule including midnight rollover |
| 45 | Overlay control | None removes every overlay, including branding, status and key hints. | None hides hints and captions. Explicit OK temporarily reveals Portrait details |
| 46 | Rotation | Cycle eligible aircraft and layouts every 15, 30, 60 or 120 seconds. | 15, 30, 60 and 120 seconds. Simulated default 30-second rotation passed |
| 47 | Resource use | Stop hidden work and avoid continuous redraws of static images. Bound artwork memory. | Shared scratch canvas, released transition buffer, scene deduplication and visibility pause |

## 1.0 · TV experience and release

| Slice | Work | Acceptance check | Result |
| --- | --- | --- | --- |
| 48 | Magic Remote | D-pad, pointer, wheel, OK and Back work across screens. | Keyboard, pointer, long OK, Back and wheel paths passed locally. Wheel now turns Storyteller pages and wakes hidden cat controls. Physical button feel remains for in-room review. |
| 49 | Gallery polish | Current indicator, focus restoration and previews match dashboards. | All ten dashboard choices and Back reached by directional keys with their focus targets on screen. Current label enlarged. Selection retained on cancel. |
| 50 | Accessibility | Sofa-readable text, focus, contrast and reduced motion. | Enlarged radar column labels and Current indicator. Tested reduced-motion drawer and still Runway Cats. One draw in 300 ms at rest, then one on advancing. |
| 51 | Recovery | Offline, empty, stale, expired and rate-limited states are distinct. | Separate offline, empty, stale, expired, authentication and rate-limit states. Empty, stale, 401 and cooldown fixtures passed |
| 52 | Performance | Assess memory and frame pacing during long runs and dashboard changes. | 1.0.0 retained six canvases over 80 Edge round trips with 8 ms p95 synchronous work. Simulated one hour of Ambient passed. Covered radar redraws suppressed. On the preceding C4 build, seven 12-second samples spanned Bedtime, live Radar and Ambient. Each had 16.7 ms p95 animation callback spacing. One gap exceeded 50 ms. CDP JS heap samples ranged from 3.90 to 4.23 MB. Connection dropped after 84 seconds of samples. No GPU memory or hour-long hardware measurement. |
| 53 | C4 review | Inspect artwork, black levels, legibility and navigation from the sofa. | Owner approved the earlier live radar. Automated black-canvas, artwork and focus checks passed. Only in-room viewing can confirm the panel and physical remote checks above. |
| 54 | Documentation | Record installation, configuration, maintenance and credits. | README covers controls, installation, credentials, index sources and checks |
| 55 | Release | Package and install on the chosen TV after approval. | 1.0.0 packaged, installed and provisioned on myTV (OLED55C44LA, SDK 9.2.4). Installed version and 35 Storyteller files verified. Luna returned Model accessible. No remote launch. In-room sign-off remains with the owner. |

Default to 25 miles and all sectors. Aim for 15-second live refresh within budget. Ambient starts with pure black, gentle movement, no text and 30-second rotation. Red opens flights, Green dashboards, Yellow locations and Blue settings. Keep the same actions reachable without colour keys.
