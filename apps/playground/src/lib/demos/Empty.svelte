<script lang="ts">
	import { Button, EmptyState, List } from '@alis-is/starlight';
	let tracked = $state<string[]>([]);
</script>

<div class="boxed">
	<List items={tracked} searchable={false} onremove={() => (tracked = [])}>
		{#snippet empty()}
			<EmptyState
				title="No objects tracked"
				description="Track an object to find it again before your next observation."
			>
				<Button
					text="Track Saturn"
					variant="secondary"
					style="--button-width: auto"
					onclick={() => (tracked = ['Saturn'])}
				/>
			</EmptyState>
		{/snippet}
	</List>
</div>
