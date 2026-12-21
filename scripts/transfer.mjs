import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createPublicKey } from 'node:crypto';
import { resolve } from 'node:path';
const mode = process.argv[2] === 'public' ? 'public' : 'install';
const source = readFileSync('scripts/device-transfer.cjs').toString('base64');
const cmd = `node -e "eval(Buffer.from('${source}','base64').toString())" ${mode} 2>/dev/null`;
const result = spawnSync(
  process.execPath,
  [
    resolve('node_modules/@webos-tools/cli/bin/ares-novacom.js'),
    '--device',
    process.env.WEBOS_DEVICE || 'myTV',
    '--run',
    cmd,
  ],
  { encoding: 'utf8', timeout: 35000 },
);
const match = result.stdout?.match(/^PUBLIC=([A-Za-z0-9+/=]+)\s*$/m);
if (mode === 'public' && match) {
  const key = createPublicKey({ key: Buffer.from(match[1], 'base64'), type: 'spki', format: 'der' });
  if (key.asymmetricKeyType !== 'ed25519') throw Error('Unexpected installer key type');
  writeFileSync(
    'service/com.ncoll.flightradarwebos.service/installer.pub',
    key.export({ type: 'spki', format: 'pem' }),
  );
  console.log('Installer public key ready');
} else if (mode === 'install' && result.stdout?.includes('ACCOUNT_READY'))
  console.log('Service account provisioned');
else {
  console.error('Transfer failed', result.stdout?.match(/STORAGE_ERROR_\w+/)?.[0] || mode);
  process.exitCode = 1;
}
