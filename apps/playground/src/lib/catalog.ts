export const groups = {
	Essentials: ['Button', 'Input', 'Password', 'Select', 'Spinner', 'EmptyState'],
	Forms: [
		'Form',
		'FormField',
		'CheckBox',
		'Radio',
		'RadioGroup',
		'Toggle',
		'Slider',
		'Textarea',
		'FileInput',
		'MultiSelect'
	],
	'Dates and times': [
		'Calendar',
		'DatePicker',
		'TimePicker',
		'DateTimePicker',
		'DateRangePicker',
		'TimeRangePicker'
	],
	'Advanced forms': [
		'TagInput',
		'ColorPicker',
		'NumberInput',
		'PinInput',
		'RangeSlider',
		'NativeInputs',
		'Combobox',
		'AsyncSelect',
		'FileUpload'
	],
	Actions: [
		'CopyButton',
		'ButtonGroup',
		'SplitButton',
		'SegmentedControl',
		'ContextMenu',
		'Popover'
	],
	Data: ['Stat', 'Timeline', 'DataGrid', 'List', 'Pagination', 'EditableGrid'],
	Feedback: ['Alert', 'Badge', 'ProgressBar', 'Skeleton', 'Toaster', 'Tooltip'],
	Layout: [
		'SplitPane',
		'ScrollArea',
		'Avatar',
		'Card',
		'Expander',
		'ExpandingContainer',
		'Icon',
		'Island',
		'Separator',
		'Accordion',
		'Stepper'
	],
	Navigation: [
		'TreeView',
		'CommandPalette',
		'Breadcrumbs',
		'Menu',
		'NavHamburgerIcon',
		'NavMenu',
		'NavMenuItem',
		'Tabs'
	],
	Overlays: [
		'CustomDialog',
		'ConfirmDialog',
		'AlertDialog',
		'PromptDialog',
		'SelectDialog',
		'FileDialog',
		'ProgressDialog',
		'Overlay',
		'Drawer',
		'GuardedDialog'
	],
	Terminal: ['Terminal', 'TerminalDialog'],
	Workflows: [
		'BookingDates',
		'DateTimeZone',
		'Booking',
		'AccountSettings',
		'Dashboard',
		'ApplicationLayout',
		'ReservationForm',
		'FeedbackStates',
		'LocaleProvider'
	]
};
export const catalog = Object.entries(groups).flatMap(([group, names]) =>
	names.map((value) => ({ group, value, label: value }))
);
