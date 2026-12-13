<script lang="ts">
	import {
		Button,
		CheckBox,
		FileInput,
		Input,
		NumberInput,
		PinInput,
		Radio,
		RadioGroup,
		Slider,
		Textarea,
		Toggle
	} from '@alis-is/starlight';

	const formId = $props.id();
	let title = $state('Vega');
	let notes = $state('Look north');
	let brightness = $state(60);
	let plan = $state('team');
	let delivery = $state<string | undefined>('email');
	let weekly = $state(true);
	let alerts = $state(false);
	let files = $state<FileList>();
	let submitted = $state('');
	let formattedSubmission = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		submitted = Array.from(
			new FormData(event.currentTarget),
			([name, value]) => `${name} = ${typeof value === 'string' ? value : value.name}`
		).join('\n');
	}

	function submitFormatted(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		formattedSubmission = Array.from(new FormData(event.currentTarget).values()).join(' · ');
	}
</script>

<form id={formId} aria-label="Observing preferences" class="stack" onsubmit={submit}>
	<div class="field-grid">
		<Input
			label="Observing target"
			name="target"
			defaultValue="Orion"
			bind:value={title}
			required
		/>
		<Input label="Reference code" name="reference" defaultValue="SKY" disabled />
	</div>
	<Textarea
		label="Observing notes"
		name="notes"
		defaultValue="Clear skies"
		bind:value={notes}
		rows={2}
	/>
	<div class="field-grid">
		<Slider
			label="Chart brightness"
			name="brightness"
			defaultValue={30}
			bind:value={brightness}
			showValue
		/>
		<div class="row">
			<Radio label="Email delivery" name="delivery" value="email" bind:group={delivery} />
			<Radio label="Printed copy" name="delivery" value="print" bind:group={delivery} />
		</div>
	</div>
	<div class="field-grid">
		<CheckBox label="Weekly reports" name="weekly" value="summary" bind:checked={weekly} />
		<Toggle label="Weather alerts" name="alerts" defaultChecked bind:checked={alerts} />
	</div>
	<FileInput label="Attach an observing log" name="log" bind:value={files} />
</form>
<div class="field-grid">
	<Input label="Time zone" name="zone" form={formId} defaultValue="UTC" />
	<RadioGroup
		label="Observing plan"
		name="plan"
		form={formId}
		defaultValue="personal"
		bind:value={plan}
		orientation="horizontal"
		options={[
			{ label: 'Personal plan', value: 'personal' },
			{ label: 'Team plan', value: 'team' }
		]}
	/>
</div>
<div class="row">
	<Button type="submit" form={formId} label="Submit preferences" />
	<Button type="reset" form={formId} label="Reset preferences" variant="secondary" />
</div>
<p class="result" data-testid="native-form-values">
	Current values · {title}, {notes}, {brightness}, {plan}, {delivery ?? 'no delivery'}, {weekly
		? 'weekly'
		: 'no weekly reports'},
	{alerts ? 'alerts' : 'no alerts'}, {files?.length ?? 0}
	{files?.length === 1 ? 'file' : 'files'}
</p>
{#if submitted}
	<pre
		class="result"
		aria-label="Submitted preferences"
		data-testid="native-form-submission">{submitted}</pre>
{/if}
<form aria-label="Formatted inputs" class="stack" onsubmit={submitFormatted}>
	<div class="field-grid">
		<NumberInput label="Exposure time" name="exposure" value={12.5} defaultValue={8} min={0} />
		<PinInput label="Access code" name="accessCode" value="241680" defaultValue="000000" />
	</div>
	<div class="row">
		<Button type="submit" label="Submit formatted values" />
		<Button type="reset" label="Reset formatted values" variant="secondary" />
	</div>
	{#if formattedSubmission}
		<output aria-label="Submitted formatted values">{formattedSubmission}</output>
	{/if}
</form>

<style>
	pre {
		white-space: pre-wrap;
	}
</style>
