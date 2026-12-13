<script lang="ts">
	import { getLocale } from '../internal/locale.ts';
	import SubmissionPanel from '../internal/SubmissionPanel.svelte';
	import type { SelectItem } from '../types.ts';
	import { DialogRequest } from '../internal/dialog-request.svelte.ts';
	import SelectInput from '../components/Select.svelte';
	import { onDestroy, type Snippet } from 'svelte';

	interface SelectDialogState<TValue> {
		onsubmit?: (value: TValue, signal: AbortSignal) => Promise<void>;
		title: string;
		message: string;
		hint: string;
		value: TValue;
		options: Array<SelectItem<TValue> | TValue>;
		confirmText: string;
		cancelText: string;
	}

	const i18n = getLocale();
	function defaults(): SelectDialogState<any> {
		return {
			title: i18n.text('Select'),
			message: '',
			hint: '',
			value: '',
			options: [],
			confirmText: i18n.text('Confirm'),
			cancelText: i18n.text('Cancel')
		};
	}

	let active_state = $state(defaults());
	const request = new DialogRequest();
	onDestroy(request.cancel);

	const titleId = $props.id();

	interface Props {
		title?: Snippet<[SelectDialogState<unknown>]>;
		message?: Snippet<[SelectDialogState<unknown>]>;
	}
	let { title, message }: Props = $props();

	let value: SelectItem<any> | undefined = $state(undefined);
	let options: Array<SelectItem<any>> = $state([]);

	export function prompt<TValue>(
		promptOptions: Partial<SelectDialogState<TValue>>
	): Promise<TValue> {
		return request.show<TValue>(() => {
			options = (promptOptions.options ?? []).map((v) => {
				if (v && typeof v === 'object' && 'label' in v && 'value' in v) {
					return v as SelectItem<TValue>;
				}
				return { label: String(v), value: v };
			});

			active_state = { ...defaults(), ...promptOptions };
			value = options.find((item) => item.value === active_state.value);
		});
	}
</script>

<SubmissionPanel
	bind:open={request.open}
	kind="select"
	state={active_state}
	{titleId}
	{title}
	{message}
	ondismiss={request.cancel}
	confirmText={active_state.confirmText}
	cancelText={active_state.cancelText}
	invalid={!value}
	submit={active_state.onsubmit
		? async (signal) => active_state.onsubmit?.(value!.value, signal)
		: undefined}
	onaccept={() => request.accept(value?.value)}
>
	<SelectInput bind:value {options} />
</SubmissionPanel>
