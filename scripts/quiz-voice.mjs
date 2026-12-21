// Package the pinned meSpeak engine and only its British English voice.
// An inline worker avoids cross-origin file: worker loads on packaged webOS.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const source = (path) => readFileSync(require.resolve('mespeak/' + path), 'utf8');
const worker = `
const engine = { exports: {} };
(function(module) {
${source('src/ESpeak.js')}
})(engine);
const speech = { exports: {} };
(function(module, require) {
${source('src/index.js')}
})(speech, () => engine.exports);
speech.exports.loadConfig(${source('src/mespeak_config.json')});
speech.exports.loadVoice(${source('voices/en/en.json')});
const characters = {
  Aristotle: { variant: 'm2', speed: 145, pitch: 43 },
  Primrose: { variant: 'f3', speed: 159, pitch: 54 }
};
self.onmessage = ({data: {id, words, character, speed = 1}}) => {
  const profile = characters[character] || {speed: 150};
  const wav = speech.exports.speak(words, {rawdata: true, amplitude: 95, ...profile, speed: Math.round(profile.speed * speed)});
  self.postMessage({id, wav}, [wav]);
};`;
writeFileSync(
  'app/quiz-voice.js',
  '// meSpeak 2.0.2 (GPL), see scripts/quiz-voice.mjs\nwindow.quizVoiceSource = ' +
    JSON.stringify(worker) +
    ';\n',
);
