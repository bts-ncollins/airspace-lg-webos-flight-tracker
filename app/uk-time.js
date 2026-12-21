'use strict';

// The TV may be configured for a different region. Resolve the offset at the
// instant being displayed, including both occurrences of 01:30 in October.
const UKTime = (() => {
  const zone = 'Europe/London';
  const format = (options) =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: zone,
      hourCycle: 'h23',
      ...options,
    });
  const hm = { hour: '2-digit', minute: '2-digit' };
  const clock = format(hm);
  const seconds = format({ ...hm, second: '2-digit' });
  const dated = format({ ...hm, day: 'numeric', month: 'short' });
  const calendar = format({ year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit' });
  const stamp = format({ day: '2-digit', month: 'short', year: '2-digit' });
  const headline = format({ weekday: 'long', day: 'numeric', month: 'long' });
  const longDate = format({ dateStyle: 'long' });
  function parts(time) {
    const p = {};
    for (const { type, value } of calendar.formatToParts(time)) {
      if (type !== 'literal') p[type] = Number(value);
    }
    return p;
  }
  // ICU versions differ on the short winter label (GMT or GMT+0).
  function summer(time) {
    return parts(time).hour !== new Date(time).getUTCHours();
  }
  const labelled = (formatter) => (time) => formatter.format(time) + (summer(time) ? ' BST' : ' GMT');
  function day(time) {
    const { year, month, day } = parts(time);
    return [year, month, day].join('-');
  }
  // Resolve a UK wall time outside the clock-change hour. Used for midnight
  // boundaries and the daytime sample timetable only.
  function onDay(time, offset = 0, hour = 0, minute = 0) {
    const { year, month, day } = parts(time);
    const base = Date.UTC(year, month - 1, day + offset, hour, minute);
    return base - (summer(base) ? 3600000 : 0);
  }
  function replay(time) {
    const start = onDay(time, -2) / 1000,
      end = onDay(time) / 1000;
    // The October weekend can span 49 hours. OpenSky caps a request at 48.
    if (end - start > 172800) {
      const split = onDay(time, -1) / 1000;
      return [
        [start, split - 1],
        [split, end - 1],
      ];
    }
    return [[start, end - 1]];
  }
  return {
    clock: labelled(clock),
    seconds: labelled(seconds),
    dated: labelled(dated),
    stamp: stamp.format,
    headline: headline.format,
    longDate: longDate.format,
    hour: (time) => parts(time).hour,
    day,
    onDay,
    replay,
  };
})();
