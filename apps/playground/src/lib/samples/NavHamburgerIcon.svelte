<script lang="ts">
	import { Button, NavHamburgerIcon } from '@alis-is/starlight';
	import '@alis-is/starlight/core.sass';

	const id = $props.id();
	let expanded = $state(false);
</script>

<Button
	type="button"
	variant="secondary"
	iconOnly
	aria-label="Keyboard shortcuts"
	aria-controls={id}
	aria-expanded={expanded}
	onclick={() => (expanded = !expanded)}
>
	<NavHamburgerIcon {expanded} />
</Button>

<ul {id} hidden={!expanded}>
	<li><kbd>Tab</kbd> Move to the next control</li>
	<li><kbd>Shift</kbd> + <kbd>Tab</kbd> Move to the previous control</li>
</ul>
