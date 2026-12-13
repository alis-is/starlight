<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, Combobox } from '@alis-is/starlight';

	const cities = [
		{ label: 'Bratislava', value: 'sk', country: 'Slovakia' },
		{ label: 'Brno', value: 'brq', country: 'Czechia' },
		{ label: 'Lisbon', value: 'lis', country: 'Portugal' },
		{ label: 'Oslo', value: 'osl', country: 'Norway' },
		{ label: 'Porto', value: 'opo', country: 'Portugal' },
		{ label: 'Prague', value: 'prg', country: 'Czechia' },
		{ label: 'Vienna', value: 'vie', country: 'Austria' }
	];
	const countries = new Map(cities.map(({ value, country }) => [value, country]));
	let interrupted = false;
	let destination = $state('Bratislava');
	let savedDestination = $state('');

	async function loadOptions(query: string, signal: AbortSignal) {
		await new Promise<void>((resolve, reject) => {
			const timer = setTimeout(() => {
				signal.removeEventListener('abort', cancel);
				resolve();
			}, 250);
			function cancel() {
				clearTimeout(timer);
				reject(signal.reason);
			}
			signal.addEventListener('abort', cancel, { once: true });
		});
		if (!interrupted && query.toLowerCase() === 'os') {
			interrupted = true;
			throw new Error('Temporary service interruption');
		}
		return cities.filter((city) => city.label.toLowerCase().startsWith(query.toLowerCase()));
	}

	function save(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		savedDestination = String(new FormData(event.currentTarget).get('destination') ?? '');
	}
</script>

<form class="destination-picker" onsubmit={save}>
	<Combobox
		label="Destination"
		placeholder="Enter a city"
		name="destination"
		bind:value={destination}
		{loadOptions}
		debounce={100}
		cacheSize={3}
		cacheTTL={30_000}
		recentLimit={3}
		aria-describedby="destination-help"
		required
	>
		{#snippet suggestion({ label, value })}
			<span class="suggestion">
				<strong>{label}</strong>
				<span>{countries.get(value)}</span>
			</span>
		{/snippet}
	</Combobox>
	<p id="destination-help">Choose a suggested city or enter your own.</p>
	<div class="actions">
		<Button type="submit" label="Save destination" />
		<Button
			type="reset"
			label="Reset destination"
			variant="secondary"
			onclick={() => (savedDestination = '')}
		/>
	</div>
	<p role="status">{savedDestination ? `Saved destination: ${savedDestination}` : ''}</p>
</form>

<style>
	.destination-picker {
		display: grid;
		gap: 0.75rem;
		width: 100%;
		min-width: 0;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	p {
		margin: 0;
		color: var(--hint-color);
	}

	p:empty {
		display: none;
	}

	.suggestion {
		display: grid;
		min-inline-size: 0;
	}

	.suggestion span {
		color: var(--hint-color);
		font-size: 0.875em;
	}
</style>
