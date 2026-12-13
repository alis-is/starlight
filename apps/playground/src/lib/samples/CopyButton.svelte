<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { CopyButton } from '@alis-is/starlight';

	const observation = 'OBS-2026-0318';
</script>

<div class="copy-field">
	<div>
		<p>Observation ID</p>
		<code dir="ltr">{observation}</code>
	</div>
	<CopyButton value={observation} label="Copy ID" copiedLabel="Observation ID copied" />
</div>

<style>
	.copy-field {
		--button-width: auto;
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1.5rem;
		inline-size: min(100%, 24rem);
		padding: max(0.75rem, var(--spacing));
		border: 1px solid var(--sl-border);
		border-radius: var(--border-radius);
		background: var(--sl-surface);
	}

	p {
		margin: 0 0 0.25rem;
		color: var(--sl-muted);
		font-size: 0.8125rem;
	}

	code {
		white-space: nowrap;
	}
</style>
