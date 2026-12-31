// The Content-Security-Policy in vercel.json allows only the exact inline scripts in index.html,
// each named by its SHA-256 hash. ANY edit inside a <script> changes its hash, and a stale hash
// means the browser refuses to run the game. After editing index.html, before committing:
//   node tools/csp-hashes.mjs           write the current hashes into vercel.json
//   node tools/csp-hashes.mjs --check   only check; exits 1 if they are out of date
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const file = new URL('vercel.json', root);
const config = readFileSync(file, 'utf8');

const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
if (!hashes.length) throw new Error('No inline <script> found in index.html');

const updated = config.replace(/script-src [^;"]*/, () => `script-src ${hashes.join(' ')}`);
if (updated === config) console.log(`CSP hashes are current (${hashes.length} scripts).`);
else if (process.argv.includes('--check')) {
  console.error('CSP hashes are OUT OF DATE: the game would not start. Run: node tools/csp-hashes.mjs');
  process.exit(1);
} else {
  writeFileSync(file, updated);
  console.log(`Updated ${hashes.length} CSP hashes in vercel.json.`);
}
