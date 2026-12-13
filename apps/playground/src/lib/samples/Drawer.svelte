<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import {
		Button,
		ConfirmDialog,
		Drawer,
		Input,
		Popover,
		Select,
		Toggle,
		USER_CANCELED
	} from '@alis-is/starlight';
	import type { SelectItem } from '@alis-is/starlight';

	const regions: SelectItem<string>[] = [
		{ label: 'Northern sky', value: 'north' },
		{ label: 'Southern sky', value: 'south' }
	];
	let open = $state(false);
	let region = $state<SelectItem<string>>(regions[0]);
	let visible = $state(false);
	let name = $state('');
	let applied = $state('All targets');
	let confirm: ConfirmDialog;

	async function reset() {
		try {
			await confirm.requestConfirmation({
				title: 'Reset filters?',
				message: 'Restore the default region and include targets below the horizon.',
				confirmText: 'Reset filters'
			});
			region = regions[0];
			visible = false;
			name = '';
		} catch (error) {
			if (error !== USER_CANCELED) throw error;
		}
	}

	function apply(close: () => void) {
		applied = [name.trim(), region.label, visible && 'Above horizon'].filter(Boolean).join(' · ');
		close();
	}
</script>

<Button label="Open filters" onclick={() => (open = true)} />
<p role="status">{applied}</p>

<Drawer bind:open title="Observation filters" description="Limit targets by region and visibility.">
	<div class="filters">
		<Select label="Region" options={regions} bind:value={region} />
		<Toggle label="Above horizon only" bind:checked={visible} />
		<Popover label="Filter details" sheet>
			{#snippet trigger({ toggle, open, id })}
				<Button
					label="Filter details"
					variant="secondary"
					aria-haspopup="dialog"
					aria-controls={open ? id : undefined}
					aria-expanded={open}
					onclick={toggle}
				/>
			{/snippet}
			{#snippet children({ close })}
				<div class="details">
					<Input label="Filter name" bind:value={name} />
					<Button label="Done" onclick={close} />
				</div>
			{/snippet}
		</Popover>
		<Button label="Reset filters" variant="ghost" onclick={reset} />
	</div>
	{#snippet actions({ close })}
		<Button label="Cancel" variant="secondary" onclick={close} />
		<Button label="Apply filters" onclick={() => apply(close)} />
	{/snippet}
</Drawer>
<ConfirmDialog bind:this={confirm} />

<style lang="sass">
.filters
	display: grid
	gap: var(--spacing)
	--button-width: auto
	justify-items: start

.details
	display: grid
	gap: var(--spacing)
	min-width: min(16rem, 100%)

p
	color: var(--hint-color)
</style>
