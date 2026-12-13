import ts from 'typescript';

export function* namedExports(file: string, source: string) {
	const index = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
	for (const statement of index.statements) {
		if (
			!ts.isExportDeclaration(statement) ||
			statement.isTypeOnly ||
			!statement.moduleSpecifier ||
			!ts.isStringLiteral(statement.moduleSpecifier) ||
			!statement.exportClause ||
			!ts.isNamedExports(statement.exportClause)
		)
			continue;
		const path = statement.moduleSpecifier.text.replace(/^\.\//, '');
		for (const specifier of statement.exportClause.elements) {
			if (specifier.isTypeOnly) continue;
			const name = specifier.name.text;
			yield { path, name, imported: specifier.propertyName?.text ?? name };
		}
	}
}
