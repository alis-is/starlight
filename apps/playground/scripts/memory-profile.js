import { mount, tick, unmount } from 'svelte';
import '../../../src/lib/core.sass';
import MemoryProfile from '../src/lib/MemoryProfile.svelte';

function assert(condition, message) {
	if (!condition) throw new Error(message);
}

function edit(input, value) {
	input.value = value;
	input.dispatchEvent(new Event('input', { bubbles: true }));
}

async function exerciseForm(fieldCount) {
	const start = performance.now();
	const instance = mount(MemoryProfile, { target: document.body, props: { fieldCount } });
	await tick();
	const form = document.querySelector('form');
	const inputs = form.querySelectorAll('input');
	const status = form.querySelector('output');
	assert(inputs.length === fieldCount, `Expected ${fieldCount} form inputs`);
	const mounted = performance.now();

	const first = inputs[0];
	const middle = inputs[Math.floor(fieldCount / 2)];
	const last = inputs[fieldCount - 1];
	edit(first, 'Updated first item');
	edit(middle, '');
	edit(last, 'Updated last item');
	await tick();
	await tick();
	assert(form.querySelector('[data-invalid]'), 'Editing did not show a validation error');
	assert(status.dataset.dirty === 'true', 'Editing did not mark the form dirty');
	edit(middle, 'Updated middle item');
	await tick();
	await tick();
	const edited = performance.now();

	form.requestSubmit();
	await new Promise((resolve) => setTimeout(resolve, 0));
	assert(Number(status.dataset.submitted) === fieldCount, 'Valid form data was not submitted');
	const submitted = performance.now();

	form.reset();
	await new Promise((resolve) => setTimeout(resolve, 0));
	assert(status.dataset.dirty === 'false' && first.value === 'Item 1', 'Form did not reset');
	edit(first, 'Pending validation');
	await tick();
	await tick();
	assert(status.dataset.validating === 'true', 'Expected pending validation at unmount');
	await unmount(instance);
	assert(!document.body.childElementCount, 'Form unmount left elements in the document');
	return {
		mount: mounted - start,
		edit: edited - mounted,
		submit: submitted - edited,
		resetAndUnmount: performance.now() - submitted
	};
}

async function openPicker(trigger, narrow) {
	trigger.focus({ preventScroll: true });
	trigger.click();
	await tick();
	const panel = document.getElementById(trigger.getAttribute('aria-controls'));
	const visible = narrow ? 'dialog:modal' : '[popover]:popover-open';
	assert(
		trigger.getAttribute('aria-expanded') === 'true' && panel?.matches(visible),
		`Picker did not open (${trigger.getAttribute('aria-label')})`
	);
	return panel;
}

async function exercisePicker(trigger, narrow) {
	const start = performance.now();
	const panel = await openPicker(trigger, narrow);
	const control = panel.querySelector(
		'[aria-label="Next month"], [role="tab"][aria-selected="false"], [role="option"][aria-selected="false"]:enabled, input[type="range"]'
	);
	assert(control, `Picker has no control to exercise (${panel.getAttribute('aria-label')})`);
	if (control instanceof HTMLInputElement) {
		edit(control, control.value === '25' ? '75' : '25');
	} else {
		control.click();
	}
	await tick();
	const active = performance.now() - start;

	// Give position and viewport observers a frame with the overlay open.
	await new Promise(requestAnimationFrame);
	const closing = performance.now();
	if (narrow) {
		panel.dispatchEvent(new Event('cancel', { cancelable: true }));
	} else {
		panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
	}
	await tick();
	assert(
		!panel.isConnected && trigger.getAttribute('aria-expanded') === 'false',
		`Picker did not close (${trigger.getAttribute('aria-label')})`
	);
	return active + performance.now() - closing;
}

let pickerFixture;

async function mountPickers() {
	pickerFixture = mount(MemoryProfile, { target: document.body });
	await tick();
}

async function unmountOpenPicker(narrow, index = 0) {
	const triggers = document.querySelectorAll('button[aria-haspopup="dialog"]');
	await openPicker(triggers[index % triggers.length], narrow);
	await unmount(pickerFixture);
	pickerFixture = undefined;
	assert(
		!document.body.childElementCount,
		'Unmounting an open picker left elements in the document'
	);
}

window.mountPickers = mountPickers;
window.unmountOpenPicker = unmountOpenPicker;

window.profilePickerUnmounts = async ({ cycles, narrow }) => {
	const start = performance.now();
	for (let cycle = 0; cycle < cycles; cycle++) {
		await mountPickers();
		await unmountOpenPicker(narrow, cycle);
	}
	return { unmountOpenPicker: (performance.now() - start) / cycles };
};

window.profileForms = async ({ cycles, fieldCount }) => {
	const times = { mount: 0, edit: 0, submit: 0, resetAndUnmount: 0 };
	for (let cycle = 0; cycle < cycles; cycle++) {
		const sample = await exerciseForm(fieldCount);
		for (const name of Object.keys(times)) times[name] += sample[name] / cycles;
	}
	return times;
};

window.profilePickers = async ({ cycles, narrow }) => {
	const triggers = [...document.querySelectorAll('button[aria-haspopup="dialog"]')];
	assert(triggers.length === 6, 'Expected six picker triggers');
	let elapsed = 0;
	for (let cycle = 0; cycle < cycles; cycle++) {
		for (const trigger of triggers) elapsed += await exercisePicker(trigger, narrow);
	}
	return { interaction: elapsed / (cycles * triggers.length) };
};
