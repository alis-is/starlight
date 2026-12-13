import type { PromiseFinalizers } from '../types.ts';
import { USER_CANCELED } from './constants.ts';

/** Keep the pending promise and the visible dialog in sync. */
export class DialogRequest {
	open = $state(false);
	#pending?: PromiseFinalizers;

	show<T>(initialize: () => void): Promise<T> {
		// A second request must not replace the first submission while it is saving.
		if (this.open) return Promise.reject(USER_CANCELED);
		return new Promise<T>((resolve, reject) => {
			initialize();
			this.#pending = { resolve, reject };
			this.open = true;
		});
	}

	accept(value?: unknown) {
		this.#pending?.resolve(value);
		this.#pending = undefined;
		this.open = false;
	}

	cancel = () => {
		this.#pending?.reject(USER_CANCELED);
		this.#pending = undefined;
		this.open = false;
	};
}
