<script lang="ts">
	import Showcase from '#lib/Showcase.svelte';
	import { Button, ProgressBar, Spinner, Badge, Tooltip } from '@alis-is/starlight';
	let progress = $state(40);
</script>

<div class="demo-page">
	<h1>Feedback</h1>
	<Showcase
		id="progress"
		title="Progress & status"
		names={['ProgressBar', 'Spinner', 'Badge', 'Tooltip']}
	>
		<ProgressBar message="Uploading files…" {progress} total={100} hint="3 of 8 files" />
		<div class="row" style="margin-top: var(--spacing)">
			<Button
				variant="secondary"
				label="-10"
				onclick={() => (progress = Math.max(0, progress - 10))}
			/>
			<Button
				variant="secondary"
				label="+10"
				onclick={() => (progress = Math.min(100, progress + 10))}
			/>
			<Spinner />
			<Spinner variant="star" label="Syncing" />
		</div>
		<div class="row" style="margin-top: var(--spacing)">
			<Badge variant="accent">accent</Badge>
			<Badge variant="success">success</Badge>
			<Badge variant="warning">warning</Badge>
			<Badge variant="error">error</Badge>
			<Badge outline>outline</Badge>
			<Tooltip text="I'm a tooltip">
				<Badge>hover me</Badge>
			</Tooltip>
		</div>
	</Showcase>
	<Showcase id="alerts" title="Alerts" names={['Alert']} demo="Alerts" height={17} />
	<Showcase id="toasts" title="Toasts" names={['Toaster']} demo="Toasts" height={4} />
	<Showcase id="skeleton" title="Skeleton" names={['Skeleton']} demo="SkeletonProfile" height={7} />
	<Showcase id="states" title="Content states" names={['EmptyState']} demo="States" height={15} />
</div>
