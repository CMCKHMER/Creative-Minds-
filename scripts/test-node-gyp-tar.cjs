// Exercise both node-gyp header extraction paths without external network access.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const crypto = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const packages = require(path.join(root, 'package-lock.json')).packages;
if (packages['node_modules/node-gyp']?.resolved !== 'vendor/node-gyp' ||
    packages['vendor/node-gyp']?.dependencies?.tar !== '^8.1.3' ||
    Object.entries(packages).some(([name, pkg]) => /(?:^|\/)tar$/.test(name) && pkg.version && Number(pkg.version.split('.')[0]) < 8)) {
  throw new Error('The lockfile must use the patched node-gyp and contain no tar below version 8');
}
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'cmc-node-gyp-'));
const headerDir = path.join(temp, 'node-v24.0.0', 'include', 'node');
fs.mkdirSync(headerDir, { recursive: true });
fs.writeFileSync(path.join(headerDir, 'example.h'), '/* test header */\n');
const archive = path.join(temp, 'headers.tar.gz');
const tar = spawnSync('tar', ['czf', archive, '-C', temp, 'node-v24.0.0']);
if (tar.status !== 0) throw new Error('Could not create the test archive');
const bytes = fs.readFileSync(archive);
const hash = crypto.createHash('sha256').update(bytes).digest('hex');
let invalidChecksum = false;
const server = http.createServer((req, res) => {
  if (req.url.endsWith('SHASUMS256.txt')) {
    res.end(`${invalidChecksum ? '0'.repeat(64) : hash}  node-v24.0.0-headers.tar.gz\n`);
  } else {
    res.writeHead(200, { 'content-type': 'application/octet-stream' });
    res.end(bytes);
  }
});

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'vendor/node-gyp/bin/node-gyp.js'), 'install', '24.0.0', ...args]);
    let output = '';
    child.stderr.on('data', data => { output += data; });
    child.stdout.on('data', data => { output += data; });
    child.on('error', reject);
    child.on('close', code => resolve({ code, output }));
  });
}

server.listen(0, '127.0.0.1', async () => {
  try {
    for (const mode of ['local', 'stream', 'bad-checksum']) {
      invalidChecksum = mode === 'bad-checksum';
      const devdir = path.join(temp, mode);
      const args = ['--devdir', devdir];
      if (mode === 'local') args.push('--tarball', archive);
      else args.push('--dist-url', `http://127.0.0.1:${server.address().port}`);
      const result = await run(args);
      const extracted = fs.existsSync(path.join(devdir, '24.0.0', 'include', 'node', 'example.h'));
      console.log(`${mode}: exit ${result.code}, header extracted: ${extracted}`);
      if (invalidChecksum ? result.code === 0 || extracted : result.code !== 0 || !extracted) {
        throw new Error(`Unexpected node-gyp result for ${mode}:\n${result.output}`);
      }
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    server.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
