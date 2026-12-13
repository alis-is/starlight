import { tick } from 'svelte';

export interface Segment<Part extends string> {
	part: Part;
	start: number;
	end: number;
}

export function handleSegmentKey<Part extends string>(
	event: KeyboardEvent,
	segments: Segment<Part>[],
	step: (part: Part, amount: 1 | -1) => string | undefined,
	getSegments: (value: string) => Segment<Part>[]
) {
	if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
		return false;
	}

	const input = event.currentTarget as HTMLInputElement;
	const selectionStart = input.selectionStart ?? 0;
	const selectionEnd = input.selectionEnd ?? 0;
	const current = segments.findIndex(
		({ start, end }) => selectionStart >= start && selectionEnd <= end
	);
	if (current === -1) return false;

	const segment = segments[current];
	if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
		const value = step(segment.part, event.key === 'ArrowUp' ? 1 : -1);
		if (value === undefined) return false;
		event.preventDefault();
		const next = getSegments(value).find(({ part }) => part === segment.part);
		if (next) {
			// Svelte updates the input value after the event. Restore the selected part after that update.
			void tick().then(() => {
				if (input.matches(':focus') && input.value === value) {
					input.setSelectionRange(next.start, next.end);
				}
			});
		}
		return true;
	}

	const selected = selectionStart === segment.start && selectionEnd === segment.end;
	if (selected && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
		const next = segments[current + (event.key === 'ArrowLeft' ? -1 : 1)];
		if (next) {
			event.preventDefault();
			input.setSelectionRange(next.start, next.end);
			return true;
		}
	}

	return false;
}
