'use strict';
const assert = require('node:assert/strict');
const { createStory } = require('../service/com.ncoll.flightradarwebos.service/stories');
const route = {
  origin: 'LHR',
  destination: 'JFK',
  city: 'New York',
  country: 'United States',
  flightNumber: 'BA117',
};
const valid = { callsign: 'BAW117', type: 'B77W', speed: 485, alt: 33000 };
const reply = {
  status: 'completed',
  output: [
    {
      type: 'message',
      role: 'assistant',
      content: [
        {
          type: 'output_text',
          text: JSON.stringify({ story: 'Wings bend in flight.', postcard: 'New York has a huge park.' }),
        },
      ],
    },
  ],
};
async function run() {
  const requests = [];
  let time = 0;
  const opts = {
    getKey: () => 'fixture',
    lookup: async (code) => (code === 'BAW117' ? route : null),
    now: () => time,
    send: async (_, body) => {
      requests.push(body);
      return reply;
    },
  };
  const quiz = {
    question: 'What spins above the helicopter?',
    answer: 'Rotor',
    fact: 'Blades produce lift.',
  };
  const pack = createStory({
    ...opts,
    send: async (_, body) => {
      assert.equal(body.text.format.schema.properties.bonus.items.type, 'object');
      assert.deepEqual(JSON.parse(body.input).quiz, quiz);
      return {
        status: 'completed',
        output: [
          {
            type: 'message',
            role: 'assistant',
            content: [
              {
                type: 'output_text',
                text: JSON.stringify({
                  story: 'Blades turn.',
                  bonus: [
                    { question: 'One?', answer: 'Yes' },
                    { question: 'Two?', answer: 'No' },
                  ],
                }),
              },
            ],
          },
        ],
      };
    },
  });
  assert.equal((await pack({ quiz })).bonus.length, 2);
  assert.equal((await pack({ quiz })).cached, true);
  await assert.rejects(pack({ quiz: { ...quiz, question: '<bad>' } }), { statusCode: 400 });
  const card = {
    question: 'What flies?',
    answer: 'Plane',
    wrong1: 'Train',
    wrong2: 'Boat',
    fact: 'Wings create lift.',
  };
  const deck = [{ topic: 'Planes', level: 1, ignored: 'private' }];
  const generateCards = createStory({
    ...opts,
    send: async (_, body) => {
      assert.equal(body.text.format.schema.properties.cards.minItems, 1);
      assert.ok(!body.input.includes('private'));
      return {
        status: 'completed',
        output: [
          {
            type: 'message',
            role: 'assistant',
            content: [{ type: 'output_text', text: JSON.stringify({ cards: [card] }) }],
          },
        ],
      };
    },
  });
  assert.equal((await generateCards({ deck, edition: 1 })).cards[0].answer, 'Plane');
  card.wrong1 = 'plane';
  await assert.rejects(generateCards({ deck, edition: 2 }), { statusCode: 503 });
  await assert.rejects(generateCards({ deck: [{ topic: 'Unknown', level: 3 }], edition: 1 }), {
    statusCode: 400,
  });
  let clock = 0;
  const limit = createStory({ ...opts, now: () => clock, send: async () => reply });
  for (let i = 0; i < 500; i++) {
    await limit({ type: 'A' + String(i).padStart(3, '0') });
    clock += 11000;
  }
  await assert.rejects(limit({ type: 'B123' }), { statusCode: 429 });
  clock += 86400000;
  assert.ok((await limit({ type: 'B123' })).story);
  const story = createStory(opts);
  const pages = ['Aircraft origins', 'London', 'Airmail', 'New York', 'Look at the wing'];
  const bookCalls = [];
  const bookService = createStory({
    ...opts,
    lookup: async (code) => (code === valid.callsign ? { ...route, originCity: 'London' } : null),
    send: async (_, body) => {
      bookCalls.push(body);
      const data = JSON.parse(body.input);
      const value = { story: 'A shiny wing!', chapters: pages };
      if (data.writePostcard) value.postcard = 'A yellow cab.';
      const fixture = JSON.parse(JSON.stringify(reply));
      fixture.output[0].content[0].text = JSON.stringify(value);
      return fixture;
    },
  });
  const book = { ...valid, book: true };
  const [first, second] = await Promise.all([bookService(book), bookService({ ...book, alt: 24000 })]);
  assert.deepEqual(first, second);
  assert.equal(bookCalls.length, 1);
  assert.deepEqual(first.chapters, pages);
  assert.equal(first.originCity, 'London');
  assert.equal(first.flightNumber, route.flightNumber);
  assert.equal(first.postcard, 'A yellow cab.');
  assert.equal(bookCalls[0].text.format.name, 'airspace_book');
  assert.ok(!bookCalls[0].input.includes(valid.callsign));
  const savedBook = await bookService({ ...book, cachedDestination: 'JFK', level: 'Young' });
  assert.equal(savedBook.postcard, '');
  assert.equal(savedBook.destination, 'JFK');
  const context = JSON.parse(bookCalls[1].input);
  assert.equal(context.origin.city, 'London');
  assert.equal(context.destination.city, 'New York');
  assert.equal(bookCalls[1].text.format.schema.properties.postcard, undefined);
  const noAirport = await bookService({ book: true, type: 'A320' });
  assert.equal(noAirport.destination, '');
  assert.equal(noAirport.postcard, '');
  assert.equal(noAirport.chapters.length, 5);
  await assert.rejects(bookService({ ...book, quiz }), { statusCode: 400 });
  time += 60001;
  for (const bad of [pages[0], 'x'.repeat(241), '12 km', '']) {
    pages[4] = bad;
    await assert.rejects(bookService({ ...book, level: 'Expert' }), { statusCode: 503 });
  }
  pages.pop();
  await assert.rejects(bookService({ ...book, level: 'Expert' }), { statusCode: 503 });
  const [a, b] = await Promise.all([story(valid), story(valid)]);
  assert.deepEqual(a, b);
  assert.equal(requests.length, 1);
  const reused = createStory({
    ...opts,
    send: async (_, body) => {
      assert.ok(!JSON.parse(body.input).destination);
      return reply;
    },
  });
  const flightOnly = await reused({ ...valid, cachedDestination: 'JFK' });
  assert.equal(flightOnly.destination, 'JFK');
  assert.equal(flightOnly.postcard, '');
  const archived = createStory({
    ...opts,
    lookup: async () => ({ destination: 'CDG' }),
    send: async (_, body) => {
      assert.equal(JSON.parse(body.input).destination.airport, 'JFK');
      return reply;
    },
  });
  assert.equal((await archived({ ...valid, savedAirport: 'JFK' })).destination, 'JFK');
  assert.equal(a.destination, 'JFK');
  assert.equal(a.flightNumber, 'BA117');
  assert.equal(a.postcard, 'New York has a huge park.');
  assert.equal(requests[0].model, 'gpt-6.2-sol');
  assert.equal(requests[0].reasoning.effort, 'low');
  assert.equal((await story(valid)).cached, true);
  assert.equal(requests[0].store, false);
  assert.equal(requests[0].text.format.strict, true);
  assert.ok(!requests[0].input.includes('BAW117'));
  assert.equal((await story({ ...valid, speed: 483 })).story, a.story);
  assert.equal(requests.length, 1);
  const noRoute = await story({ ...valid, callsign: 'G-TEST', prompt: 'not allowed' });
  assert.equal(noRoute.postcard, '');
  assert.ok(!requests[1].input.includes('not allowed'));
  assert.ok(!requests[1].input.includes('destination'));
  await assert.rejects(story({ type: 'free text' }), { statusCode: 400 });
  await assert.rejects(createStory({ ...opts, getKey: () => null })(valid), { statusCode: 401 });
  await assert.rejects(createStory({ ...opts, send: async () => ({ status: 'incomplete' }) })(valid), {
    statusCode: 503,
  });
  for (let i = 0; i < 4; i++) await story({ ...valid, type: 'A32' + i });
  await assert.rejects(story({ ...valid, type: 'A388' }), { statusCode: 429 });
  time += 60001;
  assert.equal((await story({ ...valid, type: 'A388' })).destination, 'JFK');
  console.log('Stories · privacy, response validation, missing routes, coalescing, caching and caps passed');
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
