<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import '../demo.sass';
	import { NavMenu, type NavMenuItemType } from '@alis-is/starlight';
	import { HomeIcon, CogIcon, InfoIcon } from '@alis-is/starlight/la';
	import { categories } from '#lib/categories.ts';
	import { beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount, setContext } from 'svelte';
	import CommandPalette from '#lib/CommandPalette.svelte';
	import { motionDuration } from '@alis-is/starlight/internal/motion.js';
	import { THEMES, applyTheme, loadTheme, type Theme } from '#lib/theme.ts';

	let { children } = $props();

	let theme = $state<Theme>('dark');
	let mounted = $state(false);
	setContext('playground-theme', () => theme);
	const standalone = $derived(
		mounted &&
			page.url.pathname === resolve('/examples') &&
			(page.shallow?.url ?? page.url).searchParams.get('preview') === '1'
	);
	onMount(() => {
		mounted = true;
		theme = loadTheme();
	});
	function setTheme(t: Theme) {
		const update = () => {
			theme = t;
			applyTheme(t);
		};
		// Capture the whole palette in one frame, including the sidebar.
		if (!document.startViewTransition || !motionDuration(document.documentElement)) update();
		else document.startViewTransition(update);
	}

	const items: NavMenuItemType[] = [
		{ label: 'Overview', path: resolve('/'), icon: HomeIcon },
		{ label: 'Examples', path: resolve('/examples'), icon: CogIcon },
		...categories()
	];
	const bottomItems: NavMenuItemType[] = [
		{ label: 'About', path: resolve('/about'), icon: InfoIcon }
	];
	let backwards = $state(false);
	const paths = [...items, ...bottomItems].map((item) => item.path);
	beforeNavigate(({ from, to }) => {
		if (from && to) backwards = paths.indexOf(to.url.pathname) < paths.indexOf(from.url.pathname);
	});
</script>

<svelte:head>
	<title
		>{[...items, ...bottomItems].find((item) => item.path === page.url.pathname)?.label ??
			'Playground'} · Starlight</title
	>
</svelte:head>

<div class="app-layout" data-ready={mounted || undefined} class:standalone>
	{#if !standalone}
		<a class="skip" href="#content">Skip to content</a>
		<NavMenu
			title="Starlight"
			{items}
			{bottomItems}
			currentPath={page.url.pathname}
			navigate={goto}
		/>

		<CommandPalette />
		<div class="theme-switch" data-testid="theme-switch">
			{#each THEMES as t (t)}
				<button
					type="button"
					class="theme-chip"
					class:active={theme === t}
					aria-pressed={theme === t}
					onclick={() => setTheme(t)}
				>
					{t}
				</button>
			{/each}
		</div>
	{/if}
	<main class="content" id="content" tabindex="-1">
		{#key page.url.pathname}
			<div class="page" class:backwards>
				{@render children()}
			</div>
		{/key}
	</main>
</div>

<style lang="sass">
:global(body)
	margin: 0
	font-family: Geist, system-ui, sans-serif
	line-height: 1.5
	letter-spacing: -.01em
	background-color: var(--page-background-color)
	background-image: var(--page-background-image)
	background-attachment: fixed
	color: var(--text-color)

.skip
	position: absolute
	left: var(--spacing)
	top: var(--spacing)
	z-index: 60
	padding: .5em 1em
	background: var(--card-background-color)
	color: var(--text-color)
	border-radius: var(--border-radius)

	&:not(:focus)
		clip-path: inset(100%)

.app-layout
	display: flex
	min-height: 100vh

.content
	position: relative
	flex: 1
	min-width: 0
	box-sizing: border-box
	padding: 5rem calc(var(--spacing) * 2) 3rem
	padding-left: calc(var(--nav-menu-size) + var(--spacing) * 3)

.page
	max-width: 62rem
	margin-inline: auto

	@media (prefers-reduced-motion: no-preference)
		animation: enter calc(1.4 * var(--sl-duration)) var(--sl-ease)

		&.backwards
			--entry-offset: -.4rem

@keyframes enter
	from
		opacity: .45
		translate: 0 var(--entry-offset, .4rem)

.standalone
	.content
		padding: 0

	.page
		max-width: none
		animation: none

.theme-switch
	position: absolute
	top: var(--spacing)
	right: calc(var(--spacing) * 1.5)
	z-index: 40
	display: flex
	flex-wrap: wrap
	justify-content: flex-end
	gap: 2px
	background: var(--card-background-color)
	border: 1px solid var(--frost-border-color)
	border-radius: var(--border-radius)
	padding: 3px

.theme-chip
	appearance: none
	cursor: pointer
	text-transform: capitalize
	font: inherit
	font-size: 0.8rem
	padding: .42em .95em
	font-weight: 500
	border-radius: calc(var(--border-radius) - 3px)
	border: none
	background: transparent
	color: var(--hint-color)
	transition: color var(--sl-duration), background-color var(--sl-duration)

	&:hover
		color: var(--text-color)

	&.active
		background-color: var(--accent-soft)
		color: var(--accent)

@media (pointer: coarse)
	.theme-chip
		min-height: 2.5rem

@media (max-width: 480px)
	.theme-switch
		right: var(--spacing)
		gap: 0

	.theme-chip
		padding-inline: .62em

@media (max-width: 370px)
	.theme-switch
		right: .25rem

	.theme-chip
		font-size: .75rem
		padding-inline: .4em

@media (max-width: 310px)
	.theme-chip
		font-size: .7rem
		padding-inline: .27em
</style>
