<script>
	import '@alis-is/starlight/core.sass';
	import { Button, Tooltip } from '@alis-is/starlight';

	let pinned = $state(false);
</script>

<Tooltip
	text={pinned
		? 'Remove this note from the top of the list'
		: 'Keep this note at the top of the list'}
>
	<Button
		type="button"
		variant="secondary"
		label={pinned ? 'Unpin note' : 'Pin note'}
		onclick={() => (pinned = !pinned)}
		--button-width="auto"
	/>
</Tooltip>
