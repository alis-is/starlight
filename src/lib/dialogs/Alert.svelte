<script lang="ts">
	import { getLocale } from '../internal/locale.ts';
	import DialogPanel from '../internal/DialogPanel.svelte';
	import Button from '../components/Button.svelte';
	import { onDestroy, type Snippet } from 'svelte';

	interface AlertDialogState {
		title: string;
		message: string;
		hint: string;
	}

	const i18n = getLocale();
	function defaults(): AlertDialogState {
		return {
			title: i18n.text('Alert'),
			message: '',
			hint: ''
		};
	}
	let active_state = $state(defaults());
	let is_open = $state(false);

	const titleId = $props.id();

	interface Props {
		title?: Snippet<[AlertDialogState]>;
		message?: Snippet<[AlertDialogState]>;
	}
	let { title, message }: Props = $props();

	let pending: Promise<void> | undefined;
	let settle: (() => void) | undefined;

	function close() {
		is_open = false;
		settle?.();
		settle = undefined;
		pending = undefined;
	}
	onDestroy(close);

	export async function alert(options: Partial<AlertDialogState>): Promise<void> {
		if (pending) return pending;
		is_open = true;
		active_state = { ...defaults(), ...options };
		pending = new Promise((resolve) => {
			settle = resolve;
		});
		return pending;
	}
</script>

<DialogPanel
	bind:open={is_open}
	kind="alert"
	state={active_state}
	{titleId}
	{title}
	{message}
	ondismiss={close}
>
	{#snippet actions()}
		<Button type="button" label={i18n.text('Close')} autofocus onclick={close} />
	{/snippet}
</DialogPanel>
