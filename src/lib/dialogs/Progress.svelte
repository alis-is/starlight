<script lang="ts">
	import { getLocale } from '../internal/locale.ts';
	import OverlayDialog from './Overlay.svelte';
	import ProgressBar from '../components/ProgressBar.svelte';
	import type { ProgressValue } from '../types.ts';
	import type { Snippet } from 'svelte';

	const titleId = $props.id();

	interface ProgressDialogState {
		title: string;
		progress: ProgressValue;
		message: string;
		hint: string;
		total: number;
	}

	let isOpen = $state(false);
	const i18n = getLocale();
	function defaults(): ProgressDialogState {
		return {
			title: i18n.text('Progress'),
			progress: 0,
			message: '',
			hint: '',
			total: 100
		};
	}
	let progress_state = $state(defaults());

	interface Props {
		progressBar?: Snippet<[ProgressDialogState]>;
		/** @deprecated Use progressBar. */
		progress_bar?: Snippet<[ProgressDialogState]>;
	}

	let { progressBar, progress_bar }: Props = $props();
	const bar = $derived(progressBar ?? progress_bar);

	export function show(options: Partial<ProgressDialogState>) {
		isOpen = true;
		progress_state = { ...defaults(), ...options };
	}

	export function updateProgress(options: Partial<ProgressDialogState>) {
		progress_state = { ...progress_state, ...options };
	}

	/** @deprecated Use updateProgress. */
	export const update_progress = updateProgress;

	export function hide() {
		isOpen = false;
	}
</script>

<OverlayDialog bind:open={isOpen} persistent aria-labelledby={titleId}>
	<div class="progress-wrap sl-card sl-dialog-panel">
		<h3 class="sl-dialog-title" id={titleId}>{progress_state.title}</h3>
		<div class="sl-dialog-body">
			{#if bar}{@render bar(progress_state)}{:else}
				<ProgressBar {...progress_state} />
			{/if}
		</div>
	</div>
</OverlayDialog>

<style lang="sass">
.progress-wrap
	width: var(--progress-dialog-width, var(--dialog-width, 30rem))
	min-width: min(100%, var(--progress-dialog-min-width, 280px))
	max-width: min(100%, var(--progress-dialog-max-width, 500px))
</style>
