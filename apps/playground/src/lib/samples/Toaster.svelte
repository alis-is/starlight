<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, Toaster, dismissToast, toast } from '@alis-is/starlight';
	import { onDestroy } from 'svelte';

	let archived = $state(false);
	let notice: number | undefined;

	function dismissNotice() {
		if (notice !== undefined) dismissToast(notice);
	}

	function restoreDraft() {
		archived = false;
		dismissNotice();
		notice = toast.success('Draft restored.');
	}

	function archiveDraft() {
		archived = true;
		dismissNotice();
		notice = toast.info('Draft moved to your archive.', {
			action: { label: 'Undo', onclick: restoreDraft }
		});
	}

	onDestroy(dismissNotice);
</script>

<Button
	type="button"
	label={archived ? 'Restore draft' : 'Archive draft'}
	onclick={archived ? restoreDraft : archiveDraft}
	--button-width="auto"
/>

<Toaster showProgress />
