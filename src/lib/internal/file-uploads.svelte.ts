import { SvelteMap } from 'svelte/reactivity';

export type FileUploadHandler = (
	file: File,
	options: { signal: AbortSignal; onProgress: (percent: number) => void }
) => Promise<void>;

interface Upload {
	controller: AbortController;
	phase: 'uploading' | 'done' | 'error';
	progress?: number;
	error?: string;
}

export class FileUploads {
	uploads = new SvelteMap<number, Upload>();

	sync(rows: { uid: number; it: File }[], upload: FileUploadHandler | undefined) {
		if (this.uploads.size) {
			// eslint-disable-next-line svelte/prefer-svelte-reactivity -- Only consulted during this sync.
			const ids = upload && new Set(rows.map((row) => row.uid));
			for (const id of this.uploads.keys()) {
				if (!ids?.has(id)) this.remove(id);
			}
		}
		if (!upload) return;
		for (const { uid, it } of rows) {
			if (!this.uploads.has(uid)) void this.start(uid, it, upload);
		}
	}

	remove(id: number) {
		const task = this.uploads.get(id);
		this.uploads.delete(id);
		task?.controller.abort();
	}

	async start(id: number, file: File, upload: FileUploadHandler) {
		const controller = new AbortController();
		this.uploads.set(id, { controller, phase: 'uploading' });
		const onProgress = (percent: number) => {
			const task = this.uploads.get(id);
			if (
				task?.controller !== controller ||
				task.phase !== 'uploading' ||
				!Number.isFinite(percent)
			)
				return;
			this.uploads.set(id, { ...task, progress: Math.max(0, Math.min(100, percent)) });
		};
		try {
			await upload(file, { signal: controller.signal, onProgress });
			if (!controller.signal.aborted) this.uploads.set(id, { controller, phase: 'done' });
		} catch (error) {
			if (!controller.signal.aborted) {
				this.uploads.set(id, {
					controller,
					phase: 'error',
					error: error instanceof Error ? error.message : undefined
				});
			}
		}
	}
}
