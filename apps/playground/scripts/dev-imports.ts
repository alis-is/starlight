import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { namedExports } from './named-exports.ts';
import type { Plugin } from 'vite';

// Production tree-shakes the package entry points. Vite dev serves them as
// native ESM, so one named import would otherwise fetch every component.
export function devImports(root: string): Plugin {
	type Target = { path: string; name: string };
	const pkg = '@alis-is/starlight';
	const barrels = new Map<string, Map<string, Target>>();
	return {
		name: 'starlight:dev-imports',
		apply: 'serve',
		enforce: 'post',
		configureServer(server) {
			const entries = new Set<string>();
			for (const subpath of ['', '/la']) {
				const file = join(root, subpath, 'index.ts');
				entries.add(file);
				const targets = new Map<string, Target>();
				for (const { name, path, imported } of namedExports(file, readFileSync(file, 'utf8'))) {
					targets.set(name, { path: pkg + subpath + '/' + path, name: imported });
				}
				barrels.set(pkg + subpath, targets);
			}
			// Rewritten imports no longer depend on the entry points in Vite's graph.
			server.watcher.on('change', (file) => {
				if (entries.has(file)) void server.restart();
			});
		},
		transform(code, id) {
			// Inspect compiled imports only. Leave the copyable ?raw source intact.
			if (!id.endsWith('.svelte') && !id.endsWith('.ts')) return;
			if (!code.includes(pkg)) return;
			let result = code;
			for (const node of this.parse(code).body.reverse()) {
				if (node.type !== 'ImportDeclaration') continue;
				const targets = barrels.get(String(node.source.value));
				if (!targets || !node.specifiers.length) continue;
				const imports = node.specifiers.map((spec) => {
					if (spec.type !== 'ImportSpecifier' || spec.imported.type !== 'Identifier') return;
					const target = targets.get(spec.imported.name);
					if (target)
						return `import { ${target.name} as ${spec.local.name} } from '${target.path}';`;
				});
				if (imports.every(Boolean))
					result = result.slice(0, node.start) + imports.join(' ') + result.slice(node.end);
			}
			if (result !== code) return { code: result, map: null };
		}
	};
}
