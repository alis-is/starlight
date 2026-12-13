<script lang="ts">
	import { Badge, Toggle } from '@alis-is/starlight';
	import '@alis-is/starlight/core.sass';

	let paid = $state(false);
</script>

<div class="invoice">
	<div class="status" aria-live="polite">
		<strong>Invoice #1042</strong>
		<Badge variant={paid ? 'success' : 'warning'}>{paid ? 'Paid' : 'Due'}</Badge>
	</div>
	<Toggle label="Mark as paid" bind:checked={paid} />
</div>

<style>
	.invoice {
		display: grid;
		gap: var(--spacing);
	}

	.status {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--spacing-f2);
	}
</style>
