'use strict';

function normalize(input) {
  const clientId = input.client_id ?? input.clientId;
  const clientSecret = input.client_secret ?? input.clientSecret;
  if (
    ![clientId, clientSecret].every(
      (value) => typeof value === 'string' && value.length > 0 && value.length <= 1024 && !/\s/.test(value),
    )
  )
    throw new Error('Invalid OpenSky credentials');
  return { clientId, clientSecret };
}

function normalizeKey(input) {
  if (typeof input !== 'string' || !/^sk-[a-zA-Z0-9_-]{16,1024}$/.test(input))
    throw new Error('Invalid API key');
  return input;
}

function readPrivateFile(fs, file, uid) {
  const entry = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!entry) return null;
  if (!entry.isFile()) throw new Error('Credentials must be private');
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  try {
    const stat = fs.fstatSync(fd);
    if (
      !stat.isFile() ||
      stat.uid !== uid ||
      stat.nlink !== 1 ||
      (stat.mode & 0o7777) !== 0o600 ||
      stat.size > 8192
    )
      throw new Error('Credentials must be private');
    const config = JSON.parse(fs.readFileSync(fd, 'utf8'));
    if (!config || typeof config !== 'object' || Array.isArray(config))
      throw new Error('Invalid credential file');
    return config;
  } finally {
    fs.closeSync(fd);
  }
}

function createCredentials({
  fs = require('fs'),
  parent = '/media/developer/apps/usr/palm/services',
  getuid = process.getuid,
} = {}) {
  const directory = parent + '/.com.ncoll.flightradarwebos';
  // Developer Mode may run as a different UID from the service. Never loosen
  // permissions to make that work, nor send credentials back over Luna.
  function readPrivate(filename) {
    // Some TV jails do not expose developer storage at all. These can still use
    // anonymous access. Once the app directory exists, all checks fail closed.
    try {
      fs.accessSync(parent, fs.constants.X_OK);
    } catch (err) {
      if (['ENOENT', 'EPERM', 'EACCES'].includes(err.code)) return null;
      throw err;
    }
    const folder = fs.lstatSync(directory, { throwIfNoEntry: false });
    if (!folder) return null;
    const uid = getuid();
    if (!folder.isDirectory() || folder.uid !== uid || (folder.mode & 0o7777) !== 0o700)
      throw new Error('Credential directory must be private');
    return readPrivateFile(fs, directory + '/' + filename, uid);
  }

  function readDevice() {
    const config = readPrivate('opensky.json');
    return config && normalize(config);
  }
  function readOpenAI() {
    const config = readPrivate('openai.json');
    return config && normalizeKey(config.key);
  }
  return { readDevice, readOpenAI };
}
module.exports = { normalize, normalizeKey, createCredentials, readPrivateFile, ...createCredentials() };
