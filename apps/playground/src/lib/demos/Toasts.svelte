<script lang="ts">
	import { Button, Toaster, toast } from '@alis-is/starlight';
</script>

<div class="row">
	<Button variant="secondary" label="Info" onclick={() => toast.info('Just so you know.')} />
	<Button
		variant="secondary"
		label="Success"
		onclick={() => toast.success('Saved!', { title: 'Done' })}
	/>
	<Button variant="secondary" label="Warning" onclick={() => toast.warning('Careful with that.')} />
	<Button
		variant="secondary"
		label="Error"
		onclick={() => toast.error('That failed.', { title: 'Oops' })}
	/>
	<Button
		variant="secondary"
		label="Persistent"
		onclick={() => toast.info('Waiting for review.', { duration: 0 })}
	/>
	<Button
		variant="secondary"
		label="Archive draft"
		onclick={() =>
			toast.info('Draft archived.', {
				action: { label: 'Undo', onclick: () => toast.success('Draft restored.') }
			})}
	/>
</div>
<Toaster showProgress />
