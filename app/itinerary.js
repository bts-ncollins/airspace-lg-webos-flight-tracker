'use strict';

// Time calculations use UTC milliseconds. Only format at the point of display.
const Itinerary = (() => {
  const minute = 60000;
  function distance(a, b) {
    return relativePosition({ lat: a[0], lon: a[1] }, b[0], b[1]).distance / 1.150779;
  }
  function snapshot(f, route) {
    const start = airports[route.origin],
      end = airports[route.destination];
    if (
      !start ||
      !end ||
      !Number.isFinite(f.time) ||
      f.ground ||
      ![f.latitude, f.longitude, f.speed].every(Number.isFinite) ||
      f.speed < 70
    )
      return {};
    const aircraft = [f.latitude, f.longitude];
    const travelled = distance(start, aircraft),
      remaining = distance(aircraft, end),
      direct = distance(start, end);
    // Reject implausible matches and circuits rather than producing a timetable.
    if (direct < 25 || travelled + remaining > direct * 1.25 + 60) return {};
    const cruise = f.alt >= 25000 && f.speed >= 300 ? Math.min(580, f.speed) : direct > 350 ? 450 : 325;
    // Allow for slower climb and approach near the runway. Round to five minutes.
    const duration = (nm) =>
      Math.max(
        5,
        5 * Math.round((60 * (Math.min(60, nm) / Math.min(270, cruise) + Math.max(0, nm - 60) / cruise)) / 5),
      );
    const observed = f.time * 1000;
    return {
      observed,
      aircraftId: f.id,
      departure: Math.round((observed / minute - duration(travelled)) / 5) * 5 * minute,
      arrival: Math.round((observed / minute + duration(remaining)) / 5) * 5 * minute,
    };
  }
  function takeoff(track, card) {
    const origin = airports[card.origin];
    if (
      !origin ||
      !card.callsign ||
      track?.icao24 !== card.aircraftId ||
      track.callsign?.trim() !== card.callsign ||
      !Array.isArray(track.path)
    )
      return;
    let ground;
    for (const point of track.path) {
      if (!Array.isArray(point)) continue;
      const [time, lat, lon, alt] = point;
      if (
        ![time, lat, lon].every(Number.isFinite) ||
        time * 1000 > card.observed ||
        card.observed - time * 1000 > 24 * 3600000
      )
        continue;
      if (point[5] === true) {
        ground = distance(origin, [lat, lon]) < 3 ? time : null;
        continue;
      }
      if (point[5] !== false) continue;
      // The start of reception by itself is not proof of departure.
      if (
        ground &&
        time >= ground &&
        time - ground <= 90 &&
        distance(origin, [lat, lon]) < 5 &&
        Number.isFinite(alt) &&
        alt / 0.3048 - origin[3] < 2500
      )
        return time * 1000;
      ground = null;
    }
  }
  const formatters = new Map();
  function local(time, zone) {
    if (!Number.isFinite(time) || !zone) return '—';
    try {
      if (!formatters.has(zone))
        formatters.set(
          zone,
          new Intl.DateTimeFormat('en-GB', {
            timeZone: zone,
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
          }),
        );
      return formatters.get(zone).format(time);
    } catch {
      return '—';
    }
  }
  function display(target, card) {
    const add = (s) => {
      const cell = document.createElement('span');
      cell.textContent = s;
      target.append(cell);
    };
    target.replaceChildren();
    const info = Fleet.describe(card);
    add(
      [card.airline || info.airline, info.type ? info.typeName : 'Aircraft type unavailable']
        .filter(Boolean)
        .join('  ·  '),
    );
    add('Flight');
    add('Airport time');
    add('UK time');
    for (const [event, code, time] of [
      [card.takeoff ? 'Took off' : 'Est. take-off', card.origin, card.takeoff || card.departure],
      ['Est. landing', card.destination, card.arrival],
    ]) {
      add(event + (code ? ' · ' + code : ''));
      add(local(time, airports[code]?.[2]));
      add(Number.isFinite(time) ? UKTime.dated(time) : '—');
    }
  }
  return { snapshot, takeoff, display, local };
})();
