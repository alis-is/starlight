import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';
import { compileString } from 'sass';
import { compile, parse } from 'svelte/compiler';

import type { ApiCssVariable } from '../src/lib/api-reference.ts';

// Include wrappers whose own API controls the named part. Incidental icons,
// buttons and other example children keep their own component references.
const componentParts = new Set([
	'Accordion>ExpandingContainer',
	'ColorPicker>Popover',
	'ColorPicker>SegmentedControl',
	'Combobox>Menu',
	'ContextMenu>Popover',
	'CopyButton>Button',
	'DatePicker>Calendar',
	'DateRangePicker>Calendar',
	'DateTimePicker>Calendar',
	'Expander>ExpandingContainer',
	'Island>ExpandingContainer',
	'NavMenu>NavMenuItem',
	'ProgressDialog>ProgressBar',
	'RadioGroup>Radio',
	'Select>Menu',
	'SelectDialog>Select',
	'SplitButton>ButtonGroup',
	'SplitButton>Menu',
	'TerminalDialog>Terminal'
]);
const utilityClasses = new Set(['svg-icon']);

// These concrete component rules take precedence over the shared .sl-card rule.
// Keep a shared property when another card part in the same component uses it.
const cardOverrides: Readonly<Record<string, readonly string[]>> = {
	'components/CommandPalette.svelte': [
		'width',
		'max-height',
		'color',
		'padding',
		'border-radius',
		'overflow',
		'box-shadow'
	],
	'components/Drawer.svelte': ['width', 'padding', 'border-radius', 'box-shadow', 'overflow'],
	'components/Expander.svelte': ['padding'],
	'components/Island.svelte': ['padding'],
	'internal/MenuPanel.svelte': [
		'background-color',
		'background-image',
		'background-position',
		'background-size',
		'padding',
		'border',
		'box-shadow',
		'max-height',
		'max-width',
		'overflow'
	],
	'dialogs/Overlay.svelte': ['box-shadow'],
	'dialogs/Progress.svelte': [
		'width',
		'max-width',
		'max-height',
		'padding',
		'border-radius',
		'box-shadow',
		'overflow'
	],
	'dialogs/Terminal.svelte': [
		'width',
		'height',
		'max-width',
		'max-height',
		'padding',
		'border-radius',
		'box-shadow',
		'overflow'
	],
	'internal/DialogPanel.svelte': [
		'width',
		'max-width',
		'max-height',
		'padding',
		'border-radius',
		'box-shadow',
		'overflow'
	]
};

const notes: Readonly<Record<string, string>> = {
	'--avatar-size': 'Avatar diameter. The `size` prop takes precedence.',
	'--button-pressed-radius':
		'Corner radius during a press when motion is enabled. A ButtonGroup can set its own value.',
	'--dialog-padding':
		'Panel padding. The default adapts to viewport width and the presence of actions.',
	'--dialog-message-color': 'Text color of the dialog message.',
	'--menu-animation-duration': 'Opening and closing animation duration.',
	'--sl-exit': 'Multiplier applied to the base duration while a panel closes.',
	'--sl-spacing': 'Base gap. Set it at the root or on a density container.',
	'--sl-touch-target': 'Minimum touch target size when the primary pointer is coarse.',
	'--split-pane-handle-size':
		'Space reserved for the resize handle. The default is larger on touch screens.',
	'--timeline-marker-color': 'Color of a timeline marker without a status.',
	'--toast-progress-color':
		'Progress indicator color for neutral or accent notifications. Status variants use their own colors.'
};

const dialogFallbacks: Readonly<Record<string, string>> = {
	'var(--_dialog-padding)': 'var(--dialog-padding)',
	'var(--_message-color)': 'var(--dialog-message-color)'
};

// Local values on the same element always take priority over inherited CSS.
// These keys describe rendered state or internal calculations.
const internalVariables = new Set([
	'--c',
	'--calendar-flow',
	'--day-radius',
	'--day-size',
	'--fill-direction',
	'--focus-color',
	'--strength-color',
	'--thumb-scale'
]);

function rules(css: string) {
	return parse(`<style>${css}</style>`, { modern: true }).css?.children ?? [];
}

type Rule = ReturnType<typeof rules>[number];
type StyleNode = NonNullable<Rule['block']>['children'][number];

function staticClasses(rule: Extract<Rule, { type: 'Rule' }>) {
	return rule.prelude.children.flatMap((branch) =>
		branch.children.flatMap((compound) =>
			compound.selectors.flatMap((selector) =>
				selector.type === 'ClassSelector' ? [selector.name] : []
			)
		)
	);
}

function declarations(
	rules: StyleNode[],
	supports = (_rule: Rule) => true
): { property: string; value: string }[] {
	return rules.flatMap((rule) => {
		if (rule.type === 'Declaration') return [{ property: rule.property, value: rule.value.trim() }];
		return supports(rule) ? declarations(rule.block?.children ?? [], supports) : [];
	});
}

function variableReferences(value: string) {
	return Array.from(value.matchAll(/var\(\s*(--[\w-]+)\s*(,|\))/g), (match) => {
		let end = match.index + match[0].length;
		let depth = 1;
		if (match[2] === ',') {
			for (; end < value.length && depth; end++) {
				if (value[end] === '(') depth++;
				if (value[end] === ')') depth--;
			}
		}
		return {
			name: match[1],
			fallback:
				match[2] === ',' ? value.slice(match.index + match[0].length, end - 1).trim() : undefined
		};
	});
}

function sourceParts(
	entry: string,
	sources: ReadonlyMap<string, string>,
	names: ReadonlyMap<string, string>
) {
	const owner = names.get(entry);
	const parts = new Set<string>();

	function visit(path: string) {
		const source = sources.get(path);
		if (!source || parts.has(path)) return;
		parts.add(path);
		// Component and lazy component imports both refer to checked-in Svelte source.
		for (const [, specifier] of source.matchAll(/['"](\.{1,2}\/[^'"\n]+\.(?:svelte|css))['"]/g)) {
			const dependency = posix.join(dirname(path), specifier);
			if (
				dependency.startsWith('internal/') ||
				dependency === 'dialogs/Overlay.svelte' ||
				(dependency === 'components/Popover.svelte' && path.startsWith('internal/')) ||
				componentParts.has(owner + '>' + names.get(dependency)) ||
				componentParts.has(names.get(path) + '>' + names.get(dependency))
			) {
				visit(dependency);
			}
		}
	}

	visit(entry);
	return Array.from(parts);
}

function styleOf(source: string, path: string) {
	if (path.endsWith('.css')) return source;
	const style = source.match(/<style([^>]*)>([\s\S]*?)<\/style>/);
	if (!style) return '';
	const prepared = style[1].includes('"sass"')
		? source.replace(
				style[0],
				() => '<style>' + compileString(style[2], { syntax: 'indented' }).css + '</style>'
			)
		: source;
	// Svelte drops selectors it cannot reach. Only consider rules emitted by its compiler.
	return compile(prepared, { filename: path, css: 'external' }).css?.code ?? '';
}

function renderedRules(
	available: Rule[],
	markup: string,
	panelKind?: string,
	cardProperties: ReadonlySet<string> = new Set(),
	excludedClasses: string[] = []
) {
	const classes = new Set(markup.match(/[\w-]+/g));
	if (cardProperties.size) {
		available = available.map((rule) => {
			if (rule.type !== 'Rule') return rule;
			if (!staticClasses(rule).includes('sl-card')) return rule;
			return {
				...rule,
				block: {
					...rule.block,
					children: rule.block.children.filter(
						(child) => child.type !== 'Declaration' || !cardProperties.has(child.property)
					)
				}
			};
		});
	}
	return declarations(available, (rule) => {
		if (rule.type !== 'Rule') return true;
		return rule.prelude.children.some((branch) => {
			const selectors = branch.children.flatMap((compound) => compound.selectors);
			return selectors.every((selector) => {
				if (selector.type !== 'ClassSelector') return true;
				if (excludedClasses.includes(selector.name)) return false;
				if (selector.name.startsWith('sl-') || utilityClasses.has(selector.name))
					return classes.has(selector.name);
				// The File dialog extends Prompt's rules and shares its width and padding tokens.
				return (
					!panelKind ||
					!selector.name.endsWith('-wrap') ||
					selector.name === panelKind + '-wrap' ||
					(panelKind === 'file' && selector.name === 'prompt-wrap')
				);
			});
		});
	});
}

function cssVariables(
	entry: string,
	parts: string[],
	sources: ReadonlyMap<string, string>,
	styles: ReadonlyMap<string, Rule[]>,
	shared: Rule[],
	defaults: ReadonlyMap<string, Set<string>>
): ApiCssVariable[] {
	const source = parts.map((part) => sources.get(part)).join('\n');
	let markup = source.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '');
	const split = entry === 'components/SplitButton.svelte';
	const canGuard = [
		'dialogs/Overlay.svelte',
		'dialogs/Custom.svelte',
		'components/Drawer.svelte'
	].includes(entry);
	// The dirty guard brings its own action row, heading and Card. Its classes
	// are irrelevant when a wrapper cannot request that confirmation.
	if (!canGuard) markup = markup.replace(/\{#if hasGuard\}[\s\S]*?<\/dialog>/g, '');
	// SplitButton renders a plain list of actions without Menu's search control.
	if (split) markup = markup.replace('sl-control menu-search', 'menu-search');
	const cardParts = parts.filter((part) => {
		if (part.endsWith('.css')) return false;
		if (part === 'dialogs/Overlay.svelte') {
			// The overlay's own Card is part of the dirty-state confirmation.
			return canGuard;
		}
		return /\bsl-card\b/.test(
			sources.get(part)!.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '')
		);
	});
	const cardProperties = new Set(
		(cardOverrides[cardParts[0]] ?? []).filter((property) =>
			cardParts.every((part) => cardOverrides[part]?.includes(property))
		)
	);
	if (canGuard && entry !== 'dialogs/Overlay.svelte') {
		// Both the wrapper panel and guard set these explicitly.
		cardProperties.add('padding');
		cardProperties.add('border-radius');
	}
	const dialogKind = entry.match(/^dialogs\/(\w+)\.svelte$/)?.[1].toLowerCase();
	// Composed controls expose only the branches that the parent can render.
	function excludedClasses(part: string) {
		if (part === 'internal/DialogPanel.svelte' && dialogKind !== 'confirm') return ['destructive'];
		if (part === 'internal/MenuPanel.svelte' && split)
			return ['menu-search', 'menu-status', 'menu-feedback', 'menu-retry', 'selectable'];
		if (part === 'components/Popover.svelte' && entry === 'components/ContextMenu.svelte')
			return ['sheet'];
		if (part === 'components/ExpandingContainer.svelte' && part !== entry)
			return [entry === 'components/Island.svelte' ? 'container-vertical' : 'container-horizontal'];
		if (part === 'dialogs/Overlay.svelte' && !cardParts.includes(part))
			return ['guard', 'guard-panel'];
		return [];
	}
	// Inside a field the gap replaces the standalone label's bottom margin.
	const insetLabel =
		markup.includes('sl-field-content') ||
		parts.includes('internal/DateField.svelte') ||
		entry === 'components/RangeSlider.svelte';
	const uses = [
		...parts.flatMap((part) =>
			renderedRules(
				styles.get(part)!,
				markup,
				part === 'internal/DialogPanel.svelte' ? dialogKind : undefined,
				cardProperties,
				excludedClasses(part)
			)
		),
		...renderedRules(shared, markup, undefined, cardProperties).filter(
			({ property, value }) =>
				!(insetLabel && property === 'margin-bottom' && value === 'var(--spacing-f2)')
		)
	];

	const dynamic = new Set(
		Array.from(source.matchAll(/(?:style:|\.setProperty\(\s*['"])(--[\w-]+)/g), ([, name]) => name)
	);
	dynamic.delete('--avatar-size');
	// Follow the local theme into the Button that paints the Island handle.
	// Its surface and foreground variables are assigned inside Island itself.
	if (entry === 'components/Island.svelte') {
		for (const { property } of uses) {
			if (!/^--button-(hover-)?(background|text)-color$/.test(property)) continue;
			dynamic.add(property);
			uses.push({
				property: property.endsWith('text-color') ? 'color' : 'background-color',
				value: 'var(' + property + ')'
			});
		}
	}
	// Values fixed by each wrapper's markup or layout take precedence over a theme.
	if (entry === 'components/NavMenu.svelte') dynamic.add('--nav-item-indicator-content');
	if (entry === 'components/ColorPicker.svelte') dynamic.add('--segmented-control-width');
	if (entry === 'components/PinInput.svelte' || entry === 'components/RangeSlider.svelte')
		dynamic.add('--input-placeholder-color');
	// The search field is always expanded while interactive, so focus wins over hover.
	if (entry === 'components/Menu.svelte') dynamic.add('--input-hover-border-color');
	if (entry === 'dialogs/Select.svelte') {
		// The embedded single-select is always enabled and uses cover placement.
		dynamic.add('--sl-disabled-opacity');
		dynamic.add('--card-width');
	}
	if (entry === 'components/Drawer.svelte') {
		// Side placement removes the viewport inset and uses the drawer's own shadow.
		dynamic.add('--dialog-viewport-padding');
		dynamic.add('--dialog-box-shadow');
		dynamic.add('--sl-elevation-3');
	}
	// These wrappers supply a fixed inline padding value to their Popover.
	if (entry === 'components/ContextMenu.svelte' || parts.includes('internal/TimeField.svelte'))
		dynamic.add('--popover-padding');
	// Embedded calendars have a transparent surface. In standalone mode the
	// month and year controls have fixed padding, type and day-cell corners.
	if (parts.includes('components/Calendar.svelte')) {
		if (entry !== 'components/Calendar.svelte') dynamic.add('--sl-surface');
		else {
			dynamic.add('--input-vertical-spacing');
			dynamic.add('--input-font-size');
			dynamic.add('--input-border-radius');
			dynamic.add('--input-placeholder-color');
		}
	}

	const properties = new Map<string, Set<string>>();
	const fallbacks = new Map<string, Set<string>>();
	const local = new Set<string>();
	for (const { property, value } of uses) {
		if (property.startsWith('--')) local.add(property);
		for (const { name, fallback } of variableReferences(value)) {
			if (!properties.has(name)) properties.set(name, new Set());
			properties.get(name)!.add(property);
			const publicFallback = fallback && (dialogFallbacks[fallback] ?? fallback);
			if (publicFallback && !publicFallback.includes('var(--_')) {
				if (!fallbacks.has(name)) fallbacks.set(name, new Set());
				fallbacks.get(name)!.add(publicFallback);
			}
		}
	}

	// Follow local aliases to the CSS properties they eventually control.
	function effects(name: string, visited = new Set<string>()): string[] {
		if (visited.has(name)) return [];
		visited.add(name);
		return Array.from(properties.get(name) ?? []).flatMap((property) =>
			property.startsWith('--') ? effects(property, visited) : [property]
		);
	}

	// The public density override flows through shared, computed spacing tokens.
	const spacing = Array.from(properties.keys()).filter((name) =>
		/^--spacing(?:-[fx]\d+)?$/.test(name)
	);
	if (spacing.length) {
		properties.set('--sl-spacing', new Set(spacing));
		const values = Array.from(defaults.get('--spacing') ?? []).flatMap((value) =>
			variableReferences(value).flatMap(({ name, fallback }) =>
				name === '--sl-spacing' && fallback ? [fallback] : []
			)
		);
		fallbacks.set('--sl-spacing', new Set(values));
	}

	return Array.from(properties.keys())
		.filter(
			(name) =>
				!name.startsWith('--_') &&
				!dynamic.has(name) &&
				!internalVariables.has(name) &&
				// Skip private aliases with no consumer in the rendered branches.
				(effects(name).length > 0 ||
					Array.from(properties.get(name) ?? []).some((key) => !key.startsWith('--_'))) &&
				!(local.has(name) && name.startsWith('--svg-icon-')) &&
				(!local.has(name) || defaults.has(name) || fallbacks.has(name) || name in notes)
		)
		.sort((a, b) => a.localeCompare(b, 'en'))
		.map((name) => {
			const global = defaults.get(name);
			const values = Array.from(fallbacks.get(name) ?? []);
			const controlled = effects(name);
			const aliases = Array.from(properties.get(name) ?? []).filter(
				(property) => !property.startsWith('--_')
			);
			return {
				name,
				properties: Array.from(new Set(controlled.length ? controlled : aliases)).sort(),
				defaultValue: global?.values().next().value ?? values[0],
				otherDefaults: global ? global.size > 1 || local.has(name) : values.length > 1,
				description:
					notes[name] ??
					(name.endsWith('-dialog-padding')
						? 'Falls back to the shared dialog padding.'
						: undefined)
			};
		});
}

export async function collectCssReference(
	root: string,
	components: ReadonlyMap<string, string>,
	names: ReadonlyMap<string, string>
) {
	const [shared, files] = await Promise.all([
		readFile(join(root, 'components.sass'), 'utf8'),
		readdir(join(root, 'internal'))
	]);
	const sources = new Map(components);
	await Promise.all(
		files
			.filter((name) => name.endsWith('.svelte') || name.endsWith('.css'))
			.map(async (name) => {
				const path = 'internal/' + name;
				sources.set(path, await readFile(join(root, path), 'utf8'));
			})
	);
	const { css } = compileString('@use "core" with ($components: false)', {
		syntax: 'indented',
		loadPaths: [root]
	});
	const styles = new Map<string, Rule[]>();
	const themeRules = rules(css);
	for (const [path, source] of sources) {
		const sheet = rules(styleOf(source, path));
		// Root stylesheets provide inherited defaults. Their declarations
		// can't be edited locally on the rendered component.
		if (path.endsWith('.css') && source.includes(':root')) {
			themeRules.push(...sheet);
			styles.set(path, []);
		} else styles.set(path, sheet);
	}
	const defaults = new Map<string, Set<string>>();
	for (const { property, value } of declarations(themeRules)) {
		if (!property.startsWith('--')) continue;
		if (!defaults.has(property)) defaults.set(property, new Set());
		defaults.get(property)!.add(value);
	}

	const sharedRules = [
		...rules(compileString(shared, { syntax: 'indented' }).css),
		...rules(css).filter(
			(rule) => rule.type === 'Rule' && staticClasses(rule).some((name) => utilityClasses.has(name))
		)
	];
	return new Map(
		Array.from(components.keys(), (path) => {
			const parts = sourceParts(path, sources, names);
			return [
				path,
				{ parts, variables: cssVariables(path, parts, sources, styles, sharedRules, defaults) }
			];
		})
	);
}
