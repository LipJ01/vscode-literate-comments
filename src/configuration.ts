import { workspace, WorkspaceConfiguration } from "vscode";

export class Configuration {
	private raw: WorkspaceConfiguration;

	constructor() {
		this.raw = workspace.getConfiguration("literate-comments");
	}

	get codeLensEnabled(): boolean {
		return this.raw.get<boolean>("codeLens.enabled")!;
	}

	get hoverEnabled(): boolean {
		return this.raw.get<boolean>("hover.enabled") ?? true;
	}
}
