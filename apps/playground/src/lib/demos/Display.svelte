<script lang="ts">
	import { asset } from '$app/paths';
	import { Breadcrumbs, Separator, Avatar } from '@alis-is/starlight';
</script>

<div class="stack">
	<Breadcrumbs
		items={[{ label: 'Home', href: '#' }, { label: 'Library', href: '#' }, { label: 'Components' }]}
	/>

	<Separator />

	<div class="row" style="align-items: center; gap: var(--spacing)">
		<Avatar name="Ada Lovelace" />
		<Avatar name="Grace Hopper" />
		<Avatar src={asset('mark.svg')} alt="Starlight" />
		<Separator vertical />
		<Avatar name="Katherine Johnson" size="3.5rem" />
	</div>
</div>
