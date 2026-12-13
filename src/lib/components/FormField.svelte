<script lang="ts">
	import FieldMessage from '../internal/FieldMessage.svelte';
	import type { Snippet } from 'svelte';
	import {
		getFormContext,
		type AsyncFieldValidator,
		type FieldValidator,
		type FormFieldState
	} from '../internal/form-context.ts';

	interface Props {
		/** Name shared by the controls and their error and validation values. */
		name: string;
		/** ID of the focusable control. Generated automatically if omitted. */
		id?: string;
		/** A visible label. Omit when the nested control supplies its own. */
		label?: string;
		hint?: string;
		/** Render a fieldset and legend around multiple controls. */
		group?: boolean;
		class?: string;
		validate?: FieldValidator;
		validateAsync?: AsyncFieldValidator;
		children: Snippet<[FormFieldState]>;
	}

	const uid = $props.id();
	let {
		name,
		id: controlId,
		label,
		hint,
		group,
		class: klass,
		validate,
		validateAsync,
		children
	}: Props = $props();
	const id = $derived(controlId ?? uid);
	const form = getFormContext();
	const hintId = `${uid}-hint`;
	const errorId = `${uid}-error`;
	const error = $derived(form?.state.errors[name]);
	const invalid = $derived(error ? (true as const) : undefined);
	const describedBy = $derived(
		[hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined
	);
	const state: FormFieldState = {
		// Keep the spread object stable. Replacing it as errors change can
		// invalidate an uncontrolled component's local bindable value mid-edit.
		input: {
			get id() {
				return id;
			},
			get name() {
				return name;
			},
			get 'aria-describedby'() {
				return describedBy;
			},
			get 'aria-invalid'() {
				return invalid;
			}
		},
		get error() {
			return error;
		},
		get dirty() {
			return form?.state.dirtyFields.has(name) ?? false;
		},
		get touched() {
			return form?.state.touchedFields.has(name) ?? false;
		},
		get validating() {
			return form?.validating(name) ?? false;
		},
		update: () => form?.update(name)
	};

	function register(root: HTMLElement) {
		return {
			destroy: form?.register({
				root,
				get id() {
					return id;
				},
				get name() {
					return name;
				},
				get validate() {
					return validate;
				},
				get validateAsync() {
					return validateAsync;
				}
			})
		};
	}
</script>

{#snippet content()}
	{@render children(state)}
	{#if hint}<div id={hintId} class="sl-field-hint">{hint}</div>{/if}
	<FieldMessage id={errorId} message={error ?? ''} invalid />
{/snippet}

{#if group}
	<fieldset
		class="sl-form-field {klass}"
		data-invalid={invalid}
		aria-describedby={describedBy}
		use:register
	>
		{#if label}<legend class="sl-field-label">{label}</legend>{/if}
		{@render content()}
	</fieldset>
{:else}
	<div class="sl-form-field {klass}" data-invalid={invalid} use:register>
		{#if label}<label for={id} class="sl-field-label">{label}</label>{/if}
		{@render content()}
	</div>
{/if}

<style>
	.sl-form-field {
		min-inline-size: 0;
		text-align: start;
	}

	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		padding: 0;
	}
</style>
