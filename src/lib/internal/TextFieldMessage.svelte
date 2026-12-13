<script lang="ts">
	import { getLocale } from './locale.ts';
	import FieldMessage from './FieldMessage.svelte';

	interface Props {
		id: string;
		message: string;
		invalid: boolean;
		countId: string;
		count?: number;
		maxlength?: number | string | null;
	}

	const i18n = getLocale();
	let { id, message, invalid, countId, count, maxlength }: Props = $props();

	function formatCount(count: number) {
		const limit = typeof maxlength === 'string' ? parseInt(maxlength, 10) : maxlength;
		const hasLimit = limit != null && Number.isInteger(limit) && limit >= 0;
		return i18n.text(
			hasLimit
				? limit === 1
					? '{count} of {limit} character'
					: '{count} of {limit} characters'
				: count === 1
					? '{count} character'
					: '{count} characters',
			{ count, limit: limit ?? 0 }
		);
	}
</script>

<div class:with-count={count !== undefined}>
	<FieldMessage {id} {message} {invalid} />
	{#if count !== undefined}
		<span id={countId} class="sl-field-hint count">
			{formatCount(count)}
		</span>
	{/if}
</div>

<style lang="sass">
.with-count
	display: flex
	flex-wrap: wrap
	align-items: start

	> :global(div)
		flex: 1 1 7rem
		min-width: 0

.count
	margin-inline-start: auto
	font-variant-numeric: tabular-nums
</style>
