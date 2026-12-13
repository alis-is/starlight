export type ApiProp = {
	name: string;
	type: string;
	description?: string;
	defaultValue?: string;
	required: boolean;
	bindable: boolean;
	kind: 'prop' | 'snippet' | 'callback';
};

export type ApiMethod = {
	name: string;
	signature: string;
	description?: string;
};

export type ApiType = {
	name: string;
	declaration: string;
};

export type ApiCssVariable = {
	name: string;
	properties: string[];
	defaultValue?: string;
	otherDefaults: boolean;
	description?: string;
};

export type ComponentApi = {
	name: string;
	importStatement: string;
	generics?: string;
	description?: string;
	props: ApiProp[];
	inheritedProps: ApiProp[];
	inheritedFrom: string[];
	indexSignatures: string[];
	methods: ApiMethod[];
	types: ApiType[];
	cssVariables: ApiCssVariable[];
	accessibility: readonly string[];
};

export const apiPropCategories = ['Required', 'Bindable', 'Callbacks', 'Snippets'] as const;
export type ApiPropCategory = (typeof apiPropCategories)[number];

export function matchesPropCategory(prop: ApiProp, category: ApiPropCategory) {
	switch (category) {
		case 'Required':
			return prop.required;
		case 'Bindable':
			return prop.bindable;
		case 'Callbacks':
			return prop.kind === 'callback';
		case 'Snippets':
			return prop.kind === 'snippet';
	}
}

export type ReferenceApi = Omit<ComponentApi, 'inheritedProps'> & {
	inherited?: {
		count: number;
		categories: ApiPropCategory[];
		load: () => Promise<ApiProp[]>;
	};
};

const aliases = new Map([
	['Password', 'Input'],
	['NativeInputs', 'Input'],
	['MultiSelect', 'Select'],
	['AsyncSelect', 'Select'],
	['EditableGrid', 'DataGrid'],
	['GuardedDialog', 'CustomDialog'],
	['FileUpload', 'FileInput'],
	['DateTimeZone', 'DateTimePicker'],
	['BookingDates', 'DateRangePicker'],
	['Booking', 'DateRangePicker'],
	['AccountSettings', 'Input'],
	['Dashboard', 'DataGrid'],
	['ApplicationLayout', 'SplitPane'],
	['ReservationForm', 'Form'],
	['FeedbackStates', 'EmptyState']
]);

export function referenceName(example: string) {
	return aliases.get(example) ?? example;
}
