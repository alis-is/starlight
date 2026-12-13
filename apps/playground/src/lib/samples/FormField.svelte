<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import {
		Button,
		CheckBox,
		Form,
		FormField,
		NumberInput,
		type FormSubmit
	} from '@alis-is/starlight';

	let leadDays = $state<number | null>(2);
	let saved = $state('');

	const save: FormSubmit = ({ data, values }) => {
		const channels = values.channel;
		saved = `${data.get('leadDays')} days before · ${Array.isArray(channels) ? channels.join(' and ') : channels}`;
	};
</script>

<Form
	class="reminder-form"
	aria-label="Reminder preferences"
	onsubmit={save}
	onreset={() => (saved = '')}
>
	{#snippet children(form)}
		<FormField name="leadDays" hint="Send reminders one to seven days before your appointment.">
			{#snippet children(field)}
				<NumberInput
					{...field.input}
					label="Days in advance"
					min={1}
					max={7}
					required
					defaultValue={2}
					bind:value={
						() => leadDays,
						(value) => {
							leadDays = value;
							field.update();
						}
					}
				/>
			{/snippet}
		</FormField>
		<FormField
			name="channel"
			label="Reminder channels"
			group
			hint="Choose one or both."
			validate={(value) => (value ? undefined : 'Choose at least one reminder channel.')}
		>
			{#snippet children(field)}
				<CheckBox
					label="Email"
					name={field.input.name}
					value="email"
					aria-describedby={field.input['aria-describedby']}
					aria-invalid={field.input['aria-invalid']}
				/>
				<CheckBox
					label="Text message"
					name={field.input.name}
					value="text message"
					aria-describedby={field.input['aria-describedby']}
					aria-invalid={field.input['aria-invalid']}
				/>
			{/snippet}
		</FormField>
		<div class="actions">
			<Button type="submit" label="Save reminders" --button-width="auto" />
			<Button type="reset" label="Reset" variant="secondary" --button-width="auto" />
		</div>
		<span class="result" role="status" aria-label="Reminder result">
			{saved || (form.dirty ? 'Unsaved changes' : 'No unsaved changes')}
		</span>
	{/snippet}
</Form>

<style>
	:global(.reminder-form) {
		display: grid;
		gap: 0.75rem;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.result {
		color: var(--hint-color);
		font-size: 0.875rem;
	}
</style>
