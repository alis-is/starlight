<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, FileInput, Toggle } from '@alis-is/starlight';

	let files = $state<FileList>();
	let simulateFailure = $state(false);
	let result = $state('');
	const formId = $props.id();

	function upload(
		file: File,
		{ signal, onProgress }: { signal: AbortSignal; onProgress: (percent: number) => void }
	) {
		return new Promise<void>((resolve, reject) => {
			let percent = 0;
			const timer = setInterval(() => {
				percent += 20;
				onProgress(percent);
				if (percent < 100) return;
				clearInterval(timer);
				signal.removeEventListener('abort', abort);
				if (simulateFailure) reject(new Error('Upload failed for ' + file.name + '.'));
				else resolve();
			}, 150);
			function abort() {
				clearInterval(timer);
				reject(signal.reason);
			}
			signal.addEventListener('abort', abort, { once: true });
		});
	}
</script>

<form
	id={formId}
	aria-label="Attachments"
	onsubmit={(event) => {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		result = data
			.getAll('attachment')
			.map((file) => (file as File).name)
			.join(', ');
	}}
	onreset={() => (result = '')}
></form>

<div class="upload-example">
	<FileInput
		form={formId}
		name="attachment"
		label="Attach images"
		hint="Choose or drop up to three PNG or JPEG files, each up to 2 MB."
		accept="image/png,image/jpeg"
		maxSize={2_000_000}
		maxFiles={3}
		bind:value={files}
		multiple
		required
		previews
		{upload}
	/>
	<Toggle label="Simulate an upload failure" bind:checked={simulateFailure} />
	<div class="actions">
		<Button type="reset" form={formId} label="Reset" variant="secondary" />
		<Button type="submit" form={formId} label="Submit attachments" />
	</div>
	{#if result}<p role="status">{result}</p>{/if}
</div>

<style lang="sass">
.upload-example
	display: grid
	gap: var(--spacing)

.actions
	display: flex
	flex-wrap: wrap
	gap: var(--spacing-f2)
	--button-width: auto

p
	margin: 0
	color: var(--hint-color)
</style>
