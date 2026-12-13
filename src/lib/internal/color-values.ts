export type ColorFormat = 'hex' | 'rgb' | 'hsl';

type Rgba = { red: number; green: number; blue: number; alpha: number };
export type Hsva = { hue: number; saturation: number; brightness: number; alpha: number };

const numberPattern = /^[+-]?(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/i;
const angleUnits: Record<string, number> = { grad: 0.9, rad: 180 / Math.PI, turn: 360 };

function boundedNumber(token: string, limit: number, percent = false) {
	const numeric = percent ? token.slice(0, -1) : token;
	if (!numberPattern.test(numeric)) return NaN;
	const value = Number(numeric);
	const maximum = percent ? 100 : limit;
	return value >= 0 && value <= maximum ? (value / maximum) * limit : NaN;
}

function angle(token: string) {
	const [, numeric = '', unit = 'deg'] = /^(.*?)(deg|grad|rad|turn)?$/i.exec(token) ?? [];
	if (!numberPattern.test(numeric)) return NaN;
	const degrees = Number(numeric) * (angleUnits[unit.toLowerCase()] ?? 1);
	return ((degrees % 360) + 360) % 360;
}

function chromaToRgb(hue: number, chroma: number, offset: number, alpha: number): Rgba {
	const sector = hue / 60;
	const cross = chroma * (1 - Math.abs((sector % 2) - 1));
	const [red, green, blue] = [
		[chroma, cross, 0],
		[cross, chroma, 0],
		[0, chroma, cross],
		[0, cross, chroma],
		[cross, 0, chroma],
		[chroma, 0, cross]
	][Math.floor(sector)];
	const byte = (channel: number) => Math.round(Math.max(0, Math.min(1, channel + offset)) * 255);
	return {
		red: byte(red),
		green: byte(green),
		blue: byte(blue),
		alpha
	};
}

function rgbRange({ red, green, blue }: Rgba) {
	const high = Math.max(red, green, blue);
	const low = Math.min(red, green, blue);
	const difference = high - low;
	let hue = 0;
	if (difference) {
		if (high === red) hue = (green - blue) / difference;
		else if (high === green) hue = 2 + (blue - red) / difference;
		else hue = 4 + (red - green) / difference;
		hue = (hue * 60 + 360) % 360;
	}
	return { high, low, difference, hue };
}

export function parseColor(text: string): Rgba | undefined {
	const trimmed = text.trim();
	const hex = /^#?([a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i.exec(trimmed);
	if (hex) {
		const digits = hex[1].length <= 4 ? hex[1].replace(/./g, (digit) => digit + digit) : hex[1];
		const [red, green, blue, alpha = 255] = digits.match(/../g)!.map((pair) => parseInt(pair, 16));
		return { red, green, blue, alpha };
	}

	const expression = /^(rgba?|hsla?)\(([^()]*)\)$/i.exec(trimmed);
	if (!expression) return;
	const [, mode, argumentsText] = expression;
	let channels: string[];
	let opacity: string | undefined;
	if (argumentsText.includes(',')) {
		channels = argumentsText.split(',').map((token) => token.trim());
		if (channels.length === 4) opacity = channels.pop();
	} else {
		const parts = argumentsText.split('/');
		if (parts.length > 2) return;
		channels = parts[0].trim().split(/\s+/);
		opacity = parts[1]?.trim();
	}
	if (channels.length !== 3) return;
	const alpha =
		opacity === undefined
			? 255
			: Math.round(boundedNumber(opacity, 1, opacity.endsWith('%')) * 255);
	if (!Number.isFinite(alpha)) return;

	if (mode.toLowerCase().startsWith('rgb')) {
		const [red, green, blue] = channels.map((token) =>
			Math.round(boundedNumber(token, 255, token.endsWith('%')))
		);
		if ([red, green, blue].every(Number.isFinite)) return { red, green, blue, alpha };
		return;
	}

	const [hueText, saturationText, lightnessText] = channels;
	if (!saturationText.endsWith('%') || !lightnessText.endsWith('%')) return;
	const hue = angle(hueText);
	const saturation = boundedNumber(saturationText, 1, true);
	const lightness = boundedNumber(lightnessText, 1, true);
	if (![hue, saturation, lightness].every(Number.isFinite)) return;
	const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
	return chromaToRgb(hue, chroma, lightness - chroma / 2, alpha);
}

export function toHex({ red, green, blue, alpha }: Rgba) {
	const channels = alpha === 255 ? [red, green, blue] : [red, green, blue, alpha];
	return (
		'#' +
		channels
			.map((channel) => channel.toString(16).padStart(2, '0'))
			.join('')
			.toUpperCase()
	);
}

export function formatColor(color: Rgba, format: ColorFormat) {
	if (format === 'hex') return toHex(color);
	const { red, green, blue, alpha } = color;
	const percent = (amount: number) => `${Number((amount * 100).toFixed(2))}%`;
	const opacity = alpha === 255 ? '' : ` / ${percent(alpha / 255)}`;
	if (format === 'rgb') return `rgb(${red} ${green} ${blue}${opacity})`;
	const { high, low, difference, hue } = rgbRange(color);
	const lightness = (high + low) / 510;
	const saturation = difference ? difference / (255 * (1 - Math.abs(2 * lightness - 1))) : 0;
	return `hsl(${Number(hue.toFixed(2))} ${percent(saturation)} ${percent(lightness)}${opacity})`;
}

export function toHsva(color: Rgba): Hsva {
	const { high, difference, hue } = rgbRange(color);
	return {
		hue,
		saturation: high ? difference / high : 0,
		brightness: high / 255,
		alpha: color.alpha
	};
}

export function fromHsva({ hue, saturation, brightness, alpha }: Hsva): Rgba {
	const chroma = brightness * saturation;
	return chromaToRgb(hue % 360, chroma, brightness - chroma, alpha);
}
