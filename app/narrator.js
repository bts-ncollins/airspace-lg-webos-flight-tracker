'use strict';
const speechSpeed = 1;
let voicePackage;
function createNarrator(dialog, failed) {
  let context, source;
  let sequence = 0,
    speech,
    timer,
    worker,
    nativeFailed = false;
  function cancel() {
    sequence++;
    clearTimeout(timer);
    if (speech) {
      speech.onstart = speech.onerror = null;
      speech = null;
      window.speechSynthesis.cancel();
    }
    if (source) {
      source.stop();
      source.disconnect();
      source = null;
    }
  }
  function release() {
    cancel();
    worker?.terminate();
    worker = null;
    context?.close();
    context = null;
  }
  function load() {
    if (!voicePackage)
      voicePackage = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'quiz-voice.js';
        script.onload = resolve;
        script.onerror = () => {
          voicePackage = null;
          reject(new Error('Speech package unavailable'));
        };
        document.head.append(script);
      });
    return voicePackage;
  }
  function fail(id) {
    if (id !== sequence) return;
    release();
    failed();
  }
  async function offline(words, id, character) {
    try {
      context ||= new AudioContext();
      timer = setTimeout(() => fail(id), 15000);
      await Promise.all([context.resume(), load()]);
      if (id !== sequence || document.hidden) return;
      if (!worker) {
        const src = URL.createObjectURL(new Blob([window.quizVoiceSource], { type: 'text/javascript' }));
        try {
          worker = new Worker(src);
        } finally {
          URL.revokeObjectURL(src);
        }
        // The C4 media element rejects temporary WAV URLs. Decode the
        // transferred bytes directly and discard a late decode after navigation.
        worker.onmessage = async ({ data }) => {
          if (data.id !== sequence || document.hidden) return;
          try {
            const buffer = await context.decodeAudioData(data.wav);
            if (data.id !== sequence || document.hidden) return;
            clearTimeout(timer);
            source = context.createBufferSource();
            source.buffer = buffer;
            source.connect(context.destination);
            source.start();
          } catch {
            fail(data.id);
          }
        };
      }
      worker.onerror = () => fail(id);
      worker.postMessage({ words, id, character, speed: speechSpeed });
    } catch {
      fail(id);
    }
  }
  function say(words, character) {
    cancel();
    const id = sequence;
    // Character voices use the same two profiles on every TV.
    if (character) return offline(words, id, character);
    function fallback() {
      if (sequence !== id || nativeFailed) return;
      nativeFailed = true;
      cancel();
      offline(words, sequence);
    }
    try {
      const synth = window.speechSynthesis;
      const voices =
        !nativeFailed && synth && window.SpeechSynthesisUtterance
          ? synth.getVoices().filter((v) => v.localService && /^en[-_]/i.test(v.lang))
          : [];
      if (!voices.length) return offline(words, id);
      speech = new SpeechSynthesisUtterance(words);
      speech.voice = voices.find((v) => v.lang === 'en-GB') || voices[0];
      speech.lang = speech.voice.lang;
      speech.rate = speechSpeed;
      speech.onstart = () => clearTimeout(timer);
      speech.onerror = fallback;
      timer = setTimeout(fallback, 2500);
      synth.speak(speech);
    } catch {
      fallback();
    }
  }
  new MutationObserver(() => {
    if (dialog.open) cancel();
  }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) release();
  });
  return { say, cancel, release };
}
