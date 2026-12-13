<script lang="ts">
	import { Button, Island } from '@alis-is/starlight';
	import '@alis-is/starlight/core.sass';

	let zoom = $state(100);
</script>

<div class="preview">
	<Island>
		<div class="tools">
			<Button
				type="button"
				label="−"
				variant="secondary"
				aria-label="Zoom out"
				disabled={zoom === 50}
				onclick={() => (zoom -= 10)}
			/>
			<Button
				type="button"
				label="+"
				variant="secondary"
				aria-label="Zoom in"
				disabled={zoom === 150}
				onclick={() => (zoom += 10)}
			/>
		</div>
	</Island>
	<output style:font-size={`${zoom}%`}>Preview at {zoom}%</output>
</div>

<style>
	.preview {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--spacing);
	}

	.tools {
		display: flex;
		gap: var(--spacing-f2);
		--button-width: auto;
		--button-height: auto;
		--button-vertical-spacing: 0.375rem;
		--button-horizontal-spacing: 0.625rem;
		--button-border-radius: 0.375rem;
	}
</style>
