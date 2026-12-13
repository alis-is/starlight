export { getLocale, setLocale, type Messages, type LocaleOptions } from './internal/locale.ts';

// Components
export { default as CopyButton, type CopyButtonProps } from './components/CopyButton.svelte';
export { default as Stat, type StatTrend } from './components/Stat.svelte';
export { default as Timeline, type TimelineItem } from './components/Timeline.svelte';
export { default as ScrollArea } from './components/ScrollArea.svelte';
export { default as SplitPane } from './components/SplitPane.svelte';
export {
	default as CommandPalette,
	type CommandPaletteShortcut,
	type CommandPaletteCommand
} from './components/CommandPalette.svelte';
export { default as TreeView, type TreeViewItem } from './components/TreeView.svelte';
export { default as ColorPicker } from './components/ColorPicker.svelte';
export { default as TagInput } from './components/TagInput.svelte';
export { default as FormField } from './components/FormField.svelte';
export { default as Form } from './components/Form.svelte';
export { default as LocaleProvider } from './components/LocaleProvider.svelte';
export { default as Popover } from './components/Popover.svelte';
export { default as ContextMenu } from './components/ContextMenu.svelte';
export { default as Calendar } from './components/Calendar.svelte';
export { default as DatePicker } from './components/DatePicker.svelte';
export { default as TimePicker } from './components/TimePicker.svelte';
export { default as DateTimePicker } from './components/DateTimePicker.svelte';
export { default as DateRangePicker } from './components/DateRangePicker.svelte';
export { default as TimeRangePicker } from './components/TimeRangePicker.svelte';
export { default as Drawer } from './components/Drawer.svelte';
export { default as SegmentedControl } from './components/SegmentedControl.svelte';
export { default as Combobox } from './components/Combobox.svelte';
export { default as RangeSlider } from './components/RangeSlider.svelte';
export { default as NumberInput } from './components/NumberInput.svelte';
export { default as PinInput } from './components/PinInput.svelte';
export { default as Accordion } from './components/Accordion.svelte';
export { default as Stepper } from './components/Stepper.svelte';
export { default as SplitButton } from './components/SplitButton.svelte';
export { default as ButtonGroup } from './components/ButtonGroup.svelte';
export { default as Alert } from './components/Alert.svelte';
export { default as Avatar } from './components/Avatar.svelte';
export { default as Badge } from './components/Badge.svelte';
export { default as Breadcrumbs } from './components/Breadcrumbs.svelte';
export { default as Button, type ButtonProps } from './components/Button.svelte';
export { default as Card } from './components/Card.svelte';
export { default as CheckBox } from './components/CheckBox.svelte';
export { default as DataGrid } from './components/DataGrid.svelte';
export type {
	DataGridColumn,
	DataGridVirtualOptions,
	DataGridCellEdit,
	DataGridEditOptions
} from './components/DataGrid.svelte';
export { default as EmptyState } from './components/EmptyState.svelte';
export { default as Expander } from './components/Expander.svelte';
export { default as ExpandingContainer } from './components/ExpandingContainer.svelte';
export { default as FileInput } from './components/FileInput.svelte';
export { default as Icon } from './components/Icon.svelte';
export { default as Input } from './components/Input.svelte';
export { default as Island } from './components/Island.svelte';
export { default as List } from './components/List.svelte';
export { default as Menu } from './components/Menu.svelte';
export { default as NavHamburgerIcon } from './components/NavHamburgerIcon.svelte';
export { default as NavMenu } from './components/NavMenu.svelte';
export { default as NavMenuItem } from './components/NavMenuItem.svelte';
export { default as Pagination } from './components/Pagination.svelte';
export { default as ProgressBar } from './components/ProgressBar.svelte';
export { default as Radio } from './components/Radio.svelte';
export { default as RadioGroup } from './components/RadioGroup.svelte';
export { default as Select } from './components/Select.svelte';
export { default as Separator } from './components/Separator.svelte';
export { default as Skeleton } from './components/Skeleton.svelte';
export { default as Slider } from './components/Slider.svelte';
export { default as Spinner } from './components/Spinner.svelte';
export { default as Tabs } from './components/Tabs.svelte';
export { default as Textarea } from './components/Textarea.svelte';
export { default as Toaster } from './components/Toaster.svelte';
export {
	toast,
	dismissToast,
	clearToasts,
	type ToastAction,
	type ToastItem,
	type ToastOptions,
	type ToastVariant
} from './components/toast.svelte.ts';
export { default as Toggle } from './components/Toggle.svelte';
export { default as Tooltip } from './components/Tooltip.svelte';
// Terminal + TerminalDialog depend on the optional @xterm/* peers and are NOT
// re-exported here, so importing the barrel never pulls xterm. Import directly:
//   import Terminal from '@alis-is/starlight/components/Terminal.svelte';
//   import TerminalDialog from '@alis-is/starlight/dialogs/Terminal.svelte';

// Dialogs (suffixed to avoid clashing with the Select/Terminal components)
export { default as AlertDialog } from './dialogs/Alert.svelte';
export { default as ConfirmDialog } from './dialogs/Confirm.svelte';
export { default as CustomDialog } from './dialogs/Custom.svelte';
export { default as FileDialog } from './dialogs/File.svelte';
export { default as Overlay } from './dialogs/Overlay.svelte';
export { default as ProgressDialog } from './dialogs/Progress.svelte';
export { default as PromptDialog } from './dialogs/Prompt.svelte';
export { default as SelectDialog } from './dialogs/Select.svelte';

export type {
	AsyncFieldValidator,
	AsyncFormValidator,
	FieldValidator,
	FormErrors,
	FormFieldState,
	FormState,
	FormSubmission,
	FormSubmissionResult,
	FormSubmit,
	FormValidator,
	FormValue,
	FormValues
} from './internal/form-context.ts';
export type { TimeDisambiguation } from './internal/time-zone.ts';
export type { TimeFormat } from './internal/time-values.ts';
export type { FileUploadHandler } from './internal/file-uploads.svelte.ts';
export type { Placement, Alignment } from './internal/position.ts';
export type { DateRange, DateRangePreset } from './components/DateRangePicker.svelte';
// Types & utilities
export type { Icon as IconDefinition } from './types.ts';
export * from './types.ts';
export * from './util.ts';
export * from './internal/util.ts';
export { USER_CANCELED } from './internal/constants.ts';
