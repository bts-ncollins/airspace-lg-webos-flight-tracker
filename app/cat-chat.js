'use strict';

// Aristotle opens each exchange. Primrose gets the last word.
const CatChat = (() => {
  const scenes = [
    [
      'I’ve built us a control tower.',
      'That’s the box the kettle came in.',
      'Excellent views of the kitchen.',
      'Clear the toast for landing.',
    ],
    [
      'I’ve lost my boarding pass.',
      'You were sitting on it.',
      'How did you know?',
      'It says seat four on your bottom.',
    ],
    [
      'Which way is Cardiff?',
      'Follow the smell of warm Welsh cakes.',
      'That takes me to the kitchen.',
      'Excellent. We’re on course.',
    ],
    [
      'I can fit in this suitcase.',
      'What about your tail?',
      'It can travel separately.',
      'It’ll miss you at baggage reclaim.',
    ],
    [
      'I’ve taught the gulls to fly in a V.',
      'That one’s going the wrong way.',
      'He’s a very independent learner.',
      'He’s seen a chip.',
    ],
    [
      'Shall we play airport?',
      'Fine. I’ll be the pilot.',
      'And what shall I be?',
      'The fluffy thing on the microphone.',
    ],
    [
      'I can hear the sea in this shell.',
      'May I have a listen?',
      'What can you hear?',
      'You, breathing down my ear.',
    ],
    [
      'My ears keep turning round.',
      'You’re scanning the sky.',
      'What’s that tiny click behind us?',
      'Tin opener. Both ears to the rear!',
    ],
    ['I’ve drawn a map of Wales.', 'Where are we on it?', 'Under your left paw.', 'Oh. Sorry, Swansea.'],
    [
      'I fancy a trip to Paris.',
      'For the Eiffel Tower?',
      'For a little round cheese.',
      'You can get that in Barry.',
    ],
    [
      'The moon’s following us again.',
      'Stop walking and see what it does.',
      'It stopped too!',
      'Very suspicious. Take notes.',
    ],
    [
      'Do pilots get a window seat?',
      'Two big windows, right at the front.',
      'Who gets the little middle bit?',
      'Probably a small cactus.',
    ],
    [
      'Welcome aboard my paper plane.',
      'It’s a shopping list.',
      'We’re flying straight to the shops.',
      'Mind the sharp turn at broccoli.',
    ],
    [
      'I’ve knitted a runway.',
      'How long is it?',
      'It reached the garden gate.',
      'Past tense? Check my ball of wool.',
    ],
    [
      'I’ve packed for every kind of weather.',
      'Even sideways rain?',
      'I’ve brought four little boots.',
      'Then why am I wearing two of them?',
    ],
    [
      'What would you call our airline?',
      'Primrose Air. Nice and short.',
      'What about Aristotle?',
      'You’d need a longer plane.',
    ],
    [
      'The tower wants our height.',
      'With or without ears?',
      'With ears, I suppose.',
      'Hang on. I’ll sit up straight.',
    ],
    [
      'How far can you see tonight?',
      'All the way to the moon.',
      'Can you see my missing sock?',
      'That’s a different sort of far.',
    ],
    [
      'I’ve opened a lost property office.',
      'Has anyone handed in a bell?',
      'A small silver one that jingles?',
      'Yes. Why is your tummy ringing?',
    ],
    [
      'Can you teach me to land softly?',
      'Bend your knees. Spread your paws.',
      'Then what?',
      'Move the biscuit tin first.',
    ],
    [
      'I’ve found the warmest seat on board.',
      'Where is it?',
      'Just behind the captain.',
      'That’s my lap, Aristotle.',
    ],
    [
      'There’s a dragon over the hills!',
      'That’s a cloud with a long neck.',
      'Now it’s got a little hat.',
      'A very smart dragon, then.',
    ],
    [
      'I’m practising my cabin announcement.',
      'Go on. Use your best voice.',
      'Would the owner of a red dot…',
      'WHERE?',
    ],
    [
      'We need a windsock for the runway.',
      'Borrow one from the washing line.',
      'This one has a hole in the toe.',
      'Perfect. The wind can get out.',
    ],
    [
      'I can spell my name with skywriting.',
      'That’s a lot of letters.',
      'I’ve got as far as the first A.',
      'Save the rest for tomorrow’s sky.',
    ],
    [
      'Is the runway clear, Primrose?',
      'One snail crossing from the left.',
      'Shall I tell the pilot to wait?',
      'Yes. He’s nearly halfway.',
    ],
    [
      'I’m making a tiny airport for bees.',
      'Where will they land?',
      'On the yellow flowers.',
      'I’ll put a daisy by Arrivals.',
    ],
    [
      'Do you remember our first flight?',
      'From the sofa to the bookcase?',
      'A beautiful take-off.',
      'The vase had a rather bumpy landing.',
    ],
    [
      'Let’s send a postcard to the moon.',
      'What shall I write?',
      'Wish you were here.',
      'Where would we put it?',
    ],
    [
      'You can have my spot by the window.',
      'But it’s your favourite spot.',
      'I can see the sky in your eyes.',
      'Shuffle up. There’s room for two.',
    ],
  ];
  // Include the original flight-aware (or quiet sky) conversation once per round.
  let bag = [],
    previous;
  function next() {
    if (!bag.length) {
      bag = [...scenes, null];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      const last = bag.length - 1;
      if (bag[last] === previous) [bag[0], bag[last]] = [bag[last], bag[0]];
    }
    previous = bag.pop();
    return previous;
  }
  return { next };
})();
