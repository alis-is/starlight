<script lang="ts">
	import './input.css';
	import type { Snippet } from 'svelte';
	import Popover from '../components/Popover.svelte';
	import FieldMessage from './FieldMessage.svelte';
	import PickerTrigger from './PickerTrigger.svelte';
	import TimeTextInput, { type TimeFieldEntry } from './TimeTextInput.svelte';

	interface Props {
		id?: string;
		class?: string;
		label: string;
		popupLabel: string;
		hint?: string;
		disabled?: boolean;
		required?: boolean;
		invalid?: boolean;
		form?: string;
		calendar?: boolean;
		description?: string;
		fields: TimeFieldEntry[];
		open?: boolean;
		onentryopen?: (index: number) => void;
		onclose?: () => void;
		onreset?: () => void;
		children: Snippet;
	}

	const uid = $props.id();
	let {
		id = uid,
		class: klass = '',
		label,
		popupLabel,
		hint = '',
		disabled = false,
		required = false,
		invalid = false,
		form,
		calendar,
		description,
		fields,
		open = $bindable(false),
		onentryopen,
		onclose,
		onreset,
		children
	}: Props = $props();

	const hintId = `${uid}-hint`;
	const labelId = `${uid}-label`;
	const messages = $state<string[]>([]);
	const error = $derived(messages.find(Boolean));
	const describedBy = $derived(
		[description, (error || hint) && hintId].filter(Boolean).join(' ') || undefined
	);

	$effect(() => {
		if (disabled) open = false;
	});

	function reset() {
		open = false;
		onreset?.();
	}
</script>

<div class="sl-field {klass}" class:disabled class:invalid={invalid || !!error}>
	<Popover bind:open label={popupLabel} {onclose} sheet style="--popover-padding: 0">
		{#snippet trigger({ toggle, open: expanded, id: popupId })}
			<div class="sl-control sl-input sl-picker time-control" class:calendar>
				<div class="sl-field-content">
					{#if label}
						<label class="sl-field-label" id={labelId} for={id}>{label}</label>
					{/if}
					<div class="time-value-row">
						<div
							class="time-entries"
							role={fields.length > 1 ? 'group' : undefined}
							aria-labelledby={fields.length > 1 && label ? labelId : undefined}
						>
							{#each fields as entry, index (index)}
								{#if index > 0}
									<span class="time-separator" aria-hidden="true">–</span>
								{/if}
								<TimeTextInput
									id={index === 0 ? id : `${uid}-${index}`}
									{entry}
									bind:message={messages[index]}
									{form}
									{disabled}
									{required}
									description={describedBy}
									open={() => {
										onentryopen?.(index);
										if (!expanded) toggle();
									}}
									close={expanded ? toggle : undefined}
									onreset={index === 0 ? reset : undefined}
								/>
							{/each}
						</div>
						<PickerTrigger
							{calendar}
							label={popupLabel}
							{expanded}
							controls={popupId}
							{disabled}
							{toggle}
						/>
					</div>
				</div>
			</div>
		{/snippet}
		{@render children()}
	</Popover>
	<FieldMessage id={hintId} message={error || hint} invalid={invalid || !!error} />
</div>

<style lang="sass">
.sl-field
	container-type: inline-size

.time-control
	&:has(:global(.time-text:is([aria-invalid="true"], :user-invalid)))
		--input-focus-color: var(--error-color)
		border-color: var(--error-color)

	.sl-field-content
		padding-inline-end: calc(var(--input-horizontal-spacing) / 2)

	&.calendar
		@container (max-width: 16rem)
			.sl-field-content
				display: grid
				grid-template-columns: minmax(0, 1fr) max-content
				align-items: center

			.time-value-row
				display: contents

			.time-entries
				grid-area: 2 / 1 / 3 / -1

			:global(.picker-trigger)
				grid-area: 1 / 2

.time-value-row
	display: flex
	align-items: center
	gap: .25em

.time-entries
	display: flex
	align-items: baseline
	flex: 1
	min-inline-size: 0
	gap: .35em

	&[role="group"]
		@container (max-width: 16rem)
			flex-direction: column
			align-items: stretch

			.time-separator
				display: none

	&:dir(rtl) :global(.time-text)
		text-align: right

.time-separator
	flex: none
	color: var(--hint-color)

</style>
