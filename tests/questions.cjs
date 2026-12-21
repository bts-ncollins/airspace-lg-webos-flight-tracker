'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const context = vm.createContext({ window: {} });
for (const script of ['traffic', 'questions']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../app', script + '.js'), 'utf8'), context);
}
const { make, topics } = context.window.Questions;
const live = { type: 'A380', operator: 'BAW', alt: 21050, distance: 34.4, heading: 350, speed: 450 };
assert.equal(topics.length, 7);
let count = 0;
for (const topic of topics)
  for (let level = 1; level <= 5; level++)
    for (let turn = 0; turn < 15; turn++) {
      for (const flights of [
        [],
        [live],
        [{ speed: null, distance: null, heading: null, alt: null }],
        [{ ground: true }],
      ]) {
        const q = make(topic, level, flights, turn);
        assert.ok(q.flight);
        const options = [q.answer, ...q.others];
        assert.equal(options.length, 3);
        assert.equal(new Set(options).size, 3);
        for (const line of [q.question, q.fact, ...options]) {
          assert.ok(typeof line === 'string' && line.trim());
          assert.doesNotMatch(line, /kilomet|\b(km|nm|kt|knots)\b/i);
        }
        if (!flights.length || flights[0].ground) assert.ok(q.practice);
        count++;
      }
    }
const speed = make('Overhead', 5, [live], 2);
assert.equal(speed.practice, false);
assert.match(speed.question, /518 mph/);
assert.equal(speed.answer, '86 miles');
live.speed = 400;
assert.equal(speed.flight.speed, 450);
assert.equal(make('Overhead', 5, [live], 3).answer, '170°');
console.log(count, 'quiz cases passed, including frozen live data, practice and UK units');
