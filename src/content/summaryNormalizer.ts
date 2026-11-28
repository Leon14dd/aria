export type ResumoBlock =
	| { type: "paragraph"; text: string }
	| { type: "list"; ordered: boolean; items: string[] }
	| { type: "highlight"; text: string };

export type ResumoStep = {
	id: string;
	title: string;
	description: string;
	resumoId: null;
};

export type ResumoJson = {
	id: string;
	title: string;
	category: string;
	categoryShort: string;
	readMinutes: number;
	tags: string[];
	color: string;
	createdAt: string;
	sourceUrl?: string;
	sections: { heading: string; blocks: ResumoBlock[] }[];
	roadmap: { steps: ResumoStep[] };
	flashcards: { f: string; v: string }[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown, max: number): string =>
	typeof value === "string" ? value.trim().slice(0, max) : "";

const arrayOf = (value: unknown): unknown[] =>
	Array.isArray(value) ? value : [];

const makeId = (): string => {
	const bytes = new Uint8Array(3);
	crypto.getRandomValues(bytes);
	return `res_${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
};

const categoryShort = (category: string): string =>
	(category.split(/[&,/|–—-]/)[0].trim() || "Geral").slice(0, 24);

const colorFor = (category: string): string => {
	const palette = [
		"#12B76A",
		"#2E90FA",
		"#7A5AF8",
		"#F79009",
		"#F04438",
		"#06B6D4",
	];
	let hash = 0;
	for (const char of category) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
	return palette[hash % palette.length];
};

const normalizeBlocks = (value: unknown): ResumoBlock[] => {
	const blocks: ResumoBlock[] = [];

	for (const raw of arrayOf(value).slice(0, 500)) {
		if (typeof raw === "string") {
			const content = text(raw, 20_000);
			if (content) blocks.push({ type: "paragraph", text: content });
			continue;
		}
		if (!isRecord(raw)) continue;

		if (raw.type === "list") {
			const items = arrayOf(raw.items)
				.map((item) => text(item, 2_000))
				.filter(Boolean)
				.slice(0, 200);
			if (items.length) {
				blocks.push({ type: "list", ordered: raw.ordered === true, items });
			}
			continue;
		}

		const content = text(raw.text, 20_000);
		if (!content) continue;
		blocks.push({
			type: raw.type === "highlight" ? "highlight" : "paragraph",
			text: content,
		});
	}

	return blocks;
};

const normalizeSections = (value: unknown): ResumoJson["sections"] => {
	const sections: ResumoJson["sections"] = [];

	for (const raw of arrayOf(value).slice(0, 100)) {
		if (!isRecord(raw)) continue;
		const blocks = normalizeBlocks(
			Array.isArray(raw.blocks) ? raw.blocks : raw.text,
		);
		const heading = text(raw.heading, 200);
		if (heading || blocks.length) sections.push({ heading, blocks });
	}

	return sections;
};

const normalizeSteps = (value: unknown): ResumoStep[] => {
	const steps: ResumoStep[] = [];
	const source = isRecord(value) && Array.isArray(value.steps) ? value.steps : value;

	for (const raw of arrayOf(source).slice(0, 50)) {
		if (!isRecord(raw)) continue;
		const title = text(raw.title, 200);
		if (!title) continue;
		steps.push({
			id: text(raw.id, 80) || `e${steps.length + 1}`,
			title,
			description: text(raw.description, 300),
			resumoId: null,
		});
	}

	const used = new Set<string>();
	for (const step of steps) {
		let id = step.id || `e${used.size + 1}`;
		while (used.has(id)) id += "_";
		step.id = id;
		used.add(id);
	}

	return steps;
};

const normalizeCards = (value: unknown): ResumoJson["flashcards"] => {
	const cards: ResumoJson["flashcards"] = [];

	for (const raw of arrayOf(value).slice(0, 200)) {
		if (!isRecord(raw)) continue;
		const f = text(raw.f, 1_000);
		const v = text(raw.v, 3_000);
		if (f && v) cards.push({ f, v });
	}

	return cards;
};

const normalizeDate = (value: unknown): string => {
	const date = new Date(text(value, 40));
	return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
};

const validSourceUrl = (value: unknown): string | undefined => {
	const candidate = text(value, 2_000);
	try {
		const url = new URL(candidate);
		return url.protocol === "http:" || url.protocol === "https:"
			? url.toString()
			: undefined;
	} catch {
		return undefined;
	}
};

export const normalizeResumo = (
	raw: unknown,
	sourceUrls: string[] = [],
): ResumoJson => {
	const data = isRecord(raw) ? raw : {};
	const category = text(data.category, 80) || "Geral";
	const sections = normalizeSections(data.sections);
	const sourceUrl =
		validSourceUrl(data.sourceUrl) ??
		sourceUrls.map((url) => validSourceUrl(url)).find(Boolean);

	const resumo: ResumoJson = {
		id: text(data.id, 120) || makeId(),
		title: text(data.title, 200) || sections[0]?.heading || "Resumo ARIA",
		category,
		categoryShort: text(data.categoryShort, 24) || categoryShort(category),
		readMinutes: Math.min(
			600,
			Math.max(1, Math.round(Number(data.readMinutes) || 1)),
		),
		tags: Array.from(
			new Set(arrayOf(data.tags).map((tag) => text(tag, 40)).filter(Boolean)),
		).slice(0, 12),
		color: /^#[0-9a-f]{6}$/i.test(text(data.color, 7))
			? text(data.color, 7)
			: colorFor(category),
		createdAt: normalizeDate(data.createdAt),
		sections: sections.length
			? sections
			: [
					{
						heading: "Resumo",
						blocks: [
							{
								type: "paragraph",
								text: text(data.body, 20_000) || "Resumo gerado pela IA.",
							},
						],
					},
				],
		roadmap: { steps: normalizeSteps(data.roadmap) },
		flashcards: normalizeCards(data.flashcards),
	};

	if (sourceUrl) resumo.sourceUrl = sourceUrl;
	return resumo;
};
