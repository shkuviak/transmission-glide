export interface LabelEdit {
	readonly add: readonly string[];
	readonly remove: readonly string[];
}

/** Labels typed in a text field. The Daemon does not allow commas inside a label. */
export function parseLabels(text: string): string[] {
	return unique(
		text
			.split(',')
			.map((label) => label.trim())
			.filter(Boolean)
	);
}

export function applyLabelEdit(labels: readonly string[], { add, remove }: LabelEdit): string[] {
	return unique([...labels.filter((label) => !remove.includes(label)), ...add]);
}

const unique = (labels: readonly string[]) => [...new Set(labels)];
