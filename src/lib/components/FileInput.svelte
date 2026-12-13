<script lang="ts">
	import { onDestroy, tick, untrack } from 'svelte';
	import { RowKeys } from '../internal/row-keys.ts';
	import FileUpload from '../icons/file-upload.svelte';
	import { syncFormReset } from '../internal/form-reset.ts';
	import { withExits } from '../internal/with-exits.svelte.ts';
	import { array_to_file_list, validate } from '../internal/util.ts';
	import {
		formatFileSize,
		imagePreview,
		selectFiles,
		type RejectedFile
	} from '../internal/file-selection.ts';
	import { FileUploads, type FileUploadHandler } from '../internal/file-uploads.svelte.ts';
	import { getLocale } from '../internal/locale.ts';
	import type { ValidationRules } from '../types.ts';
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'type' | 'value'> {
		value?: FileList | undefined;
		label?: string;
		invalid?: boolean;
		hint?: string;
		rules?: ValidationRules;
		/** Show image thumbnails and file sizes. */
		previews?: boolean;
		/** Maximum size per file, in bytes. */
		maxSize?: number;
		maxFiles?: number;
		/** Start an upload for each selected file. Report progress from 0 to 100. */
		upload?: FileUploadHandler;
	}

	const uid = $props.id();
	const i18n = getLocale();
	let {
		id = uid,
		value = $bindable(undefined),
		label = '',
		invalid = false,
		disabled = false,
		hint,
		rules = [],
		multiple = false,
		required = false,
		accept,
		previews = false,
		maxSize,
		maxFiles,
		upload,
		onchange,
		'aria-describedby': describedBy,
		'aria-invalid': ariaInvalid,
		...rest
	}: Props = $props();

	const validation = $derived(validate(value, rules));
	const hintText = $derived(hint ?? i18n.text('Click or drag files here to upload.'));
	const invalidHint = $derived(
		invalid
			? hint || i18n.text('Check your file selection.')
			: validation === true
				? ''
				: validation
	);
	let rejected = $state<RejectedFile[]>([]);
	let notifying = false;

	const keys = new RowKeys();
	const selectedFiles = $derived(keys.rows<File>(value ?? []));
	let uploads = $state.raw<FileUploads>();
	const hasDetails = $derived(previews || !!upload);
	const hasFiles = $derived(selectedFiles.length > 0);
	const countText = $derived(
		selectedFiles.length === 1
			? i18n.text('1 file selected')
			: i18n.text('{count} files selected', { count: selectedFiles.length })
	);
	const showHint = $derived(
		!disabled && !hasFiles && !invalidHint && rejected.length === 0 && !!hintText
	);
	const hintId = uid + '-hint';
	let fileList = $state<HTMLUListElement>();

	// Capture the visible positions before the keyed list updates, including in-flight reflows.
	$effect.pre(() => {
		const rows = selectedFiles;
		const list = untrack(() => fileList);
		if (!rows.length || !list?.children.length) return;
		if (parseFloat(getComputedStyle(list).getPropertyValue('--_file-duration')) === 0) return;

		const moving: { node: HTMLElement; from: DOMRect }[] = [];
		const leaving: { node: HTMLElement; from: DOMRect }[] = [];
		const bounds = list.getBoundingClientRect();
		for (const node of list.querySelectorAll<HTMLElement>('.file-item:not([inert])')) {
			const group = visibleFiles.exiting(Number(node.dataset.fileKey)) ? leaving : moving;
			group.push({ node, from: node.getBoundingClientRect() });
		}
		for (const { node, from } of leaving) {
			node.style.inset = from.top - bounds.top + 'px auto auto ' + (from.left - bounds.left) + 'px';
			node.style.width = from.width + 'px';
			node.style.height = from.height + 'px';
		}

		let current = true;
		void tick().then(() => {
			if (current && list.isConnected) reflow(list, moving);
		});
		return () => {
			current = false;
		};
	});

	const visibleFiles = withExits(
		() => selectedFiles,
		(row) => row.uid,
		() => hasFiles
	);

	$effect(() => {
		const handler = upload;
		if (!handler) {
			untrack(() => uploads?.sync([], undefined));
			return;
		}
		const rows = selectedFiles;
		untrack(() => (uploads ??= new FileUploads()).sync(rows, handler));
	});

	onDestroy(() => uploads?.sync([], undefined));

	function uploadStatus(uid: number) {
		let task: ReturnType<FileUploads['uploads']['get']>;
		return (exiting: boolean | undefined) => {
			// An upload stops immediately when removed. Keep its last status visible during the exit.
			if (!exiting) task = uploads?.uploads.get(uid);
			return task;
		};
	}

	let input_wrap: HTMLDivElement;
	async function removeFile(index: number, uid: number, button: HTMLButtonElement) {
		if (isDisabled() || selectedFiles[index]?.uid !== uid) return;
		const next = selectedFiles.filter((_, i) => i !== index);
		const nextValue = next.length ? array_to_file_list(next.map((entry) => entry.it)) : undefined;
		const { it } = selectedFiles[index];
		keys.remove(it, uid);
		uploads?.remove(uid);
		rejected = [];

		const { ownerDocument } = button;
		const restoreFocus = ownerDocument.activeElement === button;
		publishFiles(nextValue, true);
		if (!restoreFocus) return;

		await tick();
		if (
			isDisabled() ||
			!input_wrap?.isConnected ||
			(ownerDocument.activeElement !== button && ownerDocument.activeElement !== ownerDocument.body)
		)
			return;
		const remaining = input_wrap.querySelectorAll<HTMLButtonElement>(
			'.file-item:not([inert]) .file-remove:enabled'
		);
		(remaining[Math.min(index, remaining.length - 1)] ?? input_wrap).focus();
	}

	function reflow(list: HTMLUListElement, moving: { node: HTMLElement; from: DOMRect }[]) {
		const items = moving.filter(({ node }) => node.isConnected && !node.inert);
		if (!items.length) return;

		// Measure the settled layout before applying the previous visual positions.
		list.dataset.reflow = '';
		for (const { node } of items) node.style.removeProperty('--_file-offset');
		const offsets = items.map(({ node, from }) => {
			const to = node.getBoundingClientRect();
			const x = from.left - to.left;
			const y = from.top - to.top;
			return { node, x, y };
		});
		for (const { node, x, y } of offsets) {
			if (x || y) node.style.setProperty('--_file-offset', `translate(${x}px, ${y}px)`);
		}
		// Commit the offsets with transitions disabled before letting CSS animate to rest.
		if (offsets.length) void list.offsetWidth;
		delete list.dataset.reflow;
		for (const { node } of offsets) node.style.removeProperty('--_file-offset');
	}

	let input_element: HTMLInputElement;
	$effect(() => {
		if (!input_element) return;
		if (value) {
			if (input_element.files !== value) input_element.files = value;
		} else if (input_element.value) input_element.value = '';
		input_element.setCustomValidity(invalidHint);
	});

	function isDisabled() {
		return disabled || (input_element?.matches(':disabled') ?? false);
	}

	function publishFiles(files: FileList | undefined, notify = false) {
		if (files?.length) input_element.files = files;
		else input_element.value = '';
		value = files?.length ? input_element.files! : undefined;
		if (!notify) return;
		notifying = true;
		try {
			input_element.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
			input_element.dispatchEvent(new Event('change', { bubbles: true }));
		} finally {
			notifying = false;
		}
	}

	function receiveFiles(files: FileList, notify = false) {
		const selection = selectFiles(files, { accept, multiple, maxFiles, maxSize });
		rejected = selection.rejected;
		publishFiles(
			selection.rejected.length ? array_to_file_list(selection.accepted) : files,
			notify
		);
	}

	function internal_input_value_change(e: Event & { currentTarget: HTMLInputElement }) {
		if (!notifying && !isDisabled() && input_element.files) receiveFiles(input_element.files);
		onchange?.(e);
	}

	function resetFiles(input: HTMLInputElement) {
		rejected = [];
		uploads?.sync([], undefined);
		value = input.files?.length ? input.files : undefined;
	}

	function rejectionText({ file, reason }: RejectedFile) {
		if (reason === 'size')
			return i18n.text('{file} is larger than {size}.', {
				file: file.name,
				size: formatFileSize(maxSize ?? 0, i18n.locale)
			});
		if (reason === 'type')
			return i18n.text('{file} is an unsupported file type.', { file: file.name });
		return i18n.text('{file} exceeds the selection limit of {count}.', {
			file: file.name,
			count: multiple ? (maxFiles ?? 1) : Math.min(maxFiles ?? 1, 1)
		});
	}

	let drop_active = $state(false);
	function ondragover(e: DragEvent) {
		if (!e.dataTransfer?.types.includes('Files')) return;
		e.preventDefault();
		e.stopPropagation();
		drop_active = !isDisabled() && (e.dataTransfer?.types.includes('Files') ?? false);
		if (e.dataTransfer) e.dataTransfer.dropEffect = drop_active ? 'copy' : 'none';
	}
	function ondragleave(e: DragEvent) {
		if (e.relatedTarget instanceof Node && input_wrap.contains(e.relatedTarget)) return;
		drop_active = false;
	}
	function ondrop(e: DragEvent) {
		drop_active = false;
		if (!e.dataTransfer?.files.length) return;
		e.preventDefault();
		e.stopPropagation();
		if (!isDisabled()) receiveFiles(e.dataTransfer.files, true);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.target !== input_wrap || isDisabled() || (event.key !== 'Enter' && event.key !== ' '))
			return;
		event.preventDefault();
		input_element.click();
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (The group forwards activation keys to the picker after the last removal restores focus.) -->
<div
	bind:this={input_wrap}
	role="group"
	aria-label={i18n.text('File picker')}
	tabindex="-1"
	class="input-wrap"
	class:with-details={hasDetails}
	class:drop-zone-active={drop_active && !disabled}
	{ondragover}
	ondragenter={ondragover}
	{ondragleave}
	ondragend={() => (drop_active = false)}
	{ondrop}
	{onkeydown}
>
	<input
		bind:this={input_element}
		{id}
		use:syncFormReset={resetFiles}
		aria-label={label || i18n.text('Choose files')}
		aria-describedby={[describedBy, showHint || invalidHint || rejected.length ? hintId : undefined]
			.filter(Boolean)
			.join(' ') || undefined}
		aria-invalid={!!invalidHint || rejected.length > 0 || ariaInvalid}
		{...rest}
		type="file"
		{accept}
		{multiple}
		{disabled}
		{required}
		onchange={internal_input_value_change}
	/>
	<label for={id} class="upload-area">
		<span class="upload-icon" aria-hidden="true"><FileUpload /></span>
		{#if label}<span class="label">{label}</span>{/if}
		{#if showHint}<span class="hint" id={hintId}>{hintText}</span>{/if}
	</label>
	<div class="upload-details">
		<div class="count" aria-live="polite">{hasFiles ? countText : ''}</div>
		{#if hasFiles}
			<ul class="files" aria-label={i18n.text('Selected files')} bind:this={fileList}>
				{#each visibleFiles.rows as { it: file, i, uid } (uid)}
					{@const exiting = visibleFiles.exiting(uid)}
					{@const readTask = uploadStatus(uid)}
					{@const task = readTask(exiting)}
					<li
						class="file-item"
						data-file-key={uid}
						inert={exiting}
						aria-hidden={exiting || undefined}
					>
						<div class="file-chip" {@attach visibleFiles.exit(uid)}>
							{#if previews && file.type.startsWith('image/')}
								<img alt="" decoding="async" class="thumbnail" use:imagePreview={file} />
							{/if}
							<div class="file-information">
								<span class="file-name" title={file.name}>{file.name}</span>
								{#if previews}<small>{formatFileSize(file.size, i18n.locale)}</small>{/if}
							</div>
							<button
								type="button"
								class="file-remove"
								aria-label={i18n.text('Remove {file}', { file: file.name })}
								{disabled}
								onclick={(event) => removeFile(i, uid, event.currentTarget)}
							>
								×
							</button>
							{#if task}
								<div class="upload-status">
									{#if task.phase === 'uploading'}
										<progress
											max="100"
											value={task.progress}
											aria-label={i18n.text('Uploading {file}', { file: file.name })}
										></progress>
										{#if task.progress !== undefined}<small>
												{Math.round(task.progress)}%
											</small>{/if}
									{:else if task.phase === 'done'}
										<small role="status" class="uploaded">{i18n.text('Uploaded')}</small>
									{:else}
										<small role="status" class="invalid-text">
											{task.error || i18n.text('Upload failed.')}
										</small>
										<button
											type="button"
											class="retry"
											{disabled}
											aria-label={i18n.text('Retry uploading {file}', { file: file.name })}
											onclick={() =>
												!exiting && upload && !isDisabled() && uploads?.start(uid, file, upload)}
										>
											{i18n.text('Retry')}
										</button>
									{/if}
								</div>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{/if}
		{#if invalidHint || rejected.length}
			<div id={hintId} class="hint invalid-text" role="status">
				{#if invalidHint}<div>{invalidHint}</div>{/if}
				{#each rejected as issue (issue)}<div>{rejectionText(issue)}</div>{/each}
			</div>
		{/if}
	</div>
</div>

<style lang="sass">
.input-wrap
	--_file-duration: var(--sl-duration, 150ms)
	--_file-ease: var(--sl-ease, ease-out)
	position: relative
	min-width: 0
	width: 100%
	box-sizing: border-box
	border: 1px dashed var(--file-upload-border-color, color-mix(in srgb, var(--hint-color) 65%, transparent))
	border-radius: var(--input-border-radius)
	background-color: var(--input-background-color)
	transition: background-color var(--_file-duration) var(--_file-ease), border-color var(--_file-duration) var(--_file-ease), box-shadow var(--_file-duration) var(--_file-ease)

	@media (prefers-reduced-motion: reduce)
		--_file-duration: 0s

	&:hover:where(:has(input:enabled))
		background-color: var(--input-background-highlight-color)
		border-color: var(--input-hover-border-color, var(--hint-color))

	&.drop-zone-active
		background-color: color-mix(in srgb, var(--accent) 9%, var(--input-background-highlight-color))
		border-color: var(--accent)
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent)

	&:focus-visible, &:has(input:focus-visible)
		outline: 2px solid var(--input-focus-color, var(--accent))
		outline-offset: 3px

	input
		position: absolute
		inset: 0
		width: 100%
		height: 100%
		opacity: 0
		pointer-events: none

	&:has(input:disabled)
		opacity: var(--sl-disabled-opacity)

		.upload-area
			cursor: not-allowed

.upload-area
	display: flex
	flex-direction: column
	align-items: center
	justify-content: center
	gap: var(--spacing-f2)
	min-height: var(--file-upload-min-height, 150px)
	padding: var(--spacing)
	text-align: center
	cursor: pointer
	user-select: none

.upload-icon
	display: flex
	color: var(--hint-color)
	transition: color var(--_file-duration) var(--_file-ease), transform var(--_file-duration) var(--_file-ease)

	:global(svg)
		width: var(--file-upload-icon-size, 2rem)
		height: var(--file-upload-icon-size, 2rem)
		fill: var(--file-upload-icon-color, currentColor)

.label
	font-size: var(--font-size)
	color: var(--input-text-color, var(--text-color))
	font-weight: 600
	overflow-wrap: anywhere

.upload-details
	display: grid
	grid-template-columns: minmax(0, 1fr)
	gap: var(--spacing-f2)
	color: var(--hint-color)
	font-size: var(--input-hint-font-size)
	text-align: center

	&:has(.files, .invalid-text)
		padding: 0 var(--spacing) var(--spacing)

.count:empty
	position: absolute

.files
	position: relative
	display: flex
	flex-wrap: wrap
	justify-content: center
	gap: var(--spacing-f2)
	min-width: 0
	margin: 0
	padding: 0
	list-style: none

.file-item
	display: flex
	min-width: 0
	max-width: 100%
	transform-origin: top left
	transform: var(--_file-offset, none)

	@media (prefers-reduced-motion: no-preference)
		transition: transform calc(1.4 * var(--_file-duration)) cubic-bezier(.333, 1, .667, 1)

	&[inert]
		position: absolute
		transform: none

.files:global([data-reflow]) > .file-item, .file-item[inert]
	transition: none

.file-chip
	display: flex
	align-items: center
	gap: var(--spacing-f2)
	min-width: 0
	max-width: 100%
	box-sizing: border-box
	padding: .2em .3em .2em .7em
	border-radius: 999px
	background-color: color-mix(in srgb, var(--text-color) 10%, transparent)
	color: var(--text-color)
	font-size: .85rem

	@media (prefers-reduced-motion: no-preference)
		transition: var(--_file-duration) cubic-bezier(.333, 1, .667, 1)
		transition-property: opacity, translate, scale

		@starting-style
			opacity: 0
			translate: 0 4px
			scale: .96

	.file-item[inert] &
		opacity: 0
		translate: 0 4px
		scale: .96
		transition-timing-function: cubic-bezier(.333, 0, .667, 0)

.file-information
	display: grid
	min-width: 0

	small
		color: var(--hint-color)

.file-name
	overflow: hidden
	text-overflow: ellipsis
	white-space: nowrap

.file-remove, .retry
	flex: none
	cursor: pointer
	display: inline-grid
	place-items: center
	border: none
	background: transparent
	color: inherit
	line-height: 1
	transition: background-color var(--_file-duration) var(--_file-ease)

	&:enabled:hover
		background-color: var(--accent-soft)

	&:enabled:active
		background-color: var(--sl-pressed)

	&:focus-visible
		outline: 2px solid var(--input-focus-color, var(--accent))

	&:disabled
		cursor: not-allowed

.file-remove
	width: 1.35em
	height: 1.35em
	border-radius: 50%
	font-size: 1.05em

	@media (pointer: coarse)
		width: var(--sl-touch-target)
		height: var(--sl-touch-target)

.hint
	color: var(--input-hint-color, var(--hint-color))
	font-size: var(--input-hint-font-size)

.invalid-text
	font-weight: 600
	overflow-wrap: anywhere
	color: color-mix(in srgb, var(--error-color) 78%, var(--text-color))

.with-details
	.files
		display: grid
		grid-template-columns: minmax(0, 1fr)

	.file-chip
		flex: 1
		display: grid
		grid-template-columns: auto minmax(0, 1fr) auto
		padding: .625rem
		border: 1px solid var(--frost-border-color)
		border-radius: var(--border-radius)
		background-color: var(--sl-surface, var(--card-background-color))
		text-align: start

	.file-information
		grid-column: 2

	.file-remove
		grid-column: 3
		width: max(1.75rem, var(--sl-control-height))
		height: max(1.75rem, var(--sl-control-height))

		@media (pointer: coarse)
			width: var(--sl-touch-target)
			height: var(--sl-touch-target)

.thumbnail
	width: 2.5rem
	height: 2.5rem
	object-fit: cover
	border-radius: calc(.65 * var(--border-radius))
	background-color: var(--input-background-color)

.upload-status
	grid-column: 1 / -1
	display: flex
	align-items: center
	gap: .5rem
	min-width: 0
	color: var(--hint-color)

	progress
		flex: 1 1 0
		min-width: 0
		height: .5rem
		accent-color: var(--accent)

.retry
	margin-inline-start: auto
	min-height: 1.75rem
	padding: .25rem .5rem
	border-radius: var(--border-radius)
	color: var(--text-color)

	@media (pointer: coarse)
		min-height: var(--sl-touch-target)

.uploaded
	color: color-mix(in srgb, var(--success-color) 64%, var(--text-color))

.drop-zone-active .upload-icon
	color: var(--accent)

@media (prefers-reduced-motion: no-preference)
	.input-wrap:active:where(:has(input:enabled)) .upload-icon
		transform: translateY(1px)

	.drop-zone-active .upload-icon
		transform: translateY(-4px) scale(1.05)
</style>
