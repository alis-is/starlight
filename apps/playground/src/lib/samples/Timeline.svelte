<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { LocaleProvider, Timeline, type TimelineItem } from '@alis-is/starlight';

	const events: TimelineItem[] = [
		{
			id: 'scheduled',
			title: 'Observation scheduled',
			description: 'Telescope 2 reserved for the lunar surface survey.',
			time: '2026-03-26',
			status: 'accent'
		},
		{
			id: 'paused',
			title: 'Capture paused',
			description: 'High wind triggered a temporary closure of the dome.',
			time: '2026-03-26T20:30:00Z',
			status: 'warning'
		},
		{
			id: 'complete',
			title: 'Survey archived',
			description: 'All 28 exposures are available in the observation archive.',
			time: '2026-03-26T22:15:00Z',
			status: 'success'
		}
	];
</script>

<div class="activity">
	<LocaleProvider locale="en-GB">
		<Timeline items={events} label="Observation activity" />
	</LocaleProvider>
</div>

<style>
	.activity {
		inline-size: min(100%, 32rem);
	}
</style>
