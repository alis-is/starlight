// Keep this function self-contained. Playwright serializes it into the browser.
export function inspectCssEffects({ parts, variables, scope = 'root', pressTarget = false }) {
	const root = document.documentElement;
	const canvas =
		document.querySelector('[data-css-fixture]') ??
		document.querySelector('[data-testid="preview"]');
	const styleScope = scope === 'fixture' ? canvas : root;
	const libraryPath = '/src/lib/';
	const sources = new Set([...parts, 'core.sass']);
	// Island supplies the colors, Button paints the handle.
	if (sources.has('components/Island.svelte')) sources.add('components/Button.svelte');
	const aliases = new Map();
	const consumers = [];
	let foundSources = false;

	function readRules(rules, source, parent = '') {
		for (const rule of rules) {
			if (rule instanceof CSSMediaRule && !matchMedia(rule.conditionText).matches) continue;
			if (rule instanceof CSSSupportsRule && !CSS.supports(rule.conditionText)) continue;
			let selector = parent;
			if (rule instanceof CSSStyleRule) {
				selector = rule.selectorText;
				if (parent) {
					const ancestor = ':is(' + parent + ')';
					selector = selector.includes('&')
						? selector.replaceAll('&', ancestor)
						: ancestor + ' ' + selector;
				}
				// Pending substitutions in shorthands serialize only on the shorthand.
				for (const [, property, value] of rule.style.cssText.matchAll(
					/(?:^|;)\s*([\w-]+):\s*([^;]+)/g
				)) {
					const references = Array.from(value.matchAll(/var\(\s*(--[\w-]+)/g), ([, name]) => name);
					if (property.startsWith('--')) {
						if (!aliases.has(property)) aliases.set(property, new Set());
						for (const name of references) aliases.get(property).add(name);
					} else if (references.length) {
						consumers.push({ source, selector, property, references });
					}
				}
			}
			if ('cssRules' in rule && !(rule instanceof CSSKeyframesRule))
				readRules(rule.cssRules, source, selector);
		}
	}

	for (const sheet of document.styleSheets) {
		const id = sheet.ownerNode?.getAttribute('data-vite-dev-id');
		const path = id?.slice(id.lastIndexOf(libraryPath) + libraryPath.length).split('?')[0];
		if (!path || !sources.has(path)) continue;
		foundSources = true;
		readRules(sheet.cssRules, path);
	}
	if (!foundSources) throw new Error('CSS effects audit needs the Vite development server.');

	function dependsOn(references, variable, checked = new Set()) {
		for (const reference of references) {
			if (reference === variable) return true;
			if (checked.has(reference)) continue;
			checked.add(reference);
			if (dependsOn(aliases.get(reference) ?? [], variable, checked)) return true;
		}
		return false;
	}

	const matching = new Map();
	function matched(selectorList) {
		if (matching.has(selectorList)) return matching.get(selectorList);
		const targets = [];
		// A list may contain commas in :is(), :not() or :where().
		let depth = 0;
		let start = 0;
		for (let index = 0; index <= selectorList.length; index++) {
			const char = selectorList[index];
			if (char === '(' || char === '[') depth++;
			if (char === ')' || char === ']') depth--;
			if (index !== selectorList.length && (char !== ',' || depth)) continue;
			const selector = selectorList.slice(start, index).trim();
			start = index + 1;
			const pseudo = selector.match(/(::[\w-]+)$/)?.[1];
			const query = pseudo ? selector.slice(0, -pseudo.length) : selector;
			if (!query || !CSS.supports('selector(' + query + ')')) continue;
			for (const node of document.querySelectorAll(query)) {
				if (
					canvas.contains(node) ||
					node.closest('dialog[open], [popover]:popover-open, .menu-popover')
				) {
					targets.push({ node, pseudo });
				}
			}
		}
		matching.set(selectorList, targets);
		return targets;
	}

	// Use two valid values of the same type. A single value could make a
	// declaration invalid and produce a misleading change to its initial value.
	function probes(name, property) {
		if (
			name === '--sl-focus-ring' ||
			/^(--button|--card)-(border|outline)$/.test(name) ||
			/^(--checkbox|--menu|--toggle)-border$/.test(name) ||
			name === '--list-item-border'
		)
			return ['3px dashed rgb(33 109 173)', '5px solid rgb(171 43 112)'];
		if (name === '--nav-item-indicator-content') return ['"first"', '"second"'];
		if (name === '--sl-duration' || name.endsWith('-duration')) return ['121ms', '173ms'];
		if (/^--sl-(enter|exit|press|settle|disabled-opacity)$/.test(name) || property === 'opacity')
			return ['.37', '.63'];
		if (name === '--sl-ease' || name === '--sl-spring') return ['linear', 'ease-in'];
		if (name.endsWith('-transition')) return ['opacity 125ms linear', 'color 175ms ease-in'];
		if (
			name.endsWith('-color') ||
			/^(--accent(?:-strong|-soft|-contrast)?|--sl-(raised|surface|muted|border)|--autofill-surface|--checkbox-focus-shadow|--toggle-focus-shadow|--segmented-control-selected-border)$/.test(
				name
			)
		)
			return ['rgb(33 109 173)', 'rgb(171 43 112)'];
		if (name.endsWith('-image') || name.startsWith('--accent-gradient'))
			return ['linear-gradient(red, blue)', 'linear-gradient(green, gold)'];
		if (name.endsWith('-shadow') || name.startsWith('--sl-elevation'))
			return ['0 0 3px red', '0 0 5px blue'];
		if (name.endsWith('-position')) return ['12% 34%', '56% 78%'];
		if (name.endsWith('background-size')) return ['12px 34px', '56px 78px'];
		// Choose values on the same side of each control's intrinsic size limits.
		if (name === '--sl-spacing') return ['24px', '36px'];
		if (name === '--card-width' && sources.has('internal/MenuPanel.svelte'))
			return ['1140px', '1170px'];
		if (['--button-width', '--card-height', '--card-width', '--terminal-height'].includes(name))
			return ['128px', '177px'];
		if (name === '--terminal-dialog-height') return ['309px', '373px'];
		if (name === '--picker-trigger-min-size') return ['31px', '37px'];
		if (
			name.endsWith('-background') ||
			/^(color|fill|stroke|background|background-color)$/.test(property)
		)
			return ['rgb(33 109 173)', 'rgb(171 43 112)'];
		const values = {
			'font-family': ['serif', 'monospace'],
			'font-weight': ['333', '777'],
			'justify-content': ['center', 'flex-end'],
			'flex-wrap': ['wrap', 'wrap-reverse'],
			'line-height': ['1.17', '1.37'],
			overflow: ['clip', 'visible'],
			'text-align': ['center', 'end'],
			'text-decoration': ['underline', 'overline'],
			'text-overflow': ['clip', 'ellipsis'],
			'text-transform': ['capitalize', 'lowercase'],
			'white-space': ['pre', 'pre-wrap'],
			'z-index': ['71', '91']
		};
		if (values[property]) return values[property];
		if (name.includes('width') && /menu|dialog|terminal|drawer|toast/.test(name))
			return ['309px', '373px'];
		if (name.includes('min-width')) return ['173px', '211px'];
		if (name.includes('max-height')) return ['123px', '159px'];
		if (/sl-(control-height|touch-target)|expanding-container-.*height/.test(name))
			return ['47px', '61px'];
		return ['13px', '19px'];
	}

	if (pressTarget) {
		for (const { selector, references } of consumers) {
			if (!references.includes('--sl-pressed')) continue;
			for (const { node } of matched(selector.replaceAll(':active', ''))) {
				const { x, y, width, height } = node.getBoundingClientRect();
				const point = [x + width / 2, y + height / 2];
				if (node.contains(document.elementFromPoint(...point))) return point;
			}
		}
		return null;
	}

	const results = {};
	const styleProbe = document.createElement('div').style;
	const longhands = new Map();
	function computedValue({ node, pseudo, property }) {
		const style = getComputedStyle(node, pseudo);
		const value = style.getPropertyValue(property);
		if (value) return value;
		if (!longhands.has(property)) {
			styleProbe.setProperty(property, 'initial');
			longhands.set(property, Array.from(styleProbe));
			styleProbe.removeProperty(property);
		}
		// Shorthands such as border serialize to an empty string when their
		// sides differ. The discrepancy itself must not hide a computed change.
		return JSON.stringify(longhands.get(property).map((part) => style.getPropertyValue(part)));
	}
	for (const { name, properties } of variables) {
		const targets = [];
		// Keyframes have no selectors. Read the paused entry transform on the toast itself.
		if (name === '--toast-enter-y' && sources.has('components/Toaster.svelte')) {
			const selector = '.sl-toast';
			for (const { node } of matched(selector)) {
				targets.push({
					node,
					source: 'components/Toaster.svelte',
					selector,
					property: 'transform'
				});
			}
		}
		// CSSOM cannot serialize the ring's border shorthand after border-top-color
		// overrides one of its longhands. Inspect an unaffected edge directly.
		if (name === '--spinner-track-color' && sources.has('components/Spinner.svelte')) {
			const selector = '.sl-spinner:not(.star)';
			for (const { node } of matched(selector)) {
				targets.push({
					node,
					source: 'components/Spinner.svelte',
					selector,
					property: 'border-left-color'
				});
			}
		}
		for (const consumer of consumers) {
			if (!properties.includes(consumer.property) || !dependsOn(consumer.references, name))
				continue;
			for (const { node, pseudo } of matched(consumer.selector)) {
				targets.push({ node, pseudo, ...consumer });
			}
		}
		if (!targets.length) continue;
		const prior = styleScope.style.getPropertyValue(name);
		const priority = styleScope.style.getPropertyPriority(name);
		function values(entries) {
			return entries.map(computedValue);
		}
		const byProbe = new Map();
		for (const target of targets) {
			const key = JSON.stringify(probes(name, target.property));
			if (!byProbe.has(key)) byProbe.set(key, []);
			byProbe.get(key).push(target);
		}
		try {
			for (const [key, entries] of byProbe) {
				if (prior) styleScope.style.setProperty(name, prior, priority);
				else styleScope.style.removeProperty(name);
				const before = values(entries);
				const [first, second] = JSON.parse(key);
				styleScope.style.setProperty(name, first);
				const one = values(entries);
				styleScope.style.setProperty(name, second);
				const two = values(entries);
				const index = entries.findIndex(
					(_, i) =>
						one[i] && two[i] && one[i] !== two[i] && (one[i] !== before[i] || two[i] !== before[i])
				);
				if (index < 0) continue;
				const { source, selector, property } = entries[index];
				results[name] = {
					source,
					selector,
					property,
					scope,
					before: before[index],
					values: [one[index], two[index]]
				};
				break;
			}
		} finally {
			if (prior) styleScope.style.setProperty(name, prior, priority);
			else styleScope.style.removeProperty(name);
		}
	}
	return results;
}
