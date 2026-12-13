import { svelte } from '@sveltejs/vite-plugin-svelte';
import { access, readFile, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

// Limits in gzip bytes for a standalone consumer, including Svelte and core.sass.
const fixtures = {
	LeanButton: {
		direct: 'Button',
		lean: true,
		js: 20900,
		css: 2800,
		markup: '<Button label="Save" />'
	},
	ContactForm: {
		imports: 'Input, Select, Textarea, Button',
		js: 37400,
		css: 6700,
		markup:
			'<Input label="Name" /><Select label="Topic" /><Textarea label="Message" /><Button label="Send" />'
	},
	Booking: {
		imports: 'Form, FormField, Input, Select, DateRangePicker, TimePicker, Button',
		js: 58500,
		css: 9750,
		markup:
			'<Form><FormField name="guest"><Input name="guest" label="Guest" /></FormField><Select label="Room" /><DateRangePicker /><TimePicker /><Button label="Book" /></Form>'
	},
	Dashboard: {
		imports: 'DataGrid, Pagination, Stat, Timeline, SplitPane',
		js: 40000,
		css: 8400,
		markup:
			'<Stat label="Visits" value={50} /><SplitPane>{#snippet first()}<DataGrid data={[]} /><Pagination pageCount={3} />{/snippet}{#snippet second()}<Timeline items={[]} />{/snippet}</SplitPane>'
	},
	Form: { js: 26800, css: 2950, markup: '<Form>Example</Form>' },
	FormField: { js: 18000, css: 2950, markup: '<FormField name="title">Title</FormField>' },
	TagInput: { js: 22700, css: 3350, markup: '<TagInput label="Tags" />' },
	ColorPicker: { js: 33000, css: 6500, markup: '<ColorPicker label="Color" />' },
	TreeView: { js: 22200, css: 3600, markup: '<TreeView items={[]} />' },
	CommandPalette: { js: 28700, css: 6100, markup: '<CommandPalette commands={[]} />' },
	SplitPane: {
		js: 21600,
		css: 3400,
		markup:
			'<SplitPane>{#snippet first()}Left{/snippet}{#snippet second()}Right{/snippet}</SplitPane>'
	},
	ScrollArea: { js: 17600, css: 3300, markup: '<ScrollArea>Content</ScrollArea>' },
	Timeline: { js: 22600, css: 3350, markup: '<Timeline items={[]} />' },
	Stat: { js: 20300, css: 3150, markup: '<Stat label="Visits" value={50} />' },
	CopyButton: { js: 22100, css: 4200, markup: '<CopyButton value="Text" />' },
	Button: { js: 20900, css: 4150, markup: '<Button label="Save" />' },
	Input: { js: 24800, css: 4050, markup: '<Input label="Name" />' },
	Textarea: { js: 22700, css: 3050, markup: '<Textarea label="Notes" autosize />' },
	Tabs: {
		js: 21100,
		css: 3550,
		markup: '<Tabs tabs={[{ label: "Preview", value: "preview" }]} />'
	},
	Tooltip: {
		js: 18200,
		css: 3300,
		markup: '<Tooltip text="Save changes"><button type="button">Save</button></Tooltip>'
	},
	Select: { js: 33000, css: 4600, markup: '<Select label="Options" searchable />' },
	Skeleton: { js: 17500, css: 3200, markup: '<Skeleton width="10rem" />' },
	NavMenu: { js: 22200, css: 4300, markup: '<NavMenu title="Menu" />' },
	Toaster: { js: 23000, css: 4100, markup: '<Toaster showProgress />' },
	DataGrid: {
		initial: { js: 32000, css: 5800 },
		js: 33200,
		css: 6400,
		markup: '<DataGrid data={[{ name: "Example" }]} selectMode="multiple" />'
	},
	Expander: { js: 17900, css: 3500, markup: '<Expander title="Details">Example</Expander>' },
	ConfirmDialog: { js: 27300, css: 6000, markup: '<ConfirmDialog />' },
	Pagination: { js: 23000, css: 4200, markup: '<Pagination pageCount={10} />' },
	Calendar: { js: 26800, css: 4300, markup: '<Calendar />' },
	DatePicker: { js: 34100, css: 5450, markup: '<DatePicker />' },
	DirectDatePicker: { direct: 'DatePicker', js: 34200, css: 5450, markup: '<DatePicker />' },
	DateRangePicker: { js: 34700, css: 5450, markup: '<DateRangePicker />' },
	TimePicker: { js: 31100, css: 4700, markup: '<TimePicker />' },
	DateTimePicker: { js: 37900, css: 5800, markup: '<DateTimePicker />' },
	TimeRangePicker: { js: 33200, css: 4800, markup: '<TimeRangePicker />' },
	Combobox: { js: 31000, css: 4400, markup: '<Combobox label="Station" />' },
	NumberInput: { js: 21200, css: 3300, markup: '<NumberInput currency="EUR" />' },
	RangeSlider: { js: 21400, css: 3650, markup: '<RangeSlider />' },
	PinInput: { js: 23000, css: 3400, markup: '<PinInput />' },
	FileInput: { js: 30400, css: 4100, markup: '<FileInput />' },
	Popover: { js: 20600, css: 3350, markup: '<Popover label="Map">Options</Popover>' },
	ContextMenu: { js: 24700, css: 3800, markup: '<ContextMenu items={[]}>Example</ContextMenu>' },
	Drawer: { js: 25100, css: 6050, markup: '<Drawer title="Options">Panel</Drawer>' },
	SegmentedControl: {
		js: 20200,
		css: 3600,
		markup: '<SegmentedControl options={[{label:"Today",value:1}]} />'
	},
	Accordion: {
		js: 20900,
		css: 3650,
		markup: '<Accordion items={[]}>{#snippet panel()}Details{/snippet}</Accordion>'
	},
	Stepper: { js: 21200, css: 3850, markup: '<Stepper steps={[]} />' },
	ButtonGroup: { js: 19800, css: 3350, markup: '<ButtonGroup>Save</ButtonGroup>' },
	SplitButton: { js: 31500, css: 5650, markup: '<SplitButton label="Save" items={[]} />' },
	LocaleProvider: {
		js: 13700,
		css: 2900,
		markup: '<LocaleProvider locale="fr-FR">Example</LocaleProvider>'
	}
};

await access(new URL('../../../dist/index.js', import.meta.url)).catch((error) => {
	throw new Error('Run pnpm build before checking Starlight bundle sizes.', { cause: error });
});

// Regenerate a release report against a checkout packaged with the same toolchain.
// STARLIGHT_RELEASE_DIST=/absolute/path/to/dist node apps/playground/scripts/check-size.mjs
const release = process.env.STARLIGHT_RELEASE_DIST;
const baseline = JSON.parse(
	await readFile(new URL('./release-size.json', import.meta.url), 'utf8')
);
const measurements = {};
const rendered = new Map();
const root = await mkdtemp(join(tmpdir(), 'starlight-size-'));

try {
	// Resolve the real package exports with the playground dependencies and Vite defaults.
	await Promise.all([
		symlink(
			fileURLToPath(new URL('../node_modules', import.meta.url)),
			join(root, 'node_modules'),
			'junction'
		),
		writeFile(
			join(root, 'package.json'),
			JSON.stringify({ name: 'starlight-size', type: 'module', dependencies: { svelte: '^5' } })
		),
		writeFile(
			join(root, 'index.html'),
			'<!doctype html><html lang="en"><head><title>Starlight</title></head><body><script type="module" src="/main.js"></script></body></html>'
		),
		writeFile(
			join(root, 'main.js'),
			"import './consumer.sass';\nimport { mount } from 'svelte';\nimport App from './App.svelte';\nmount(App, { target: document.body });\n"
		)
	]);

	// Rebuild the same runnable screens with direct imports as a tree-shaking control.
	// Keep the mount, state, callbacks, styles and dependencies identical in both builds.
	const screens = {
		ApplicationLayout: { js: 27500, css: 5500 },
		ReservationForm: { js: 50500, css: 9050 },
		Dashboard: { js: 35500, css: 7600 }
	};
	if (!release) {
		for (const [screen, budget] of Object.entries(screens)) {
			const source = await readFile(
				new URL(`../src/lib/samples/${screen}.svelte`, import.meta.url),
				'utf8'
			);
			const direct = source.replace(
				/import\s*\{([\w,\s]+)\}\s*from '@alis-is\/starlight';/,
				(_, names) =>
					names
						.split(',')
						.map((name) => name.trim())
						.filter(Boolean)
						.map((name) => `import ${name} from '@alis-is/starlight/components/${name}.svelte';`)
						.join('\n')
			);
			if (source === direct || direct.includes("from '@alis-is/starlight'")) {
				throw new Error(`Update direct imports for ${screen}`);
			}
			fixtures[screen + ' app direct'] = { ...budget, source: direct };
			fixtures[screen + ' app'] = { ...budget, source, compare: screen + ' app direct' };
		}
	}
	for (const [name, limits] of Object.entries(fixtures)) {
		if (release && !(name in baseline.sizes)) continue;
		const core = release
			? `@use "${release}/style.sass"\n`
			: `@use "@alis-is/starlight/core.sass"${limits.lean ? ' with ($components: false, $themes: ())' : ''}\n`;
		await writeFile(join(root, 'consumer.sass'), limits.source ? '' : core);
		const imported = limits.direct
			? `${limits.direct} from '@alis-is/starlight/components/${limits.direct}.svelte'`
			: `{ ${limits.imports ?? name} } from '${release ? join(release, 'index.js') : '@alis-is/starlight'}'`;
		await writeFile(
			join(root, 'App.svelte'),
			limits.source ?? `<script>import ${imported};</script>\n${limits.markup}\n`
		);
		const { output } = await build({
			root,
			configFile: false,
			logLevel: 'error',
			plugins: [svelte({ configFile: false })],
			build: { write: false, reportCompressedSize: false }
		});
		if (limits.source) {
			const components = new Set();
			for (const chunk of output) {
				if (chunk.type !== 'chunk') continue;
				for (const [id, module] of Object.entries(chunk.modules)) {
					if (module.renderedLength && /\/dist\/(components|internal)\/.*\.svelte$/.test(id))
						components.add(id);
				}
			}
			if (!components.size) throw new Error('No packaged components found in ' + name);
			if (limits.compare) {
				const extras = [...components].filter((id) => !rendered.get(limits.compare).has(id));
				if (extras.length)
					throw new Error(name + ' shipped extra components: ' + extras.join(', '));
			}
			rendered.set(name, components);
		}
		// Track both first render and the complete feature, including asynchronous chunks.
		const sizes = new Map();
		const initial = new Set();
		function visit(chunk) {
			if (initial.has(chunk.fileName)) return;
			initial.add(chunk.fileName);
			for (const css of chunk.viteMetadata.importedCss) initial.add(css);
			for (const file of chunk.imports) visit(output.find((item) => item.fileName === file));
		}
		for (const asset of output) {
			if (asset.type === 'chunk') {
				sizes.set(asset.fileName, gzipSync(asset.code).length);
				if (asset.isEntry) visit(asset);
			} else if (asset.fileName.endsWith('.css'))
				sizes.set(asset.fileName, gzipSync(asset.source).length);
		}
		function check(label, files, budget) {
			const size = { js: 0, css: 0 };
			for (const file of files) size[file.endsWith('.css') ? 'css' : 'js'] += sizes.get(file);
			measurements[label] = size;
			if (release) return;
			const previous = limits.compare ? measurements[limits.compare] : baseline.sizes[label];
			const delta = (key) => (size[key] >= previous[key] ? '+' : '') + (size[key] - previous[key]);
			const diff = previous
				? ` vs ${limits.compare ? 'direct' : baseline.version} JS ${delta('js')}, CSS ${delta('css')} B`
				: '';
			const summary = `${label} — JS ${size.js}/${budget.js} B gzip, CSS ${size.css}/${budget.css} B gzip${diff}`;
			// Small gzip differences can result from module ordering or renamed symbols.
			const excess =
				limits.compare && (size.js > previous.js * 1.01 || size.css > previous.css + 80);
			if (!size.js || !size.css || size.js > budget.js || size.css > budget.css || excess) {
				console.error(`${summary} (failed)`);
				process.exitCode = 1;
			} else console.log(summary);
		}
		check(name, sizes.keys(), limits);
		if (limits.initial) check(name + ' initial', initial, limits.initial);
	}
	if (release) console.log(JSON.stringify(measurements, null, 2));
} finally {
	await rm(root, { recursive: true, force: true });
}
