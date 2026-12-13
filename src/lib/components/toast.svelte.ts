export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastAction {
	label: string;
	onclick: () => void;
}

export interface ToastOptions {
	variant?: ToastVariant;
	title?: string;
	/** Auto-dismiss after N ms. `0` keeps it until dismissed. Default 4000. */
	duration?: number;
	/** Dismisses the toast and calls `onclick` when activated. */
	action?: ToastAction;
}

export interface ToastItem {
	id: number;
	message: string;
	variant: ToastVariant;
	title?: string;
	action?: ToastAction;
}

export interface ToastTiming {
	duration: number;
	remaining: number;
	deadline: number | null;
}

interface ToastTimer {
	timing: ToastTiming;
	timeout?: ReturnType<typeof setTimeout>;
	pausedBy: Set<HTMLElement>;
}

let items = $state<ToastItem[]>([]);
let seq = 0;
// Timer membership follows items, and only the timing fields need reactivity.
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const timers = new Map<number, ToastTimer>();

/** Reactive accessor — read inside a component to track toast changes. */
export function getToasts(): ToastItem[] {
	return items;
}

export function getToastTiming(id: number): ToastTiming | undefined {
	return timers.get(id)?.timing;
}

function startTimer(id: number, timer: ToastTimer) {
	timer.timing.deadline = performance.now() + timer.timing.remaining;
	timer.timeout = setTimeout(() => dismissToast(id), timer.timing.remaining);
}

function syncTimer(id: number, timer: ToastTimer) {
	const { deadline } = timer.timing;
	const paused = timer.pausedBy.size > 0 || (typeof document !== 'undefined' && document.hidden);
	if (paused && deadline !== null) {
		clearTimeout(timer.timeout);
		timer.timeout = undefined;
		timer.timing.remaining = Math.max(0, deadline - performance.now());
		timer.timing.deadline = null;
	} else if (!paused && deadline === null) {
		startTimer(id, timer);
	}
}

function syncVisibility() {
	for (const [id, timer] of timers) syncTimer(id, timer);
}

export function setToastPaused(id: number, source: HTMLElement, paused: boolean) {
	const timer = timers.get(id);
	if (!timer) return;
	if (paused) timer.pausedBy.add(source);
	else timer.pausedBy.delete(source);
	syncTimer(id, timer);
}

export function dismissToast(id: number) {
	const timer = timers.get(id);
	if (timer) {
		clearTimeout(timer.timeout);
		timers.delete(id);
		if (!timers.size && typeof document !== 'undefined') {
			document.removeEventListener('visibilitychange', syncVisibility);
		}
	}
	items = items.filter((t) => t.id !== id);
}

export function clearToasts() {
	for (const { timeout } of timers.values()) clearTimeout(timeout);
	timers.clear();
	if (typeof document !== 'undefined')
		document.removeEventListener('visibilitychange', syncVisibility);
	items = [];
}

interface ToastFn {
	(message: string, opts?: ToastOptions): number;
	success: (message: string, opts?: ToastOptions) => number;
	error: (message: string, opts?: ToastOptions) => number;
	warning: (message: string, opts?: ToastOptions) => number;
	info: (message: string, opts?: ToastOptions) => number;
}

function push(message: string, opts: ToastOptions = {}): number {
	const id = ++seq;
	const duration = opts.duration ?? 4000;
	if (duration > 0) {
		const timing = $state<ToastTiming>({ duration, remaining: duration, deadline: null });
		const timer: ToastTimer = { timing, pausedBy: new Set() };
		if (!timers.size && typeof document !== 'undefined') {
			document.addEventListener('visibilitychange', syncVisibility);
		}
		timers.set(id, timer);
		syncTimer(id, timer);
	}
	items.push({
		id,
		message,
		variant: opts.variant ?? 'info',
		title: opts.title,
		action: opts.action
	});
	return id;
}

export const toast = push as ToastFn;
toast.success = (m, o) => push(m, { ...o, variant: 'success' });
toast.error = (m, o) => push(m, { ...o, variant: 'error' });
toast.warning = (m, o) => push(m, { ...o, variant: 'warning' });
toast.info = (m, o) => push(m, { ...o, variant: 'info' });
