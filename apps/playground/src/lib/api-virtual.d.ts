declare module 'virtual:starlight-api' {
	const load: Readonly<Record<string, () => Promise<import('./api-reference.ts').ReferenceApi>>>;
	export default load;
}
