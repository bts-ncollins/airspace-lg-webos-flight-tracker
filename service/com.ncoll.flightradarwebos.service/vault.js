'use strict';
const crypto = require('crypto');
const credentials = require('./credentials');
function createVault({ fs = require('fs'), root = __dirname, getuid = process.getuid, now = Date.now } = {}) {
  const owner = root + '/installer.pub';
  let challenge;
  function directory() {
    const path = root + '/.private';
    try {
      fs.mkdirSync(path, { mode: 0o700 });
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
    const st = fs.lstatSync(path);
    if (!st.isDirectory() || st.uid !== getuid() || (st.mode & 0o7777) !== 0o700)
      throw Error('Unsafe storage');
    return path;
  }
  function normalizeAccount(data) {
    if (!data || !Object.hasOwn(data, 'openai') || !Object.hasOwn(data, 'opensky'))
      throw Error('Invalid account');
    return {
      openai: data.openai === null ? null : credentials.normalizeKey(data.openai),
      opensky: data.opensky === null ? null : credentials.normalize(data.opensky),
    };
  }
  function load() {
    if (!fs.lstatSync(root + '/.private', { throwIfNoEntry: false })) return null;
    const data = credentials.readPrivateFile(fs, directory() + '/account.json', getuid());
    return data && normalizeAccount(data);
  }
  function begin() {
    if (!fs.existsSync(owner)) throw Error('No installer');
    if (!challenge || challenge.until <= now()) {
      const keys = crypto.generateKeyPairSync('rsa', { modulusLength: 3072 });
      challenge = { ...keys, until: now() + 90000 };
    }
    return challenge.publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  }
  function accept({ sealed, signature }) {
    if (
      !challenge ||
      challenge.until <= now() ||
      typeof sealed !== 'string' ||
      typeof signature !== 'string' ||
      signature.length > 128 ||
      sealed.length > 12000 ||
      !crypto.verify(null, Buffer.from(sealed), fs.readFileSync(owner), Buffer.from(signature, 'base64'))
    )
      throw Error('Invalid transfer');
    const bytes = Buffer.from(sealed, 'base64');
    const key = crypto.privateDecrypt(
      { key: challenge.privateKey, oaepHash: 'sha256' },
      bytes.subarray(0, 384),
    );
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, bytes.subarray(384, 396));
    decipher.setAuthTag(bytes.subarray(396, 412));
    const data = JSON.parse(
      Buffer.concat([decipher.update(bytes.subarray(412)), decipher.final()]).toString(),
    );
    challenge = null;
    const account = normalizeAccount(data);
    const serialized = JSON.stringify(account);
    if (Buffer.byteLength(serialized) > 8192) throw Error('Account too large');
    const dir = directory(),
      tmp = dir + '/' + crypto.randomBytes(12).toString('hex');
    const fd = fs.openSync(tmp, 'wx', 0o600);
    try {
      try {
        fs.writeFileSync(fd, serialized);
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      fs.renameSync(tmp, dir + '/account.json');
    } catch (err) {
      try {
        fs.rmSync(tmp, { force: true });
      } catch {
        // Preserve the original write failure if cleanup also fails.
      }
      throw err;
    }
    return load();
  }
  return { load, begin, accept };
}
module.exports = { createVault, ...createVault() };
