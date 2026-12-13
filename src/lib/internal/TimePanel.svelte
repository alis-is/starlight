<script lang="ts">
	import './picker-actions.css';
	import type { Snippet } from 'svelte';
	import { getLocale } from './locale.ts';

	interface Props {
		close: () => void;
		clear: () => void;
		now: () => void;
		nowDisabled?: boolean;
		apply?: () => void;
		applyDisabled?: boolean;
		message?: string;
		children: Snippet;
	}

	const i18n = getLocale();
	let {
		close,
		clear,
		now,
		nowDisabled = false,
		apply,
		applyDisabled = false,
		message,
		children
	}: Props = $props();
</script>

<div class="time-panel">
	{@render children()}
	<footer class="sl-picker-actions">
		{#if message}<p class="sl-field-hint invalid" role="status">{message}</p>{/if}
		<div>
			<button type="button" onclick={now} disabled={nowDisabled}>{i18n.text('Now')}</button>
			<button type="button" onclick={clear}>{i18n.text('Clear')}</button>
		</div>
		<div>
			{#if apply}
				<button type="button" onclick={close}>{i18n.text('Cancel')}</button>
				<button class="primary" type="button" onclick={apply} disabled={applyDisabled}>
					{i18n.text('Apply')}
				</button>
			{:else}
				<button class="primary" type="button" onclick={close}>{i18n.text('Done')}</button>
			{/if}
		</div>
	</footer>
</div>

<style lang="sass">
.time-panel
	box-sizing: border-box
	min-inline-size: min(14rem, 100%)
	max-inline-size: 100%
	padding: .625rem
	color: var(--text-color)

	footer
		div
			display: flex
			flex-wrap: wrap
			min-inline-size: 0
			gap: .25rem

			&:last-child
				margin-inline-start: auto

		p
			flex-basis: 100%
			margin: 0 0 .25rem
			padding: 0
</style>
