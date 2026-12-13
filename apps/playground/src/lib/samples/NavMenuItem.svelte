<script lang="ts">
	import { NavMenuItem } from '@alis-is/starlight';
	import { ClipboardListIcon } from '@alis-is/starlight/la';
	import '@alis-is/starlight/core.sass';

	let expanded = $state(false);
</script>

<NavMenuItem
	label="Saved notes"
	icon={ClipboardListIcon}
	isActive={expanded}
	{expanded}
	onclick={() => (expanded = !expanded)}
/>

{#if expanded}
	<ul>
		<li>Trip checklist</li>
		<li>Recipe ideas</li>
	</ul>
{/if}
