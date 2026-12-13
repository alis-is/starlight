<script lang="ts">
	import { Button, Skeleton, Avatar } from '@alis-is/starlight';
	let loading = $state(true);
</script>

<div class="row" style="margin-bottom: var(--spacing)">
	<Button label={loading ? 'Show content' : 'Show skeleton'} onclick={() => (loading = !loading)} />
</div>
<div class="profile">
	<Skeleton {loading} circle width="3rem">
		<Avatar name="Katherine Johnson" size="3rem" />
	</Skeleton>
	<div>
		<Skeleton {loading} width="45%"><strong>Katherine Johnson</strong></Skeleton>
		<Skeleton {loading} width="70%">Mathematician</Skeleton>
		<Skeleton {loading} width="55%"><span>Orbital mechanics</span></Skeleton>
	</div>
</div>

<style lang="sass">
.profile
	display: grid
	grid-template-columns: 3rem minmax(0, 1fr)
	align-items: center
	gap: max(.75rem, var(--spacing))
	max-width: 28rem
	overflow-wrap: anywhere

	span
		font-size: .875rem
		color: var(--hint-color)
</style>
