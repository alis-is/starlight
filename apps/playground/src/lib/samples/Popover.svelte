<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, Popover, Toggle } from '@alis-is/starlight';

	let boundaries = $state(true);
	let labels = $state(false);
</script>

<Popover label="Map layers" sheet>
	{#snippet trigger({ toggle, open, id })}
		<Button
			label="Map layers"
			aria-haspopup="dialog"
			aria-controls={open ? id : undefined}
			aria-expanded={open}
			onclick={toggle}
		/>
	{/snippet}
	{#snippet children({ close })}
		<div class="layers">
			<strong>Map layers</strong>
			<Toggle label="Constellation boundaries" bind:checked={boundaries} />
			<Toggle label="Star names" bind:checked={labels} />
			<Button onclick={close} label="Done" />
		</div>
	{/snippet}
</Popover>
<p aria-live="polite">
	{[boundaries && 'Boundaries', labels && 'Star names'].filter(Boolean).join(' · ') ||
		'No layers visible'}
</p>

<style>
	.layers {
		display: grid;
		gap: 1rem;
		width: min(16rem, 100%);
	}
	p {
		margin: 0;
		color: var(--hint-color);
		font-size: 0.875rem;
	}
</style>
