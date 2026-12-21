import { spawnSync } from 'node:child_process';
import { existsSync, copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const { id, version } = JSON.parse(readFileSync('app/appinfo.json', 'utf8'));
const device = process.env.WEBOS_DEVICE || 'myTV';
const commands = {
  package: ['app', 'service/' + id + '.service', '--outdir', 'dist'],
  install: ['--device', device, 'dist/' + id + '_' + version + '_all.ipk'],
  launch: ['--device', device, id],
};
const action = process.argv[2];
if (!Object.hasOwn(commands, action)) throw new Error('Expected package, install or launch');
function transfer(mode) {
  const step = spawnSync(process.execPath, ['scripts/transfer.mjs', mode], { stdio: 'inherit' });
  if (step.status !== 0) process.exit(1);
}
if (action === 'package') {
  if (process.env.AIRSPACE_PERSONAL === '1') transfer('public');
  mkdirSync('dist', { recursive: true });
  const sdk = 'webOSTVjs-1.2.13';
  const template = 'node_modules/@webos-tools/cli/files/templates/tv-sdk-templates/bootplate-web/';
  mkdirSync('app/' + sdk, { recursive: true });
  for (const name of ['webOSTV.js', 'LICENSE-2.0.txt']) {
    copyFileSync(template + sdk + '/' + name, 'app/' + sdk + '/' + name);
  }
}

// Invoke the local CLI directly so Windows never has to parse a shell command.
const cli = resolve('node_modules/@webos-tools/cli/bin/ares-' + action + '.js');
const result = spawnSync(process.execPath, [cli, ...commands[action]], { stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status === 0 && action === 'install' && existsSync('service/' + id + '.service/installer.pub'))
  transfer('install');
process.exitCode = result.status ?? 1;
