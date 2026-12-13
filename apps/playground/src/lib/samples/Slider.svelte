<script>
	import '@alis-is/starlight/core.sass';
	import { Slider } from '@alis-is/starlight';

	let textSize = $state(16);
</script>

<Slider label="Reading size" min={14} max={28} step={2} bind:value={textSize} showValue />
<p style:font-size={`${textSize}px`}>Find a size that’s comfortable to read.</p>

<style>
	p {
		margin: 0.75rem 0 0;
		line-height: 1.4;
	}
</style>
