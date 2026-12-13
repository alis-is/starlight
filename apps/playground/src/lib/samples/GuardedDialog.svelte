<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, CustomDialog, Input } from '@alis-is/starlight';

	let open = $state(false);
	let saved = $state('Winter observations');
	let draft = $state('');

	function edit() {
		draft = saved;
		open = true;
	}
</script>

<Button label="Edit collection" onclick={edit} />
<p role="status">{saved}</p>

<CustomDialog
	bind:open
	title="Edit collection"
	dirty={draft !== saved}
	persistent={false}
	onsubmit={async (data) => {
		saved = String(data.get('title'));
	}}
>
	<Input label="Collection title" name="title" bind:value={draft} required />
</CustomDialog>

<style lang="sass">
p
	color: var(--hint-color)
</style>
