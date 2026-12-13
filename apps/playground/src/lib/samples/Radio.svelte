<script>
	import '@alis-is/starlight/core.sass';
	import { Radio } from '@alis-is/starlight';

	const name = $props.id();
	let method = $state('pickup');
</script>

<fieldset>
	<legend>Receive your order</legend>
	<div class="methods">
		<Radio {name} label="Store pickup" value="pickup" bind:group={method} />
		<Radio {name} label="Home delivery" value="delivery" bind:group={method} />
	</div>
</fieldset>
<p aria-live="polite">{method === 'pickup' ? 'Ready for pickup today.' : 'Arrives in 2–3 days.'}</p>

<style>
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
		min-inline-size: 0;
	}

	legend {
		padding: 0;
		margin-block-end: 0.5rem;
		font-weight: 600;
	}

	.methods {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
	}

	p {
		margin: 0.5rem 0 0;
		color: var(--hint-color);
	}
</style>
