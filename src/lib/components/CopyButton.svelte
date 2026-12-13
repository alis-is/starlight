<script lang="ts" module>
	import type { ButtonProps } from './Button.svelte';

	export interface CopyButtonProps extends Omit<
		ButtonProps,
		'children' | 'text' | 'loading' | 'success' | 'failure' | 'type'
	> {
		/** Text written to the system clipboard. */
		value: string;
		/** Screen-reader announcement after copying succeeds. */
		copiedLabel?: string;
		/** Screen-reader announcement when the clipboard is unavailable or rejects the write. */
		errorLabel?: string;
		/** Milliseconds to display the result. */
		resetDelay?: number;
		oncopied?: (value: string) => void;
		oncopyerror?: (error: unknown) => void;
	}
</script>

<script lang="ts">
	import { onDestroy } from 'svelte';
	import { getLocale } from '../internal/locale.ts';
	import Button from './Button.svelte';

	let {
		value,
		label,
		copiedLabel,
		errorLabel,
		resetDelay = 1800,
		variant = 'secondary',
		iconOnly = false,
		onclick,
		oncopied,
		oncopyerror,
		...rest
	}: CopyButtonProps = $props();

	const i18n = getLocale();
	const copyLabel = $derived(label ?? i18n.text('Copy'));
	let pending = $state(false);
	let outcome = $state<'success' | 'failure'>();
	let timer: ReturnType<typeof setTimeout>;
	let destroyed = false;

	function clearFeedback() {
		clearTimeout(timer);
		outcome = undefined;
	}

	$effect(() => {
		// Invalidate feedback when the value represented by this button changes.
		void value;
		clearFeedback();
	});

	onDestroy(() => {
		destroyed = true;
		clearTimeout(timer);
	});

	async function write(text: string) {
		try {
			await navigator.clipboard.writeText(text);
			return { success: true } as const;
		} catch (error) {
			return { success: false, error } as const;
		}
	}

	const copy: NonNullable<ButtonProps['onclick']> = async (event) => {
		onclick?.(event);
		if (event.defaultPrevented || pending) return;

		const text = value;
		clearFeedback();
		pending = true;
		const result = await write(text);
		if (destroyed) return;
		pending = false;

		if (value === text) {
			outcome = result.success ? 'success' : 'failure';
			timer = setTimeout(
				clearFeedback,
				Number.isFinite(resetDelay) ? Math.max(0, resetDelay) : 1800
			);
		}
		if (result.success) oncopied?.(text);
		else oncopyerror?.(result.error);
	};
</script>

<Button
	{...rest}
	type="button"
	label={copyLabel}
	{variant}
	{iconOnly}
	aria-busy={pending || rest['aria-busy']}
	success={outcome === 'success'}
	failure={outcome === 'failure'}
	onclick={copy}
>
	<span class="content">
		<svg
			viewBox="0 0 20 20"
			fill="none"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<rect x="7" y="7" width="10" height="10" rx="2" />
			<path d="M13 4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2" />
		</svg>
		{#if !iconOnly}<span>{copyLabel}</span>{/if}
	</span>
</Button>

<span class="announcement" role="status" aria-atomic="true">
	{#if outcome === 'success'}
		{copiedLabel ?? i18n.text('Copied to clipboard')}
	{:else if outcome === 'failure'}
		{errorLabel ?? i18n.text('Could not copy to clipboard')}
	{/if}
</span>

<style lang="sass">
.content
	display: inline-flex
	align-items: center
	justify-content: center
	gap: .5em
	vertical-align: middle

	svg
		flex: none
		inline-size: 1.2em
		block-size: 1.2em

.announcement
	position: absolute
	inline-size: 1px
	block-size: 1px
	overflow: hidden
	clip-path: inset(50%)
	white-space: nowrap
</style>
