<script lang="ts" generics="T extends { title: string; message: string }">
	import { tick, type Snippet } from 'svelte';
	import Button from '../components/Button.svelte';
	import { scrollable } from './scrollable.ts';
	import { getLocale } from './locale.ts';
	import DialogPanel from './DialogPanel.svelte';

	interface Props {
		open: boolean;
		kind: 'confirm' | 'prompt' | 'select' | 'file' | 'custom';
		titleId: string;
		state: T;
		title?: Snippet<[T]>;
		message?: Snippet<[T]>;
		destructive?: boolean;
		persistent?: boolean;
		dirty?: boolean;
		invalid?: boolean;
		confirmText: string;
		cancelText: string;
		ondismiss: () => void;
		onaccept: () => void;
		submit?: (signal: AbortSignal, form?: HTMLFormElement) => Promise<void>;
		children?: Snippet;
	}

	let {
		open = $bindable(),
		kind,
		titleId,
		state: context,
		title,
		message,
		destructive,
		persistent,
		dirty,
		invalid,
		confirmText,
		cancelText,
		ondismiss,
		onaccept,
		submit,
		children
	}: Props = $props();

	const formId = $props.id();
	const i18n = getLocale();
	let phase = $state<'idle' | 'pending' | 'success' | 'error'>('idle');
	let error = $state('');
	let failed = $state(false);
	let request: AbortController | undefined;
	let timer: ReturnType<typeof setTimeout>;
	const busy = $derived(phase === 'pending' || phase === 'success');

	function reset() {
		clearTimeout(timer);
		request?.abort();
		request = undefined;
		failed = false;
		phase = 'idle';
	}

	// Also invalidate late results on programmatic close or unmount.
	$effect(() => {
		if (open) return reset;
	});

	function dismiss() {
		reset();
		ondismiss();
	}

	async function accept(event: Event) {
		event.preventDefault();
		if (!open || invalid || busy) return;
		if (!submit) return onaccept();

		const controller = new AbortController();
		clearTimeout(timer);
		failed = false;
		request = controller;
		phase = 'pending';
		try {
			await submit(
				controller.signal,
				event.currentTarget instanceof HTMLFormElement ? event.currentTarget : undefined
			);
		} catch (reason) {
			if (controller.signal.aborted) return;
			request = undefined;
			error =
				reason instanceof Error && reason.message
					? reason.message
					: i18n.text('Unable to submit. Try again.');
			phase = 'error';
			failed = true;
			timer = setTimeout(() => (failed = false), 650);
			await tick();
			// A disabled submit button loses keyboard focus in some engines.
			if (open && phase === 'error' && document.activeElement === document.body) {
				document.getElementById(formId + '-submit')?.focus();
			}
			return;
		}
		if (controller.signal.aborted) return;
		request = undefined;
		phase = 'success';
		timer = setTimeout(onaccept, 650);
	}
</script>

<DialogPanel
	bind:open
	{kind}
	state={context}
	{titleId}
	{title}
	{message}
	{destructive}
	{persistent}
	{dirty}
	disabled={phase === 'success'}
	ondismiss={dismiss}
>
	{#if children}
		{#if kind === 'confirm'}
			{@render children()}
		{:else}
			<form id={formId} onsubmit={accept} inert={busy}>
				{@render children()}
			</form>
		{/if}
	{/if}
	{#snippet status()}
		{#if submit}
			<span role="status">
				{phase === 'pending'
					? i18n.text('Submitting…')
					: phase === 'success'
						? i18n.text('Done')
						: ''}
			</span>
		{/if}
		{#if phase === 'error'}
			<p role="alert" use:scrollable={open}>{error}</p>
		{/if}
	{/snippet}
	{#snippet actions(close)}
		<Button
			type="button"
			autofocus={kind === 'confirm'}
			variant="secondary"
			label={cancelText}
			disabled={phase === 'success'}
			onclick={close}
		/>
		<Button
			id={formId + '-submit'}
			type={kind === 'confirm' ? 'button' : 'submit'}
			aria-disabled={phase === 'success' || undefined}
			form={kind === 'confirm' ? undefined : formId}
			variant={destructive ? 'destructive' : 'primary'}
			label={confirmText}
			disabled={invalid}
			loading={phase === 'pending'}
			success={phase === 'success'}
			failure={failed}
			onclick={kind === 'confirm' ? accept : undefined}
		/>
	{/snippet}
</DialogPanel>

<style lang="sass">
form
	display: grid
	grid-template-columns: minmax(0, 1fr)
	gap: 1rem

p
	margin: 0
	max-height: max(1.5rem, calc(var(--_viewport-height, 100dvh) * .2))
	overflow: auto
	font-size: .9rem
	line-height: 1.5
	color: color-mix(in srgb, var(--error-color) 75%, var(--text-color))

// The button already shows progress. Announce it without moving the actions.
[role="status"]
	position: absolute
	clip-path: inset(50%)
	white-space: nowrap
</style>
