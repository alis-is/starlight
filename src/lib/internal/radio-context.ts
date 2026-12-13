export const RADIO_GROUP = Symbol('sl-radio-group');

export interface RadioGroupContext {
	readonly name: string;
	readonly form: string | undefined;
	readonly defaultValue: unknown;
	value: unknown;
	readonly disabled: boolean;
	readonly required: boolean;
}
