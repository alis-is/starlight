import type { FormValue, FormValues, RegisteredField } from './form-context.ts';

export type ValidatableControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

export function isValidatableControl(element: unknown): element is ValidatableControl {
	return (
		element instanceof HTMLInputElement ||
		element instanceof HTMLSelectElement ||
		element instanceof HTMLTextAreaElement
	);
}

export function isFocusableControl(element: HTMLElement) {
	return (
		!element.matches(':disabled, input[type="hidden"], [aria-disabled="true"]') &&
		!element.closest('[inert]') &&
		element.getClientRects().length > 0
	);
}

export function controlsOf(form: HTMLFormElement) {
	return Array.from(form.elements).filter(isValidatableControl);
}

export function fieldName(control: ValidatableControl, fields: Iterable<RegisteredField>) {
	if (control.name) return control.name;
	for (const field of fields) {
		if (field.id === control.id || field.root.contains(control)) return field.name;
	}
	return control.id;
}

export function valuesOf(data: FormData): FormValues {
	const entries = new Map<string, FormDataEntryValue[]>();
	for (const [name, value] of data) {
		const existing = entries.get(name);
		if (existing) existing.push(value);
		else entries.set(name, [value]);
	}
	return Object.assign(
		Object.create(null),
		Object.fromEntries(
			[...entries].map(([name, values]) => [name, values.length === 1 ? values[0] : values])
		)
	);
}

function sameEntry(left: FormDataEntryValue, right: FormDataEntryValue) {
	return (
		left === right ||
		(typeof left !== 'string' &&
			typeof right !== 'string' &&
			left.name === right.name &&
			left.size === right.size &&
			left.type === right.type &&
			(left.lastModified === right.lastModified || (!left.name && !left.size)))
	);
}

function sameValue(left: FormValue | undefined, right: FormValue | undefined) {
	if (left === undefined || right === undefined) return left === right;
	if (typeof left === 'string' || left instanceof File) {
		return (typeof right === 'string' || right instanceof File) && sameEntry(left, right);
	}
	return (
		typeof right !== 'string' &&
		!(right instanceof File) &&
		left.length === right.length &&
		left.every((entry, index) => sameEntry(entry, right[index]))
	);
}

export function changedFields(before: FormValues, after: FormValues) {
	return new Set(
		[...Object.keys(before), ...Object.keys(after)].filter(
			(name) => !sameValue(before[name], after[name])
		)
	);
}

export function activeFieldNames(
	controls: readonly ValidatableControl[],
	fields: Iterable<RegisteredField>
) {
	const active = new Set(
		controls
			.filter((control) => !control.matches(':disabled'))
			.map((control) => fieldName(control, fields))
			.filter(Boolean)
	);
	for (const field of fields) {
		// A custom control can supply FormData by another means, such as a form-associated custom element.
		if (field.root.querySelector('button:enabled, [tabindex]:not([aria-disabled="true"])')) {
			active.add(field.name);
		}
	}
	return active;
}

export function firstInvalidControl(
	form: HTMLFormElement,
	fields: Iterable<RegisteredField>,
	names: ReadonlySet<string>,
	unnamed?: ValidatableControl
) {
	const candidates = new Map<string, HTMLElement>();
	for (const control of controlsOf(form)) {
		const name = fieldName(control, fields);
		if (names.has(name) && isFocusableControl(control)) {
			const previous = candidates.get(name);
			if (
				!previous ||
				(control.willValidate &&
					!control.validity.valid &&
					(!isValidatableControl(previous) || previous.validity.valid))
			)
				candidates.set(name, control);
		}
	}
	for (const field of fields) {
		if (!names.has(field.name) || candidates.has(field.name)) continue;
		const target = Array.from(
			field.root.querySelectorAll<HTMLElement>('input, select, textarea, button, [tabindex]')
		).find(isFocusableControl);
		if (target) candidates.set(field.name, target);
	}
	return [
		...candidates.values(),
		...(unnamed && isFocusableControl(unnamed) ? [unnamed] : [])
	].sort((left, right) =>
		left.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
	)[0];
}
