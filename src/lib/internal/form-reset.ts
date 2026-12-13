type FormControl = Element & { form: HTMLFormElement | null };
type TextControl = HTMLInputElement | HTMLTextAreaElement;

const callbacksByRoot = new WeakMap<Node, WeakMap<Element, () => void>>();

export function onFormReset(control: FormControl, reset: () => void) {
	const root = control.getRootNode();
	let callbacks = callbacksByRoot.get(root);
	if (!callbacks) {
		const registered = new WeakMap<Element, () => void>();
		callbacks = registered;
		callbacksByRoot.set(root, registered);
		root.addEventListener(
			'reset',
			(event) => {
				const form = event.target as HTMLFormElement | null;
				if (!form?.elements) return;
				// A browser can run microtasks between listeners of a trusted reset event.
				setTimeout(() => {
					if (event.defaultPrevented) return;
					for (const element of form.elements) registered.get(element)?.();
				}, 0);
			},
			{ capture: true }
		);
	}
	callbacks.set(control, reset);
	return () => {
		callbacks.delete(control);
	};
}

export function syncFormReset<T extends FormControl>(control: T, reset: (control: T) => void) {
	return { destroy: onFormReset(control, () => reset(control)) };
}

// Keep the SSR defaults until Svelte has read any edits made before hydration.
export function syncValueDefault(control: TextControl, defaultValue: string | number) {
	const update = (next: string | number) => setValueDefault(control, next);
	update(defaultValue);
	return { update };
}

function setValueDefault(control: TextControl, value: string | number) {
	const next = String(value);
	if (control.defaultValue === next) return;
	const current = control.value;
	control.defaultValue = next;
	if (control.value !== current) control.value = current;
}

const valueEvents = ['change', 'focusin', 'focusout', 'animationstart'];

type NativeTextOptions<T extends TextControl> = {
	read: (control: T) => void;
	reset?: (control: T) => void;
};

/** Reconcile edits and form resets that arrive without a native input event. */
export function observeNativeValue<T extends TextControl>(
	control: T,
	{ read, reset = read }: NativeTextOptions<T>
) {
	// The HTML default is still the prerendered value when this action starts.
	if (control.value !== control.defaultValue) read(control);
	const stopReset = onFormReset(control, () => reset(control));

	function sync(event: Event) {
		if (
			event.type !== 'animationstart' ||
			(event as AnimationEvent).animationName === 'sl-autofill'
		) {
			read(control);
		}
	}

	for (const type of valueEvents) control.addEventListener(type, sync);
	return {
		destroy() {
			for (const type of valueEvents) control.removeEventListener(type, sync);
			stopReset();
		}
	};
}

type FormattedValue = NativeTextOptions<HTMLInputElement> & {
	value: string | undefined;
	defaultValue: string;
};

export function syncFormattedValue(control: HTMLInputElement, options: FormattedValue) {
	const observer = observeNativeValue(control, options);
	setValueDefault(control, options.defaultValue);
	return {
		destroy: observer.destroy,
		update({ value, defaultValue }: FormattedValue) {
			setValueDefault(control, defaultValue);
			if (value !== undefined && control.value !== value) control.value = value;
		}
	};
}

export function syncCheckedDefault(control: HTMLInputElement, defaultChecked: boolean) {
	function update(next: boolean) {
		const current = control.checked;
		control.defaultChecked = next;
		if (control.checked !== current) control.checked = current;
	}
	update(defaultChecked);
	return { update };
}
