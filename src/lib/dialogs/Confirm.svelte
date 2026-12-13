<script lang="ts">
	import { getLocale } from '../internal/locale.ts';
	import SubmissionPanel from '../internal/SubmissionPanel.svelte';
	import { DialogRequest } from '../internal/dialog-request.svelte.ts';
	import { onDestroy, type Snippet } from 'svelte';

	interface ConfirmDialogState {
		onsubmit?: (signal: AbortSignal) => Promise<void>;
		title: string;
		message: string;
		note?: string;
		/** Use the destructive button and warning icon for irreversible actions. */
		destructive?: boolean;
		confirmText: string;
		cancelText: string;
	}

	const i18n = getLocale();
	function defaults(): ConfirmDialogState {
		return {
			title: i18n.text('Confirm'),
			message: '',
			note: '',
			confirmText: i18n.text('Confirm'),
			cancelText: i18n.text('Cancel')
		};
	}
	let active_state = $state(defaults());
	const request = new DialogRequest();
	onDestroy(request.cancel);

	const titleId = $props.id();

	interface Props {
		title?: Snippet<[ConfirmDialogState]>;
		message?: Snippet<[ConfirmDialogState]>;
		note?: Snippet<[ConfirmDialogState]>;
	}
	let { title, message, note }: Props = $props();

	export function requestConfirmation<TValue>(
		options: Partial<ConfirmDialogState>
	): Promise<TValue> {
		return request.show<TValue>(() => {
			active_state = { ...defaults(), ...options };
		});
	}

	/** @deprecated Use requestConfirmation. */
	export const request_confirmation = requestConfirmation;
</script>

<SubmissionPanel
	bind:open={request.open}
	kind="confirm"
	state={active_state}
	{titleId}
	{title}
	{message}
	ondismiss={request.cancel}
	confirmText={active_state.confirmText}
	cancelText={active_state.cancelText}
	submit={active_state.onsubmit}
	onaccept={() => request.accept()}
	destructive={active_state.destructive}
>
	{#if note}
		{@render note(active_state)}
	{:else if active_state.note}
		<p class="sl-dialog-message note">{active_state.note}</p>
	{/if}
</SubmissionPanel>

<style lang="sass">
p.sl-dialog-message.note
	text-align: var(--confirm-dialog-note-align, start)
	font-weight: var(--confirm-dialog-font-weight-note)
	color: var(--confirm-dialog-note-color, var(--hint-color))
</style>
