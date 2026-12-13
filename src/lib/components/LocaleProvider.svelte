<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setLocale, type Messages } from '../internal/locale.ts';

	interface Props {
		/** A BCP 47 locale used to format dates, times and numbers. */
		locale?: string;
		/** Translations keyed by the original English phrase, including {placeholders}. */
		messages?: Messages;
		children: Snippet;
	}

	let { locale, messages, children }: Props = $props();
	setLocale(() => ({ locale, messages }));
</script>

{@render children()}
