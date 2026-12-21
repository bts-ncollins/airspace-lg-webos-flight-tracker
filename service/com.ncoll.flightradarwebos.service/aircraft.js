'use strict';

const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'aircraft.local.bin');
const headerBytes = 4 + 65537 * 4;
const recordBytes = 20;
let offsets;

function read(fd, position, length) {
  const data = Buffer.alloc(length);
  if (fs.readSync(fd, data, 0, length, position) !== length) throw new Error('Incomplete catalogue');
  return data;
}

// The optional private index is produced by scripts/import-aircraft.py.
// Only the 256 KiB directory is retained between snapshots.
function metadata(states) {
  const result = {};
  const pages = new Map();
  for (const state of states) {
    const id = state[0].toLowerCase();
    const page = parseInt(id.slice(0, 4), 16);
    if (!pages.has(page)) pages.set(page, new Set());
    pages.get(page).add(id);
  }
  if (!pages.size) return result;
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    if (!offsets) {
      const directory = read(fd, 0, headerBytes);
      if (directory.toString('ascii', 0, 4) !== 'AS01') return result;
      offsets = directory;
    }
    for (const [page, wanted] of pages) {
      const start = offsets.readUInt32BE(4 + page * 4);
      const length = offsets.readUInt32BE(8 + page * 4) - start;
      if (!length || length < 0 || length > recordBytes * 256 || length % recordBytes) continue;
      const data = read(fd, start, length);
      for (let i = 0; i < length; i += recordBytes) {
        const id = (page * 256 + data[i]).toString(16).padStart(6, '0');
        if (!wanted.has(id)) continue;
        const field = (begin, end) => data.toString('ascii', i + begin, i + end).replace(/\0+$/, '');
        result[id] = { type: field(1, 5), operator: field(5, 8), registration: field(8, 20) };
      }
    }
  } catch {
    // Missing or unreadable metadata must never prevent a live radar update.
    offsets = null;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
  return result;
}

module.exports = { metadata };
