// Collect the license text of everything the site ships (libraries and fonts)
// into web/public/licenses.txt. Run after changing dependencies: npm run licenses
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dirs = execSync('npm ls --omit=dev --all --parseable', { cwd: root, encoding: 'utf8' })
  .split('\n')
  .filter((d) => d.includes('node_modules') && !d.includes('@bj/') && existsSync(join(d, 'package.json')));

const missing = [];
const parts = [...new Set(dirs)].sort().flatMap((dir) => {
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  if (pkg.private) return []; // our own workspaces
  const file = readdirSync(dir).find((f) => /^licen[sc]e/i.test(f));
  if (!file) missing.push(pkg.name);
  const author = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name;
  const text = file ? readFileSync(join(dir, file), 'utf8').trim() : `License: ${pkg.license}${author ? `\nAuthor: ${author}` : ''}`;
  return `${pkg.name} ${pkg.version} (${pkg.license})\n${'-'.repeat(60)}\n${text}\n`;
});

writeFileSync(
  join(root, 'web/public/licenses.txt'),
  `Blackjack Daily is built with these open source libraries and fonts.\n\n${parts.join('\n\n')}`,
);
console.log(`wrote web/public/licenses.txt (${parts.length} packages)${missing.length ? `, no license file in: ${missing.join(', ')}` : ''}`);
