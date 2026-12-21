'use strict';

window.Questions = (() => {
  // Cards progress from picture clues to specialist clues. The last column
  // optionally selects the aircraft that must be shown with the question.
  const decks = {
    Planes: [
      [
        'What spins above this aircraft?',
        'Rotor',
        'Wheels',
        'Seats',
        'The rotor blades lift a helicopter.',
        'R44',
      ],
      [
        'What colour is this KLM plane’s roof?',
        'Blue',
        'Red',
        'Yellow',
        'Look for the blue roof and little crown.',
        'E190',
      ],
      [
        'Which end has the cockpit?',
        'Nose',
        'Tail',
        'Wing tip',
        'The pilots look out through the front windows.',
      ],
      [
        'Where does this little plane have a propeller?',
        'On the nose',
        'On the roof',
        'On the tail',
        'The spinning blades pull it forward.',
        'C172',
      ],
      [
        'Which airline has this orange tail?',
        'easyJet',
        'KLM',
        'Emirates',
        'Look for the orange paint under the windows too.',
        'A20N',
      ],
      [
        'Which jet has two full passenger decks?',
        'Airbus A380',
        'Boeing 787',
        'Airbus A320',
        'Look for two long rows of windows.',
        'A388',
      ],
      [
        'Which company built this 787?',
        'Boeing',
        'Airbus',
        'Embraer',
        'The 787 family is called Dreamliner.',
        'B789',
      ],
      [
        'Which aircraft family includes the E190?',
        'E-Jet',
        'Dreamliner',
        'Jumbo Jet',
        'Embraer built this regional jet.',
        'E190',
      ],
      [
        'Which aircraft does B77W identify?',
        '777-300ER',
        '737-800',
        '787-9',
        'ER means extended range.',
        'B77W',
      ],
      [
        'Which code matches the A350-1000?',
        'A35K',
        'A359',
        'A388',
        'A359 identifies the shorter A350-900.',
        'A35K',
      ],
    ],
    World: [
      [
        'Where would you see the Eiffel Tower?',
        'Paris',
        'London',
        'Dublin',
        'The tower stands beside the River Seine.',
      ],
      [
        'Which animal lives wild in Australia?',
        'Kangaroo',
        'Polar bear',
        'Giraffe',
        'A baby kangaroo is called a joey.',
      ],
      [
        'What is on the Welsh flag?',
        'Red dragon',
        'Blue whale',
        'Gold star',
        'Look for the dragon above green and white.',
      ],
      [
        'Which city has red double-decker buses and Big Ben?',
        'London',
        'Rome',
        'Dubai',
        'Big Ben is the bell inside the tower.',
      ],
      ['Where can we visit the pyramids of Giza?', 'Egypt', 'Canada', 'Japan', 'Giza is beside Cairo.'],
      [
        'Which ocean lies between Wales and Boston?',
        'Atlantic',
        'Pacific',
        'Indian',
        'Boston is on the east coast of the USA.',
      ],
      ['Vancouver is in which country?', 'Canada', 'USA', 'Australia', 'Vancouver faces the Pacific Ocean.'],
      [
        'Where would you land with a ticket to AMS?',
        'Amsterdam',
        'Athens',
        'Abu Dhabi',
        'Schiphol serves Amsterdam.',
      ],
      [
        'Which airport is closest to Cardiff?',
        'CWL',
        'LHR',
        'AMS',
        'CWL is Cardiff Airport in the Vale of Glamorgan.',
      ],
      [
        'Which airport uses YVR?',
        'Vancouver',
        'Toronto',
        'Boston',
        'Many Canadian airport codes start with Y.',
      ],
    ],
    Science: [
      [
        'What helps a pilot see through rain?',
        'Wipers',
        'Wheels',
        'Seat belts',
        'Many planes have windscreen wipers, just like cars.',
      ],
      [
        'Which part helps a plane lift off?',
        'Wings',
        'Windows',
        'Seats',
        'Wings turn air downwards, lifting the plane.',
      ],
      [
        'What rolls along the runway?',
        'Tyres',
        'Windows',
        'Wing tips',
        'The wheels spin up when the tyres touch down.',
      ],
      [
        'What does a pilot use to talk to the tower?',
        'Radio',
        'Torch',
        'Whistle',
        'Pilots share a radio channel with controllers.',
      ],
      [
        'What fills a fluffy white cloud?',
        'Tiny droplets',
        'Cotton wool',
        'Soap bubbles',
        'A cloud can hold water drops or ice crystals.',
      ],
      [
        'What pulls a plane down towards Earth?',
        'Gravity',
        'Thrust',
        'Lift',
        'In steady level flight lift balances weight.',
      ],
      [
        'What are the long white trails behind jets?',
        'Ice crystals',
        'Steam bubbles',
        'Liquid fuel',
        'Water from the exhaust freezes in very cold air.',
      ],
      [
        'Why pressurise the cabin at cruising height?',
        'Easier breathing',
        'Less drag',
        'Extra lift',
        'Thin air outside gives less oxygen per breath.',
      ],
      [
        'Which control surface moves the nose left or right?',
        'Rudder',
        'Elevator',
        'Flap',
        'This rotation is called yaw.',
      ],
      [
        'Which instruments use pressure to measure height?',
        'Altimeters',
        'Compasses',
        'Tachometers',
        'A barometric altimeter measures static air pressure.',
      ],
    ],
    Detective: [
      [
        'I can hover and have a spinning roof. What am I?',
        'Helicopter',
        'Jet',
        'Bus',
        'A helicopter can stay above one spot.',
        'R44',
      ],
      [
        'I am a tall building where controllers watch planes.',
        'Tower',
        'Hangar',
        'Shop',
        'Look for windows all around the top.',
      ],
      [
        'I am a road where planes take off. What am I?',
        'Runway',
        'Motorway',
        'Footpath',
        'White markings help pilots line up.',
      ],
      [
        'I am a stripy sock that points downwind.',
        'Windsock',
        'Scarf',
        'Flagpole',
        'Air enters the wide end.',
      ],
      [
        'I am a giant shed for aircraft. What am I?',
        'Hangar',
        'Runway',
        'Gate',
        'Engineers can work on planes indoors here.',
      ],
      [
        'I have a hump at the front and four jet engines.',
        'Boeing 747',
        'Airbus A320',
        'Boeing 787',
        'The hump holds a short upper deck.',
        'B748',
      ],
      [
        'I begin with BA and my home hub is Heathrow.',
        'British Airways',
        'KLM',
        'Ryanair',
        'BA is the airline code on the ticket.',
        'A35K',
      ],
      [
        'My green light marks which side facing forward?',
        'Right',
        'Left',
        'Rear',
        'Green marks starboard and red marks port.',
      ],
      [
        'My ticket reads BA87. Which radar prefix fits?',
        'BAW',
        'BRS',
        'BOS',
        'British Airways uses BA on tickets and BAW on radar.',
        'A35K',
      ],
      [
        'I am B738. Which 737 variant am I?',
        '737-800',
        '737 MAX 8',
        '737-900',
        'B38M identifies the MAX 8.',
        'B738',
      ],
    ],
    Cats: [
      [
        'Who has a fluffy brown coat?',
        'Aristotle',
        'Primrose',
        'Both cats',
        'Aristotle is the Siberian forest cat.',
      ],
      [
        'Who has a grey and white face?',
        'Primrose',
        'Aristotle',
        'Both cats',
        'Look for Primrose’s white blaze.',
      ],
      ['Both cats need a seat each. How many seats?', '2', '1', '4', 'One for each cat. Tails travel free!'],
      [
        'Each cat packs two socks. How many socks?',
        '4',
        '2',
        '6',
        'Two pairs make four socks. Eight paws, though!',
      ],
      ['Primrose has five treats and eats two. How many left?', '3', '2', '7', 'Count back two from five.'],
      [
        'Aristotle naps from 2 pm to 5 pm. How long?',
        '3 hours',
        '2 hours',
        '5 hours',
        'He slept through the entire snack trolley.',
      ],
      [
        'The cats have 18 stamps between them. Half each?',
        '9',
        '8',
        '12',
        'Nine each makes eighteen in total.',
      ],
      [
        'The cats fly at 300 mph for 20 minutes. How far?',
        '100 miles',
        '60 miles',
        '150 miles',
        'Twenty minutes is a third of an hour.',
      ],
      [
        'Primrose leaves at 23:45. What time is 50 minutes later?',
        '00:35',
        '00:25',
        '01:05',
        'Fifteen minutes to midnight, then another 35.',
      ],
      [
        'Aristotle turns left 90° from track 045°. New track?',
        '315°',
        '135°',
        '225°',
        'Turn through north and on to north-west.',
      ],
    ],
  };

  const topics = ['Planes', 'World', 'Overhead', 'Science', 'Size', 'Detective', 'Cats'];
  function numeric(question, n, unit, gap, fact) {
    const format = (value) => value.toLocaleString('en-GB') + ' ' + unit;
    return [question, format(n), format(n + gap), format(n > gap ? n - gap : n + 2 * gap), fact];
  }
  function size(level, turn) {
    const n = 2 + (turn % 5);
    const kind = (turn + level) % 3;
    if (level === 1) {
      if (!kind)
        return numeric('Count the windows   ' + '▣ '.repeat(n), n, 'windows', 1, 'One square per window.');
      if (kind === 1)
        return numeric('Count the stars   ' + '★ '.repeat(n), n, 'stars', 1, 'One star for each pilot.');
      return numeric(
        'One wing is ' + n + ' metres long. Two together?',
        n * 2,
        'metres',
        n,
        'Add the two lengths.',
      );
    }
    if (!kind)
      return numeric(
        'A model wing is ' + n + ' ft long. How many inches?',
        n * 12,
        'inches',
        12,
        'There are 12 inches in a foot.',
      );
    if (kind === 1)
      return numeric(
        'A ' + n * 12 + ' metre hangar fits how many 12 metre buses end to end?',
        n,
        'buses',
        1,
        'Divide the hangar length by 12.',
      );
    const miles = n + level;
    return numeric(
      'How high is ' + (miles * 5280).toLocaleString('en-GB') + ' ft in miles?',
      miles,
      'miles',
      2,
      'One mile is 5,280 feet.',
    );
  }
  function overhead(f, level, turn) {
    const fields = [];
    if (level === 1 && Number.isFinite(f.distance)) {
      const miles = Math.round(f.distance);
      const other = miles + ((turn % 3) + 1);
      const near = turn % 2 === 0;
      return [
        'Our plane is about ' +
          miles +
          ' miles away. A kite is ' +
          other +
          '. Which is ' +
          (near ? 'nearer?' : 'further?'),
        near ? 'Plane' : 'Kite',
        near ? 'Kite' : 'Plane',
        'Both equal',
        miles + ' is less than ' + other + '.',
      ];
    }
    if (Number.isFinite(f.alt) && f.alt >= 0) {
      const step = level <= 2 ? 1000 : 500;
      const alt = Math.round(f.alt);
      fields.push(
        numeric(
          alt.toLocaleString('en-GB') + ' ft now. Climb ' + step + ' ft. New height?',
          alt + step,
          'ft',
          step,
          'Add the climb to the starting height.',
        ),
      );
    }
    if (Number.isFinite(f.distance)) {
      const d = Math.round(f.distance);
      const extra = level === 1 ? 1 : 2 + (turn % 9);
      fields.push(
        numeric(
          'About ' + d + ' miles away. Fly ' + extra + ' more straight away from us. How far?',
          d + extra,
          'miles',
          extra,
          'Moving away increases the distance.',
        ),
      );
    }
    if (level >= 2 && Number.isFinite(f.speed) && f.speed > 0) {
      const mph = UK.mph(f.speed);
      const divisor = level === 2 ? 2 : level === 3 ? 3 : 6;
      fields.push(
        numeric(
          mph + ' mph for ' + 60 / divisor + ' minutes. Nearest mile?',
          Math.round(mph / divisor),
          'miles',
          5,
          'Divide the speed by ' + divisor + ' and round.',
        ),
      );
    }
    if (level >= 3 && Number.isFinite(f.heading)) {
      const heading = Math.round(f.heading) % 360;
      const reverse = (heading + 180) % 360;
      fields.push([
        'Track ' + heading + '°. Which track goes straight back?',
        reverse + '°',
        ((reverse + 90) % 360) + '°',
        ((reverse + 270) % 360) + '°',
        'A half turn changes the track by 180°.',
      ]);
    }
    return fields[turn % fields.length];
  }
  function make(topic, level = 1, flights = [], turn = 0) {
    level = Math.max(1, Math.min(5, Math.round(level)));
    const live = flights.filter((f) => !f.ground);
    const sample = sampleTraffic().filter((f) => !f.ground);
    let flight = live[turn % live.length] || sample[turn % sample.length];
    let card;
    if (topic === 'Overhead') {
      card = overhead(flight, level, turn);
      if (!card) {
        flight = sample[turn % sample.length];
        card = overhead(flight, level, turn);
      }
    } else if (topic === 'Size') card = size(level, turn);
    else {
      const deck = decks[topic] || decks.Planes;
      const start = [0, 1, 2, 4, 5][level - 1];
      card = deck[start + (turn % 5)];
      if (card[5]) {
        const example = sample.find((f) => f.type === card[5]);
        flight = live.find((f) => f.type === example.type && f.operator === example.operator) || example;
      }
    }
    const [question, answer, a, b, fact] = card;
    return {
      question,
      answer,
      others: [a, b],
      fact,
      flight: { ...flight },
      practice: !live.includes(flight),
    };
  }
  return { topics, make };
})();
