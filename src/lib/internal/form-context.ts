import { getContext, setContext } from 'svelte';

export type FormValue = FormDataEntryValue | readonly FormDataEntryValue[];
/** Native form values keyed by name, represented as an array when a name occurs more than once. */
export type FormValues = Readonly<Partial<Record<string, FormValue>>>;
export type FormErrors = Readonly<Partial<Record<string, string>>>;
export type FormValidator = (values: FormValues) => FormErrors | null | void;
export type AsyncFormValidator = (
	values: FormValues,
	signal: AbortSignal
) => Promise<FormErrors | null | void>;
export type FieldValidator = (
	value: FormValue | undefined,
	values: FormValues
) => string | null | void;
export type AsyncFieldValidator = (
	value: FormValue | undefined,
	values: FormValues,
	signal: AbortSignal
) => Promise<string | null | void>;

export interface FormSubmission {
	/** Native form data captured when the submit event starts, including the submit button. */
	data: FormData;
	/** Values from the same submission snapshot, grouped by name. */
	values: FormValues;
	submitter: HTMLElement | null;
	signal: AbortSignal;
}

export interface FormSubmissionResult {
	errors?: FormErrors;
	message?: string;
}

export type FormSubmit = (
	submission: FormSubmission
) => Promise<FormSubmissionResult | void> | FormSubmissionResult | void;

export interface FormState {
	/** Current field values, without a submit button. */
	readonly values: FormValues;
	readonly errors: FormErrors;
	readonly message: string;
	readonly dirty: boolean;
	readonly touched: boolean;
	readonly dirtyFields: ReadonlySet<string>;
	readonly touchedFields: ReadonlySet<string>;
	readonly validating: boolean;
	readonly submitting: boolean;
	/** Validate all fields now, skipping the debounce interval. */
	validate(): Promise<boolean>;
	/** Restore control defaults and clear interaction and error state. */
	reset(): void;
}

export interface FormFieldState {
	/** Spread onto the focusable control to connect its label, help and errors. */
	readonly input: {
		id: string;
		name: string;
		'aria-describedby': string | undefined;
		'aria-invalid': true | undefined;
	};
	readonly error: string | undefined;
	readonly dirty: boolean;
	readonly touched: boolean;
	readonly validating: boolean;
	/** Notify the form from a composite control's change callback or after a programmatic edit. */
	update(): void;
}

export interface RegisteredField {
	readonly root: HTMLElement;
	readonly id: string;
	readonly name: string;
	readonly validate: FieldValidator | undefined;
	readonly validateAsync: AsyncFieldValidator | undefined;
}

export interface FormContext {
	state: FormState;
	register(field: RegisteredField): () => void;
	update(name: string): void;
	validating(name: string): boolean;
}

const key = Symbol('Starlight form');

export function setFormContext(form: FormContext) {
	setContext(key, form);
}

export function getFormContext() {
	return getContext<FormContext | undefined>(key);
}
