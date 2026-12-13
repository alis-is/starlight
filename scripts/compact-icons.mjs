// The generated icon declarations differ only by component name. Re-export
// the shared type from each existing path, leaving any custom props alone.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const directory = new URL('../dist/la/icons/', import.meta.url);
const declarations = readdirSync(directory).filter((name) => name.endsWith('.svelte.d.ts'));
const normalize = (source) => {
	const name = /^export default (\w+);/.exec(source)?.[1];
	return name && source.replaceAll(new RegExp('\\b' + name + '\\b', 'g'), 'Icon');
};
const shared = normalize(readFileSync(new URL('star-solid.svelte.d.ts', directory), 'utf8'));
if (shared) {
	writeFileSync(new URL('../icon.d.ts', directory), shared);
	for (const name of declarations) {
		const file = new URL(name, directory);
		if (normalize(readFileSync(file, 'utf8')) === shared) {
			writeFileSync(file, "export {default} from '../icon.js';\n");
		}
	}
}
