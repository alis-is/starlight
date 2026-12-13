<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, Input } from '@alis-is/starlight';

	let submitted = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		submitted = Array.from(data.values()).filter(Boolean).join(' · ');
	}
</script>

<form aria-label="Schedule an appointment" onsubmit={submit}>
	<div class="fields">
		<Input type="email" label="Contact email" name="email" autocomplete="email" required />
		<Input type="url" label="Website" name="website" autocomplete="url" />
		<Input type="tel" label="Phone" name="phone" autocomplete="tel" />
		<Input type="search" label="Search query" name="search" enterkeyhint="search" clearable />
		<Input type="date" label="Date" name="date" />
		<Input type="time" label="Time" name="time" />
		<Input type="month" label="Month" name="month" />
		<Input type="week" label="Week" name="week" />
		<Input type="datetime-local" label="Local date and time" name="datetime" />
	</div>
	<div class="actions">
		<Button type="submit" label="Save details" --button-width="auto" />
		<Button type="reset" label="Reset details" variant="secondary" --button-width="auto" />
	</div>
	{#if submitted}<output aria-label="Saved details">{submitted}</output>{/if}
</form>

<style>
	form {
		display: grid;
		gap: 0.75rem;
	}

	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
		gap: 0.75rem;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	output {
		color: var(--hint-color);
		font-size: 0.875rem;
		overflow-wrap: anywhere;
	}
</style>
