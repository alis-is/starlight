<script lang="ts">
	import type { Snippet } from 'svelte';
	import SubmissionPanel from '../internal/SubmissionPanel.svelte';
	import DialogPanel from '../internal/DialogPanel.svelte';
	import { getLocale } from '../internal/locale.ts';

	interface Props {
		open?: boolean;
		title: string;
		message?: string;
		/** Keep the dialog open on backdrop clicks. */
		persistent?: boolean;
		/** Show a confirmation before closing an edited form. */
		dirty?: boolean;
		ondismiss?: () => void;
		children: Snippet;
		/** Provide fields directly when using the built-in submit and cancel actions. */
		onsubmit?: (data: FormData, signal: AbortSignal) => Promise<void>;
		confirmText?: string;
		cancelText?: string;
		actions?: Snippet<[{ close: () => void }]>;
	}

	const titleId = $props.id();
	const i18n = getLocale();
	let {
		open = $bindable(false),
		title,
		message = '',
		persistent = true,
		dirty = false,
		ondismiss,
		children,
		onsubmit,
		confirmText,
		cancelText,
		actions
	}: Props = $props();

	function close() {
		open = false;
		ondismiss?.();
	}
</script>

{#if onsubmit}
	<SubmissionPanel
		bind:open
		kind="custom"
		{titleId}
		{persistent}
		{dirty}
		state={{ title, message }}
		confirmText={confirmText ?? i18n.text('Save')}
		cancelText={cancelText ?? i18n.text('Cancel')}
		ondismiss={close}
		onaccept={() => (open = false)}
		submit={async (signal, form) => onsubmit?.(new FormData(form), signal)}
	>
		{@render children()}
	</SubmissionPanel>
{:else}
	{#snippet footer(close: () => void)}
		{@render actions?.({ close })}
	{/snippet}
	<DialogPanel
		bind:open
		kind="custom"
		{titleId}
		{persistent}
		{dirty}
		state={{ title, message }}
		ondismiss={close}
		actions={actions ? footer : undefined}
	>
		{@render children()}
	</DialogPanel>
{/if}
