<script lang="ts">
	import { getLocale } from '../internal/locale.ts';
	import OverlayDialog from './Overlay.svelte';
	import Button from '../components/Button.svelte';
	import TerminalView from '../components/Terminal.svelte';
	import { onDestroy } from 'svelte';

	const titleId = $props.id();

	interface Props {
		title?: import('svelte').Snippet<[TerminalDialogState]>;
	}

	let { title }: Props = $props();

	interface TerminalDialogState {
		title: string;
		allowClose: boolean;
		closeText: string;
		/** @deprecated Use allowClose. */
		allow_close: boolean;
		/** @deprecated Use closeText. */
		close_text: string;
	}

	const i18n = getLocale();
	function defaults(): TerminalDialogState {
		const closeText = i18n.text('Cancel');
		return {
			title: i18n.text('Terminal'),
			allowClose: true,
			closeText,
			allow_close: true,
			close_text: closeText
		};
	}

	function mergeOptions(state: TerminalDialogState, options: Partial<TerminalDialogState>) {
		const allowClose = options.allowClose ?? options.allow_close ?? state.allowClose;
		const closeText = options.closeText ?? options.close_text ?? state.closeText;
		return {
			...state,
			...options,
			allowClose,
			closeText,
			allow_close: allowClose,
			close_text: closeText
		};
	}

	let terminal: ReturnType<typeof TerminalView> | undefined = $state(undefined);
	let active_state = $state(defaults());
	let is_open = $state(false);

	let pending: Promise<void> | undefined;
	let settle: (() => void) | undefined;

	function close() {
		is_open = false;
		settle?.();
		settle = undefined;
		pending = undefined;
	}
	onDestroy(close);

	export async function hide() {
		close();
	}

	export async function write(data: string) {
		terminal!.write(data);
	}

	export async function clear() {
		terminal!.clear();
	}

	export async function updateContext(options: Partial<TerminalDialogState>) {
		active_state = mergeOptions(active_state, options);
	}

	/** @deprecated Use updateContext. */
	export const update_context = updateContext;

	export async function show(dialogOptions: Partial<TerminalDialogState>): Promise<void> {
		is_open = true;
		active_state = mergeOptions(defaults(), dialogOptions);
		pending ??= new Promise((resolve) => (settle = resolve));
		return pending;
	}
</script>

<OverlayDialog
	bind:open={is_open}
	persistent
	dismissible={active_state.allowClose}
	aria-labelledby={titleId}
	ondismiss={close}
>
	<div class="terminal-wrap sl-card sl-dialog-panel">
		{#if title}
			<div id={titleId}>{@render title(active_state)}</div>
		{:else}
			<h3 class="sl-dialog-title" id={titleId}>{active_state.title}</h3>
		{/if}
		<div class="terminal sl-dialog-body">
			<TerminalView bind:this={terminal} />
		</div>
		<footer class="sl-dialog-footer">
			<div class="sl-dialog-actions">
				<Button
					type="button"
					label={active_state.closeText}
					disabled={!active_state.allowClose}
					onclick={close}
				/>
			</div>
		</footer>
	</div>
</OverlayDialog>

<style lang="sass">
.terminal-wrap
	width: var(--terminal-dialog-width, 80vw)
	min-width: min(100%, var(--terminal-dialog-min-width, 280px))
	max-width: min(100%, var(--terminal-dialog-max-width, 100%))

	height: var(--terminal-dialog-height, 80vh)
	min-height: min(100%, var(--terminal-dialog-min-height, 280px))
	--_panel-max-height: var(--terminal-dialog-max-height, 100%)

	.terminal
		grid-template-rows: minmax(0, 1fr)

		> :global(.terminal-wrap)
			max-height: 100%
</style>
