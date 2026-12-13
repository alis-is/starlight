export function isCompositionKey(event: KeyboardEvent) {
	// Some browsers report the keystroke that ends composition as key code 229.
	return event.isComposing || event.keyCode === 229;
}
