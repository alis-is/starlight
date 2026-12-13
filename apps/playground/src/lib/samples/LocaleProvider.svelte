<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { LocaleProvider, DatePicker, Pagination, SegmentedControl } from '@alis-is/starlight';

	let locale = $state('sk-SK');
	const slovak = {
		Date: 'Dátum',
		'Choose date': 'Vybrať dátum',
		Today: 'Dnes',
		Clear: 'Vymazať',
		'Previous month': 'Predošlý mesiac',
		'Next month': 'Ďalší mesiac',
		'Choose month and year': 'Vybrať mesiac a rok',
		Month: 'Mesiac',
		Year: 'Rok',
		'Enter a valid date.': 'Zadajte platný dátum.',
		Pagination: 'Stránkovanie',
		'Previous page': 'Predošlá strana',
		'Next page': 'Ďalšia strana',
		'Go to page': 'Prejsť na stranu',
		Go: 'Prejsť',
		'of {limit}': 'z {limit}',
		'Page {page} of {limit}': 'Strana {page} z {limit}',
		'Enter a whole page number from {first} to {limit}.':
			'Zadajte celé číslo strany od {first} do {limit}.'
	};
</script>

<SegmentedControl
	label="Language"
	bind:value={locale}
	options={[
		{ value: 'sk-SK', label: 'Slovenčina' },
		{ value: 'en-US', label: 'English' }
	]}
/>
<div lang={locale}>
	<LocaleProvider {locale} messages={locale === 'sk-SK' ? slovak : undefined}>
		<DatePicker defaultValue="2026-08-12" />
		<Pagination pageCount={10000} showPageEntry />
	</LocaleProvider>
</div>

<style>
	div {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
		width: 100%;
	}
</style>
