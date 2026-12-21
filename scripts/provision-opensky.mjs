// Pipe the downloaded OpenSky credentials JSON into this process outside the
// app tree. Neither the JSON nor the credentials are CLI arguments. The service
// checks its own UID and permissions on its next start. Use --remove to undo.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import credentials from '../service/com.ncoll.flightradarwebos.service/credentials.js';

const cli = fileURLToPath(new URL('../node_modules/@webos-tools/cli/bin/ares-novacom.js', import.meta.url));
const device = process.env.WEBOS_DEVICE || 'myTV';
const openai = process.argv[2] === '--openai';
const filename = openai ? 'openai.json' : 'opensky.json';
if (openai) process.argv.splice(2, 1);
const remove = process.argv[2] === '--remove';
const check = process.argv[2] === '--check';

async function readInput() {
  if (process.stdin.isTTY) throw new Error('Expected piped input');
  let data = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    data += chunk;
    if (data.length > 8192) throw new Error('Oversize input');
  }
  const input = openai
    ? JSON.stringify({ key: credentials.normalizeKey(data.trim()) })
    : JSON.stringify(credentials.normalize(JSON.parse(data.replace(/^\uFEFF/, ''))));
  if (Buffer.byteLength(input) > 8192) throw new Error('Oversize credentials');
  return input;
}

// Run only with a preconfigured Developer Mode device. umask protects even
// the temporary file during upload. A partial upload cannot replace a key.
async function provision(input) {
  const command = `set -eu
umask 077
dir=/media/developer/apps/usr/palm/services/.com.ncoll.flightradarwebos
test ! -L "$dir"
test -d "$dir" || mkdir -m 700 "$dir"
cd "$dir"
test "$(stat -c '%u:%a' .)" = "$(id -u):700"
test ! -L ${filename}
test ! -e ${filename} || test -f ${filename}
${
  remove
    ? `rm -f ${filename}
cd ..
rmdir .com.ncoll.flightradarwebos 2>/dev/null || :`
    : `tmp=$(mktemp .opensky.XXXXXX)
trap 'rm -f "$tmp"' EXIT
echo AIRSPACE_READY
cat > "$tmp"
echo AIRSPACE_COPIED
test "$(stat -c '%u:%a:%s' "$tmp")" = "$(id -u):600:${Buffer.byteLength(input)}"
echo AIRSPACE_VALID
${check ? 'test "$(cat "$tmp")" = AIRSPACE_PROBE' : 'mv -f "$tmp" ' + filename}`
}
echo AIRSPACE_OK`;
  // Sending stdin before the CLI has opened its SSH channel loses piped
  // data on Windows. Wait for the device to create the private file.
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, '--device', device, '--run', command], {
      timeout: 30000,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    let stdout = '',
      sent = false;
    child.on('error', reject);
    child.stdin.on('error', reject);
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      if (!sent && stdout.split(/\r?\n/).includes('AIRSPACE_READY')) {
        sent = true;
        child.stdin.end(input);
      }
    });
    if (remove) child.stdin.end();
    child.on('close', (code) => {
      if (stdout.includes('AIRSPACE_VALID')) phase = 'rename';
      else if (stdout.includes('AIRSPACE_COPIED')) phase = 'length';
      else if (sent) phase = 'copy';
      if (code === 0 && stdout.split(/\r?\n/).includes('AIRSPACE_OK')) resolve();
      else reject(new Error('Provisioning failed'));
    });
  });
}

let phase = 'arguments';
try {
  if (process.argv.length !== (remove || check ? 3 : 2)) throw new Error('Unexpected arguments');
  phase = 'input';
  const input = remove ? '' : check ? 'AIRSPACE_PROBE' : await readInput();
  phase = 'transfer';
  await provision(input);
  if (!check && existsSync('service/com.ncoll.flightradarwebos.service/installer.pub')) {
    phase = 'service sync';
    const sync = spawnSync(process.execPath, ['scripts/transfer.mjs', 'install'], { stdio: 'inherit' });
    if (sync.status !== 0) throw Error('Sync failed');
  }
  console.log(
    check
      ? 'Verified private directory, owner, file permissions and stdin transfer.'
      : remove
        ? 'Private credential file removed.'
        : 'Private file written. Verify service access before use.',
  );
} catch {
  // Never echo JSON parser details or SSH/CLI output.
  console.error(
    'Could not provision credentials during ' +
      phase +
      '. Check piped credentials, Developer Mode and private storage.',
  );
  process.exitCode = 1;
}
