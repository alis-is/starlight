<script lang="ts">
	import { NavMenu } from '@alis-is/starlight';
	import { ClipboardListIcon } from '@alis-is/starlight/la';
	import CalendarIcon from '@alis-is/starlight/la/icons/calendar-solid.svelte';
	import '@alis-is/starlight/core.sass';

	const items = [
		{ label: 'Tasks', path: '/tasks', icon: ClipboardListIcon },
		{ label: 'Schedule', path: '/schedule', icon: CalendarIcon }
	];
	let currentPath = $state('/tasks');
</script>

<div class="workspace">
	<NavMenu title="Workspace" {items} {currentPath} navigate={(path) => (currentPath = path)} />
	<div aria-live="polite">
		<strong>{currentPath === '/tasks' ? 'Tasks' : 'Schedule'}</strong>
		<p>{currentPath === '/tasks' ? 'Review the print proofs' : 'Studio tour at 2:00 PM'}</p>
	</div>
</div>

<style>
	.workspace {
		position: relative;
		transform: translateX(0);
		box-sizing: border-box;
		min-height: 12.5rem;
		padding: 1rem 1rem 1rem calc(var(--nav-menu-size) + var(--spacing) * 2);
		border: 1px solid var(--frost-border-color);
		border-radius: var(--border-radius);
		--nav-menu-expanded-size: min(11rem, calc(100% - var(--spacing) * 2));
	}

	.workspace > :global(nav) {
		height: calc(100% - var(--spacing) * 2);
	}

	p {
		margin: var(--spacing-f2) 0 0;
	}
</style>
