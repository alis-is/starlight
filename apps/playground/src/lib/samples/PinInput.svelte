<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, PinInput } from '@alis-is/starlight';

	const formId = $props.id();
	let code = $state('');
	let submitted = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		submitted = String(new FormData(event.currentTarget).get('verification'));
	}
</script>

<div class="example">
	<PinInput
		label="Verification code"
		name="verification"
		form={formId}
		bind:value={code}
		required
		hint="Enter the six-digit code from your authenticator."
	/>
	<form id={formId} aria-label="Verify your code" onsubmit={submit}>
		<Button type="submit" label="Verify code" --button-width="auto" />
		<Button type="reset" label="Reset code" variant="secondary" --button-width="auto" />
	</form>
	{#if submitted}<output aria-label="Verification result">Submitted {submitted}</output>{/if}
</div>

<style>
	.example {
		display: grid;
		gap: 0.75rem;
	}

	form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	output {
		color: var(--hint-color);
		font-size: 0.875rem;
	}
</style>
