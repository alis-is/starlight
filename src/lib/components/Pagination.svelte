<script lang="ts">
	import { numberFormat } from '../internal/intl.ts';
	import { tick } from 'svelte';
	import { getLocale } from '../internal/locale.ts';

	interface Props {
		/** Current page, 1-based. */
		page?: number;
		/** Total number of pages. Alternatively pass `total` + `perPage`. */
		pageCount?: number;
		total?: number;
		perPage?: number;
		/** Page numbers to show on each side of the current page. */
		siblingCount?: number;
		/** Show a field for jumping directly to any page when there is more than one. */
		showPageEntry?: boolean;
		onchange?: (page: number) => void;
		class?: string;
		locale?: string;
	}

	const i18n = getLocale();
	let {
		locale = i18n.locale,
		page = $bindable(1),
		pageCount,
		total,
		perPage = 10,
		siblingCount = 1,
		showPageEntry = false,
		onchange,
		class: klass = ''
	}: Props = $props();

	const entryId = $props.id();
	let nav = $state<HTMLElement>();
	let pageWindow = $state<HTMLDivElement>();
	let indicator = $state<HTMLSpanElement>();
	let fittedSlots = $state(Infinity);

	const count = $derived.by(() => {
		const requested = Math.floor(pageCount ?? Math.ceil((total ?? 0) / perPage));
		return Number.isFinite(requested) ? Math.max(1, requested) : 1;
	});
	const currentPage = $derived(Math.min(count, Math.max(1, Math.floor(page) || 1)));
	let lastPage = 1;
	$effect.pre(() => {
		const direction = Math.sign(currentPage - lastPage);
		if (direction) pageWindow?.style.setProperty('--page-direction', String(direction));
		lastPage = currentPage;
	});
	const hasEntry = $derived(showPageEntry && count > 1);
	const formatter = $derived(numberFormat(locale, { useGrouping: false }));
	const grouped = $derived(numberFormat(locale));
	const pageLimit = $derived(grouped.format(count));
	const digits = $derived(Array.from(formatter.format(9876543210)).reverse());
	let entry = $derived(hasEntry ? formatter.format(currentPage) : '');
	let submitted = $state(false);
	const enteredPage = $derived.by(() => {
		const raw = entry.trim().replace(/[^0-9]/gu, (char) => String(digits.indexOf(char)));
		return /^\d+$/.test(raw) ? Number(raw) : NaN;
	});
	const invalid = $derived(submitted && !isValidPage(enteredPage));
	const pages = $derived.by<(number | 'start-gap' | 'end-gap')[]>(() => {
		const siblings = Math.max(0, Math.floor(siblingCount) || 0);
		const slots = siblings * 2 + 5;
		if (fittedSlots < Math.min(count, slots)) {
			const size = fittedSlots % 2 === 0 ? fittedSlots - 1 : fittedSlots;
			const first = Math.max(1, Math.min(currentPage - Math.floor(size / 2), count - size + 1));
			return range(first, first + size - 1);
		}
		if (count <= slots) return range(1, count);

		const first = currentPage - siblings;
		const last = currentPage + siblings;
		if (first <= 3) return [...range(1, slots - 2), 'end-gap', count];
		if (last >= count - 2) return [1, 'start-gap', ...range(count - slots + 3, count)];
		return [1, 'start-gap', ...range(first, last), 'end-gap', count];
	});

	$effect(() => {
		const pager = nav;
		const marker = indicator;
		const rail = marker?.parentElement;
		const previous = pageWindow?.previousElementSibling;
		if (!pager || !rail || !previous || !marker) return;

		const measure = () => {
			const navStyle = getComputedStyle(pager);
			const railStyle = getComputedStyle(rail);
			const arrowWidth = previous.getBoundingClientRect().width;
			const pageWidth = marker.getBoundingClientRect().width;
			if (pageWidth === 0) return;

			const gap = parseFloat(railStyle.columnGap) || 0;
			const navGap = parseFloat(navStyle.columnGap) || 0;
			const navPadding =
				parseFloat(navStyle.paddingInlineStart) + parseFloat(navStyle.paddingInlineEnd);
			const railPadding =
				parseFloat(railStyle.paddingInlineStart) + parseFloat(railStyle.paddingInlineEnd);
			const available =
				pager.clientWidth - navPadding - 2 * (arrowWidth + navGap) - railPadding - 2;
			fittedSlots = Math.max(1, Math.floor((available + gap) / (pageWidth + gap)));
		};

		const observer = new ResizeObserver(measure);
		observer.observe(pager);
		observer.observe(marker);
		observer.observe(previous, { box: 'border-box' });
		return () => observer.disconnect();
	});

	function range(first: number, last: number) {
		return Array.from({ length: last - first + 1 }, (_, index) => first + index);
	}

	function go(next: number) {
		if (next < 1 || next > count || next === currentPage) return;
		page = next;
		onchange?.(next);
	}

	function isValidPage(next: number) {
		return Number.isSafeInteger(next) && next >= 1 && next <= count;
	}

	function enterPage() {
		submitted = true;
		if (!isValidPage(enteredPage)) return;
		go(enteredPage);
		entry = formatter.format(currentPage);
		submitted = false;
	}

	function entryKeydown(event: KeyboardEvent) {
		if (event.isComposing) return;
		if (event.key === 'Enter') {
			event.preventDefault();
			enterPage();
		}
		if (event.key === 'Escape' && entry !== formatter.format(currentPage)) {
			event.preventDefault();
			event.stopPropagation();
			entry = formatter.format(currentPage);
			submitted = false;
		}
	}

	async function step(offset: number, event: MouseEvent) {
		const next = currentPage + offset;
		const atEnd = offset < 0 ? next === 1 : next === count;
		const moveFocus = atEnd && event.currentTarget === document.activeElement;
		go(next);
		if (moveFocus) {
			await tick();
			pageWindow?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus();
		}
	}

	// Only intentional horizontal swipes change page. Leave scrolling and zoom native.
	let start: Touch | undefined;
	function startSwipe(event: TouchEvent) {
		const target = event.target;
		const inEntry = hasEntry && target instanceof Element && target.closest('.sl-page-entry');
		start = event.touches.length === 1 && !inEntry ? event.touches[0] : undefined;
	}

	function swipe(event: TouchEvent) {
		const origin = start;
		start = undefined;
		const end = event.changedTouches[0];
		if (!origin || !end || end.identifier !== origin.identifier) return;
		const dx = origin.clientX - end.clientX;
		if (Math.abs(dx) < 32 || Math.abs(dx) < 1.5 * Math.abs(origin.clientY - end.clientY)) return;
		go(currentPage + Math.sign(dx) * (nav?.matches(':dir(rtl)') ? -1 : 1));
	}
</script>

{#snippet chevron(path: string)}
	<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
		<path
			d={path}
			stroke="currentColor"
			stroke-width="1.6"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	</svg>
{/snippet}

{#snippet pageControls()}
	<button
		class="sl-page-btn nav"
		type="button"
		disabled={currentPage === 1}
		aria-label={i18n.text('Previous page')}
		onclick={(event) => step(-1, event)}
	>
		{@render chevron('m9.5 4-4 4 4 4')}
	</button>
	<div class="sl-page-window" bind:this={pageWindow}>
		<div class="sl-page-list" style:--page-index={pages.indexOf(currentPage)}>
			<span class="sl-page-indicator" aria-hidden="true" bind:this={indicator}></span>
			{#each pages as p (p)}
				{#if typeof p === 'number'}
					<button
						class="sl-page-btn"
						class:active={p === currentPage}
						type="button"
						aria-current={p === currentPage ? 'page' : undefined}
						onclick={() => go(p)}
					>
						<span>{formatter.format(p)}</span>
					</button>
				{:else}
					<span class="sl-page-ellipsis" aria-hidden="true">…</span>
				{/if}
			{/each}
		</div>
	</div>
	<button
		class="sl-page-btn nav"
		type="button"
		disabled={currentPage === count}
		aria-label={i18n.text('Next page')}
		onclick={(event) => step(1, event)}
	>
		{@render chevron('m6.5 4 4 4-4 4')}
	</button>
{/snippet}

<nav
	class="sl-pagination {klass}"
	class:has-entry={hasEntry}
	aria-label={i18n.text('Pagination')}
	style:--page-digits={String(count).length}
	bind:this={nav}
	ontouchstart={startSwipe}
	ontouchend={swipe}
	ontouchcancel={() => (start = undefined)}
>
	{#if hasEntry}
		<div class="sl-page-controls">
			{@render pageControls()}
		</div>
		<div class="sl-page-entry">
			<label for={entryId}>{i18n.text('Go to page')}</label>
			<input
				id={entryId}
				type="text"
				inputmode="numeric"
				autocomplete="off"
				spellcheck={false}
				value={entry}
				aria-describedby={invalid ? `${entryId}-limit ${entryId}-error` : `${entryId}-limit`}
				aria-invalid={invalid || undefined}
				oninput={(event) => {
					entry = event.currentTarget.value;
					submitted = false;
				}}
				onkeydown={entryKeydown}
			/>
			<span id="{entryId}-limit" class="sl-page-limit">
				{i18n.text('of {limit}', { limit: pageLimit })}
			</span>
			<button class="sl-page-btn sl-page-go" type="button" onclick={enterPage}>
				{i18n.text('Go')}
			</button>
			<span class="sl-page-status" role="status" aria-atomic="true">
				{i18n.text('Page {page} of {limit}', {
					page: grouped.format(currentPage),
					limit: pageLimit
				})}
			</span>
			<p id="{entryId}-error" class="sl-page-error" role="status" aria-atomic="true">
				{invalid
					? i18n.text('Enter a whole page number from {first} to {limit}.', {
							first: formatter.format(1),
							limit: pageLimit
						})
					: ''}
			</p>
		</div>
	{:else}
		{@render pageControls()}
	{/if}
</nav>

<style lang="sass">
.sl-pagination
	--_control-size: var(--pagination-size, clamp(1.75rem, 9.5vi, 2.25rem))
	--_page-size: max(var(--_control-size), calc(var(--page-digits) * .52em + .625rem))
	--_page-gap: var(--pagination-gap, .125rem)
	--_rail-padding: .1875rem
	--_direction: 1
	display: flex
	align-items: center
	justify-content: var(--pagination-justify, center)
	flex-wrap: var(--pagination-wrap, nowrap)
	gap: var(--pagination-gap, var(--spacing-f2))
	font-size: .875em
	font-variant-numeric: tabular-nums
	touch-action: pan-y pinch-zoom

	@media (pointer: coarse)
		--_control-size: var(--pagination-size, var(--sl-touch-target))
		--_page-gap: var(--pagination-gap, 0px)
		gap: var(--pagination-gap, .25rem)

	&.has-entry
		display: grid
		grid-template-columns: minmax(0, 1fr)
		row-gap: .625rem
		touch-action: auto

	.sl-page-controls
		display: flex
		align-items: center
		justify-content: inherit
		column-gap: inherit
		touch-action: pan-y pinch-zoom

	&:dir(rtl)
		--_direction: -1

		.nav svg
			scale: -1 1

	.sl-page-window
		min-inline-size: 0
		overflow-x: auto
		scrollbar-width: none
		background: var(--pagination-background, var(--box-background-color))
		border: 1px solid var(--frost-border-color)
		border-radius: calc(var(--border-radius) + var(--_rail-padding))

	.sl-page-list
		position: relative
		display: flex
		inline-size: max-content
		gap: var(--_page-gap)
		padding: var(--_rail-padding)

	.sl-page-indicator
		position: absolute
		inset-block: var(--_rail-padding)
		inset-inline-start: var(--_rail-padding)
		inline-size: var(--_page-size)
		pointer-events: none
		background: var(--accent-soft)
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 28%, transparent)
		border-radius: var(--border-radius)
		transform: translateX(calc(var(--_direction) * var(--page-index) * (var(--_page-size) + var(--_page-gap))))

		@media (prefers-reduced-motion: no-preference)
			transition: transform calc(var(--sl-settle) * var(--sl-duration, 150ms)) var(--sl-spring, ease-out)

	.sl-page-btn, .sl-page-ellipsis
		box-sizing: border-box
		display: grid
		place-items: center
		flex: none
		inline-size: var(--_page-size)
		block-size: var(--_control-size)

	.sl-page-btn
		position: relative
		padding: 0
		cursor: pointer
		font: inherit
		font-weight: 500
		color: var(--hint-color)
		background: transparent
		border: 1px solid transparent
		border-radius: var(--border-radius)

		@media (prefers-reduced-motion: no-preference)
			transition: background-color var(--sl-duration, 150ms), color var(--sl-duration, 150ms), translate var(--sl-duration, 150ms) var(--sl-ease, ease-out)

			// When the current page stays centered, only the numbers change.
			span
				transition: opacity var(--sl-duration, 150ms), translate var(--sl-duration, 150ms) var(--sl-ease, ease-out)

				@starting-style
					opacity: 0
					translate: calc(var(--page-direction, 0) * var(--_direction) * .375em) 0

			&:active:enabled
				translate: 0 1px

		&:hover:not(:disabled):not(.active)
			color: var(--text-color)
			background-color: color-mix(in srgb, var(--text-color) 6%, transparent)

		&:active:enabled:not(.active)
			background-color: var(--sl-pressed)

		&:focus-visible
			outline: var(--sl-focus-ring, 2px solid var(--accent))
			outline-offset: -2px

		&.active
			color: var(--accent)
			font-weight: 600

			@media (forced-colors: active)
				border-color: Highlight

		&.nav
			inline-size: var(--_control-size)
			background: var(--pagination-background, transparent)
			border-color: var(--frost-border-color)

			svg
				inline-size: 1rem
				block-size: 1rem

		&:disabled
			opacity: var(--sl-disabled-opacity)
			cursor: not-allowed

	.sl-page-ellipsis
		color: var(--hint-color)

	.sl-page-entry
		display: flex
		flex-wrap: wrap
		align-items: center
		justify-content: var(--pagination-justify, center)
		gap: .375rem .5rem
		color: var(--text-color)
		--_entry-border: color-mix(in srgb, var(--hint-color) 72%, var(--frost-border-color))

		label
			font-weight: 500
			cursor: text

		input
			box-sizing: border-box
			inline-size: max(3.25rem, calc(var(--page-digits) * 1ch + .875rem))
			max-inline-size: 100%
			block-size: var(--_control-size)
			padding-inline: .375rem
			border: 1px solid var(--_entry-border)
			border-radius: var(--border-radius)
			background: var(--input-background-color)
			color: var(--text-color)
			font: inherit
			font-variant-numeric: inherit
			text-align: center

			@media (pointer: coarse)
				font-size: 1rem

			&[aria-invalid="true"]
				border-color: var(--error-color)
				border-style: dashed

		.sl-page-go
			inline-size: auto
			min-inline-size: var(--_control-size)
			padding-inline: .5em
			border-color: var(--_entry-border)
			background: var(--pagination-background, var(--box-background-color))
			color: var(--text-color)

		input:focus-visible, .sl-page-go:focus-visible
			outline: var(--sl-focus-ring, 2px solid var(--accent))
			outline-offset: 2px

		@media (forced-colors: active)
			input, .sl-page-go
				border-color: ButtonText

				&:focus-visible
					outline-color: Highlight

	.sl-page-limit
		color: var(--hint-color)

	.sl-page-error
		flex-basis: 100%
		margin: 0
		color: var(--error-color)
		text-align: center

	.sl-page-status, .sl-page-error:empty
		position: absolute
		inline-size: 1px
		block-size: 1px
		overflow: hidden
		clip-path: inset(50%)
</style>
