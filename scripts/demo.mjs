// Builds the demo site into demo/dist. `npm run demo` builds it once, and `npm run demo -- --serve` serves it and rebuilds on a change.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const eleventy = join(root, 'node_modules', '@11ty', 'eleventy', 'cmd.cjs');
const serve = process.argv.includes('--serve');
const run = spawnSync(process.execPath, [eleventy, ...(serve ? ['--serve'] : [])], { cwd: join(root, 'demo'), stdio: 'inherit' });
process.exit(run.status ?? 1);
