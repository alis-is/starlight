<script lang="ts">
	import { getLocale } from '../internal/locale.ts';
	import SubmissionPanel from '../internal/SubmissionPanel.svelte';
	import type { ValidationRules } from '../types.ts';
	import Input from '../components/Input.svelte';
	import { DialogRequest } from '../internal/dialog-request.svelte.ts';
	import { validate } from '../internal/util.ts';
	import { onDestroy, type Snippet } from 'svelte';

	interface PromptDialogState<TValue> {
		onsubmit?: (value: TValue, signal: AbortSignal) => Promise<void>;
		title: string;
		message: string;
		hint: string;
		placeholder?: string;
		value: TValue;
		rules: ValidationRules;
		confirmText: string;
		cancelText: string;
	}

	const i18n = getLocale();
	function defaults(): PromptDialogState<any> {
		return {
			title: i18n.text('Prompt'),
			message: '',
			hint: '',
			value: '',
			rules: [],
			confirmText: i18n.text('Confirm'),
			cancelText: i18n.text('Cancel')
		};
	}
	let active_state = $state(defaults());
	const request = new DialogRequest();
	onDestroy(request.cancel);

	const titleId = $props.id();

	interface Props {
		title?: Snippet<[PromptDialogState<unknown>]>;
		message?: Snippet<[PromptDialogState<unknown>]>;
	}

	let { title, message }: Props = $props();
	export function prompt<TValue>(options: Partial<PromptDialogState<TValue>>): Promise<TValue> {
		return request.show<TValue>(() => {
			active_state = { ...defaults(), ...options };
		});
	}

	const isInvalid = $derived(validate(active_state.value, active_state.rules) !== true);
</script>

<SubmissionPanel
	bind:open={request.open}
	kind="prompt"
	state={active_state}
	{titleId}
	{title}
	{message}
	ondismiss={request.cancel}
	confirmText={active_state.confirmText}
	cancelText={active_state.cancelText}
	invalid={isInvalid}
	submit={active_state.onsubmit
		? async (signal) => active_state.onsubmit?.(active_state.value, signal)
		: undefined}
	onaccept={() => request.accept(active_state.value)}
>
	<Input
		placeholder={active_state.placeholder}
		hint={active_state.hint}
		rules={active_state.rules}
		bind:value={active_state.value}
		aria-labelledby={titleId}
		no_label
	/>
</SubmissionPanel>
