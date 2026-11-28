import type { AggregatedPayload } from "./contentValidator";

const GEMINI_ENDPOINT =
	"https://generativelanguage.googleapis.com/v1beta/models";
const GEMINI_MODEL_STORAGE_KEY = "aria:ai-model";
const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const LEGACY_GEMINI_MODELS = [
	"gemini-2.5-flash",
	"models/gemini-2.5-flash",
];

const MAX_SOURCE_CHARS = 28_000;
const MAX_SECTIONS = 80;
const MAX_ITEMS_PER_SECTION = 30;

const SYSTEM_PROMPT = `Você é o gerador de conteúdo do ARIA. Transforme o CONTEÚDO recebido em UM objeto JSON de resumo.
Responda APENAS com o JSON: sem cerca de código, sem comentários, sem texto antes ou depois.
Idioma: português do Brasil. Seja fiel ao conteúdo; nunca invente fatos, números ou conclusões.
Não use HTML. Nos textos use somente markdown mínimo: **negrito**, *itálico* e \`código\`.

O JSON deve seguir exatamente este contrato:
{
  "id": "res_XXXXXX",
  "title": "string até 200",
  "category": "string até 80, padrão Geral",
  "categoryShort": "string até 24",
  "readMinutes": número inteiro de 1 a 600,
  "tags": ["até 12 strings de até 40 caracteres"],
  "color": "#RRGGBB",
  "createdAt": "ISO-8601 UTC",
  "sourceUrl": "URL http(s) encontrada nas fontes; omita se não houver",
  "sections": [
    {
      "heading": "string até 200",
      "blocks": [
        { "type": "paragraph", "text": "string" },
        { "type": "list", "ordered": true, "items": ["string", "string"] },
        { "type": "highlight", "text": "string" }
      ]
    }
  ],
  "roadmap": {
    "steps": [
      { "id": "e1", "title": "string", "description": "string", "resumoId": null },
      { "id": "e2", "title": "string", "description": "string", "resumoId": null }
    ]
  },
  "flashcards": [
    { "f": "pergunta curta", "v": "resposta direta" }
  ]
}

Regras:
- "id": use o ID fornecido no prompt ou gere "res_" seguido de 6 hexadecimais.
- Obrigatórios: id, title, sections. Crie de 3 a 6 seções, cada uma com pelo menos 1 bloco.
- "sourceUrl": use uma das FONTES listadas no prompt; se nenhuma for http(s), omita o campo.
- "roadmap.steps": de 2 a 4 etapas seguintes, ids sequenciais e "resumoId": null em todas.
- "flashcards": de 5 a 8 cards com "f" e "v" preenchidos.
- "createdAt": use o valor ISO fornecido no prompt ou a data atual.
- Não repita o conteúdo das perguntas nos flashcards com a mesma redação dos parágrafos.
- Antes de responder, confira: JSON válido, sem campos extras, sem vírgula final.`;

type GeminiResponse = {
	candidates?: {
		content?: { parts?: { text?: string }[] };
	}[];
	error?: { message?: string };
};

export type GeneratedResumo = {
	raw: unknown;
	sourceUrls: string[];
};

const isHttpUrl = (value: string): boolean => /^https?:\/\//i.test(value);

const getModel = async (): Promise<string> => {
	const stored = await browser.storage.local.get(GEMINI_MODEL_STORAGE_KEY);
	const rawModel = stored[GEMINI_MODEL_STORAGE_KEY];
	const model = typeof rawModel === "string" ? rawModel.trim() : "";

	// Versões antigas salvaram gemini-2.5-flash; o modelo não está mais
	// disponível para novos usuários, então migramos automaticamente.
	if (!model || LEGACY_GEMINI_MODELS.includes(model.toLowerCase())) {
		return DEFAULT_GEMINI_MODEL;
	}

	// O endpoint já inclui o prefixo "models/".
	return model.replace(/^models\//i, "");
};

const compact = (value: string): string =>
	value.replace(/\s+/g, " ").trim().slice(0, 4_000);

export const buildSourceText = (
	aggregated: AggregatedPayload,
): { text: string; sourceUrls: string[] } => {
	const sourceUrls = Object.keys(aggregated.pages).filter(isHttpUrl);
	const parts: string[] = [];
	let used = 0;

	for (const [url, page] of Object.entries(aggregated.pages)) {
		if (parts.length >= MAX_SECTIONS || used >= MAX_SOURCE_CHARS) break;

		const lines = [`FONTE: ${url}`];
		for (const section of page.sections.slice(0, MAX_SECTIONS)) {
			if (used >= MAX_SOURCE_CHARS) break;
			const items = section.items
				.filter((item) => item.trim())
				.slice(0, MAX_ITEMS_PER_SECTION)
				.map((item) => `- ${compact(item)}`);
			if (items.length === 0) continue;

			const block = [`## ${compact(section.heading) || "Conteúdo"}`, ...items].join(
				"\n",
			);
			lines.push(block);
			used += block.length;
		}

		if (lines.length > 1) parts.push(lines.join("\n"));
	}

	return { text: parts.join("\n\n").slice(0, MAX_SOURCE_CHARS), sourceUrls };
};

const parseJsonObject = (text: string): unknown => {
	const clean = text
		.trim()
		.replace(/^```(?:json)?\s*/i, "")
		.replace(/\s*```$/i, "");
	const start = clean.indexOf("{");
	const end = clean.lastIndexOf("}");
	if (start === -1 || end <= start) {
		throw new Error("A IA não devolveu um objeto JSON.");
	}

	try {
		return JSON.parse(clean.slice(start, end + 1)) as unknown;
	} catch {
		throw new Error("O JSON devolvido pela IA é inválido.");
	}
};

const readGeminiError = (raw: string, status: number, url: string): string => {
	console.error("[ARIA Gemini] Falha na chamada:", { status, url, body: raw });
	try {
		const parsed = JSON.parse(raw) as GeminiResponse;
		if (parsed.error?.message) {
			return `Gemini ${status}: ${parsed.error.message}`;
		}
	} catch {
		/* resposta sem corpo JSON */
	}
	return `Gemini ${status}: ${raw.slice(0, 300) || "sem corpo de erro"}`;
};

export const generateResumoJson = async ({
	aggregated,
	apiKey,
}: {
	aggregated: AggregatedPayload;
	apiKey: string;
}): Promise<GeneratedResumo> => {
	const { text, sourceUrls } = buildSourceText(aggregated);
	if (!text.trim()) {
		throw new Error("Nenhum conteúdo foi capturado para gerar o resumo.");
	}

	const model = await getModel();
	const url = `${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent`;
	console.log("[ARIA Gemini] Gerando resumo com:", { model, url });

	const response = await fetch(url, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"x-goog-api-key": apiKey,
		},
		body: JSON.stringify({
			systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
			contents: [
				{
					role: "user",
					parts: [
						{
							text:
								`ID DO RESUMO: res_${crypto.randomUUID().replace(/-/g, "").slice(0, 6)}\n` +
								`DATA ISO: ${new Date().toISOString()}\n` +
								`FONTES: ${sourceUrls.join(" | ") || "nenhuma"}\n\n` +
								`CONTEÚDO:\n${text}`,
						},
					],
				},
			],
			generationConfig: {
				responseMimeType: "application/json",
				temperature: 0.2,
				maxOutputTokens: 8_192,
			},
		}),
	});

	const raw = await response.text();
	if (!response.ok) {
		throw new Error(readGeminiError(raw, response.status, url));
	}

	let parsed: GeminiResponse;
	try {
		parsed = JSON.parse(raw) as GeminiResponse;
	} catch {
		throw new Error("Não foi possível ler a resposta do Gemini.");
	}

	const output = parsed.candidates?.[0]?.content?.parts
		?.map((part) => part.text ?? "")
		.join("")
		.trim();

	if (!output) {
		throw new Error("O Gemini não devolveu conteúdo para o resumo.");
	}

	console.log("[ARIA Gemini] Resumo bruto da IA:", output);
	return { raw: parseJsonObject(output), sourceUrls };
};
