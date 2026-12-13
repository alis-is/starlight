<script lang="ts">
	import {
		CheckBox,
		Toggle,
		Input,
		Textarea,
		Select,
		RadioGroup,
		Slider,
		FileInput,
		type SelectItem
	} from '@alis-is/starlight';
	import { ShieldAltIcon } from '@alis-is/starlight/la';
	let checked = $state(true);
	let toggled = $state(false);
	let plan = $state('pro');
	let volume = $state(60);
	let files = $state<FileList | undefined>(undefined);
	const fileNames = $derived(
		files
			? Array.from(files)
					.map((f) => f.name)
					.join(', ')
			: ''
	);
	let name = $state('');
	let age = $state<number | string>(30);
	let email = $state('');
	let bio = $state('');
	const emailRule = (v: string) => !v || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) || 'Invalid email';
	let fruit = $state<SelectItem | undefined>(undefined);
	const fruitOptions: SelectItem[] = [
		{ label: 'Apple', value: 'apple' },
		{ label: 'Banana', value: 'banana' },
		{ label: 'Cherry', value: 'cherry' }
	];

	const countries: SelectItem[] = ['Austria', 'Canada', 'France', 'Japan', 'Slovakia'].map(
		(label) => ({
			label,
			value: label,
			disabled: label === 'France'
		})
	);
</script>

<div class="stack">
	<div class="field-grid">
		<Input
			label="Name"
			clearable
			characterCount
			maxlength={40}
			bind:value={name}
			placeholder="Alex Morgan"
			hint="Shown on your profile"
		/>
		<Input label="Age" type="number" bind:value={age} min={0} hint="In years" />
		<Input
			label="Email"
			bind:value={email}
			rules={[emailRule]}
			success={!!email}
			placeholder="name@example.com"
			hint="Used for account updates"
		/>
	</div>
	<div class="field-grid">
		<Select label="Fruit" placeholder="Choose a fruit" options={fruitOptions} bind:value={fruit} />
		<Select label="Country" placeholder="Choose a country" options={countries} searchable />
	</div>
	<div class="field-grid">
		<Input
			type="password"
			label="Password"
			placeholder="Enter a password"
			autocomplete="new-password"
			passwordStrength
		>
			{#snippet leading()}<ShieldAltIcon />{/snippet}
		</Input>
		<Input
			type="password"
			label="Confirm password"
			placeholder="Repeat your password"
			autocomplete="new-password"
			passwordToggle={false}
		/>
	</div>
	<div class="field-grid">
		<Input label="Budget" type="number" prefix="$" suffix="USD" min={0} step={0.01} />
		<Input label="Profile handle" prefix="@" maxlength={24} characterCount />
	</div>
	<Textarea
		label="Bio"
		bind:value={bio}
		autosize
		characterCount
		maxlength={240}
		placeholder="Tell us about yourself…"
	/>
	<div class="field-grid">
		<div>
			<span class="sl-field-label">Plan</span>
			<RadioGroup
				label="Plan"
				bind:value={plan}
				orientation="horizontal"
				options={[
					{ label: 'Free', value: 'free' },
					{ label: 'Pro', value: 'pro' },
					{ label: 'Team', value: 'team' }
				]}
			/>
		</div>
		<Slider label="Volume" bind:value={volume} showValue />
	</div>
	<div class="field-grid">
		<CheckBox label="Checkbox" bind:checked />
		<Toggle label="Toggle" bind:checked={toggled} />
	</div>
	<div data-testid="section-file">
		<span class="sl-field-label">Attachment</span>
		<FileInput label="Upload a file" bind:value={files} multiple />
		<p class="result">
			Files · <span data-testid="file-value">{fileNames}</span>{#if !fileNames}None{/if}
		</p>
	</div>
	<p class="result">
		Name · <span data-testid="name-value">{name || '—'}</span>
		&emsp; Fruit · <span data-testid="fruit-value">{fruit?.value ?? '—'}</span>
		&emsp; Plan · {plan}
		&emsp; Volume · {volume}
		&emsp; Checkbox · {checked ? 'On' : 'Off'}
		&emsp; Toggle · {toggled ? 'On' : 'Off'}
	</p>
</div>
