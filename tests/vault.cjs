'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const os = require('node:os');
const path = require('node:path');
const { createCredentials } = require('../service/com.ncoll.flightradarwebos.service/credentials');
const { createVault } = require('../service/com.ncoll.flightradarwebos.service/vault');

// Reproduce the installer packet using a fresh, disposable signing key.
function packet(publicKey, signer, account) {
  const key = crypto.randomBytes(32),
    iv = crypto.randomBytes(12);
  const wrapped = crypto.publicEncrypt(
    { key: Buffer.from(publicKey, 'base64'), format: 'der', type: 'spki', oaepHash: 'sha256' },
    key,
  );
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(account)), cipher.final()]);
  const sealed = Buffer.concat([wrapped, iv, cipher.getAuthTag(), body]).toString('base64');
  const signature = crypto.sign(null, Buffer.from(sealed), signer).toString('base64');
  return { sealed, signature };
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'airspace-vault-'));
try {
  // Exercise actual file descriptors and renames. Model webOS metadata on Windows.
  const folder = {},
    file = {};
  const uid = 400;
  let time = 1000;
  const disk = {
    ...fs,
    lstatSync(...args) {
      const st = fs.lstatSync(...args);
      if (!st) return;
      return st.isDirectory() ? Object.assign(st, { uid, mode: 0o40700 }, folder) : st;
    },
    fstatSync(fd) {
      return Object.assign(fs.fstatSync(fd), { uid, mode: 0o100600 }, file);
    },
  };
  const opts = { fs: disk, root, parent: root, getuid: () => uid, now: () => time };
  const developer = createCredentials(opts);
  const vault = createVault(opts);
  assert.equal(vault.load(), null);
  assert.equal(developer.readDevice(), null);
  assert.throws(() => vault.begin(), /No installer/);
  const keys = crypto.generateKeyPairSync('ed25519');
  fs.writeFileSync(path.join(root, 'installer.pub'), keys.publicKey.export({ type: 'spki', format: 'pem' }));
  const dir = path.join(root, '.com.ncoll.flightradarwebos');
  fs.mkdirSync(dir);
  assert.equal(developer.readOpenAI(), null);
  const opensky = { clientId: 'local-fixture', clientSecret: 'fixture-only' };
  const openai = 'sk-' + crypto.randomBytes(12).toString('hex');
  fs.writeFileSync(
    path.join(dir, 'opensky.json'),
    JSON.stringify({ client_id: opensky.clientId, client_secret: opensky.clientSecret }),
  );
  fs.writeFileSync(path.join(dir, 'openai.json'), JSON.stringify({ key: openai }));
  const account = { opensky: developer.readDevice(), openai: developer.readOpenAI() };
  assert.deepEqual(account, { openai, opensky });
  const envelope = packet(vault.begin(), keys.privateKey, account);
  const other = crypto.generateKeyPairSync('ed25519');
  assert.throws(() => vault.accept(packet(vault.begin(), other.privateKey, account)), /Invalid transfer/);
  assert.equal(vault.load(), null);
  assert.deepEqual(vault.accept(envelope), account);
  assert.throws(() => vault.accept(envelope), /Invalid transfer/);
  const stale = packet(vault.begin(), keys.privateKey, { openai: null, opensky: null });
  time += 90000;
  assert.throws(() => vault.accept(stale), /Invalid transfer/);
  assert.deepEqual(createVault(opts).load(), account);
  for (const read of [developer.readDevice, developer.readOpenAI, vault.load]) {
    for (const [mock, overrides] of [
      [folder, { mode: 0o40755 }],
      [folder, { uid: uid + 1 }],
      [folder, { isDirectory: () => false }],
      [file, { uid: uid + 1 }],
      [file, { mode: 0o100644 }],
      [file, { nlink: 2 }],
      [file, { size: 8193 }],
    ]) {
      Object.assign(mock, overrides);
      assert.throws(read, /private|Unsafe/);
      for (const k of Object.keys(overrides)) delete mock[k];
    }
  }
  const removal = { openai, opensky: null };
  const unflushed = createVault({
    ...opts,
    fs: {
      ...disk,
      fsyncSync() {
        throw Error('test flush failed');
      },
    },
  });
  assert.throws(() => unflushed.accept(packet(unflushed.begin(), keys.privateKey, removal)), /test flush failed/);
  assert.deepEqual(fs.readdirSync(path.join(root, '.private')), ['account.json']);
  assert.deepEqual(vault.load(), account);
  const broken = createVault({
    ...opts,
    fs: {
      ...disk,
      renameSync() {
        throw Error('test rename failed');
      },
    },
  });
  assert.throws(() => broken.accept(packet(broken.begin(), keys.privateKey, removal)), /test rename failed/);
  assert.deepEqual(fs.readdirSync(path.join(root, '.private')), ['account.json']);
  assert.deepEqual(vault.load(), account);
  assert.deepEqual(vault.accept(packet(vault.begin(), keys.privateKey, removal)), removal);
  assert.deepEqual(createVault(opts).load(), removal);
  console.log(
    'Vault and developer credentials · transfer, expiry, replay, ownership, modes, links and failed replacement passed',
  );
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
