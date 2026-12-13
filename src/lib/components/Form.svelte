<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLFormAttributes } from 'svelte/elements';
	import {
		setFormContext,
		type AsyncFormValidator,
		type FormErrors,
		type FormState,
		type FormSubmit,
		type FormValidator
	} from '../internal/form-context.ts';
	import { createForm } from '../internal/form-state.svelte.ts';
	import { getLocale } from '../internal/locale.ts';

	interface Props extends Omit<HTMLFormAttributes, 'children' | 'onsubmit' | 'novalidate'> {
		/** Synchronous validation across fields. Keys match the controls' names. */
		validate?: FormValidator;
		/** Asynchronous validation across fields. A new validation aborts the previous signal. */
		validateAsync?: AsyncFormValidator;
		/** Validate on blur and subsequent edits by default, on every edit, or only on submit. */
		validateOn?: 'blur' | 'input' | 'submit';
		/** Delay in milliseconds before starting interactive asynchronous validation. */
		debounce?: number;
		/** External server errors keyed by field name. Editing a field dismisses its current error. */
		serverErrors?: FormErrors;
		/** Receives validated FormData. Returning field errors displays them and focuses the first. */
		onsubmit?: FormSubmit;
		children: Snippet<[FormState]>;
	}

	const i18n = getLocale();
	let {
		validate,
		validateAsync,
		validateOn = 'blur',
		debounce = 250,
		serverErrors,
		onsubmit,
		onreset,
		children,
		...rest
	}: Props = $props();

	const form = createForm(() => ({
		validate,
		validateAsync,
		validateOn,
		debounce,
		serverErrors,
		onsubmit,
		text: i18n.text
	}));
	setFormContext(form.context);
	$effect(() => form.updateServerErrors(serverErrors));
	let summary: HTMLDivElement;
	let ready = $state(false);

	function connect(node: HTMLFormElement) {
		ready = true;
		return form.connect(node);
	}
</script>

<form
	{...rest}
	novalidate={ready}
	use:connect
	onsubmit={(event) => form.submit(event, summary)}
	onreset={(event) => {
		onreset?.(event);
		form.reset(event);
	}}
>
	<div class="form-summary" aria-live="polite" tabindex="-1" bind:this={summary}>
		{#if form.state.message}<p class="sl-field-hint invalid">{form.state.message}</p>{/if}
		{#if form.summary.length}
			<ul>
				{#each form.summary as [name, error] (name)}
					<li class="sl-field-hint invalid">{error}</li>
				{/each}
			</ul>
		{/if}
	</div>
	{@render children(form.state)}
</form>

<style>
	.form-summary:empty {
		display: none;
	}

	.form-summary p,
	.form-summary ul {
		margin-block: 0 0.5rem;
	}

	.form-summary ul {
		padding-inline-start: 1.25rem;
	}

	.form-summary li {
		display: list-item;
	}
</style>
