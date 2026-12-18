// Stops a release that still points to a test server or has no real repository address.
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const errors = [];
if (
	!/API_ORIGIN = 'https:\/\/api\.propulsecrm\.fr'/.test(
		read('../nodes/PropulseCrm/shared/config.ts'),
	)
) {
	errors.push('nodes/PropulseCrm/shared/config.ts does not point to the production API.');
}
if (read('../package.json').includes('REPLACE-ME')) {
	errors.push('package.json has no real repository address.');
}
if (errors.length) {
	console.error(`Release stopped:\n- ${errors.join('\n- ')}`);
	process.exit(1);
}
