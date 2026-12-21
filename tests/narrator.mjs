import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: process.env.AIRSPACE_BROWSER || 'msedge', headless: true });
try {
  for (const broken of [false, true]) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((broken) => {
      window.clips = [];
      window.nativeAttempts = 0;
      window.quizRates = [];
      const send = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (message, ...args) {
        if (message.words && !message.character) quizRates.push(message.speed);
        return send.call(this, message, ...args);
      };
      Object.defineProperty(window, 'speechSynthesis', {
        value: broken
          ? {
              getVoices: () => [{ lang: 'en-GB', localService: true }],
              cancel() {},
              speak(line) {
                window.nativeRate = line.rate;
                window.nativeAttempts++;
                line.onerror();
              },
            }
          : undefined,
      });
      window.SpeechSynthesisUtterance = class {};
      const proto = AudioBufferSourceNode.prototype;
      const { start, stop } = proto;
      proto.start = function (...args) {
        start.apply(this, args);
        clips.push(this);
      };
      proto.stop = function (...args) {
        stop.apply(this, args);
        this.stopped = true;
      };
      window.rates = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.addEventListener('playing', () => rates.push(this.playbackRate), { once: true });
        return play.call(this);
      };
    }, broken);
    await page.goto(new URL('../app/index.html', import.meta.url).href);
    await page.evaluate(() => Family.open('quiz'));
    const waitForClip = (n) =>
      page.waitForFunction(
        (n) =>
          clips.length >= n && clips[n - 1].context.currentTime > 0 && clips[n - 1].buffer.duration > 0.3,
        n,
        { timeout: 8000 },
      );
    const voice = page.getByRole('button', { name: /Read aloud/ });
    await voice.click();
    await waitForClip(1);
    assert.equal(await page.evaluate(() => nativeAttempts), Number(broken));
    if (broken) assert.equal(await page.evaluate(() => nativeRate), 1);
    await voice.click();
    assert.equal(await page.evaluate(() => clips[0].stopped), true);
    await voice.click();
    await waitForClip(2);
    await page.getByRole('button', { name: 'Start flight' }).click();
    await waitForClip(3);
    assert.deepEqual(await page.evaluate(() => quizRates), [1, 1, 1]);
    assert.ok(await page.evaluate(() => clips.every((clip) => clip.playbackRate.value === 1)));
    assert.ok(await page.evaluate(() => clips[2].buffer.duration > 1));
    await page.keyboard.press('g');
    assert.equal(await page.evaluate(() => clips[2].stopped), true);
    await page.keyboard.press('Escape');
    await page.locator('#family .play button').first().click();
    await waitForClip(4);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => clips.at(-1).stopped && prefs.academy.voice), true);
    if (!broken) {
      await page.evaluate(() => {
        window.turns = [];
        const send = Worker.prototype.postMessage;
        Worker.prototype.postMessage = function (message, ...args) {
          if (message.character) turns.push([message.character, message.speed]);
          return send.call(this, message, ...args);
        };
        Family.open('cats');
      });
      await page.getByRole('button', { name: 'Flight', exact: true }).click();
      const voices = page.getByRole('button', { name: /Voices/ });
      assert.equal(await voices.innerText(), 'Voices off');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await waitForClip(5);
      await page.waitForFunction(() => turns.length >= 2, null, { timeout: 12000 });
      await waitForClip(6);
      assert.deepEqual(await page.evaluate(() => turns), [
        ['Aristotle', 1],
        ['Primrose', 1],
      ]);
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => clips.at(-1).stopped && prefs.catView === 'Art only'), true);
      assert.equal(await voices.count(), 0);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await waitForClip(7);
      await page.keyboard.press('Escape');
      assert.equal(
        await page.evaluate(
          () => clips.at(-1).stopped && JSON.parse(localStorage.getItem('airspace-v1')).catVoice,
        ),
        true,
      );
      await page.evaluate(() => Family.open('cats'));
      await waitForClip(8);
      await voices.click();
      assert.equal(
        await page.evaluate(() => clips.at(-1).stopped && !prefs.catVoice && prefs.academy.voice),
        true,
      );
      console.log('Cat chat opt-in, alternating speakers, art only, exit, saved setting and mute passed');
    }
    await page.evaluate(() => {
      if (Family.active) Family.close();
      Family.open('bedtime');
    });
    await page.waitForFunction(() => rates.length, null, { timeout: 5000 });
    assert.equal(await page.evaluate(() => rates[0]), 1);
    await page.keyboard.press('1');
    assert.equal(await page.getByRole('button', { name: 'Sound off' }).count(), 1);
    await page.keyboard.press('Escape');
    await page.evaluate(() => Family.open('bedtime'));
    await page.waitForFunction(() => rates.length >= 2, null, { timeout: 5000 });
    await page.getByRole('button', { name: 'Sound on' }).click();
    assert.equal(await page.getByRole('button', { name: 'Sound off' }).count(), 1);
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(() => rates.every((rate) => rate === 1)));
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('Quiz WAV playback, missing and failing system speech, cancellation and exit passed');
} finally {
  await browser.close();
}
