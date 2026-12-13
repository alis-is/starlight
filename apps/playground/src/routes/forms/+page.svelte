<script lang="ts">
	import Showcase from '#lib/Showcase.svelte';
	import SampleSections from '#lib/SampleSections.svelte';
	import { Button, Menu, type SelectItem } from '@alis-is/starlight';
	import { EditIcon } from '@alis-is/starlight/la';
	let menuActionCount = $state(0);
	const menuItems: SelectItem[] = [
		{ label: 'Duplicate', value: 'dup', click: () => (menuActionCount += 1) },
		{
			label: 'Archive',
			value: 'archive',
			onclick: () => (menuActionCount += 1),
			click: () => (menuActionCount += 10)
		},
		{ label: 'Delete', value: 'delete' }
	];
	let lastMenu = $state('');
	let clickResult = $state('');
</script>

<div class="demo-page">
	<h1>Forms</h1>
	<Showcase id="buttons" title="Buttons & menu" names={['Button', 'Menu']}>
		<div class="row">
			<Button label="Primary" onclick={() => (clickResult = 'primary')} />
			<Button variant="secondary" label="Secondary" onclick={() => (clickResult = 'secondary')} />
			<Button variant="ghost" label="Ghost" onclick={() => (clickResult = 'ghost')} />
			<Button variant="destructive" label="Delete" onclick={() => (clickResult = 'delete')} />
			<Button variant="secondary" iconOnly label="Edit" onclick={() => (clickResult = 'edit')}>
				<EditIcon />
			</Button>
			<Button variant="secondary" label="Disabled" disabled />
			<Button variant="secondary" onclick={() => (clickResult = 'clicked')}>Custom child</Button>
			<div>
				<Menu items={menuItems} onselect={(i) => (lastMenu = String(i.value))}>
					{#snippet menuButtonContent()}Actions ▾{/snippet}
				</Menu>
			</div>
		</div>
		<p class="result">
			Button · <span data-testid="dialog-result">{clickResult || '—'}</span>
			&emsp; Menu ·
			<span data-testid="menu-result" data-action-count={menuActionCount}>
				{lastMenu || '—'}
			</span>
		</p>
	</Showcase>
	<Showcase
		id="inputs"
		title="Inputs & toggles"
		names={[
			'Input',
			'Password',
			'Select',
			'Textarea',
			'RadioGroup',
			'Slider',
			'CheckBox',
			'Toggle',
			'FileInput'
		]}
		demo="Inputs"
		height={54}
	/>
	<Showcase
		id="selection"
		title="Selection form"
		names={['MultiSelect']}
		demo="MultiSelectDemo"
		height={27}
	/>
	<Showcase
		id="native"
		title="Native forms"
		names={['Radio', 'NumberInput', 'PinInput']}
		demo="NativeFormDemo"
		height={58}
	/>
	<SampleSections names={['Form', 'FormField']} />
</div>
