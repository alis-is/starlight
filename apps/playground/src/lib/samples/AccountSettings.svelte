<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Avatar, Button, Input, Toggle, Select } from '@alis-is/starlight';

	const zones = ['Europe/Bratislava', 'America/New_York', 'Asia/Tokyo'].map((value) => ({
		value,
		label: value.replaceAll('_', ' ')
	}));
	const initial = { name: 'Sam Lee', email: 'sam@example.org', alerts: true, zone: zones[0] };
	let saved = $state(initial);
	let draft = $state({ ...initial });
	let changed = $state(false);
	const dirty = $derived(
		saved.name !== draft.name ||
			saved.email !== draft.email ||
			saved.alerts !== draft.alerts ||
			saved.zone.value !== draft.zone.value
	);
</script>

<form
	aria-label="Account settings"
	onsubmit={(e) => {
		e.preventDefault();
		saved = { ...draft };
		changed = true;
	}}
>
	<header>
		<Avatar name={draft.name || 'Account'} />
		<div>
			<strong>Account settings</strong><small>
				{dirty
					? 'Unsaved changes'
					: changed
						? 'Changes saved locally'
						: 'Profile and notifications'}
			</small>
		</div>
	</header>
	<Input label="Display name" name="name" autocomplete="name" required bind:value={draft.name} />
	<Input
		type="email"
		label="Email address"
		name="email"
		autocomplete="email"
		required
		bind:value={draft.email}
	/>
	<Select label="Time zone" name="zone" searchable options={zones} bind:value={draft.zone} />
	<Toggle
		label="Email me when my observing window opens"
		name="alerts"
		bind:checked={draft.alerts}
	/>
	<footer>
		<Button
			type="button"
			label="Discard"
			variant="secondary"
			disabled={!dirty}
			onclick={() => (draft = { ...saved })}
		/>
		<Button type="submit" label="Save profile" disabled={!dirty} />
	</footer>
</form>

<style>
	form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		width: 100%;
		max-width: 27rem;
		gap: 0.875rem;
	}
	header,
	footer {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		flex-wrap: wrap;
	}
	header {
		padding-bottom: 0.5rem;
	}
	footer {
		justify-content: flex-end;
		padding-top: 0.5rem;
	}
	small {
		display: block;
		color: var(--sl-muted);
		margin-top: 0.25rem;
	}
</style>
