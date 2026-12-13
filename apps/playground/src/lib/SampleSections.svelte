<script lang="ts">
	import Showcase from './Showcase.svelte';

	let { names }: { names: string[] } = $props();

	// Reserve space for the larger demos until their modules arrive.
	const heights: Record<string, number> = {
		Calendar: 23,
		Form: 22,
		FormField: 17,
		NativeInputs: 28,
		TagInput: 13,
		AsyncSelect: 15,
		FileUpload: 16,
		Stepper: 19,
		SplitPane: 15,
		TreeView: 16,
		Booking: 30,
		BookingDates: 22,
		ReservationForm: 35,
		AccountSettings: 30,
		Dashboard: 29,
		ApplicationLayout: 25,
		LocaleProvider: 22,
		EditableGrid: 32
	};
</script>

{#each names as name (name)}
	<Showcase names={[name]} height={heights[name]} />
{/each}
