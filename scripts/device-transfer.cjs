// Runs only in the Developer Mode shell, never in the IPK or web app.
const fs = require('fs'),
  crypto = require('crypto');
const { execFileSync } = require('child_process');
const dir = '/media/developer/apps/usr/palm/services/.com.ncoll.flightradarwebos';
const info = fs.lstatSync(dir);
if (!info.isDirectory() || info.uid !== process.getuid() || (info.mode & 0o777) !== 0o700) throw Error();
const file = dir + '/installer.pem';
if (!fs.existsSync(file))
  fs.writeFileSync(
    file,
    crypto.generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }),
    { mode: 0o600, flag: 'wx' },
  );
const st = fs.lstatSync(file);
if (!st.isFile() || st.uid !== process.getuid() || st.nlink !== 1 || (st.mode & 0o777) !== 0o600)
  throw Error();
const signer = fs.readFileSync(file);
function call(method, payload = {}) {
  const result = execFileSync(
    'luna-send-pub',
    [
      '-n',
      '1',
      '-w',
      '10000',
      'luna://com.ncoll.flightradarwebos.service/' + method,
      JSON.stringify(payload),
    ],
    { encoding: 'utf8', timeout: 12000 },
  );
  return JSON.parse(result);
}
if (process.argv[1] === 'public') {
  console.log(
    'PUBLIC=' + crypto.createPublicKey(signer).export({ type: 'spki', format: 'der' }).toString('base64'),
  );
} else {
  const creds = require('/media/developer/apps/usr/palm/services/com.ncoll.flightradarwebos.service/credentials');
  const publicKey = call('prepareAccount').publicKey;
  if (!publicKey) throw Error();
  const key = crypto.randomBytes(32),
    iv = crypto.randomBytes(12);
  const wrapped = crypto.publicEncrypt(
    { key: Buffer.from(publicKey, 'base64'), format: 'der', type: 'spki', oaepHash: 'sha256' },
    key,
  );
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([
    cipher.update(JSON.stringify({ openai: creds.readOpenAI(), opensky: creds.readDevice() })),
    cipher.final(),
  ]);
  const sealed = Buffer.concat([wrapped, iv, cipher.getAuthTag(), data]).toString('base64');
  const signature = crypto.sign(null, Buffer.from(sealed), signer).toString('base64');
  const result = call('installAccount', { sealed, signature });
  console.log(result.returnValue ? 'ACCOUNT_READY' : 'STORAGE_ERROR_' + result.failure);
}
