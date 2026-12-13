<script lang="ts">
	import { getLocale } from '../internal/locale.ts';
	import SubmissionPanel from '../internal/SubmissionPanel.svelte';
	import type { ValidationRules } from '../types.ts';
	import { DialogRequest } from '../internal/dialog-request.svelte.ts';
	import { validate } from '../internal/util.ts';
	import FileInput from '../components/FileInput.svelte';
	import { onDestroy, type Snippet } from 'svelte';

	interface FileDialogState {
		onsubmit?: (value: FileList, signal: AbortSignal) => Promise<void>;
		title: string;
		message: string;
		label: string;
		noLabel: boolean;
		hint: string;
		value: FileList | undefined;
		rules: ValidationRules;
		multiple: boolean;
		confirmText: string;
		cancelText: string;
		/** @deprecated Use noLabel. */
		no_label: boolean;
		/** @deprecated Use confirmText. */
		confirm_text: string;
		/** @deprecated Use cancelText. */
		cancel_text: string;
	}

	const i18n = getLocale();
	function initialState(options: Partial<FileDialogState> = {}): FileDialogState {
		const noLabel = options.noLabel ?? options.no_label ?? false;
		const confirmText = options.confirmText ?? options.confirm_text ?? i18n.text('Confirm');
		const cancelText = options.cancelText ?? options.cancel_text ?? i18n.text('Cancel');
		return {
			title: i18n.text('Choose a file'),
			message: '',
			label: '',
			hint: i18n.text('Click or drag files here to upload.'),
			value: undefined,
			rules: [],
			multiple: false,
			...options,
			noLabel,
			confirmText,
			cancelText,
			no_label: noLabel,
			confirm_text: confirmText,
			cancel_text: cancelText
		};
	}

	let active_state = $state(initialState());

	const titleId = $props.id();

	interface Props {
		title?: Snippet<[FileDialogState]>;
		message?: Snippet<[FileDialogState]>;
	}

	let { title, message }: Props = $props();

	const request = new DialogRequest();
	onDestroy(request.cancel);
	export function prompt(options: Partial<FileDialogState>): Promise<FileList> {
		return request.show<FileList>(() => {
			active_state = initialState(options);
		});
	}

	const isInvalid = $derived(
		!active_state.value?.length || validate(active_state.value, active_state.rules ?? []) !== true
	);
</script>

<SubmissionPanel
	bind:open={request.open}
	kind="file"
	state={active_state}
	{titleId}
	{title}
	{message}
	ondismiss={request.cancel}
	confirmText={active_state.confirmText}
	cancelText={active_state.cancelText}
	invalid={isInvalid}
	submit={active_state.onsubmit
		? async (signal) => active_state.onsubmit?.(active_state.value!, signal)
		: undefined}
	onaccept={() => request.accept(active_state.value)}
>
	<FileInput
		label={active_state.noLabel ? '' : active_state.label}
		hint={active_state.hint}
		rules={active_state.rules}
		multiple={active_state.multiple}
		bind:value={active_state.value}
	/>
</SubmissionPanel>
