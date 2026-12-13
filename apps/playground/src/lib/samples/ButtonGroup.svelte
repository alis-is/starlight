<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, ButtonGroup } from '@alis-is/starlight';

	const alignments = ['left', 'center', 'right'] as const;
	let alignment = $state<(typeof alignments)[number]>('left');
</script>

<div class="alignment">
	<ButtonGroup label="Text alignment">
		{#each alignments as option (option)}
			<Button
				type="button"
				label={option[0].toUpperCase() + option.slice(1)}
				variant={alignment === option ? 'primary' : 'secondary'}
				aria-pressed={alignment === option}
				onclick={() => (alignment = option)}
			/>
		{/each}
	</ButtonGroup>
	<p style:text-align={alignment}>Your next chapter starts here.</p>
</div>

<style>
	.alignment {
		inline-size: min(100%, 24rem);
	}

	p {
		margin: var(--spacing) 0 0;
		padding: var(--spacing);
		border: 1px solid var(--input-border-color);
		border-radius: var(--border-radius);
	}
</style>
