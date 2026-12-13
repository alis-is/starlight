import { numberFormat } from './intl.ts';
interface Limits {
	accept?: string | null;
	multiple: boolean | null;
	maxFiles?: number;
	maxSize?: number;
}

export type RejectedFile = { file: File; reason: 'type' | 'size' | 'count' };

export function selectFiles(files: FileList, { accept, multiple, maxFiles, maxSize }: Limits) {
	const types =
		accept
			?.toLowerCase()
			.split(',')
			.map((type) => type.trim())
			.filter(Boolean) ?? [];
	const limit = Math.min(multiple ? Infinity : 1, maxFiles ?? Infinity);
	const accepted: File[] = [];
	const rejected: RejectedFile[] = [];

	for (const file of files) {
		if (types.length && !matchesType(file, types)) rejected.push({ file, reason: 'type' });
		else if (maxSize !== undefined && file.size > maxSize) rejected.push({ file, reason: 'size' });
		else if (accepted.length >= limit) rejected.push({ file, reason: 'count' });
		else accepted.push(file);
	}

	return { accepted, rejected };
}

function matchesType(file: File, types: string[]) {
	const name = file.name.toLowerCase();
	const mime = file.type.toLowerCase();
	return types.some((type) => {
		if (type.startsWith('.')) return name.endsWith(type);
		if (type.endsWith('/*')) return mime.startsWith(type.slice(0, -1));
		return mime === type;
	});
}

export function imagePreview(node: HTMLImageElement, file: File) {
	const url = URL.createObjectURL(file);
	node.src = url;
	return { destroy: () => URL.revokeObjectURL(url) };
}

const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'];

export function formatFileSize(bytes: number, locale: string) {
	const index = bytes > 0 ? Math.min(units.length - 1, Math.floor(Math.log10(bytes) / 3)) : 0;
	return numberFormat(locale, {
		style: 'unit',
		unit: units[index],
		maximumFractionDigits: 1
	}).format(bytes / 1000 ** index);
}
