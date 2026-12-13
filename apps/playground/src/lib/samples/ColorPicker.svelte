<script>
	import '@alis-is/starlight/core.sass';
	import { Button, ColorPicker } from '@alis-is/starlight';

	const formId = $props.id();
	let color = $state('#7462E4');
	let submitted = $state('');
</script>

<div class="demo">
	<ColorPicker label="Brand color" name="color" form={formId} bind:value={color} required />
	<form
		id={formId}
		onsubmit={(event) => {
			event.preventDefault();
			submitted = String(new FormData(event.currentTarget).get('color'));
		}}
		onreset={() => (submitted = '')}
	>
		<Button type="submit" label="Save color" --button-width="auto" />
		<Button type="reset" label="Reset color" variant="secondary" --button-width="auto" />
	</form>
	<output aria-label="Saved color">{submitted}</output>
</div>

<style>
	.demo {
		display: grid;
		gap: 0.75rem;
		width: min(100%, 22rem);
	}

	form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	output:empty {
		display: none;
	}
</style>
