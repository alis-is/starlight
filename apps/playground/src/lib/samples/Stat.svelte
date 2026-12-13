<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { LocaleProvider, Stat } from '@alis-is/starlight';
</script>

<LocaleProvider locale="de-DE">
	<div class="metrics">
		<Stat
			label="Exposures archived"
			value={8426}
			trend={{ direction: 'up', label: '12% this week', tone: 'positive' }}
		/>
		<Stat
			label="Successful captures"
			value={0.986}
			format={{ style: 'percent', maximumFractionDigits: 1 }}
			trend={{ direction: 'flat', label: 'Since last week' }}
		/>
		<Stat
			label="Median frame time"
			value="19 ms"
			trend={{ direction: 'down', label: '4 ms this week', tone: 'positive' }}
		/>
	</div>
</LocaleProvider>

<style>
	.metrics {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
		gap: max(0.75rem, var(--spacing));
		inline-size: min(100%, 32rem);
	}

	.metrics :global(.sl-stat) {
		padding: max(0.75rem, var(--spacing));
		border: 1px solid var(--sl-border);
		border-radius: var(--border-radius);
		background: var(--sl-surface);
	}
</style>
