<script lang="ts">
	import { Pagination } from '@alis-is/starlight';
	let page = $state(3);
</script>

<Pagination bind:page total={124} perPage={10} />
<p class="result">Page {page}</p>
