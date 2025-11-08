import { Hover, HoverProvider, MarkdownString, Position, Range, TextDocument, Uri } from "vscode";
import { SyntaxMap } from "./SyntaxMap";
import { Configuration } from "./configuration";
import { DocumentMap } from "./DocumentMap";
import { encodeURISegment, hasScheme, isAbsolute, parentUri } from "./uriUtils";

function correctImageLinks(markdown: string, baseUri: Uri) {
	return markdown.replace(/!\[\s*([.^\[\]]*?\s*)\]\(\s*(.*)\s*\)/g, (_, name: string, path: string) => {
		let correctedPath: string;
		if (hasScheme(path))
			correctedPath = path;
		else if (isAbsolute(path))
			correctedPath = encodeURISegment(Uri.file(path).toString(true));
		else
			correctedPath = encodeURISegment(Uri.joinPath(baseUri, path).toString(true));
		return `![${name}](${correctedPath})`;
	});
}

export class MarkdownHoverProvider implements HoverProvider {
	constructor(private syntaxMap: SyntaxMap) {}

	async provideHover(document: TextDocument, position: Position): Promise<Hover | undefined> {
		const config = new Configuration();
		if (!config.hoverEnabled) return undefined;

		try {
			const commentSyntax = await this.syntaxMap.commentSyntax(document.languageId);
			const documentMap = new DocumentMap(commentSyntax, document);
			const commentGroup = documentMap.findCommentGroupAtPosition(position);
			
			if (!commentGroup || commentGroup.length === 0) return undefined;

			// 只处理块注释（多行注释）
			const hasBlockComment = commentGroup.some(c => c.block);
			if (!hasBlockComment) return undefined;

			// 提取注释内容并渲染为 Markdown
			const first = commentGroup[0];
			const last = commentGroup[commentGroup.length - 1];
			const commentRange = new Range(first.start, last.end);
			
			// 提取所有注释的内容部分
			const markdownRanges = commentGroup.map(c => new Range(c.contentStart, c.contentEnd));
			const markdownText = markdownRanges
				.map(r => documentMap.textInRange(r.start, r.end).trim())
				.join("\n");
			
			if (!markdownText || markdownText.trim().length === 0) return undefined;

			// 处理图片链接
			const baseUri = parentUri(document.uri);
			const markdownContent = correctImageLinks(markdownText, baseUri);

			const markdownString = new MarkdownString(markdownContent);
			markdownString.isTrusted = true;
			markdownString.supportHtml = true;

			return new Hover(markdownString, commentRange);
		} catch (error) {
			// 如果语言不支持或出错，返回 undefined
			return undefined;
		}
	}
}

