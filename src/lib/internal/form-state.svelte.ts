import { tick, untrack } from 'svelte';
import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import type {
	AsyncFormValidator,
	FormContext,
	FormErrors,
	FormState,
	FormSubmit,
	FormValidator,
	FormValues,
	RegisteredField
} from './form-context.ts';
import {
	activeFieldNames,
	changedFields,
	controlsOf,
	fieldName,
	firstInvalidControl,
	isValidatableControl,
	valuesOf,
	type ValidatableControl
} from './form-controls.ts';

interface FormOptions {
	validate?: FormValidator;
	validateAsync?: AsyncFormValidator;
	validateOn: 'blur' | 'input' | 'submit';
	debounce: number;
	serverErrors?: FormErrors;
	onsubmit?: FormSubmit;
	text(message: string): string;
}

function entries(errors: FormErrors | null | void) {
	return Object.entries(errors ?? {}).filter((entry): entry is [string, string] => !!entry[1]);
}

function errorRecord(errors: Iterable<readonly [string, string]> = []) {
	return Object.assign(Object.create(null), Object.fromEntries(errors)) as FormErrors;
}

function without(errors: FormErrors, names: ReadonlySet<string>) {
	return errorRecord(entries(errors).filter(([name]) => !names.has(name)));
}

function wait(ms: number, signal: AbortSignal) {
	if (!ms || signal.aborted) return Promise.resolve();
	return new Promise<void>((resolve) => {
		const timer = setTimeout(finish, ms);
		signal.addEventListener('abort', finish, { once: true });
		function finish() {
			clearTimeout(timer);
			signal.removeEventListener('abort', finish);
			resolve();
		}
	});
}

export function createForm(options: () => FormOptions) {
	let element: HTMLFormElement | undefined;
	const fields = new SvelteSet<RegisteredField>();
	let baseline: FormValues = Object.create(null);
	let values = $state.raw<FormValues>(baseline);
	let dirtyFields = $state.raw<ReadonlySet<string>>(new SvelteSet());
	let touchedFields = $state.raw<ReadonlySet<string>>(new SvelteSet());
	let syncErrors = $state.raw<FormErrors>(errorRecord());
	let asyncErrors = $state.raw<FormErrors>(errorRecord());
	let externalErrors = untrack(() => options().serverErrors);
	let suppliedErrors = $state.raw<FormErrors>(errorRecord(entries(externalErrors)));
	let submissionErrors = $state.raw<FormErrors>(errorRecord());
	let message = $state('');
	let validationMessage = $state('');
	let unnamedMessage = $state('');
	let pendingFields = $state.raw<ReadonlySet<string>>(new SvelteSet());
	let validating = $state(false);
	let submitting = $state(false);
	let validation: AbortController | undefined;
	let submission: AbortController | undefined;
	let checkingSubmission = false;
	let unnamed: ValidatableControl | undefined;
	let resetTimer: ReturnType<typeof setTimeout> | undefined;
	let passThrough = false;
	let interacted = false;
	const editedFields = new SvelteSet<string>();

	const errors = $derived(
		errorRecord([
			...entries(asyncErrors),
			...entries(syncErrors),
			...entries(suppliedErrors),
			...entries(submissionErrors)
		])
	);
	const summary = $derived(
		entries(errors).filter(([name]) => ![...fields].some((field) => field.name === name))
	);

	function register(field: RegisteredField) {
		fields.add(field);
		return () => {
			fields.delete(field);
		};
	}

	function updateServerErrors(next: FormErrors | undefined) {
		if (next === externalErrors) return;
		externalErrors = next;
		suppliedErrors = errorRecord(entries(next));
	}

	function finishValidation() {
		validation = undefined;
		validating = false;
		pendingFields = new SvelteSet();
	}

	function stopValidation() {
		validation?.abort();
		finishValidation();
	}

	function refresh(form: HTMLFormElement) {
		const next = valuesOf(new FormData(form));
		const changed = changedFields(values, next);
		if (changed.size) {
			values = next;
			dirtyFields = changedFields(baseline, next);
			suppliedErrors = without(suppliedErrors, changed);
			submissionErrors = without(submissionErrors, changed);
			asyncErrors = errorRecord();
			message = '';
			validationMessage = '';
		}
		return changed;
	}

	async function runValidation(all: boolean, immediate: boolean, submittedValues?: FormValues) {
		const form = element;
		if (!form) return false;
		stopValidation();
		refresh(form);
		const current = new AbortController();
		validation = current;
		const { signal } = current;
		const { validate, validateAsync, validateOn, debounce, text } = options();
		const snapshot = submittedValues ?? values;
		const controls = controlsOf(form);
		const active = activeFieldNames(controls, fields);
		if (all) touchedFields = new SvelteSet([...touchedFields, ...active, ...Object.keys(values)]);
		const include = (name: string) =>
			all || touchedFields.has(name) || (validateOn === 'input' && editedFields.has(name));
		const sync = new SvelteMap<string, string>();
		unnamed = undefined;
		unnamedMessage = '';
		validationMessage = '';
		try {
			for (const control of controls) {
				if (!control.willValidate || control.validity.valid) continue;
				const name = fieldName(control, fields);
				if (name && include(name) && !sync.has(name)) sync.set(name, control.validationMessage);
				if (!name && all) unnamed ??= control;
			}
			for (const [name, error] of entries(validate?.(snapshot))) {
				if (include(name)) sync.set(name, error);
			}
			for (const field of fields) {
				if (!active.has(field.name) || !include(field.name)) continue;
				const error = field.validate?.(snapshot[field.name], snapshot);
				if (error) sync.set(field.name, error);
			}
			unnamedMessage = unnamed?.validationMessage ?? '';
			syncErrors = errorRecord(sync);
			const asyncFields = [...fields].flatMap((field) => {
				const { name, validateAsync: validate } = field;
				return validate && active.has(name) && include(name) && !sync.has(name)
					? [{ field, name, validate }]
					: [];
			});
			const canValidateForm = validateAsync && !sync.size && !unnamed;
			if (asyncFields.length || canValidateForm) {
				validating = true;
				pendingFields = new SvelteSet(asyncFields.map((field) => field.name));
				await wait(immediate ? 0 : Math.max(0, debounce), signal);
				if (signal.aborted) return false;
				const [formErrors, fieldErrors] = await Promise.all([
					canValidateForm ? validateAsync(snapshot, signal) : undefined,
					Promise.all(
						asyncFields.map(async ({ field, name, validate }) => ({
							field,
							name,
							error: await validate(snapshot[name], snapshot, signal)
						}))
					)
				]);
				if (signal.aborted) return false;
				const result = new SvelteMap(entries(formErrors).filter(([name]) => include(name)));
				for (const { field, name, error } of fieldErrors) {
					if (error && fields.has(field) && field.name === name) result.set(name, error);
				}
				asyncErrors = errorRecord(result);
			} else {
				asyncErrors = errorRecord();
			}
		} catch {
			if (signal.aborted) return false;
			current.abort();
			syncErrors = errorRecord(sync);
			asyncErrors = errorRecord();
			validationMessage = text('Validation could not be completed. Try again.');
		} finally {
			if (validation === current) finishValidation();
		}
		return !Object.keys(errors).length && !unnamed && !validationMessage;
	}

	const edits = new SvelteSet<string>();
	const blurs = new SvelteSet<string>();
	let activityQueued = false;

	function queueActivity(name: string, touched: boolean) {
		if (resetTimer !== undefined) return;
		interacted = true;
		(touched ? blurs : edits).add(name);
		if (activityQueued) return;
		activityQueued = true;
		void tick().then(() => {
			activityQueued = false;
			const form = element;
			const changedByEvent = new SvelteSet(edits);
			const blurred = new SvelteSet(blurs);
			edits.clear();
			blurs.clear();
			if (!form || resetTimer !== undefined) return;
			const changed = refresh(form);
			const { validateOn } = options();
			for (const name of changedByEvent) if (name) editedFields.add(name);
			if (blurred.size)
				touchedFields = new SvelteSet([...touchedFields, ...[...blurred].filter(Boolean)]);
			if (checkingSubmission && changed.size) {
				stopValidation();
				submission?.abort();
				submission = undefined;
				checkingSubmission = false;
				submitting = false;
			}
			if (submitting && !changed.size) return;
			if (validateOn === 'submit') {
				if (changed.size) syncErrors = without(syncErrors, changed);
				return;
			}
			if (blurred.size || (changedByEvent.size && (validateOn === 'input' || touchedFields.size))) {
				void runValidation(false, false);
			}
		});
	}

	const state: FormState = {
		get values() {
			return values;
		},
		get errors() {
			return errors;
		},
		get message() {
			return message || validationMessage || unnamedMessage;
		},
		get dirty() {
			return dirtyFields.size > 0;
		},
		get touched() {
			return touchedFields.size > 0;
		},
		get dirtyFields() {
			return dirtyFields;
		},
		get touchedFields() {
			return touchedFields;
		},
		get validating() {
			return validating;
		},
		get submitting() {
			return submitting;
		},
		validate: () => runValidation(true, true),
		reset() {
			if (element) HTMLFormElement.prototype.reset.call(element);
		}
	};

	const context: FormContext = {
		state,
		register,
		update: (name) => queueActivity(name, false),
		validating: (name) => pendingFields.has(name)
	};

	function connect(form: HTMLFormElement) {
		element = form;
		baseline = values = valuesOf(new FormData(form));
		const root = form.getRootNode();
		const listeners = new AbortController();
		const listenerOptions = { capture: true, signal: listeners.signal };
		function controlOf(event: Event) {
			return event
				.composedPath()
				.find((element) => isValidatableControl(element) && element.form === form) as
				ValidatableControl | undefined;
		}
		function edit(event: Event) {
			if (event instanceof InputEvent && event.isComposing) return;
			if (
				event.type === 'animationstart' &&
				(event as AnimationEvent).animationName !== 'sl-autofill'
			)
				return;
			const control = controlOf(event);
			if (control) queueActivity(fieldName(control, fields), false);
		}
		function blur(event: Event) {
			const target = event.target;
			const field =
				target instanceof Node
					? [...fields].find((field) => field.root.contains(target))
					: undefined;
			const control = controlOf(event);
			if (!field && !control) return;
			const next = (event as FocusEvent).relatedTarget;
			if (field && next instanceof Node && field.root.contains(next)) return;
			queueActivity(field?.name ?? (control && fieldName(control, fields)) ?? '', true);
		}
		for (const event of ['change', 'input', 'compositionend', 'animationstart'])
			root.addEventListener(event, edit, listenerOptions);
		root.addEventListener('focusout', blur, listenerOptions);
		void tick().then(() => {
			if (!interacted && element === form) baseline = values = valuesOf(new FormData(form));
		});
		return {
			destroy() {
				listeners.abort();
				stopValidation();
				submission?.abort();
				submission = undefined;
				clearTimeout(resetTimer);
				element = undefined;
			}
		};
	}

	function reset(event: Event) {
		if (event.defaultPrevented) return;
		clearTimeout(resetTimer);
		resetTimer = setTimeout(async () => {
			if (!event.defaultPrevented) {
				stopValidation();
				submission?.abort();
				submission = undefined;
				checkingSubmission = false;
				submitting = false;
				touchedFields = new SvelteSet();
				dirtyFields = new SvelteSet();
				editedFields.clear();
				syncErrors = asyncErrors = suppliedErrors = submissionErrors = errorRecord();
				message = validationMessage = unnamedMessage = '';
				unnamed = undefined;
				await tick();
				if (element) baseline = values = valuesOf(new FormData(element));
			}
			resetTimer = undefined;
		}, 0);
	}

	async function submit(event: SubmitEvent, summaryElement: HTMLElement) {
		if (event.defaultPrevented || passThrough) return;
		event.preventDefault();
		const form = element;
		if (!form || submission || resetTimer !== undefined) return;
		interacted = true;
		const submitter = event.submitter;
		const { onsubmit, text } = options();
		const current = new AbortController();
		const { signal } = current;
		submission = current;
		checkingSubmission = true;
		submissionErrors = errorRecord();
		message = '';
		const focusError = async () => {
			await tick();
			if (signal.aborted) return;
			const target =
				firstInvalidControl(form, fields, new SvelteSet(Object.keys(errors)), unnamed) ??
				summaryElement;
			target.focus({ preventScroll: true });
			target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		};
		try {
			// Busy state can disable or remove the submitter before async validation finishes.
			const data = new FormData(form, submitter);
			const submittedValues = valuesOf(data);
			const snapshot = submitter ? valuesOf(new FormData(form)) : submittedValues;
			const skip =
				(submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement) &&
				submitter.formNoValidate;
			submitting = true;
			await tick();
			if (signal.aborted || changedFields(snapshot, valuesOf(new FormData(form))).size) return;
			const valid = skip || (await runValidation(true, true, submittedValues));
			if (signal.aborted) return;
			checkingSubmission = false;
			if (changedFields(snapshot, valuesOf(new FormData(form))).size) return;
			if (!valid) {
				await focusError();
				return;
			}
			if (!onsubmit) {
				// Give reactive controls time to restore the submit button before the browser reads it.
				submitting = false;
				await tick();
				if (signal.aborted || changedFields(snapshot, valuesOf(new FormData(form))).size) return;
				passThrough = true;
				try {
					HTMLFormElement.prototype.requestSubmit.call(form, submitter ?? undefined);
				} finally {
					passThrough = false;
				}
				return;
			}
			const result = await onsubmit({
				data,
				values: submittedValues,
				submitter,
				signal
			});
			if (signal.aborted) return;
			const changed = changedFields(snapshot, valuesOf(new FormData(form)));
			submissionErrors = without(errorRecord(entries(result?.errors)), changed);
			message = result?.message ?? '';
			if (Object.keys(submissionErrors).length || message) await focusError();
		} catch {
			if (signal.aborted) return;
			message = text('The form could not be submitted. Try again.');
			await focusError();
		} finally {
			if (submission === current) {
				submission = undefined;
				checkingSubmission = false;
				submitting = false;
			}
		}
	}

	return {
		context,
		state,
		connect,
		submit,
		reset,
		updateServerErrors,
		get summary() {
			return summary;
		}
	};
}
