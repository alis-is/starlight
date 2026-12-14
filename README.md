# @alis-is/starlight

> This library is used for our internal projects. Support is limited and we
> review contributions at our own pace. If you'd like to contribute, please keep
> PRs under 500 lines and match the existing style.

A themeable **Svelte 5** UI component library.

## Install

The package is published to GitHub Packages. Point the `@alis-is` scope at the
GitHub registry in your `.npmrc`:

```
@alis-is:registry=https://npm.pkg.github.com
```

```bash
pnpm add @alis-is/starlight svelte
# Optional — only if you use the <Terminal> component:
pnpm add @xterm/xterm @xterm/addon-fit
```

## Usage

```svelte
<script>
	import '@alis-is/starlight/core.sass'; // once at the app root
	import { Button, DataGrid, List } from '@alis-is/starlight';
</script>

<Button label="Hello" onclick={() => alert('hi')} />
```

Choose one stylesheet. `core.sass` includes the themes and shared component
styles. Components load their own card and text input layouts. For custom
markup that uses only the classes, import `@alis-is/starlight/internal/card.css`
for `.sl-card` or `@alis-is/starlight/internal/input.css` for `.sl-control.sl-input`.
The original `style.sass` also provides spacing utilities such as
`.margin-bottom`, `.pa-2` and `.opacity-0`. Components inherit your app’s font.
The playground uses a local copy of Geist and ships separately.

For a smaller stylesheet, configure the Sass entry once in your app. Dark is
always available. Set `$themes: (light,)` to include only light and dark or
`$themes: ()` for dark alone. Keep `$components` enabled when using fields,
cards, dialogs or other controls that use their shared styles. A dark-only
page using Button can use this entry in a `.sass` file.

```sass
@use "@alis-is/starlight/core.sass" with ($themes: (), $components: false)
```

Pick a theme by setting the class on `<html>`. Built-in themes: **`dark`** (default), **`light`**,
**`black`** (AMOLED) and **`candy`** (plum). All four use solid surfaces.
Override `--frost-border-color` to change the borders on cards and menus.

```js
document.documentElement.className = 'dark';
```

## What's inside

You can import each component from the package or use a direct import such as
`import DatePicker from '@alis-is/starlight/components/DatePicker.svelte'`.
The **Examples** page includes working code and an API reference for each component.

### Component conventions

Use `bind:value` for one value, `bind:values` for multiple selections and
`bind:checked` for binary controls. Use the API reference’s **Bindable** filter
to check the exact type for each component. A callback reports user interaction.
Assigning a bound value programmatically updates the component.

Existing spellings remain available. For new code use the following names.

| Component                     | Preferred API                              | Earlier spelling                              |
| ----------------------------- | ------------------------------------------ | --------------------------------------------- |
| Button and NavMenuItem        | `label`                                    | `text`                                        |
| NavMenuItem                   | `icon`, `disabled`                         | `icon_info`, `isDisabled`                     |
| NavMenu and ContextMenu items | `onclick`                                  | `click`                                       |
| Select and Combobox           | `onselect`                                 | `onselected`                                  |
| Menu snippets                 | `menuButton`, `menuItem`                   | `menu_button`, `menu_item`                    |
| Expander                      | `bind:isOpen`, `headerTitle`               | `is_open`, `header_title`                     |
| Island                        | `icon`                                     | `island_icon`                                 |
| Input and FileDialog          | `noLabel`                                  | `no_label`                                    |
| ConfirmDialog                 | `requestConfirmation`                      | `request_confirmation`                        |
| FileDialog                    | `confirmText`, `cancelText`                | `confirm_text`, `cancel_text`                 |
| ProgressDialog                | `updateProgress`, `progressBar`            | `update_progress`, `progress_bar`             |
| TerminalDialog                | `updateContext`, `allowClose`, `closeText` | `update_context`, `allow_close`, `close_text` |

Use `IconDefinition` for a font icon descriptor or a component accepted by an
`icon` prop. The `Icon` export remains the component. Menu items invoke
`onclick` (or its earlier spelling `click`) once before the selection callback.

`NavMenu` supports `bind:expanded` and `onexpand`. Expander and Island expose
`onchange` with the next open state.

### Dates and times

```svelte
<script lang="ts">
	import { LocaleProvider, DateRangePicker, TimePicker } from '@alis-is/starlight';

	let start = $state('2026-09-10');
	let end = $state('2026-09-13');
	let arrival = $state('18:30');
</script>

<LocaleProvider locale="en-GB">
	<form>
		<DateRangePicker
			label="Stay dates"
			startName="check-in"
			endName="check-out"
			bind:start
			bind:end
			required
		/>
		<TimePicker label="Arrival" name="arrival" format="24" min="15:00" bind:value={arrival} />
		<button type="reset">Reset</button>
	</form>
</LocaleProvider>
```

Bound strings and native form values use local calendar dates and wall-clock
times. They contain no time zone. Empty fields use an empty string.

| Component         | Value                                       | Options                                                                                             |
| ----------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `Calendar`        | `YYYY-MM-DD`                                | Inline month grid, month and year chooser, `weekStartsOn` (0 is Sunday)                             |
| `DatePicker`      | `YYYY-MM-DD`                                | Manual entry, Today and Clear                                                                       |
| `TimePicker`      | `HH:mm` or `HH:mm:ss`                       | `format="12"`, `format="24"` or the locale default, optional `seconds`                              |
| `DateTimePicker`  | `YYYY-MM-DDTHH:mm` or `YYYY-MM-DDTHH:mm:ss` | Calendar and clock with time limits on the first and last days                                      |
| `DateRangePicker` | Two date strings                            | Two months when space allows, built-in presets, custom `{label, start, end}[]` or `presets={false}` |
| `TimeRangePicker` | Two time strings                            | An earlier end time means the following day                                                         |

Use `bind:value`, `name` and `defaultValue` for one value. Ranges use `bind:start`,
`bind:end`, `startName`, `endName`, `defaultStart` and `defaultEnd`. Reset restores
explicit defaults or the initial bound values. All six support `required`, `form`,
`min` and `max`. Date controls also accept `disabledDate(day)`. For date ranges,
these constraints apply to the endpoints by default. Set `excludeDisabledDates`
to check the interior too. Keep the predicate pure. For a visible range, the
calendar reuses checks between the start date and candidate end dates and
stops at the first blocker in each direction. `minDays` and `maxDays` count both endpoints.
`TimeRangePicker` uses elapsed minutes for `minDuration` and `maxDuration`,
including ranges that cross midnight.

Use `minuteStep={15}` for quarter hours. The default is one minute. Values of
5, 10 and 30 also work. Set `confirm` to stage selections until **Apply**.
**Cancel** and Escape discard the draft. The calendar refreshes Today and
relative presets at midnight and when the page becomes visible again.

`DateTimePicker` can resolve a wall time to a UTC instant. Set `timeZone` to
an IANA identifier or offer a list with `timeZones`. Changing the zone keeps
the displayed clock time. Skipped times are unavailable. For repeated times,
`disambiguation` defaults to `earlier` and also accepts `later` or `reject`.
The original field remains a local string. Submit the zone and instant
separately when the server needs them.

```svelte
<DateTimePicker
	label="Departure"
	name="departure"
	timeZone="America/New_York"
	timeZones={['America/New_York', 'Europe/London']}
	timeZoneName="zone"
	instantName="instant"
	minuteStep={15}
	confirm
/>
```

Type a displayed local value or the canonical string. Press Up or Down to
change the segment at the caret and Left or Right to move between selected
segments. Alt+Down opens a picker.
In a calendar, arrows move by day or week, Home and End go to week boundaries,
and Page Up and Page Down change months. Hold Shift to change years. In the
clock, use up and down arrows within a column and Tab between columns.
Enter chooses a value and Escape closes the popover. On narrow screens the
picker opens in a modal bottom sheet.

### Localization

`LocaleProvider` supplies formatting and optional translations to descendants.
Use a BCP 47 locale and a `messages` object keyed by the original English
phrase. For example, `messages={{ Today: 'Dnes', 'of {limit}': 'z {limit}' }}`
translates two labels and preserves the page count. Nested providers inherit
missing messages. Formatting defaults to `en-US`. Set `lang` and `dir` on your
own document or language boundary. The **LocaleProvider** example switches
between Slovak and English and shows a complete dictionary for those controls.
Use `getLocale()` during component initialization to read the nearest provider.

### Selecting and entering values

Use `<Select searchable label="Country" {options} />` for a filterable list.
Arrow keys move through enabled choices, Enter selects and Escape closes the
popup and restores focus. Regular menus also support Home, End and typing
an initial. Popups follow the trigger on scroll. They render inside the
nearest dialog or the document body to avoid clipping.

Give options a `group` label to organize a Menu or Select. Groups appear in
first-seen order and disappear when filtering hides their last item.
Use `multiple` and bind `values` to an array of selected options. The popup
stays open between picks. Remove a chip with its button or press Delete or
Backspace while that button has focus. Use `onchange` to receive the new array.

```svelte
<script lang="ts">
	import { Select, type SelectItem } from '@alis-is/starlight';
	const options = [
		{ group: 'Design', label: 'Figma', value: 'figma' },
		{ group: 'Engineering', label: 'GitHub', value: 'github' }
	];
	let selected = $state<SelectItem<string>[]>([]);
</script>

<Select label="Tools" {options} multiple searchable bind:values={selected} />
```

Use `loadOptions(query, signal)` to return a promise of suggestions from
`Select` or `Combobox`. A new search or closing the popup aborts the previous
request. The components ignore late responses. Pass `loading` when you own the
request. Lists with at least 100 options are windowed by default. Override with
`virtual` or `virtual={false}`. On Select, `creatable` adds an option from the
search text and `oncreate(label)` can supply a custom option. Combobox binds
and submits the typed string or the chosen suggestion's label.

For remote suggestions, set `debounce` in milliseconds and `cacheSize` in
queries. Both default to zero. With caching enabled, `cacheTTL` in milliseconds
limits reuse on subsequent lookups. Its default is unlimited and zero disables
reuse. Change `cacheKey` to discard the cache, cancel pending work and refresh
an open list. For example, use the active account ID or increment a revision
after saving a record. See **AsyncSelect** for a live refresh example.
Search waits for IME composition to finish. A failed request offers a keyboard-accessible
Retry action. Combobox also accepts a `suggestion(item)` snippet and
`recentLimit` for recently selected suggestions.

- `TagInput` uses `bind:values` for an editable string array. Press Enter or
  type the separator to add a tag. Activate a tag to edit it. Each tag
  contributes a separate value to `FormData.getAll(name)`.
- `ColorPicker` edits HEX, RGB, HSL and opacity. Use `bind:format` to switch
  notation. Edits and native form submissions use uppercase HEX with an
  optional alpha channel.

- `NumberInput` binds a number or `null`, formats it with `locale`, `currency` and
  `precision`, and submits a plain decimal value. Set `step` for the buttons and arrow keys.
- `PinInput` uses one native field with `autocomplete="one-time-code"`. Its string
  value preserves leading zeros. Set `length` for codes other than six digits.
- `RangeSlider` binds a pair of numbers. Use a shared `name` or separate `minName` and `maxName`.
- `SegmentedControl` uses native radios with `{ label, value, disabled? }` options.
- `FileInput` accepts picker and drop selections. Set `accept`, `maxFiles`, `maxSize`
  in bytes and `previews`. Supply `upload(file, { signal, onProgress })` to send
  each file, report 0–100 percent, and retry failed transfers. Removing or
  resetting a file aborts its transfer. The app supplies the upload destination.

### Panels and actions

`Popover` takes a `label`, a `trigger({ toggle, open, id })` snippet and
`children({ close })`. Set `placement`, `align` and `gap` to place it by the
trigger. It can flip or shift to stay on screen. Enable `sheet` for a mobile
sheet. `ContextMenu` takes `items` and `onselect` and opens on right-click,
long press or Shift+F10.

`Drawer` binds `open` and accepts a title, body, optional `actions` and
`side="start"` or `side="end"`. It uses a bottom sheet on narrow screens.
Set `dirty` on a Drawer, CustomDialog or Overlay to confirm user dismissal
when edits are pending. Use the supplied close action for guarded dismissal.
Setting `open` directly closes programmatically. Nested dialogs return focus
to their opener.

`ButtonGroup` joins direct Button children horizontally or vertically.
`SplitButton` pairs a primary action with a menu of secondary `items`.
`Accordion` binds an array of expanded item values and supports `multiple`.
`Stepper` renders named steps and passes `next`, `back`, `canNext` and
`canBack` to its panel snippet.

**Dialogs** (suffixed to avoid name clashes) — `AlertDialog`, `ConfirmDialog`,
`PromptDialog`, `SelectDialog`, `FileDialog`, `ProgressDialog`, `CustomDialog`, `Overlay`.

Standard panels are 30rem wide by default. Padding scales from 1.25rem to
2rem and section spacing from 1.125rem to 1.5rem. Panels with actions use
the section spacing above and below the buttons by default. Customize `--dialog-width`,
`--dialog-padding`, `--dialog-gap`, `--dialog-action-gap` and `--dialog-radius`.
Individual overrides such as `--prompt-dialog-width` take precedence. Use `destructive: true` and a specific `confirmText` such as
`'Delete'` for irreversible actions. Confirmations default to the regular
primary action and put keyboard focus on Cancel.
Long content scrolls inside the panel so the title and actions stay in view.

`FileDialog.prompt` enables confirmation once a valid file is selected.
It accepts `confirmText` and `cancelText`, like the other prompts. Existing
`confirm_text` and `cancel_text` options are still supported.

**Terminal** — `Terminal` and `TerminalDialog` depend on the optional
`@xterm/xterm` + `@xterm/addon-fit` peers, so they're **not** in the main barrel
(importing it never drags in xterm). Import them directly and install the peers:

```js
import Terminal from '@alis-is/starlight/components/Terminal.svelte';
import TerminalDialog from '@alis-is/starlight/dialogs/Terminal.svelte';
```

**Icons** — the [Line Awesome](https://icons8.com/line-awesome) set:

```js
import { HomeIcon, CogIcon } from '@alis-is/starlight/la';
```

### Buttons and status

```svelte
<script>
	import { Button, Spinner } from '@alis-is/starlight';
	import { EditIcon } from '@alis-is/starlight/la';

	let saving = $state(false);
</script>

<Button label="Save" loading={saving} />
<Button variant="secondary" label="Cancel" />
<Button variant="ghost" iconOnly label="Edit"><EditIcon /></Button>
<Button variant="destructive" label="Delete" />
<Spinner variant="star" label="Syncing" />
```

`loading` disables the button and preserves its width and accessible name.
Set `success` to replace the label visually with a checkmark after the request
succeeds. Use `failure` for a failed request. The button stays available for
retry, with “Failed” as its accessible description. Loading takes priority over
failure, then success. The caller controls when each state clears.
Supply `label` or `aria-label` for icon-only buttons. The default spinner is a
ring. Success alerts and toasts include a checkmark.

Wrap a trigger in `<Tooltip text="Save changes" placement="top">` to show a
description immediately on keyboard focus or after 350ms of hover. The
tooltip adjusts to viewport edges, stays open under the pointer and closes
on Escape.

### Custom dialogs

Use `CustomDialog` to combine controls inside the standard panel. Bind `open`
to show or hide it. Escape, the dismiss button and the `close` callback in
the optional `actions` snippet close the panel and call `ondismiss`. Set
`persistent={false}` to allow dismissal by clicking the backdrop.

```svelte
<script>
	import { Button, CustomDialog, Input, Toggle } from '@alis-is/starlight';

	let open = $state(false);
	let name = $state('');
	let favorite = $state(false);
</script>

<Button label="Edit observation" onclick={() => (open = true)} />
<CustomDialog bind:open title="Edit observation">
	<Input label="Object name" bind:value={name} />
	<Toggle label="Add to favorites" bind:checked={favorite} />
	{#snippet actions({ close })}
		<Button label="Done" onclick={close} />
	{/snippet}
</CustomDialog>
```

See **Overlays → Custom** for a form with a separate Save action.

### Asynchronous submissions

Pass `onsubmit` to `CustomDialog` to let it provide the form and actions.
Place named fields directly inside the dialog and omit the `actions` snippet.
The handler receives native `FormData` and an `AbortSignal`. Use bound state
for controls that don't contribute a native form value.

```svelte
<script lang="ts">
	import { Button, CustomDialog, Input } from '@alis-is/starlight';
	let open = $state(false);

	async function save(data: FormData, signal: AbortSignal) {
		const response = await fetch('/projects', { method: 'POST', body: data, signal });
		if (!response.ok) throw new Error('Could not save your project. Try again.');
	}
</script>

<Button label="Create project" onclick={() => (open = true)} />
<CustomDialog bind:open title="New project" confirmText="Create" onsubmit={save}>
	<Input label="Project name" name="name" required />
</CustomDialog>
```

`ConfirmDialog.requestConfirmation` also accepts an `onsubmit(signal)` option.
The `prompt` methods on PromptDialog, SelectDialog and FileDialog accept
`onsubmit(value, signal)`. While saving, the dialog prevents duplicate
submissions. Cancelling aborts the signal and ignores late responses.
Resolving shows a brief success state before closing. Throw an `Error` with
a user-facing message to keep the draft open for retry. Dialogs animate
height changes as validation feedback appears or clears. Try **Overlays → Async**.

### Loading and notifications

Use `Skeleton` alone for a placeholder, or wrap content with a `loading` flag.
Wrapped content stays mounted and reserves space for the final layout. It is
hidden and inert while loading, so use values that are safe to render before
the data arrives. Add `crossfade` to fade between the placeholder and
its contents while preserving the dimensions of the wrapper.

```svelte
<Skeleton {loading} width="12rem">
	<strong>{profile?.name}</strong>
</Skeleton>

<Toaster showProgress />
```

Use `EmptyState` with `variant="loading"`, `variant="empty"` (default) or
`variant="error"` to share a layout for the title, description and actions.

Swipe a toast horizontally to dismiss it. Timed toasts pause on hover, focus,
drag and while the tab is hidden. They resume with the remaining time. `showProgress` adds a countdown line. It is hidden for reduced motion
and for persistent toasts such as `toast.info('Waiting for review.', { duration: 0 })`.

A toast action dismisses the notification before invoking its callback.

```js
toast.info('Draft archived.', { action: { label: 'Undo', onclick: restoreDraft } });
```

### DataGrid

```svelte
<script lang="ts">
	import { Button, DataGrid, type DataGridColumn } from '@alis-is/starlight';

	type Row = { name: string; age: number };
	const columns: DataGridColumn<Row>[] = [
		{ key: 'name', sortable: true, filterable: true },
		{ key: 'age', sortable: true, align: 'right' }
	];
	let selected = $state<Row[]>([]);
</script>

<DataGrid data={rows} {columns} selectMode="multiple" bind:selected>
	{#snippet selectionToolbar({ clearSelection })}
		<Button label="Clear selection" onclick={clearSelection} />
	{/snippet}
</DataGrid>
```

Tab enters the grid. Arrow keys move between cells, Home and End move
within the row, and Ctrl or Command with Home or End moves to the first or
last cell. Shift+Space toggles row selection. The optional `selectionToolbar`
receives `selected` and `clearSelection`. The header checkbox selects all rows,
including rows hidden by a filter.

Enable `resizable` on the grid or on individual columns. Drag a divider or
press F2 on the header and use the arrow keys to resize in 10px steps.
Hold Shift for 40px steps. Home or a double-click restores the original
width. Escape, Enter or F2 returns focus to the header. Set
`stickyFirstColumn` to keep the first visible column and selection checkboxes
in view. They scroll with the other columns when pinning would leave less
than 64 px for the remaining cells. With `keyboardShortcuts`, Page Up and Page Down move by a viewport
and Ctrl+A or Command+A selects all rows in multiple selection mode.

For large collections of equal-height rows, add
`virtual={{ rowHeight: 48, height: 320, overscan: 4 }}`. Dimensions are pixels.
`height` caps the full grid including the sticky header. Choose a `rowHeight`
that fits your tallest cell. The grid treats it as a minimum, raising every
row together if the user enlarges text or needs larger touch targets.
The grid mounts the visible rows, four extra rows on each side by default
and the keyboard focus target.
Sorting, filtering and selection still operate on the full data. Leave
`virtual` unset for variable-height content. Try **Data → Show 10,000 people**.

Give the grid a CSS `max-height` to scroll rows under its sticky header.
Use a stable `rowKey` such as `(row) => row.id` for large datasets. Both
`DataGrid` and `List` distinguish an empty collection from a filter with no
matches. Customize either with an `empty` snippet, or use
`<EmptyState title="No projects" description="Create your first project." />`
on its own. Children render as actions below the description.

Collections of up to 16 items animate row changes when filtering. Larger
collections update in one pass so typing stays responsive. Removing an
individual item with the List remove action still animates at any size.

Enable `columnVisibility` and `columnReordering` for the column settings panel.
Its code loads only when enabled. Use a distinct `preferencesKey` for each
user and table to persist order, visibility and resized widths in local storage.
Hiding a column leaves it available for filtering and sorting.

Set `editable: true` on a column or provide `editable: { parse, validate }`.
Double-click, Enter or F2 opens an editor. Enter or Tab accepts a valid draft
and Escape cancels. Return an error string from `validate` to keep editing.
Apply changes to your data in `oncelledit({ row, column, value, previousValue })`.
See **EditableGrid** for parsing and validation examples.

### Pagination

For long result sets, use `<Pagination bind:page {total} {perPage} showPageEntry />`.
Enter a page number and press Enter or choose **Go**. Escape restores the current
page. Invalid entries leave the current results in place.

### List (searchable, addable)

```svelte
<script>
	let items = $state(['one', 'two']);
</script>

<List
	bind:items
	addable
	onadd={(t) => (items = [...items, t])}
	onremove={(_, i) => (items = items.filter((_, j) => j !== i))}
/>
```

List rows keep their identity through searches, additions and removals. When
recreating objects on each update, pass `itemKey={(item) => item.id}` so each
row keeps its DOM state. The remove callback receives the original array index
even when the list is filtered.

## Theming

Shared CSS custom properties live in `core.sass` and the theme files. Component
styles provide local defaults for specialized options. Navigation sizing and
the palette defaults for checkboxes, switches, sliders, progress bars and
tooltips load with the components that use them. Override properties such as
`--button-background-color`, `--data-grid-header-background-color` and
`--list-item-border` to restyle components.

The defaults for `--nav-menu-spacing`, `--nav-menu-border-radius`,
`--menu-item-icon-size`, `--separator-color`, `--separator-opacity` and
`--expanding-container-transition-duration` now resolve on their components.
This lets nested themes change the density, border radius and timing locally.
If you read these variables in your own styles, supply a fallback such as
`var(--nav-menu-spacing, var(--spacing-f2))` or define the value on your theme.

Use `--sl-surface`, `--sl-raised`, `--sl-border` and `--sl-muted` for shared
colors. `--sl-elevation-1` through `--sl-elevation-3` set shadows for cards,
floating panels and modal surfaces. `--sl-control-height` sets the base height
of controls that use a fixed target size. The defaults are 2.5rem and 2rem
in compact mode. Override `--button-height` for an individual action and
`--sl-disabled-opacity` to adjust the disabled state across controls. `--sl-press`, `--sl-settle`,
`--sl-enter` and `--sl-exit` are multipliers of `--sl-duration`.

### Density

Set `data-sl-density="compact"` on the root or a container to reduce spacing
and control padding. Nest `data-sl-density="comfortable"` to restore the
defaults. Set `--sl-spacing` at a density boundary for a custom base gap.
Use `--input-vertical-spacing` and `--button-vertical-spacing` for individual
controls. Touch targets keep their minimum size in either mode.

### Accent colors and motion

Set `--accent` for focus rings and highlighted text, `--accent-strong` for filled
controls and `--accent-soft` for selected rows and navigation. Choose
`--accent-contrast` for text and icons on filled controls.

Use `<Button variant="secondary" label="Cancel" />` for a quieter action beside
a primary button. Adjust `--sl-duration` and `--sl-ease` at the root to tune
interaction timing. Small shape changes use `--sl-spring` for feedback when
pressing a button, moving a toggle or making a selection. Set
`--sl-spring: var(--sl-ease)` for a response without overshoot, and
`--button-pressed-radius` for a custom pressed shape.
Use `--sl-duration: 0s` on a container to skip transitions
for its lists, tabs, files and notifications. The system’s reduced motion preference disables decorative
motion and loading animations. The star field and orbit illustration appear
only on the playground overview.

Set `--sl-focus-ring` to customize the shared keyboard outline and
`--sl-touch-target` to adjust the default 2.75rem touch size. On touchscreens,
swipe across pagination to change pages. Vertical scrolling and pinch zoom
remain available. On narrow touchscreens dialogs sit above the safe area at
the bottom of the viewport.

### Form fields

`Input`, `Textarea` and `Select` keep the label and value inside one border.
The label stays in place above the value as you focus and type. Use
`placeholder` for an example and `hint` on text fields for persistent help.
A validation message replaces the hint while the input is invalid. Omit
`label` on text fields and supply `aria-label` for a compact, standalone control.

For browser-native fields use `Input` with `type` set to `email`, `url`, `tel`,
`search`, `date`, `time`, `month`, `week` or `datetime-local`.

`clearable` adds a clear action to a populated, editable input.
`type="password"` includes a visibility toggle unless `passwordToggle={false}`.
Add `passwordStrength` for local feedback on length and character variety.
This estimate does not enforce a password policy. You can pass your own
function returning `{ score: 1 | 2 | 3 | 4, label: string }` to customize it.
Use `prefix` and `suffix` for plain text outside the editable value, as in
`<Input label="Budget" type="number" prefix="$" suffix="USD" />`. Style them
with `--input-affix-color` and `--input-affix-gap`. For autofilled values,
`--autofill-surface` overrides the field's normal and focused background.
Add `characterCount` to Input or Textarea to show the length, including the
limit if `maxlength` is set. Counts use UTF-16 units like native `maxlength`.
Use `<Textarea autosize rows={3} />` to keep three lines available and fit
wrapped text as the field gets narrower or wider.
Set `success` to show a checkmark
when validation passes. The `leading` snippet, affixes and action buttons
share the value row below the label. Use `--input-leading-size` and
`--input-leading-gap` to adjust the icon without changing label placement.

```svelte
<Input label="Project" clearable>
	{#snippet leading()}<EditIcon />{/snippet}
</Input>
```

### Form validation

`Form` reads named native controls, including repeated values. Spread
`field.input` onto the focusable control so it is associated with its label,
hint and errors. A Starlight Input can provide its own label inside the field.
Use `group` on FormField for a set of related controls and call `field.update()`
when a custom control updates its form data without a native input event.

```svelte
<script lang="ts">
	import { Form, FormField, Input, Button, type FormValidator } from '@alis-is/starlight';

	const match: FormValidator = ({ email, repeat }) =>
		email === repeat ? {} : { repeat: 'Email addresses must match.' };
</script>

<Form validate={match} onsubmit={({ data }) => console.log(data.get('email'))}>
	{#snippet children(form)}
		<FormField name="email">
			{#snippet children(field)}
				<Input {...field.input} type="email" label="Email" required />
			{/snippet}
		</FormField>
		<FormField name="repeat">
			{#snippet children(field)}
				<Input {...field.input} type="email" label="Confirm email" required />
			{/snippet}
		</FormField>
		<Button type="submit" label="Save" loading={form.submitting} />
	{/snippet}
</Form>
```

`validateOn` defaults to `blur` and also accepts `input` or `submit`. Field
validators receive the value and all values. Form validators receive all
values and return an error map. Both accept `validateAsync` with an additional
AbortSignal. Use the signal with fetch to cancel stale work. The default
debounce is 250 ms. Submit and `form.validate()` bypass the delay.

Submit validators and the submit handler use a snapshot taken before the form
enters its busy state. A named submit button contributes its name and value
to both `data` and `values`, including when the button disables itself during
submission. Live `form.values` contains the fields alone. Use `formnovalidate`
on a draft button to skip validation.

The form snippet exposes `dirty`, `touched`, `dirtyFields`, `touchedFields`,
`validating`, `submitting`, `errors`, `message` and `reset()`. The submit callback
receives `data`, `values`, `submitter` and `signal`. Return
`{ errors: { email: 'Already registered' } }` or pass a `serverErrors` map.
An invalid submission focuses and scrolls to the first invalid field.
See the **Form** and **FormField** examples for asynchronous checks and grouped controls.

### Navigation, layout and activity

- `TreeView` uses nested `items`, `bind:expanded` and `bind:value`. Arrow keys,
  Home, End and typeahead move focus. Enter activates the focused item.
- `CommandPalette` opens with Control or Command + K. Pass `commands` with
  labels, groups and keywords. Customize `shortcut` or set it to `false`.
- `SplitPane` takes `first` and `second` snippets. Bind `size` to the first
  pane's percentage. The divider supports pointer and keyboard resizing.
- `ScrollArea` shows overflow cues on one or both axes. Give it a constrained
  height or width. The viewport becomes keyboard focusable when it overflows.
- `Timeline` displays dated events. `Stat` formats values and trends.
  `CopyButton` writes its `value` to the clipboard and announces the result.

### Native forms

Set `name` to include a control in form submission. Use `form="form-id"` to
associate it with a form elsewhere in the document. For native reset, set
`defaultValue` on Input, Textarea, Slider and RadioGroup, or `defaultChecked`
on CheckBox, Toggle and standalone Radio. FileInput clears its files on reset.

Use `autocomplete="username"`, `"current-password"`, `"new-password"` or
`"one-time-code"` according to the purpose of the field. Input and Textarea
preserve edits made before hydration. Formatted number and PIN controls wait
until composition ends before normalizing the text. The fields reconcile
browser autofill, change and focus events without polling.

A named Select submits each enabled selection as a string under the same name.
Read multiple values with `new FormData(form).getAll('topic')`. Reset restores
the initial `value`, `values` or `selectedItemIndex` without firing selection
callbacks. Try **Forms** for examples of submission and reset.

Set the shared variables on a form or a single component. Labels and hints wrap
independently of the control's padding.

```svelte
<Input
	label="Email"
	placeholder="name@example.com"
	hint="Used for account updates"
	--input-vertical-spacing="0.5rem"
	--input-border-radius="8px"
	--input-label-gap="0.25rem"
	--input-focus-color="var(--accent-strong)"
/>
```

## Framework-agnostic navigation

`NavMenu` / `NavMenuItem` don't depend on SvelteKit. Pass `currentPath` and a
`navigate` callback (e.g. SvelteKit's `goto`) to wire up routing. Collapsed items
show their labels on hover and keyboard focus. Escape dismisses the tooltip.

## Playground

Run `pnpm dev` and choose one of 11 categories on the overview or in the
sidebar. Scroll to load more demos, or jump straight to one with a link such
as `/dates#TimeRangePicker`. Demos keep their state as you scroll. Use
**View code** or a component name in a section header to open its example.
Larger groups list the component links under **Examples**.

On **Examples**, search **Browse examples** for any component, then use
**Copy code** to copy the running example. The Essentials tabs let you edit
properties and generate the corresponding Svelte markup. Standalone previews
such as `/examples?example=DatePicker&preview=1` skip the editor and source.
Press Ctrl+K or Command+K to find a component from the playground. Arrow keys
move through the results, Enter opens an example and Escape closes search.

Under **Workflows**, copy **ReservationForm** for a validated scheduling
form, **Dashboard** for filtered metrics and a sortable grid, or
**ApplicationLayout** for a resizable workspace that stacks at narrow widths.
**FeedbackStates** demonstrates cancellation, a failed import and retry.
These screens use local sample data and need no backend.

Filter the generated **API reference** by name, type, binding or callback.
The **CSS variables** filter lists component and shared properties with their
defaults. The **Accessibility** filter shows component-specific manual checks.
**Compare themes** places two independent previews beside each other with
shared property edits. **Motion** slows running animations down to 0.1×.
**Accessibility** tracks manual checks for each example during the session.
Try **Booking**, **AccountSettings** and **Dashboard** for composed examples
that use local sample data.

Choose Fit, Mobile (375px), Tablet (768px) or Desktop (1280px). The three fixed
widths use an iframe so media queries respond to the chosen viewport. Open
**Theme** to adjust the preview accent, density, corner radius and typography,
then use **Copy CSS** to export the scoped styles. **Standalone preview**
hides the playground controls.
The address bar tracks the selected example, so you can bookmark
`/examples?example=CustomDialog` or switch examples with Back and Forward.
Edits and preview values stay out of the URL.
The **Password** tab demonstrates an Input with `type="password"`. Text
entered in the preview stays out of the generated code.
The remaining pages demonstrate keyboard navigation, validation, empty
results, dialogs and feedback. The library package excludes the playground,
font files, icon generator and duplicate raw SVG sources. Import Line Awesome
icons through `@alis-is/starlight/la` or the individual Svelte components
under `@alis-is/starlight/la/icons/`.

### Verification

Run `pnpm build` then `pnpm check:size` to check gzip JavaScript and CSS
budgets for standalone consumers including Svelte and the core stylesheet.
The checks cover direct and package imports of DatePicker and measure DataGrid
both at startup and with optional column controls. The report also includes
a lean Button, contact and booking forms, and a dashboard. The three
runnable recipes are each mounted in a consumer build twice, once using
package imports and once with direct imports. CI checks the rendered
components and compressed size difference. Other deltas compare
against v0.4.1 packaged with the same toolchain and its original `style.sass`.
To refresh `apps/playground/scripts/release-size.json`, run the size script with
`STARLIGHT_RELEASE_DIST` set to the absolute path of that release's packaged
`dist` directory and copy the measured sizes into `sizes`.
Install browsers once with `pnpm --filter playground test:e2e:install`.
`pnpm test:e2e` exercises Chromium, Firefox and WebKit. It also checks how
many rows the virtual grid and remote Select mount and replace, and verifies that filtering
retains matching list elements. Chromium runs axe-core against the component
previews in CI. Pixel comparisons
use Linux Chromium for all four themes. After reviewing intentional visual
changes, refresh just these snapshots with
`pnpm --filter playground exec playwright test visual.spec.ts --project=chromium --update-snapshots`.

Run `pnpm check:api` after building the library to exercise a consumer of the
packaged components in Chromium. It checks both API spellings, including
callbacks, snippets, two-way bindings and dialog instance methods.

Run `pnpm check:css` to start a temporary playground and verify every
documented CSS setting in Chromium. A setting must change a computed style
on the component that documents it. The audit also fails on browser errors.
For a focused check, use `pnpm check:css SelectDialog DataGrid`. You can pass
a running development server URL before the component names to reuse it.
Set `STARLIGHT_CSS_REPORT=/tmp/starlight-css.json` to record the selector,
property, interaction state and measured values for each check.

Run `node apps/playground/scripts/profile.mjs` to profile forms, pickers,
selects, lists and grids at normal speed and with 4× CPU throttling.
`PROFILE_ROWS=80,1000 PROFILE_CPU=4 PROFILE_SAMPLES=3` restricts the run to
three measured interactions per case after warm-up. Input-to-paint timings
come from Chromium EventTiming when available. The next frame after the
expected DOM change is a separate measurement. The trace reports dropped
compositor frames and estimates missed animation callbacks independently.
Inspect the style and layout counts when a particular interaction slows down.

Before timing interactions the script warms up each component and measures
two batches of 50 mount and unmount cycles. It reports retained heap, DOM
nodes and event listeners after Chromium garbage collection.
Set `PROFILE_MOTION=reduce` to compare reduced motion. Frame timings vary
with host load, so they are reported separately from the CI budgets.

Run `node apps/playground/scripts/check-memory.mjs` to measure a 200-field
form and repeated picker interactions at desktop and mobile widths. Chromium
collects garbage after warm-up and after each batch. CI flags retained growth
above 256 KiB of heap, eight DOM nodes or any extra event listeners.
Interaction times are reported for comparison.

### Phone verification

Use a test profile with fictional data on a trusted device-accessible
playground build. Record the OS, browser, keyboard, text scale, orientation
and result for each case. Use the same profile to repeat a failure.

1. Open `/examples?preview=1&example=NativeInputs`. Choose a saved contact.
   Verify the email and phone values, contrast, keyboard layouts and Next
   action. Save, compare the local result and reset the fields.
2. On `/forms`, use the password manager's generated password suggestion.
   Check the strength text, reveal and hide the password, rotate the phone
   and continue editing. The caret and value should survive both changes.
3. On `/examples?preview=1&example=PinInput`, accept a test one-time code
   from the keyboard. Verify all six digits, edit one digit and reset.
4. On `/examples?preview=1&example=CustomDialog`, focus Project name, enlarge
   the text and show the keyboard. Verify the input and Save action remain
   reachable. Enable Work offline and submit. With VoiceOver or TalkBack
   enabled, check the pending status, error and restored focus after dismissal.

## License

MIT. Bundled icons: Line Awesome by Icons8 — see
[`src/lib/la/ATTRIBUTION.md`](src/lib/la/ATTRIBUTION.md).
