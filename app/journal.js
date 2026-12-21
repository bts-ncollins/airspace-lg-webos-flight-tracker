'use strict';

function createJournal({
  prefs,
  feed,
  save,
  reduced,
  callService,
  dialog,
  dismiss,
  cancelIdle,
  wake,
  render,
  gallery,
  leaveAmbient,
  flightNames,
  altitude,
  speed,
  where,
  Portrait,
  AppStorage,
}) {
  const panel = document.createElement('dialog');
  panel.id = 'journal';
  panel.setAttribute('aria-labelledby', 'journalTitle');
  panel.innerHTML = `<div class="journalHeader"><span id="journalTitle"></span><span id="journalCount"></span></div>
 <div class="storyIndex" hidden><button aria-label="Previous page">‹</button><span></span><button aria-label="Next page">›</button></div>
 <div class="storyRoute"><strong></strong><span></span></div>
 <div class="spread"><canvas width="1344" height="756"></canvas><div class="letter">
 <small class="byline"></small><h2></h2><p aria-live="polite"></p><div class="itinerary"></div><small class="source"></small>
 </div></div>
 <div class="journalKeys"><button>← Previous</button><button>Next →</button><button></button><button></button><button>Back</button><button hidden>Scenery</button></div>`;
  document.body.append(panel);
  const node = (q) => panel.querySelector(q);
  const buttons = [...panel.querySelectorAll('.journalKeys button')];
  const canvas = node('canvas');
  const examples = [
    [
      'YVR',
      'Vancouver',
      'Canada',
      'Vancouver has a floating airport. Seaplanes use the harbour as a runway, with two long floats where you might expect wheels.',
    ],
    [
      'DXB',
      'Dubai',
      'United Arab Emirates',
      'Look down over the sea beside Dubai. One island has a trunk and long fronds spreading out into the water. People built it in the shape of a palm tree.',
    ],
    [
      'AMS',
      'Amsterdam',
      'Netherlands',
      'Some Amsterdam homes float on the canals. You might see a garden in a pot on a houseboat, just above the water.',
    ],
    [
      'BRS',
      'Bristol',
      'United Kingdom',
      'In Bristol, the Clifton Suspension Bridge hangs between two rocky cliffs. Huge chains carry the weight of the road across the gorge.',
    ],
    [
      'LHR',
      'London',
      'United Kingdom',
      'From the air the Thames makes a great loop around the Isle of Dogs. Follow the bends and see if you can spot a horseshoe.',
    ],
  ];
  const sampleDate = Date.now();
  const samples = examples.map(([destination, city, country, postcard], i) => ({
    ...Object.values(sampleRoutes)[i],
    type: ['A35K', 'A388', 'A20N', 'B738', 'B789'][i],
    callsign: Object.keys(sampleRoutes)[i],
    departure: UKTime.onDay(sampleDate, 0, 10 + i, 15),
    arrival: UKTime.onDay(sampleDate, 0, 10 + i, 15) + [570, 405, 75, 55, 390][i] * 60000,
    destination,
    city,
    country,
    postcard,
    date: Date.now(),
    sample: true,
  }));
  const questions = [
    [
      'Why fly at this height?',
      'Air gets thinner higher up, so a cruising jet can use less fuel. Near an airport it needs to climb or descend. Height alone cannot tell us which.',
    ],
    [
      'What keeps it in the air?',
      'Wings guide air downwards. The air pushes back upwards. A helicopter does this with spinning wings called rotor blades.',
    ],
    [
      'How does it turn?',
      'When a plane tilts its wings, some of the lift pulls sideways. That bends its path through the sky.',
    ],
    [
      'How does it slow down?',
      'Pilots can reduce engine power. On a passenger jet, panels on top of the wings can rise into the airflow to add drag.',
    ],
    [
      'What might we see on arrival?',
      'Look out for the white stripes near the start of a runway. They mark where the part used for landing begins.',
    ],
  ];
  let question = 0;
  const cache = new Map(),
    pending = new Map();
  let album = [],
    mode = 'story',
    current,
    drawer = false,
    rotation,
    hide,
    run = 0,
    automatic = false;
  try {
    const saved = JSON.parse(localStorage.getItem('airspace-cards'));
    if (Array.isArray(saved)) album = saved.filter((c) => c?.destination);
  } catch {}
  const readingLevel = () => prefs.level || 'Junior';
  // Older albums have one unlabelled postcard. Keep that text for the
  // current reading level, including when the TV has no network connection.
  function postcardText(card, level = readingLevel()) {
    if (card.sample) return card.postcard;
    if (card.postcard && !card.postcards) {
      card.postcards = { [level]: card.postcard };
      saveAlbum();
    }
    return card.postcards?.[level];
  }
  // Cache whole books independently from short postcard and quiz responses.
  const storyLimit = 256;
  const storyStorage = AppStorage.stories;
  const storyBase = (f, level) =>
    [mode === 'ask' ? question : 'story', level, f.callsign || f.id, f.type, ''].join('/');
  try {
    const saved = JSON.parse(localStorage.getItem(storyStorage));
    if (Array.isArray(saved?.entries)) {
      for (const pair of saved.entries.slice(-storyLimit)) {
        if (!Array.isArray(pair)) continue;
        const [key, value] = pair;
        if (typeof key !== 'string' || typeof value?.story !== 'string' || !value.story.trim()) continue;
        if (saved.version === 2) cache.set(key, value);
        else if (Number.isInteger(saved.hour)) {
          // Earlier editions used the last component for the clock hour.
          const parts = key.split('/');
          if (parts.length !== 5) continue;
          parts[4] = value.destination || '';
          cache.set(parts.join('/'), value);
        }
      }
    }
  } catch {}
  function remember(base, destination, result) {
    if (!result?.story?.trim()) return;
    const key = base + (result.destination || destination || '');
    cache.delete(key);
    cache.set(key, result);
    if (cache.size > storyLimit) cache.delete(cache.keys().next().value);
    AppStorage.write(storyStorage, { version: 2, entries: [...cache] }, 'stories');
  }
  function recall(base, destination) {
    const exact = base + (destination || '');
    let key = exact;
    if (!cache.has(key)) {
      if (destination) key = base;
      else {
        for (const candidate of cache.keys()) if (candidate.startsWith(base)) key = candidate;
      }
    }
    const result = cache.get(key);
    if (!result) return;
    cache.delete(key);
    cache.set(key, result);
    // Route-specific books are labelled as suggested journeys while the live
    // route is unknown. Legacy one-line entries only contribute their prose.
    if (base.startsWith('book/')) return result;
    return key === exact ? result : { story: result.story };
  }
  function saveAlbum() {
    if (album.length > 400) album.length = 400;
    AppStorage.write('airspace-cards', album, 'postcards');
  }
  let tracking = false;
  let trackRetryAt = 0;
  async function readTrack(card) {
    if (
      card.sample ||
      // Older releases set trackChecked even when the request failed.
      card.takeoff ||
      card.trackResolved ||
      tracking ||
      Date.now() < trackRetryAt ||
      !card.observed ||
      !card.aircraftId ||
      Date.now() - card.observed > 30 * 86400000
    )
      return;
    tracking = true;
    try {
      const track = await callService('getTrack', {
        icao24: card.aircraftId,
        time: Math.floor(card.observed / 1000),
      });
      const takeoff = Itinerary.takeoff(track, card);
      card.trackResolved = true;
      if (takeoff) card.takeoff = takeoff;
      saveAlbum();
      if (takeoff && panel.open && mode === 'cards' && shown() === card)
        Itinerary.display(node('.itinerary'), card);
    } catch (error) {
      // Keep displaying estimates and retry on a later visit, even after credentials change.
      const delay = [401, 403].includes(error.status) ? 900 : 60;
      trackRetryAt = Date.now() + (error.retryAfter || delay) * 1000;
    } finally {
      tracking = false;
    }
  }
  function collect(f, route, level = readingLevel()) {
    if (!route?.destination || !prefs.live || (f.route && !route.postcard)) return;
    const old = album.find((c) => c.destination === route.destination);
    if (old && (!route.postcard || postcardText(old, level))) return;
    const entry = {
      callsign: f.callsign,
      type: f.type,
      registration: f.registration,
      operator: f.operator,
      date: Date.now(),
      ...route,
      ...Itinerary.snapshot(f, route),
    };
    const card = old || entry;
    if (route.postcard) {
      card.postcards ||= {};
      card.postcards[level] = route.postcard;
      card.postcard = route.postcard;
      if (route.story && card.callsign === f.callsign && card.type === f.type) card.story = route.story;
    }
    if (!old) album.unshift(entry);
    saveAlbum();
    if (panel.open && mode === 'cards') {
      if (!current) paint(true);
      else node('#journalCount').textContent = album.indexOf(shown()) + 1 + ' / ' + album.length;
    }
  }
  const collection = () => (prefs.live ? album : samples);
  const items = () => (mode === 'cards' ? collection() : feed.visible);
  const id = (f) => f?.id || f?.destination;
  const shown = () => items().find((f) => id(f) === current);
  const backgrounds = Array.from({ length: 30 }, (_, i) => 's' + String(i + 1).padStart(2, '0'));
  backgrounds.splice(2, 0, 'cats0');
  backgrounds.splice(11, 0, 'cats1');
  let sceneIndex = -1,
    pages = [],
    page = 0,
    pageSource = '',
    bookRoute;
  function landscape() {
    const scenes = [scene(), ...backgrounds, ...['day', 'night', 'dusk'].filter((s) => s !== scene())];
    sceneIndex = (sceneIndex + 1) % scenes.length;
    panel.dataset.scene = scenes[sceneIndex];
    panel.style.setProperty('--coast', "url('story/" + scenes[sceneIndex] + ".jpg')");
  }
  function showPage() {
    const titles = [
      'Look up',
      'How it began',
      'Leaving the ground',
      'The old way across',
      'At the far end',
      'Your turn',
    ];
    node('.storyIndex').hidden = false;
    node('.storyIndex span').textContent = page + 1 + ' / ' + pages.length + '   ·   ' + titles[page];
    write(pages[page], pageSource);
    clearTimeout(rotation);
    if (!drawer && automatic && !document.hidden)
      rotation = setTimeout(() => {
        if (dialog.open) return pause();
        if (page === pages.length - 1) step(1, true);
        else turnPage(1);
      }, 15000);
  }
  function turnPage(n) {
    if (!pages.length) return;
    page = (page + n + pages.length) % pages.length;
    showPage();
  }
  function readBook(f, result, source) {
    pages =
      result.chapters?.length === 5
        ? [result.story, ...result.chapters]
        : fieldNotes(f, result.story, Portrait.routeFor(f));
    pageSource = source;
    bookRoute = result;
    describeFlight(f);
    showPage();
  }
  function scene() {
    const hour = UKTime.hour(Date.now());
    return hour < 7 || hour >= 20 ? 'night' : hour < 17 ? 'day' : 'dusk';
  }
  function illustration(c, flight) {
    if (c === canvas) {
      Fleet.draw(c, flight, { transparent: true });
      return;
    }
    const art = new Image();
    art.onload = () => {
      if (c.dataset.scene !== 'Storyteller') return;
      const g = c.getContext('2d');
      g.drawImage(art, 0, 0, c.width, c.height);
      const plane = document.createElement('canvas');
      plane.width = 720;
      plane.height = 210;
      Fleet.draw(plane, flight);
      g.drawImage(plane, c.width * 0.22, c.height * 0.1, c.width * 0.56, c.height * 0.29);
    };
    art.src = 'story/' + scene() + '.jpg';
  }
  function describeFlight(f) {
    const matched = Portrait.routeFor(f);
    const route = !matched.destination && bookRoute?.destination ? bookRoute : matched;
    const names = flightNames({ ...f, route });
    node('.storyRoute strong').textContent =
      names.journey === 'Route unavailable' ? names.airline : names.journey;
    node('.storyRoute span').textContent = [
      names.journey !== 'Route unavailable' && names.airline,
      names.number || f.name,
    ]
      .filter(Boolean)
      .join('   ·   ');
    node('.byline').textContent = [altitude(f), speed(f), where(f)].join('   ·   ');
  }
  function localStory(f) {
    if (mode === 'ask') return questions[question][1];
    if (prefs.level === 'Young')
      return f.group === 2
        ? 'Look at the spinning blades. They lift the helicopter up, just like wings.'
        : 'See the wings? They push air down as the plane moves. That helps lift it up!';
    if (prefs.level === 'Expert')
      return 'Moving air leaves a spinning trail called a vortex. On a fixed-wing aircraft it forms near each wingtip, which is one reason aircraft leave space between take-offs.';
    if (f.group === 2)
      return 'A helicopter can stop in the sky. Its spinning blades keep moving through the air even while its cabin stays in one spot.';
    if (f.type === 'A388')
      return 'Look for two long lines of windows. This Airbus has two passenger decks running the length of the cabin, with stairs between them.';
    if (f.group === 1)
      return 'Watch the nose of a little propeller plane. Each blade is shaped like a tiny wing. As it spins, it pulls the plane forward.';
    if (f.type === 'A35K')
      return 'Look closely at those wing tips. They curve up like the ends of a feather. That shape helps the Airbus waste less energy swirling the air behind it.';
    return 'Can you find the little flaps along the back of a wing? Pilots extend them for landing so the wing can make more lift at a lower speed.';
  }
  function write(body, source) {
    node('p').textContent = body;
    node('.source').textContent = source;
    node('.letter').classList.toggle('long', body.length > 174);
  }
  function pause() {
    clearTimeout(flyout);
    clearTimeout(rotation);
    clearTimeout(hide);
    panel.classList.remove('reading');
    if (!panel.open || document.hidden || drawer || !automatic) return;
    hide = setTimeout(() => panel.classList.add('reading'), 6000);
    if (mode === 'story' && pages.length) return showPage();
    rotation = setTimeout(
      () => {
        if (dialog.open || (mode === 'cards' && items().length < 2)) pause();
        else step(1, true);
      },
      mode === 'cards' ? 10000 : 45000,
    );
  }
  async function generate(key, parameters) {
    const now = Date.now();
    const used = (prefs.storyCompletions || []).filter((t) => t > now - 86400000);
    if (!pending.has(key)) {
      if (parameters.unattended && used.length + pending.size >= 100)
        throw Object.assign(new Error('Automatic story limit reached'), { status: 409 });
      if (prefs.storyBlockedUntil > now)
        throw Object.assign(new Error('Story limit'), {
          status: 429,
          retryAfter: Math.ceil((prefs.storyBlockedUntil - now) / 1000),
        });
      if (used.length + pending.size >= 500) {
        const next = used.length ? UKTime.dated(used[0] + 86400000) : '';
        const message =
          used.length >= 500 ? 'Daily limit · Next story after ' + next : 'Story pending · Try again shortly';
        throw Object.assign(new Error(message), { allowance: true });
      }

      pending.set(
        key,
        callService('story', parameters)
          .then((response) => {
            // Count once per shared, successful generation, even after a view change.
            if (!response.cached) {
              const completed = Date.now();
              prefs.storyCompletions = (prefs.storyCompletions || []).filter((t) => t > completed - 86400000);
              prefs.storyCompletions.push(completed);
              save();
            }
            return response;
          })
          .catch((error) => {
            if (error.status === 429) {
              prefs.storyBlockedUntil = Math.max(
                prefs.storyBlockedUntil || 0,
                Date.now() + (error.retryAfter || 60) * 1000,
              );
              save();
            }
            throw error;
          })
          .finally(() => pending.delete(key)),
      );
    }

    return pending.get(key);
  }
  const quizDeck = async (deck) => {
    const edition = Date.now();
    return (await generate('deck/' + edition, { deck, edition })).cards;
  };
  const quizExplain = async ({ question, answer, fact }, difficulty) => {
    const level = difficulty === 1 ? 'Young' : difficulty < 4 ? 'Junior' : 'Expert';
    const quiz = { question, answer, fact };
    const key = JSON.stringify([level, quiz]);
    const packs = prefs.quizPacks || [];
    const saved = packs.find((p) => p.key === key);
    if (saved) return saved.pack;
    const pack = await generate(key, { level, quiz });
    if (!pack.bonus?.length) throw Error('Invalid response');
    prefs.quizPacks = [{ key, pack }, ...packs].slice(0, 40);
    save();
    return pack;
  };
  async function tell(f, ticket, postcard = false, unattended = false) {
    const book = mode === 'story' && !postcard;
    if (!prefs.live) {
      if (book) return readBook(f, { story: localStory(f) }, 'Sample flight');
      write(localStory(f), 'Sample flight');
      return;
    }
    const level = readingLevel();
    const destination = postcard ? f.destination : Portrait.routeFor(f).destination;
    const card = album.find((c) => c.destination === destination);
    const existing = card && postcardText(card, level);
    const base = (book ? 'book/' : '') + storyBase(f, level);
    // The route lookup often finishes while the first story is still being
    // written. Reopening that aircraft should join the original request.
    let key = !postcard && pending.has(base) ? base : base + (destination || '');
    if (postcard) {
      // The book request also supplies a postcard for its destination.
      const inflight = ['book/' + key, 'book/' + base].find((k) => pending.has(k));
      if (inflight) key = inflight;
    }
    let result = recall(base, destination);
    if (book && !result && card?.callsign && card.callsign === f.callsign && card.type === f.type)
      result = card.books?.[level];
    if (
      book &&
      result?.origin &&
      Portrait.routeFor(f).origin &&
      result.origin !== Portrait.routeFor(f).origin
    )
      result = null;
    if (postcard && !result) result = recall('book/' + base, destination);
    if (postcard && (!result?.postcard || result.destination !== destination)) result = null;
    if (!result) {
      if (book) {
        const previous = recall(storyBase(f, level), destination);
        readBook(f, { story: previous?.story || localStory(f) }, 'Opening the story…');
      } else if (!postcard) write('Looking up this question…', f.callsign || 'Nearby flight');
      try {
        const { callsign, type, alt, speed } = f;
        result = await generate(key, {
          unattended,
          callsign,
          type,
          alt,
          speed,
          level,
          book: book || undefined,
          savedAirport: postcard ? destination : undefined,
          cachedDestination: existing ? destination : undefined,
          question: mode === 'ask' ? question : undefined,
        });
        if (!postcard || (result.destination === destination && !key.startsWith('book/')))
          remember(base, destination, result);
      } catch (e) {
        if (ticket === run) {
          const reason = e.allowance
            ? e.message
            : [401, 403].includes(e.status)
              ? 'Check OpenAI access'
              : e.status === 400
                ? 'Story request rejected'
                : e.status === 507
                  ? 'TV service storage unavailable · check free space'
                  : e.status === 409
                    ? 'Automatic story limit reached'
                    : e.status === 429
                      ? 'Story limit · Retry in ' + Math.ceil((e.retryAfter || 60) / 60) + ' min'
                      : 'Story service unavailable';
          if (postcard) node('.source').textContent = reason;
          else if (book) readBook(f, { story: localStory(f) }, 'Offline story · ' + reason);
          else write(localStory(f), 'Offline story · ' + reason);
        }
        return;
      }
    }
    if (!postcard || result.destination === f.destination) {
      collect(f, result, level);
      const saved = album.find((c) => c.destination === result.destination);
      if (
        book &&
        result.chapters &&
        f.callsign &&
        saved?.callsign === f.callsign &&
        saved.type === f.type &&
        saved.books?.[level]?.story !== result.story
      ) {
        saved.books ||= {};
        saved.books[level] = result;
        saveAlbum();
      }
    }
    if (ticket !== run) return;
    if (postcard) {
      if (result.destination === f.destination && result.postcard) write(result.postcard, 'AI postcard');
      return;
    }
    if (book) {
      readBook(
        f,
        result,
        result.chapters
          ? result.destination && !destination
            ? 'AI story · Suggested route'
            : 'AI story'
          : 'Local story',
      );
      buttons[2].textContent = result.destination ? 'Open postcard' : 'Postcards';
      return;
    }
    write(
      result.story,
      ['AI story', result.flightNumber, result.destination ? 'Route match · ' + result.destination : '']
        .filter(Boolean)
        .join('   ·   '),
    );
    if (mode === 'ask') return;
    buttons[2].textContent = result.destination ? 'Open postcard' : 'Postcards';
  }
  function paint(unattended = false) {
    const ticket = ++run;
    pages = [];
    page = 0;
    bookRoute = null;
    node('.storyIndex').hidden = true;
    const list = items(),
      card = mode === 'cards';
    const f = shown() || list[0];
    current = id(f);
    node('#journalTitle').textContent = card ? 'Postcards' : 'Storyteller';
    node('#journalCount').textContent = list.length ? list.indexOf(f) + 1 + ' / ' + list.length : '';
    buttons[0].disabled = buttons[1].disabled = list.length < 2;
    buttons[2].textContent = card ? 'Storyteller' : 'Postcards';
    if (mode === 'ask') {
      node('#journalTitle').textContent = 'Ask the Sky';
      buttons[2].textContent = 'OK · Answer';
    }
    buttons[3].hidden = drawer || mode === 'ask';
    buttons[3].textContent = automatic ? 'Pause' : 'Play';
    canvas.getAnimations().forEach((a) => a.cancel());
    panel.classList.toggle('postcard', card);
    panel.classList.toggle('storybook', mode === 'story');
    buttons[5].hidden = mode !== 'story';
    buttons[0].textContent = mode === 'story' ? 'Previous flight' : '← Previous';
    buttons[1].textContent = mode === 'story' ? 'Next flight' : 'Next →';
    if (mode === 'story') landscape();
    node('.storyRoute').hidden = mode !== 'story' || !f;
    canvas.hidden = !f;
    node('.byline').textContent = '';
    node('.itinerary').replaceChildren();
    pause();
    if (!f) {
      node('h2').textContent = card ? 'Your first postcard' : 'Quiet sky';
      write(
        card
          ? 'When a nearby flight has a known destination, its postcard will appear here.'
          : 'The next aircraft in your tracking area will appear here.',
        feed.state,
      );
      return;
    }
    if (card) {
      Cards.draw(canvas, f, () => {
        if (ticket === run && panel.open && mode === 'cards') Cards.draw(canvas, f);
      });
      Itinerary.display(node('.itinerary'), f);
      readTrack(f);
      node('.byline').textContent = [
        f.flightNumber || f.callsign,
        [f.origin, f.destination].filter(Boolean).join(' → '),
      ]
        .filter(Boolean)
        .join('    ');
      node('h2').textContent = Cards.title(f);
      const text = postcardText(f);
      write(
        text || 'Spotted on ' + UKTime.longDate(f.date) + '. ' + (f.country || ''),
        f.sample ? 'Sample flight' : text ? 'AI postcard' : '',
      );
      if (!f.sample && !text && f.callsign) tell(f, ticket, true, unattended);
    } else {
      illustration(canvas, f);
      if (mode === 'story' && automatic && !drawer && !reduced()) {
        canvas.animate([{ transform: 'translateX(7%)' }, { transform: 'translateX(-8%)' }], {
          duration: 90000,
          easing: 'linear',
          fill: 'forwards',
        });
      }
      const info = Fleet.describe(f);
      describeFlight(f);
      node('h2').textContent = info.typeName || 'Above us';
      if (mode === 'ask') {
        node('h2').textContent = questions[question][0];
        write(
          '↑ ↓  Choose a question',
          '← →  Change aircraft    ·    ' + (question + 1) + ' / ' + questions.length,
        );
      } else tell(f, ticket, false, unattended);
    }
  }
  function step(n, unattended = false) {
    const list = items();
    if (!list.length) return;
    current = id(list[(list.indexOf(shown()) + n + list.length) % list.length]);
    paint(unattended);
  }
  function open(which, flight, side = false, unattended = false) {
    dismiss();
    cancelIdle();
    if (prefs.live) Portrait.track(feed.visible);
    mode = which;
    drawer = side;
    current = id(flight);
    automatic = !side && mode !== 'ask';
    panel.classList.toggle('drawer', side);
    panel.classList.toggle('still', reduced());
    if (!panel.open) panel.showModal();
    paint(unattended);
    buttons[2].focus();
  }
  function close() {
    clearTimeout(flyout);
    run++;
    panel.close();
    clearTimeout(rotation);
    clearTimeout(hide);
    canvas.width = canvas.width;
    render();
    wake();
  }
  function flip() {
    const f = shown();
    if (mode === 'story') {
      const target =
        f &&
        (Portrait.routeFor(f).destination ||
          bookRoute?.destination ||
          album.find((c) => c.callsign && c.callsign === f.callsign)?.destination);
      mode = 'cards';
      current = target;
    } else {
      mode = 'story';
      current = feed.visible.find((v) => v.callsign && v.callsign === f?.callsign)?.id;
    }
    paint();
  }
  node('h2').onclick = () => {
    if (mode === 'ask') {
      question = (question + 1) % questions.length;
      paint();
    }
  };
  buttons[0].onclick = () => step(-1);
  buttons[1].onclick = () => step(1);
  buttons[2].onclick = () => {
    if (mode !== 'ask') return flip();
    if (shown()) tell(shown(), ++run);
  };
  buttons[3].onclick = () => {
    automatic = !automatic;
    if (mode === 'story') canvas.getAnimations().forEach((a) => (automatic ? a.play() : a.pause()));
    pause();
    buttons[3].textContent = automatic ? 'Pause' : 'Play';
  };
  buttons[4].onclick = close;
  buttons[5].onclick = () => {
    landscape();
    pause();
  };
  node('.storyIndex button:first-child').onclick = () => turnPage(-1);
  node('.storyIndex button:last-child').onclick = () => turnPage(1);
  panel.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  panel.onkeydown = (e) => {
    e.stopPropagation();
    pause();
    const k = e.keyCode;
    if (k === 461 || k === 27) close();
    else if (mode === 'ask' && (k === 38 || k === 40)) {
      question = (question + (k === 38 ? -1 : 1) + questions.length) % questions.length;
      paint();
      buttons[2].focus();
    } else if (k === 404 || e.key === 'g') {
      close();
      if (feed.ambient) leaveAmbient();
      gallery();
    } else if (k === 37 || k === 39) {
      if (mode === 'story') turnPage(k === 37 ? -1 : 1);
      else step(k === 37 ? -1 : 1);
    } else if (k === 38 || k === 40) {
      const choices = buttons.filter((b) => !b.hidden && !b.disabled);
      choices[
        (choices.indexOf(document.activeElement) + (k === 38 ? -1 : 1) + choices.length) % choices.length
      ].focus();
    } else if (k === 13) {
      if (!e.repeat) document.activeElement.click();
    } else return;
    e.preventDefault();
  };
  panel.onpointermove = pause;
  panel.onwheel = (e) => {
    e.preventDefault();
    if (!e.deltaY) return;
    pause();
    if (mode === 'story') turnPage(Math.sign(e.deltaY));
    else step(Math.sign(e.deltaY));
  };
  document.addEventListener('visibilitychange', () => {
    if (panel.open) pause();
  });
  let insight, flyout, lastSubject;
  function ambientFacts(on) {
    clearTimeout(insight);
    if (!on || document.hidden || !feed.home.portrait?.facts) return;
    insight = setTimeout(() => {
      if (!feed.ambient || document.hidden) return;
      const pool = feed.visible.filter((f) => !f.ground && f.id !== lastSubject);
      const f = pool.find((f) => f.overhead) || pool.find((f) => f.approaching) || pool[0];
      if (f && !panel.open && !dialog.open) {
        lastSubject = f.id;
        open('story', f, true, true);
        flyout = setTimeout(close, 24000);
      }
      ambientFacts(true);
    }, 150000);
  }
  function sync() {
    if (panel.open && !document.hidden && mode !== 'cards' && shown()) {
      const f = shown();
      const route = Portrait.routeFor(f);
      if (
        mode === 'story' &&
        bookRoute &&
        ['origin', 'destination'].some((k) => route[k] && bookRoute[k] && route[k] !== bookRoute[k])
      ) {
        // Route resolution can finish after an archived story is displayed.
        // Do not continue telling a story for a different city pair.
        readBook(f, { story: localStory(f) }, 'Route updated');
      }
      describeFlight(f);
      node('#journalCount').textContent = feed.visible.indexOf(f) + 1 + ' / ' + feed.visible.length;
    }
    if (panel.open && !document.hidden && mode !== 'cards' && !shown() && (current || feed.visible.length))
      paint(true);
  }
  return {
    get active() {
      return panel.open;
    },
    open,
    close,
    get mode() {
      return panel.open ? mode : null;
    },
    collect,
    collection,
    quizDeck,
    quizExplain,
    ambientFacts,
    sync,
    preview(c, card) {
      if (card) {
        const f = collection()[0] || samples[0];
        Cards.draw(c, f, () => {
          if (c.dataset.scene === 'Postcards') Cards.draw(c, f);
        });
      } else illustration(c, feed.visible[0] || Fleet.examples[0]);
    },
  };
}
