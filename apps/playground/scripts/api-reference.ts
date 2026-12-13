import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { parse, preprocess } from 'svelte/compiler';
import type { Plugin } from 'vite';
import ts from 'typescript';

import {
	apiPropCategories,
	matchesPropCategory,
	type ApiProp,
	type ApiType,
	type ComponentApi
} from '../src/lib/api-reference.ts';
import { accessibilityChecklists } from './accessibility-checklists.ts';
import { namedExports } from './named-exports.ts';
import { collectCssReference } from './css-reference.ts';

const packageName = '@alis-is/starlight';
const virtual = 'virtual:starlight-api';
const idPrefix = '\0' + virtual;

const compilerOptions: ts.CompilerOptions = {
	target: ts.ScriptTarget.ESNext,
	module: ts.ModuleKind.ESNext,
	moduleResolution: ts.ModuleResolutionKind.Bundler,
	strict: true,
	skipLibCheck: true,
	types: []
};

function description(symbol: ts.Symbol | undefined, checker: ts.TypeChecker) {
	const text = ts.displayPartsToString(symbol?.getDocumentationComment(checker)).trim();
	const deprecated = symbol?.getJsDocTags(checker).find(({ name }) => name === 'deprecated');
	if (!deprecated) return text || undefined;
	const guidance = ts.displayPartsToString(deprecated.text).trim();
	return [text, 'Deprecated.', guidance].filter(Boolean).join(' ');
}

function isCall(
	expression: ts.Expression | undefined,
	name: string
): expression is ts.CallExpression {
	return (
		!!expression && ts.isCallExpression(expression) && expression.expression.getText() === name
	);
}

function bindings(pattern: ts.BindingName | undefined) {
	const result = new Map<string, { defaultValue?: string; bindable: boolean }>();
	if (!pattern || !ts.isObjectBindingPattern(pattern)) return result;
	for (const { propertyName, name, initializer, dotDotDotToken } of pattern.elements) {
		if (dotDotDotToken) continue;
		const key = propertyName ?? name;
		const bindable = isCall(initializer, '$bindable');
		const value = bindable ? initializer.arguments[0] : initializer;
		const prop = ts.isStringLiteralLike(key) ? key.text : key.getText();
		result.set(prop, { defaultValue: value?.getText(), bindable });
	}
	return result;
}

async function componentScript(filename: string) {
	const original = await readFile(filename, 'utf8');
	// Props live in the scripts. Drop Sass before asking Svelte to parse the file.
	const { code } = await preprocess(original, { style: () => ({ code: '' }) }, { filename });
	const { module, instance } = parse(code, { modern: true, filename });
	function scriptBody(script: typeof module) {
		if (!script) return '';
		const content = script.content as typeof script.content & { start: number; end: number };
		return code.slice(content.start, content.end);
	}
	const moduleCode = scriptBody(module);
	const instanceCode = scriptBody(instance);
	const generics = instance?.attributes.find(
		(attribute): attribute is Extract<typeof attribute, { type: 'Attribute' }> =>
			attribute.type === 'Attribute' && attribute.name === 'generics'
	);
	const genericText = Array.isArray(generics?.value) ? generics.value[0] : undefined;
	return {
		original,
		code: moduleCode + '\n' + instanceCode,
		moduleLength: moduleCode.length,
		generics: genericText?.type === 'Text' ? genericText.data : undefined
	};
}

function referencedTypes(root: string, checker: ts.TypeChecker) {
	const types = new Map<ts.Declaration, ApiType>();

	function visit(node: ts.Node) {
		if (ts.isTypeReferenceNode(node) || ts.isExpressionWithTypeArguments(node)) {
			const name = ts.isTypeReferenceNode(node) ? node.typeName : node.expression;
			let symbol = checker.getSymbolAtLocation(name);
			if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
			for (const declaration of symbol?.declarations ?? []) {
				if (
					!ts.isInterfaceDeclaration(declaration) &&
					!ts.isTypeAliasDeclaration(declaration) &&
					!ts.isEnumDeclaration(declaration)
				)
					continue;
				if (!declaration.getSourceFile().fileName.startsWith(root + sep) || types.has(declaration))
					continue;
				types.set(declaration, {
					name: declaration.name.text,
					declaration: declaration.getText()
				});
				visit(declaration);
			}
		}
		node.forEachChild(visit);
	}

	return { types, visit };
}

function classify(
	name: string,
	annotation: ts.TypeNode | undefined,
	type: ts.Type,
	checker: ts.TypeChecker
) {
	if (/\bSnippet\b/.test(annotation?.getText() ?? '')) return 'snippet';
	if (checker.getNonNullableType(type).getCallSignatures().length || /^on[a-z]/i.test(name))
		return 'callback';
	return 'prop';
}

function describeComponent(
	root: string,
	path: string,
	name: string,
	exported: boolean,
	script: Awaited<ReturnType<typeof componentScript>>,
	source: ts.SourceFile,
	checker: ts.TypeChecker,
	cssVariables: ComponentApi['cssVariables']
): ComponentApi {
	const { types, visit } = referencedTypes(root, checker);
	const accessibility = accessibilityChecklists[name];
	if (!accessibility?.length) throw new Error(`Missing accessibility checklist for ${name}.`);
	const api: ComponentApi = {
		name,
		importStatement: exported
			? `import { ${name} } from '${packageName}';`
			: `import ${name} from '${packageName}/${path}';`,
		generics: script.generics,
		props: [],
		inheritedProps: [],
		inheritedFrom: [],
		indexSignatures: [],
		methods: [],
		types: [],
		cssVariables,
		accessibility
	};

	function addMethod(name: ts.Identifier, signature: ts.Signature) {
		api.methods.push({
			name: name.text,
			signature:
				name.text + checker.signatureToString(signature, name, ts.TypeFormatFlags.NoTruncation),
			description: description(checker.getSymbolAtLocation(name), checker)
		});
		const declaration = signature.declaration;
		declaration?.typeParameters?.forEach(visit);
		declaration?.parameters.forEach(visit);
		if (declaration?.type) visit(declaration.type);
	}

	for (const statement of source.statements) {
		if (statement.getStart() < script.moduleLength) continue;
		if (ts.isVariableStatement(statement)) {
			const exported = statement.modifiers?.some(
				(modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword
			);
			for (const declaration of statement.declarationList.declarations) {
				if (exported && ts.isIdentifier(declaration.name)) {
					const type = checker.getTypeAtLocation(declaration.name);
					for (const signature of type.getCallSignatures()) addMethod(declaration.name, signature);
				}
				if (!isCall(declaration.initializer, '$props')) continue;
				const defaults = bindings(declaration.name);
				const propType = declaration.type
					? checker.getTypeFromTypeNode(declaration.type)
					: checker.getTypeAtLocation(declaration.name);
				const propDeclaration = propType.getSymbol()?.declarations?.[0];
				api.description = description(propType.getSymbol(), checker);
				if (propDeclaration && ts.isInterfaceDeclaration(propDeclaration)) {
					api.inheritedFrom = (propDeclaration.heritageClauses ?? []).flatMap((clause) =>
						clause.types.map((type) => type.getText())
					);
				}
				for (const member of checker.getIndexInfosOfType(propType)) {
					if (member.declaration) api.indexSignatures.push(member.declaration.getText());
				}
				for (const member of propType.getProperties()) {
					const prop = member.getName();
					const node = member.valueDeclaration ?? member.declarations?.[0];
					const annotation = node && ts.isPropertySignature(node) ? node.type : undefined;
					const memberType = checker.getTypeOfSymbolAtLocation(member, declaration);
					const native = node?.getSourceFile().fileName.includes(`${sep}svelte${sep}elements.d.ts`);
					if (!native && annotation) visit(annotation);
					const entry: ApiProp = {
						name: prop,
						type:
							(!native && annotation?.getText()) ||
							checker.typeToString(memberType, declaration, ts.TypeFormatFlags.NoTruncation),
						description: description(member, checker),
						required: !(member.flags & ts.SymbolFlags.Optional),
						bindable: false,
						kind: classify(prop, annotation, memberType, checker),
						...defaults.get(prop)
					};
					(native && !defaults.has(prop) ? api.inheritedProps : api.props).push(entry);
					defaults.delete(prop);
				}
				// An index signature also permits explicitly destructured keys without a named member.
				for (const [prop, binding] of defaults) {
					api.props.push({
						name: prop,
						type: checker.typeToString(
							checker.getIndexTypeOfType(propType, ts.IndexKind.String) ?? checker.getAnyType()
						),
						required: false,
						kind: 'prop',
						...binding
					});
				}
			}
		}
		if (
			ts.isFunctionDeclaration(statement) &&
			statement.name &&
			ts.getModifiers(statement)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
		) {
			const signature = checker.getSignatureFromDeclaration(statement);
			if (signature) addMethod(statement.name, signature);
		}
	}

	api.types = Array.from(types.values());
	api.inheritedProps.sort((a, b) => a.name.localeCompare(b.name, 'en'));
	return api;
}

async function componentPathsAndNames(root: string) {
	const groups = ['components', 'dialogs'];
	const index = await readFile(join(root, 'index.ts'), 'utf8');
	const names = new Map<string, string>();
	for (const { path, name, imported } of namedExports('index.ts', index)) {
		if (imported === 'default') names.set(path, name);
	}
	const paths = (
		await Promise.all(
			groups.map(async (directory) =>
				(await readdir(join(root, directory)))
					.filter((name) => name.endsWith('.svelte'))
					.map((name) => `${directory}/${name}`)
			)
		)
	).flat();
	const documentedNames = new Map(
		paths.map((path) => {
			const stem = path.slice(path.lastIndexOf('/') + 1, -'.svelte'.length);
			return [path, names.get(path) ?? (path.startsWith('dialogs/') ? stem + 'Dialog' : stem)];
		})
	);
	return { paths, names, documentedNames };
}

export async function collectComponentCssReference(root: string) {
	const { paths, documentedNames } = await componentPathsAndNames(root);
	const sources = await Promise.all(
		paths.map(async (path) => [path, await readFile(join(root, path), 'utf8')] as const)
	);
	const reference = await collectCssReference(root, new Map(sources), documentedNames);
	return new Map(Array.from(reference, ([path, entry]) => [documentedNames.get(path)!, entry]));
}

export async function collectComponentApis(root: string) {
	root = resolve(root);
	const { paths, names, documentedNames } = await componentPathsAndNames(root);
	const scripts = new Map(
		await Promise.all(
			paths.map(async (path) => {
				const filename = join(root, path);
				return [filename + '.ts', await componentScript(filename)] as const;
			})
		)
	);
	const cssReference = await collectCssReference(
		root,
		new Map(paths.map((path) => [path, scripts.get(join(root, path) + '.ts')!.original])),
		documentedNames
	);
	const host = ts.createCompilerHost(compilerOptions);
	const originalRead = host.readFile;
	const originalExists = host.fileExists;
	const resolutionCache = ts.createModuleResolutionCache(
		root,
		host.getCanonicalFileName,
		compilerOptions
	);
	host.readFile = (file) => scripts.get(file)?.code ?? originalRead(file);
	host.fileExists = (file) => scripts.has(file) || originalExists(file);
	host.resolveModuleNames = (imports, containingFile) =>
		imports.map((specifier) => {
			if (specifier.startsWith('.') && specifier.endsWith('.svelte')) {
				const filename = resolve(dirname(containingFile), specifier) + '.ts';
				if (scripts.has(filename))
					return { resolvedFileName: filename, extension: ts.Extension.Ts };
			}
			return ts.resolveModuleName(specifier, containingFile, compilerOptions, host, resolutionCache)
				.resolvedModule;
		});
	const program = ts.createProgram([...scripts.keys()], compilerOptions, host);
	const checker = program.getTypeChecker();

	return new Map(
		paths.map((path) => {
			const file = join(root, path) + '.ts';
			const name = documentedNames.get(path)!;
			return [
				name,
				describeComponent(
					root,
					path,
					name,
					names.has(path),
					scripts.get(file)!,
					program.getSourceFile(file)!,
					checker,
					cssReference.get(path)!.variables
				)
			] as const;
		})
	);
}

// Input-like components share hundreds of native attribute definitions.
// Fetch the shared definitions only when the reference needs to show them.
async function referenceModules(root: string) {
	const apis = await collectComponentApis(root);
	const shared = new Map<string, number>();
	const modules = new Map<string, string>();
	const loaders: string[] = [];
	const attributes = virtual + '/attributes';
	for (const [name, { inheritedProps, ...api }] of apis) {
		const id = virtual + '/' + name;
		loaders.push(
			`${JSON.stringify(name)}: () => import(${JSON.stringify(id)}).then(module => module.default)`
		);
		if (!inheritedProps.length) {
			modules.set(id, 'export default ' + JSON.stringify(api));
			continue;
		}
		const indexes = inheritedProps.map((prop) => {
			const key = JSON.stringify(prop);
			if (!shared.has(key)) shared.set(key, shared.size);
			return shared.get(key);
		});
		const categories = apiPropCategories.filter((category) =>
			inheritedProps.some((prop) => matchesPropCategory(prop, category))
		);
		const meta = JSON.stringify(api);
		modules.set(
			id,
			`export default {...${meta}, inherited:{
				count:${inheritedProps.length}, categories:${JSON.stringify(categories)},
				load:() => import('${attributes}').then(({default:props}) => [${indexes.join(',')}].map(i=>props[i]))
			}}`
		);
	}
	modules.set(attributes, `export default [${Array.from(shared.keys()).join(',')}]`);
	modules.set(virtual, `export default {${loaders.join(',\n')}}`);
	return modules;
}

export function componentApiPlugin(root: string): Plugin {
	let references: ReturnType<typeof referenceModules> | undefined;

	return {
		name: 'starlight:api-reference',
		configureServer(server) {
			server.watcher.add(root);
		},
		resolveId(id) {
			if (id === virtual || id.startsWith(virtual + '/')) return '\0' + id;
		},
		async load(id) {
			if (id !== idPrefix && !id.startsWith(idPrefix + '/')) return;
			const modules = await (references ??= referenceModules(root).catch((error: unknown) => {
				references = undefined;
				throw error;
			}));
			return modules.get(id.slice(1));
		},
		hotUpdate({ file, modules }) {
			const path = relative(root, file);
			if (
				path.startsWith('..') ||
				path.startsWith(`la${sep}`) ||
				!/\.(svelte|ts|sass|css)$/.test(path)
			)
				return;
			references = undefined;
			const graph = this.environment.moduleGraph;
			const updated = new Set(modules);
			for (const [id, module] of graph.idToModuleMap) {
				if (!id.startsWith(idPrefix)) continue;
				graph.invalidateModule(module);
				updated.add(module);
			}
			return Array.from(updated);
		}
	};
}
