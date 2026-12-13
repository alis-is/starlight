<script lang="ts" module>
	export interface TimeOption {
		label: string;
		value: number | undefined;
	}
</script>

<script lang="ts">
	interface Props {
		label: string;
		options: TimeOption[];
		selected: number | undefined;
		choose: (value: number) => void;
		autofocus: boolean;
	}

	let { label, options, selected, choose, autofocus }: Props = $props();
	let list = $state<HTMLDivElement>();
	let focused = $state<number>();
	const first = $derived(options.findIndex((option) => option.value !== undefined));
	const selectedOption = $derived(
		selected !== undefined && options[selected]?.value !== undefined ? selected : first
	);
	const active = $derived(
		focused !== undefined && options[focused]?.value !== undefined ? focused : selectedOption
	);

	function reveal(button: HTMLButtonElement, center = false) {
		if (!list) return;
		const top = button.offsetTop;
		const spare = list.clientHeight - button.offsetHeight;
		list.scrollTop = center
			? top - spare / 2
			: Math.max(top - spare, Math.min(top, list.scrollTop));
	}

	$effect(() => {
		const index = selectedOption;
		if (!list) return;
		const frame = requestAnimationFrame(() => {
			const button = list?.children[index] as HTMLButtonElement | undefined;
			if (button) reveal(button, true);
		});
		return () => cancelAnimationFrame(frame);
	});

	function optionIndex(event: Event) {
		return Number((event.target as HTMLElement).dataset?.option);
	}

	function navigate(event: KeyboardEvent) {
		const { key } = event;
		if (!['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(key)) return;
		event.preventDefault();
		const index = optionIndex(event);
		let next = first;
		if (key === 'ArrowUp') {
			next = options.findLastIndex((option, i) => i < index && option.value !== undefined);
		} else if (key === 'ArrowDown') {
			next = options.findIndex((option, i) => i > index && option.value !== undefined);
		} else if (key === 'End') {
			next = options.findLastIndex((option) => option.value !== undefined);
		}
		const button = list?.children[next] as HTMLButtonElement | undefined;
		if (!button) return;
		button.focus({ preventScroll: true });
		reveal(button);
	}
</script>

<div class="time-column">
	<span class="time-column-label" aria-hidden="true">{label}</span>
	<!-- svelte-ignore a11y_interactive_supports_focus (The options manage focus with a roving tabindex.) -->
	<div
		class="time-options"
		bind:this={list}
		role="listbox"
		aria-label={label}
		onfocusin={(event) => (focused = optionIndex(event))}
		onclick={(event) => {
			const value = options[optionIndex(event)]?.value;
			if (value !== undefined) choose(value);
		}}
		onkeydown={navigate}
	>
		<!-- eslint-disable-next-line svelte/require-each-key -- Option position also identifies its focus target. -->
		{#each options as { label: optionLabel, value }, index}
			<button
				type="button"
				class="time-option"
				role="option"
				data-option={index}
				disabled={value === undefined}
				aria-selected={index === selected}
				data-autofocus={autofocus && index === active ? '' : undefined}
				tabindex={index === active ? 0 : -1}
			>
				{optionLabel}
			</button>
		{/each}
	</div>
</div>

<style lang="sass">
.time-column
	flex: 1 1 min(2.65rem, 100%)
	display: grid
	grid-template-rows: auto 1fr
	gap: .375rem
	min-inline-size: 0

	@media (pointer: coarse)
		flex-basis: max(var(--sl-touch-target), 2.65rem)

.time-column-label
	color: var(--sl-muted)
	font-size: .75rem
	font-weight: 600
	line-height: 1.2
	text-align: center
	overflow-wrap: anywhere

.time-options
	position: relative
	display: flex
	flex-direction: column
	block-size: min(9.25rem, 28vh)
	overflow-y: auto
	overscroll-behavior: contain
	scrollbar-width: thin
	scrollbar-color: var(--sl-border) transparent
	border-radius: .5rem
	background: var(--input-background-color)

	button
		position: relative
		isolation: isolate
		flex: none
		padding: .25rem .125rem
		background: none
		color: inherit
		font-size: .875rem
		overflow-wrap: anywhere
		font-variant-numeric: tabular-nums
		&::before
			position: absolute
			z-index: -1
			inset: 2px
			border-radius: inherit
			background: var(--accent-soft)
			content: ''
			opacity: 0
			scale: .9
			transition: opacity var(--sl-duration), scale var(--sl-duration) var(--sl-ease)

		&[aria-selected="true"]
			color: color-mix(in srgb, var(--accent) 78%, var(--text-color))
			font-weight: 650

			&::before
				opacity: 1
				scale: 1

		&:hover:enabled
			background: color-mix(in srgb, currentColor 7%, transparent)

		&:enabled:active
			background-color: var(--sl-pressed)

		@media (forced-colors: active)
			&[aria-selected="true"]
				forced-color-adjust: none
				background: Highlight
				color: HighlightText
</style>
