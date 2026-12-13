<script lang="ts">
	type Kind = 'tag' | 'attribute' | 'keyword' | 'string' | 'comment' | 'literal';
	type Token = { text: string; kind?: Kind };
	type Section = 'markup' | 'script' | 'style';
	type Mode = Section | 'tag' | 'expression';

	const quoted = /"(?:\\[\s\S]|[^"\\])*"?|'(?:\\[\s\S]|[^'\\])*'?/.source;
	const blockComment = /\/\*[\s\S]*?(?:\*\/|$)/.source;
	const number = /(?:\b\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/.source;
	const scriptTokens = String.raw`(?<comment>${blockComment}|//[^\r\n]*)|(?<string>${quoted}|\x60(?:\\[\s\S]|[^\x60\\])*\x60?)|(?<word>[a-zA-Z_$][\w$]*)|(?<literal>\b0(?:x[\da-fA-F]+|o[0-7]+|b[01]+)|${number})`;
	const patterns = {
		markup:
			/(?<comment><!--[\s\S]*?(?:-->|$))|(?<open><\/?[a-zA-Z][\w:.-]*)|(?<brace>\{(?:[#:@/][a-z]+)?)/g,
		tag: /(?<close>\/?>)|(?<string>"[^"]*"?|'[^']*'?)|(?<brace>\{)|(?<attribute>[\w:.-]+)/g,
		script: new RegExp(String.raw`(?<open></script(?=[\s>]))|${scriptTokens}`, 'g'),
		style: new RegExp(
			String.raw`(?<open></style(?=[\s>]))|(?<comment>${blockComment})|(?<string>${quoted})|(?<keyword>@[\w-]+)|(?<attribute>[-a-zA-Z][\w-]*(?=\s*:))|(?<literal>${number})`,
			'g'
		),
		expression: new RegExp(String.raw`(?<brace>[{}])|${scriptTokens}`, 'g')
	};
	const keywords = new Set(
		'as async await break case catch class const continue default delete do else export extends finally for from function if import in instanceof interface let new of return satisfies switch throw try type typeof var void while yield $derived $effect $props $state'.split(
			' '
		)
	);
	const literals = new Set(['true', 'false', 'null', 'undefined']);

	// Slice the original source for every range, including the text between matches.
	function highlight(source: string): Token[] {
		const tokens: Token[] = [];
		let mode: Mode = 'markup';
		let section: Section = 'markup';
		let expressionFrom: 'markup' | 'tag' = 'markup';
		let braceDepth = 0;
		let cursor = 0;
		let textStart = 0;

		while (cursor < source.length) {
			const pattern: RegExp = patterns[mode];
			pattern.lastIndex = cursor;
			const match = pattern.exec(source);
			if (!match) break;
			cursor = pattern.lastIndex;
			const { comment, open, close, brace, string, attribute, keyword, word, literal } =
				match.groups!;
			let kind: Kind | undefined;

			if (open) {
				mode = 'tag';
				section = open === '<script' ? 'script' : open === '<style' ? 'style' : 'markup';
				kind = 'tag';
			} else if (close) {
				mode = close === '>' ? section : 'markup';
				kind = 'tag';
			} else if (brace) {
				if (mode === 'markup' || mode === 'tag') {
					expressionFrom = mode;
					mode = 'expression';
					braceDepth = 1;
					if (brace.length > 1) kind = 'keyword';
				} else if (brace === '{') {
					braceDepth++;
				} else if (--braceDepth === 0) {
					mode = expressionFrom;
				}
			} else if (comment) kind = 'comment';
			else if (string) kind = 'string';
			else if (attribute) kind = 'attribute';
			else if (keyword || keywords.has(word)) kind = 'keyword';
			else if (literal || literals.has(word)) kind = 'literal';

			if (kind) {
				if (match.index > textStart) tokens.push({ text: source.slice(textStart, match.index) });
				tokens.push({ text: match[0], kind });
				textStart = cursor;
			}
		}
		if (textStart < source.length) tokens.push({ text: source.slice(textStart) });
		return tokens;
	}

	let { code }: { code: string } = $props();
	const tokens = $derived(highlight(code));
</script>

{#each tokens as { text, kind }, index (index)}
	{#if kind}
		<span class="syntax" data-syntax={kind}>{text}</span>
	{:else}
		{text}
	{/if}
{/each}

<style>
	.syntax[data-syntax='tag'] {
		color: light-dark(#214d78, #91c7fa);
	}
	.syntax[data-syntax='attribute'] {
		color: light-dark(#69440e, #ecc786);
	}
	.syntax[data-syntax='keyword'] {
		color: light-dark(#633779, #d6b7ef);
	}
	.syntax[data-syntax='string'] {
		color: light-dark(#205a44, #9adaba);
	}
	.syntax[data-syntax='comment'] {
		color: light-dark(#47536b, #a8b2c3);
	}
	.syntax[data-syntax='literal'] {
		color: light-dark(#813a34, #f2af9d);
	}
	@media (forced-colors: active) {
		.syntax[data-syntax] {
			color: inherit;
		}
	}
</style>
