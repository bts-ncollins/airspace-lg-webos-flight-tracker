'use strict';
const fs = require('fs');
const path = require('path');
const buckets = ['stories', 'routes', 'auth', 'states', 'flights', 'tracks'];

function empty() {
  return Object.fromEntries(buckets.map((name) => [name, { starts: [], until: 0 }]));
}

// Browser development and fixtures have no webOS private directory.
function memoryLimits() {
  const data = empty();
  return { get: (name) => data[name], save() {} };
}

function checked(data) {
  if (!data || Object.keys(data).length !== buckets.length) throw Error('Invalid limits');
  for (const name of buckets) {
    const item = data[name];
    const max = name === 'stories' ? 500 : name === 'routes' ? 60 : 0;
    if (
      !item ||
      Object.keys(item).length !== 2 ||
      !Number.isSafeInteger(item.until) ||
      item.until < 0 ||
      !Array.isArray(item.starts) ||
      item.starts.length > max ||
      !item.starts.every((n) => Number.isSafeInteger(n) && n >= 0)
    )
      throw Error('Invalid limits');
  }
  return data;
}

// One shared store per Luna service. Reserve each paid attempt synchronously
// before dispatch. Never persist tokens, query parameters or API responses.
function createLimits(directory = path.join(__dirname, '.private'), io = fs, uid = process.getuid?.()) {
  let fallback;
  let data,
    dirty = false;
  const file = path.join(directory, 'limits.json');
  function secureDirectory() {
    if (!Number.isSafeInteger(uid)) throw Error('Missing service identity');
    try {
      io.mkdirSync(directory, { mode: 0o700 });
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
    const st = io.lstatSync(directory);
    if (!st.isDirectory() || st.uid !== uid || (st.mode & 0o7777) !== 0o700)
      throw Error('Unsafe limit directory');
  }
  function load() {
    secureDirectory();
    let st;
    try {
      st = io.lstatSync(file);
    } catch (err) {
      if (err.code === 'ENOENT') return empty();
      throw err;
    }
    if (!st.isFile() || st.uid !== uid || st.nlink !== 1 || (st.mode & 0o7777) !== 0o600)
      throw Error('Unsafe limit file');
    const raw =
      st.size > 16384 ? 'Oversized limits file: ' + st.size + ' bytes' : io.readFileSync(file, 'utf8');
    try {
      const saved = JSON.parse(raw);
      return checked(saved?.version === 1 ? saved.data : saved);
    } catch {
      // Keep the original in place until its conservative replacement is durable.
      replace(file + '.bad', raw);
      const held = empty();
      const now = Date.now();
      for (const name of buckets) held[name].until = now + (name === 'stories' ? 86400000 : 900000);
      dirty = true;
      return held;
    }
  }
  function replace(target, contents) {
    const tmp = target + '.tmp';
    // A terminated service may have left the previous temporary file behind.
    try {
      io.unlinkSync(tmp);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    try {
      const fd = io.openSync(tmp, 'wx', 0o600);
      try {
        io.writeFileSync(fd, contents);
        io.fsyncSync(fd);
      } finally {
        io.closeSync(fd);
      }
      io.renameSync(tmp, target);
    } catch (err) {
      io.rmSync(tmp, { force: true });
      throw err;
    }
  }
  function save(bucket = 'stories') {
    // Never overwrite unreadable paid history with the free feeds' temporary state.
    if (!data && bucket !== 'stories') return;
    dirty = true;
    try {
      secureDirectory();
      replace(file, JSON.stringify({ version: 1, data: checked(data) }));
      dirty = false;
    } catch {
      if (bucket === 'stories') throw Object.assign(Error('Cannot save request limits'), { statusCode: 507 });
    }
  }
  function get(name) {
    if (!data) {
      try {
        data = load();
      } catch {
        if (name === 'stories') throw Object.assign(Error('Cannot read request limits'), { statusCode: 507 });
        fallback ||= empty();
        return fallback[name];
      }
      if (fallback) {
        for (const key of buckets) {
          if (key === 'stories') continue;
          const current = fallback[key];
          current.until = Math.max(current.until, data[key].until);
          current.starts = [...data[key].starts, ...current.starts].sort((a, b) => a - b).slice(-60);
          data[key] = current;
        }
        fallback = undefined;
        dirty = true;
      }
      if (dirty) save(name);
    } else if (dirty && name === 'stories') save();
    return data[name];
  }
  return { get, save };
}
function retryAfter(value, min) {
  const seconds = /^\d+$/.test(value) ? Number(value) : Math.ceil((Date.parse(value) - Date.now()) / 1000);
  return Number.isSafeInteger(seconds) && seconds <= 86400 * 365 ? Math.max(min, seconds) : min;
}
module.exports = { createLimits, memoryLimits, retryAfter };
