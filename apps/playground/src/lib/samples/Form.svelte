<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import {
		Button,
		Form,
		FormField,
		Input,
		type FormSubmit,
		type FormValidator
	} from '@alis-is/starlight';

	let result = $state('');
	let action = $state('create');

	const compareEmail: FormValidator = ({ email, confirmation }) =>
		confirmation && email !== confirmation ? { confirmation: 'Email addresses must match.' } : {};

	function wait(ms: number, signal: AbortSignal) {
		return new Promise<void>((resolve) => {
			const timer = setTimeout(finish, ms);
			signal.addEventListener('abort', finish, { once: true });
			function finish() {
				clearTimeout(timer);
				signal.removeEventListener('abort', finish);
				resolve();
			}
		});
	}

	const create: FormSubmit = async ({ data, values, signal }) => {
		await wait(350, signal);
		if (signal.aborted) return;
		if (data.get('intent') === 'draft') {
			result = values.address ? `Draft saved for ${values.address}.example.com` : 'Draft saved';
			return;
		}
		if (data.get('email') === 'blocked@example.com') {
			return { errors: { email: 'This email cannot create a workspace.' } };
		}
		if (values.intent === 'create') result = `Created ${values.address}.example.com`;
	};
</script>

<Form
	class="workspace-form"
	aria-label="Create workspace"
	validate={compareEmail}
	debounce={180}
	onsubmit={create}
	onreset={() => (result = '')}
>
	{#snippet children(form)}
		<FormField
			name="address"
			hint="Use lowercase letters, numbers and hyphens. Try starlight to see an unavailable address."
			validateAsync={async (value, _, signal) => {
				await wait(300, signal);
				if (!signal.aborted && value === 'starlight') return 'This workspace address is taken.';
			}}
		>
			{#snippet children(field)}
				<Input
					{...field.input}
					label="Workspace address"
					suffix=".example.com"
					placeholder="northstar"
					pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
					required
				/>
				{#if field.validating}<span class="sl-field-hint" role="status">
						Checking availability…
					</span>{/if}
			{/snippet}
		</FormField>
		<FormField name="email" label="Email address">
			{#snippet children(field)}
				<input {...field.input} class="sl-control" type="email" autocomplete="email" required />
			{/snippet}
		</FormField>
		<FormField name="confirmation" label="Confirm email address">
			{#snippet children(field)}
				<input {...field.input} class="sl-control" type="email" required />
			{/snippet}
		</FormField>
		<div class="actions">
			<Button
				type="submit"
				name="intent"
				value="create"
				label="Create workspace"
				onclick={() => (action = 'create')}
				loading={form.submitting && action === 'create'}
				disabled={form.submitting && action !== 'create'}
				--button-width="auto"
			/>
			<Button
				type="submit"
				name="intent"
				value="draft"
				formnovalidate
				label="Save draft"
				variant="secondary"
				onclick={() => (action = 'draft')}
				loading={form.submitting && action === 'draft'}
				disabled={form.submitting && action !== 'draft'}
				--button-width="auto"
			/>
			<Button type="reset" label="Reset" variant="secondary" --button-width="auto" />
		</div>
		<span class="result" role="status" aria-label="Workspace result">
			{result || (form.dirty ? 'Unsaved changes' : 'No unsaved changes')}
		</span>
	{/snippet}
</Form>

<details>
	<summary>Native submission</summary>
	<Form class="workspace-form" aria-label="Open an example">
		{#snippet children(form)}
			<FormField
				name="example"
				label="Example name"
				hint="Enter Form or FormField."
				validateAsync={async (value, _, signal) => {
					await wait(300, signal);
					if (!signal.aborted && value !== 'Form' && value !== 'FormField') {
						return 'Choose an available example.';
					}
				}}
			>
				{#snippet children(field)}
					<input {...field.input} class="sl-control" required />
				{/snippet}
			</FormField>
			<div class="actions">
				<Button
					type="submit"
					name="preview"
					value="1"
					formaction="/examples"
					label="Open preview"
					loading={form.submitting}
					--button-width="auto"
				/>
			</div>
		{/snippet}
	</Form>
</details>

<style>
	:global(.workspace-form) {
		display: grid;
		gap: 0.75rem;
	}

	details {
		margin-block-start: 1rem;
		text-align: start;
	}

	details[open] summary {
		margin-block-end: 0.75rem;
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
