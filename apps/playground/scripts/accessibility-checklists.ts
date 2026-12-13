export const accessibilityChecklists: Readonly<Record<string, readonly string[]>> = {
	Accordion: [
		'Use a distinct heading for each item and choose a heading level that fits the page.',
		'Check that arrow keys move between enabled headers and Enter or Space toggles a panel. Closed panels should leave the tab order.'
	],
	Alert: [
		'State what happened and what to do next in the title or message. Keep the meaning clear without the variant color.',
		'When dismissible, verify the dismiss button works with the keyboard and focus lands somewhere useful after removal.'
	],
	AlertDialog: [
		'Provide a title and message that make sense when announced together. Give the acknowledgement button a specific label where needed.',
		'Check focus when the alert opens and returns to the opener after acknowledgement or Escape.'
	],
	Avatar: [
		'Use a meaningful name or alt text when the avatar identifies a person. Hide decorative avatars from assistive technology when nearby text already names them.',
		'Check that initials remain legible when the image fails or has no source.'
	],
	Badge: [
		'Use badge text such as “Overdue” to communicate the state. Check its contrast on the surrounding surface.',
		'When a badge supplements an action, include the important count or state in the action’s accessible name or description.'
	],
	Breadcrumbs: [
		'Give each ancestor a recognizable link name and make the last item describe the current page.',
		'Check that the current item is announced as the current page and separators are skipped.'
	],
	Button: [
		'Give icon-only buttons a text `label` or `aria-label`. Keep the name specific to the action.',
		'Verify Enter and Space activate the button once, and keep the focus ring visible against the surrounding surface.'
	],
	ButtonGroup: [
		'Give related buttons a group `label` and name every icon-only action.',
		'Tab through the individual buttons and check that keyboard focus remains visible along joined edges.'
	],
	Calendar: [
		'Check that a screen reader announces full dates, the displayed month, disabled days and the selected date or range.',
		'Test arrows, Home, End and Page Up or Page Down across month boundaries and with unavailable dates.'
	],
	Card: [
		'Put a descriptive heading in the card when it introduces a distinct topic.',
		'Use focusable buttons or links for card actions and check focus order when the card contains multiple controls.'
	],
	CheckBox: [
		'Use a label that describes the single option and place related options in a named group.',
		'Check that Space toggles the checkbox and that checked, unchecked and any indeterminate state can be distinguished.'
	],
	ColorPicker: [
		'Name the field and verify the numeric controls expose color channels and opacity. Explain the chosen format or invalid value in text.',
		'Check that the entire edit can be completed using the keyboard, including switching formats, entering a value and dismissing the picker.'
	],
	Combobox: [
		'Give the input a persistent label. Preserve readable option text when using a custom `suggestion` snippet.',
		'Test typing, arrow navigation, Enter and Escape. Check loading, empty results and retry feedback with a screen reader.'
	],
	CommandPalette: [
		'Provide a discoverable opening control and choose a shortcut that works alongside the browser, operating system and assistive technology.',
		'Verify that focus starts in search, Up and Down move through results, Enter invokes the selected command, and Escape restores focus.'
	],
	ConfirmDialog: [
		'Name the item and consequence in a destructive confirmation. Use specific action labels such as “Delete project” and a safe cancel action.',
		'Verify initial focus favors the safe action. Test Escape, error announcements after failed submission and restoration of opener focus.'
	],
	ContextMenu: [
		'Make the target discoverable and test opening with Shift+F10, then navigating and activating actions with the keyboard.',
		'Use concise action names and check Escape returns focus to the target.'
	],
	CopyButton: [
		'Name what will be copied, especially if several copy buttons are on the page.',
		'Trigger both success and failure with the keyboard. Check that the feedback is announced and focus stays on the button.'
	],
	CustomDialog: [
		'Give the dialog a descriptive title and make form fields, errors and custom actions understandable on their own.',
		'Check initial focus, keyboard dismissal, dirty-state confirmation and focus return. Verify custom close controls use the supplied close action.'
	],
	DataGrid: [
		'Give the grid an accessible name and each column a descriptive label. Preserve the cell’s meaning in custom render snippets.',
		'Verify arrow navigation, sorting and selection with the keyboard. For editing, test Enter or F2, Escape and validation feedback, including after scrolling a virtual grid.'
	],
	DatePicker: [
		'Use a visible field label and check that the displayed date format and validation feedback are clear in the chosen locale.',
		'Test typed dates and the full keyboard path through Alt+Down, day selection and Escape. Check focus return on narrow screens.'
	],
	DateRangePicker: [
		'Use a label that identifies the whole range and expose separate start and end values. Explain constraints such as minimum stay.',
		'Test keyboard selection of both endpoints, presets and unavailable days. If using confirmation, check Apply commits and Escape discards the draft.'
	],
	DateTimePicker: [
		'Name the field and make the intended time zone clear. Check that skipped and repeated local times have understandable feedback.',
		'Test keyboard transitions between date, time and time-zone controls. Verify cancellation and focus return when the picker closes.'
	],
	Drawer: [
		'Give the drawer a descriptive title and provide an explicit, reachable close action.',
		'Check focus trapping and return, Escape dismissal, and access to actions in the narrow bottom sheet with a keyboard.'
	],
	EmptyState: [
		'Use distinct text for loading, empty results and failed requests. Provide a clear next action where one exists.',
		'Check the status or error message is announced when content changes and that any action remains keyboard reachable.'
	],
	Expander: [
		'Use a short title that predicts the content. Verify the header announces its expanded or collapsed state.',
		'Open and close with Enter and Space. Check that controls inside a collapsed panel leave the tab order.'
	],
	ExpandingContainer: [
		'When used as a disclosure, provide a button with `aria-expanded` and connect it to the content with `aria-controls`.',
		'Check that collapsed content cannot be focused. If closing while focus is inside, return focus to the controlling button.'
	],
	FileDialog: [
		'Explain accepted file types, limits and the intended operation in the dialog or file field label and hint.',
		'Choose, remove and submit files using only the keyboard. Check that errors and pending feedback are announced and focus returns after dismissal.'
	],
	FileInput: [
		'Give the picker a clear label and explain accepted types, sizes and counts before selection.',
		'Check the native picker works via keyboard alongside drag and drop. Verify rejected file messages, removal, progress and retry controls.'
	],
	Form: [
		'Use a named submit button and keep related fields in a logical reading and tab order.',
		'Submit with invalid values and check that the error summary and field errors are announced, invalid fields can be reached, and async failure leaves entries intact.'
	],
	FormField: [
		'Forward the snippet’s `input` attributes to the actual control so its ID, hint and invalid state stay connected.',
		'Use `group` and a legend for related controls. Test that errors and hints remain available after focus moves to an invalid control.'
	],
	Icon: [
		'Give a standalone meaningful icon a text label through nearby text or its accessible container.',
		'Keep purely decorative icons hidden from assistive technology and avoid exposing their internal SVG as a tab stop.'
	],
	Input: [
		'Give the input a visible label and use hints for constraints. Keep error feedback associated with the control.',
		'For password reveal and clear actions, check the buttons have useful names and can be activated without losing the field’s context.'
	],
	Island: [
		'Name the expand and collapse control for the content it reveals.',
		'Check that keyboard users can reach expanded content and that collapsing it leaves focus in a predictable place.'
	],
	List: [
		'Provide descriptive labels for custom row actions, including any add and remove controls.',
		'Tab through rows and verify focus stays useful when an item is removed or when an empty state replaces the list.'
	],
	LocaleProvider: [
		'Set the document or container `lang` and `dir` to match the content and its reading direction.',
		'Translate visible and screen reader messages together. Preserve interpolation placeholders and verify date, time and number formatting with the expected locale.'
	],
	Menu: [
		'Name the trigger and preserve distinct action names, including when items use icons or custom content.',
		'Test Up and Down, Home and End, typeahead and activation with Enter. Escape should close the menu and restore trigger focus.'
	],
	NavHamburgerIcon: [
		'Place the decorative icon inside a named button that reports the navigation’s open state with `aria-expanded`.',
		'Check that the icon remains visible in forced colors and that the button still communicates its state when animation is disabled.'
	],
	NavMenu: [
		'Give the navigation landmark a useful `title`, especially when the page contains other navigation landmarks.',
		'Check that collapsed items still announce their names and current state. Test keyboard opening and dismissal in the narrow layout.'
	],
	NavMenuItem: [
		'Use a distinct text `label` for the item even when collapsed to an icon. Mark the current route as active.',
		'Test activation as a link or button according to the item’s purpose, and confirm disabled items cannot activate.'
	],
	NumberInput: [
		'Label the quantity and include its unit or currency and expected precision where useful.',
		'Check typing, arrow steps and increment or decrement buttons at min and max. Verify that invalid text gets understandable feedback.'
	],
	Overlay: [
		'Name the dialog with `aria-labelledby` or `aria-label` and connect any supporting description.',
		'Check initial focus, that Tab stays inside a modal, and that dismissal restores focus. Provide a keyboard dismissal action if Escape is disabled.'
	],
	Pagination: [
		'Check that the current page and the previous and next controls have meaningful accessible names.',
		'Verify keyboard focus after page changes and check invalid page numbers are explained in the page entry field.'
	],
	PinInput: [
		'Give the code field a persistent label and state the expected length in its hint.',
		'Test keyboard entry, paste and one-time-code autofill as one field. Verify leading zeroes and invalid-length feedback.'
	],
	Popover: [
		'Give the panel a useful label and use a named button for the trigger. Reflect its state with `aria-expanded` and `aria-controls`.',
		'Check opening focus, Escape dismissal and focus return. Repeat the test in bottom-sheet mode when enabled.'
	],
	ProgressBar: [
		'Pass a message that names the operation. Use determinate progress when a value is known and indeterminate progress while waiting for one.',
		'Check that a screen reader announces the named range correctly and communicate completion separately when the bar disappears.'
	],
	ProgressDialog: [
		'Use a descriptive title and provide text for the current phase, especially when progress is indeterminate.',
		'Test keyboard focus while updates arrive and where focus returns when the dialog closes. Ensure users know how or when the operation will finish.'
	],
	PromptDialog: [
		'Label the requested input and describe the expected format. Use a specific submit label.',
		'Verify the field receives initial focus, invalid input is announced and Escape closes the dialog and restores focus.'
	],
	Radio: [
		'Give the option a descriptive label and group mutually exclusive choices under one shared native name.',
		'Check that arrows move within the radio group and that checked and disabled states are announced.'
	],
	RadioGroup: [
		'Give the group a descriptive label and distinguish every option by its text.',
		'Check native arrow navigation, skipping disabled items, and verify any required-state feedback on attempted submission.'
	],
	RangeSlider: [
		'Give the range a group label and check that lower and upper thumbs have distinct accessible names.',
		'Test the arrow keys and Home and End on both thumbs. Check that focus and both values remain distinguishable when the handles meet.'
	],
	ScrollArea: [
		'When content overflows, verify keyboard users can enter the region, scroll it and tab onward.',
		'Provide a descriptive label when the scroll area needs to be identified separately and keep the focus indicator visible.'
	],
	SegmentedControl: [
		'Label the group and each choice in text. Keep the selected segment discernible without color.',
		'Verify arrows move between available native radio options and Tab leaves the group.'
	],
	Select: [
		'Use a persistent field label and clear option text. Give option groups meaningful names when used.',
		'Test opening, arrow navigation, Enter and Escape. In multiple selection, check that selected values and chip removal are available by keyboard and announced.'
	],
	SelectDialog: [
		'Name the dialog and distinguish each choice with meaningful text. Explain a required choice near the field.',
		'Test Escape when the options popup and dialog are both open. Verify the popup closes first and focus returns to the opener after dialog dismissal.'
	],
	Separator: [
		'Use separators to mark boundaries. Give each surrounding section its own heading when it needs a name.',
		'Check that a vertical separator exposes the correct orientation and decorative dividers leave keyboard navigation uninterrupted.'
	],
	Skeleton: [
		'Expose a named loading status or apply `aria-busy` to the content region while placeholders are visible.',
		'Verify placeholders are skipped by assistive technology and the real content can be reached after loading.'
	],
	Slider: [
		'Use a visible label and expose the meaning of the value, including units or a description where needed.',
		'Test arrow increments and Home and End. Verify focus and the thumb remain visible with high contrast themes.'
	],
	Spinner: [
		'Give the spinner a label that names the waiting operation.',
		'Check that loading is communicated without animation and announce completion if the resulting change has no other status.'
	],
	SplitButton: [
		'Name the primary action and give the secondary trigger a specific `menuLabel`.',
		'Tab to both buttons, activate the primary action with Enter or Space, and verify Escape returns focus from the menu to its trigger.'
	],
	SplitPane: [
		'Give the separator a `label` that identifies the pane it resizes.',
		'Test arrow resizing and Home and End at size limits, including horizontal layouts in right-to-left pages. Check both panes remain keyboard scrollable.'
	],
	Stat: [
		'Supply a descriptive metric label, value and unit where needed.',
		'Use text to explain the trend and context, so movement is understood without color or the trend icon.'
	],
	Stepper: [
		'Name steps in logical order and make the current step clear. Use text to explain what remains before users can advance.',
		'Test Back and Next and any direct step buttons with the keyboard. Check focus and validation when the active panel changes.'
	],
	Tabs: [
		'Give the tab list a meaningful label and every tab a distinct name that predicts its panel content.',
		'Test arrows, Home and End, then Tab into the active panel. Verify disabled tabs are skipped.'
	],
	TagInput: [
		'Label the field and explain how to add tags or what characters are accepted.',
		'Test keyboard add, edit and remove actions. Confirm each existing tag’s edit and remove buttons announce which tag they affect.'
	],
	Terminal: [
		'Give the terminal region a nearby heading and provide a readable text transcript or status summary for important output.',
		'Enable xterm’s `screenReaderMode` through `options` where needed. Check keyboard access and how users can move focus out of the terminal.'
	],
	TerminalDialog: [
		'Give the dialog a specific title and provide a readable alternative for important terminal output.',
		'Check that the terminal’s keyboard handling leaves the close button reachable and that focus returns to the opener after dismissal.'
	],
	Textarea: [
		'Use a persistent label and connect hints, validation and any character limit to the field.',
		'Verify keyboard editing and focus visibility at long lengths and when the textarea resizes.'
	],
	TimePicker: [
		'Label the time field and check the locale’s display format, including AM or PM when applicable.',
		'Test segmented entry and keyboard selection in the clock. Explain unavailable times and verify Escape restores focus.'
	],
	TimeRangePicker: [
		'Give the range a label and keep the start and end labels distinct. Explain when an end time falls on the following day.',
		'Test keyboard navigation between the endpoints and available times, then check minimum or maximum duration feedback.'
	],
	Timeline: [
		'Give timeline items descriptive titles and include date or time where order matters.',
		'Keep status meaning in text, including in custom item snippets, and verify entries are read in the intended order.'
	],
	Toaster: [
		'Keep notifications concise and check that the message is announced once. Keep important or actionable notifications available long enough to act.',
		'Test Tab access to actions and dismiss buttons, including whether timing pauses while focus is inside. Keep durable feedback available for critical errors.'
	],
	Toggle: [
		'Use a persistent label for the setting and verify that on and off states can be distinguished by more than color.',
		'Check that Space toggles the setting and a screen reader announces its new state.'
	],
	Tooltip: [
		'Use tooltip text as supplemental information. Give the trigger its own accessible name.',
		'Verify the tip opens on keyboard focus, stays readable on hover and closes with Escape. Keep actionable content in a popover.'
	],
	TreeView: [
		'Name the tree and each item, including when rendered with a custom snippet.',
		'Test arrow navigation, expanding and collapsing branches, Home and End, and Enter activation. Verify focus and selection are announced separately.'
	]
};
