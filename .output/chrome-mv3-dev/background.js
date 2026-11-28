var background = (function() {
	//#endregion
	//#region node_modules/wxt/dist/browser.mjs
	/**
	* Contains the `browser` export which you should use to access the extension
	* APIs in your project:
	*
	* ```ts
	* import { browser } from 'wxt/browser';
	*
	* browser.runtime.onInstalled.addListener(() => {
	*   // ...
	* });
	* ```
	*
	* @module wxt/browser
	*/
	var browser = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
	//#endregion
	//#region node_modules/wxt/dist/utils/define-background.mjs
	function defineBackground(arg) {
		if (arg == null || typeof arg === "function") return { main: arg };
		return arg;
	}
	//#endregion
	//#region src/content/Api_Key_Manager.tsx
	var API_KEY_STORAGE_KEY = "aria:api-key";
	//#endregion
	//#region src/content/AuthManager.ts
	var AUTH_TOKEN_KEY = "aria:auth-token";
	//#endregion
	//#region node_modules/stopword/src/stopwords__123.js
	var num123 = [
		"0",
		"1",
		"2",
		"3",
		"4",
		"5",
		"6",
		"7",
		"8",
		"9"
	];
	var numFas = [
		"۱",
		"۲",
		"۳",
		"۴",
		"۵",
		"۶",
		"۷",
		"۸",
		"۹",
		"۰"
	];
	var numKor = [
		"０",
		"１",
		"２",
		"３",
		"４",
		"５",
		"６",
		"７",
		"８",
		"９"
	];
	var numMya = [
		"၀",
		"၁",
		"၂",
		"၃",
		"၄",
		"၅",
		"၆",
		"၇",
		"၈",
		"၉"
	];
	var numTel = [
		"౦",
		"౧",
		"౨",
		"౩",
		"౪",
		"౫",
		"౬",
		"౭",
		"౮",
		"౯"
	];
	[
		...num123,
		...numFas,
		...numKor,
		...numMya,
		...numTel
	];
	//#endregion
	//#region src/content/contentValidator.ts
	function aggregatePayloads(payloads) {
		const pages = {};
		for (const p of payloads) if (!pages[p.url]) pages[p.url] = {
			sections: [...p.sections],
			keywords: [...p.keywords]
		};
		else {
			const existing = pages[p.url];
			existing.sections.push(...p.sections);
			const seen = new Set(existing.keywords);
			for (const kw of p.keywords) if (!seen.has(kw)) {
				existing.keywords.push(kw);
				seen.add(kw);
			}
		}
		return {
			stoppedAt: (/* @__PURE__ */ new Date()).toISOString(),
			pages
		};
	}
	//#endregion
	//#region src/content/AiSummaryService.ts
	var GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";
	var GEMINI_MODEL_STORAGE_KEY = "aria:ai-model";
	var DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
	var LEGACY_GEMINI_MODELS = ["gemini-2.5-flash", "models/gemini-2.5-flash"];
	var MAX_SOURCE_CHARS = 28e3;
	var MAX_SECTIONS = 80;
	var MAX_ITEMS_PER_SECTION = 30;
	var SYSTEM_PROMPT = `Você é o gerador de conteúdo do ARIA. Transforme o CONTEÚDO recebido em UM objeto JSON de resumo.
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
	var isHttpUrl = (value) => /^https?:\/\//i.test(value);
	var getModel = async () => {
		const rawModel = (await browser.storage.local.get(GEMINI_MODEL_STORAGE_KEY))[GEMINI_MODEL_STORAGE_KEY];
		const model = typeof rawModel === "string" ? rawModel.trim() : "";
		if (!model || LEGACY_GEMINI_MODELS.includes(model.toLowerCase())) return DEFAULT_GEMINI_MODEL;
		return model.replace(/^models\//i, "");
	};
	var compact = (value) => value.replace(/\s+/g, " ").trim().slice(0, 4e3);
	var buildSourceText = (aggregated) => {
		const sourceUrls = Object.keys(aggregated.pages).filter(isHttpUrl);
		const parts = [];
		let used = 0;
		for (const [url, page] of Object.entries(aggregated.pages)) {
			if (parts.length >= MAX_SECTIONS || used >= MAX_SOURCE_CHARS) break;
			const lines = [`FONTE: ${url}`];
			for (const section of page.sections.slice(0, MAX_SECTIONS)) {
				if (used >= MAX_SOURCE_CHARS) break;
				const items = section.items.filter((item) => item.trim()).slice(0, MAX_ITEMS_PER_SECTION).map((item) => `- ${compact(item)}`);
				if (items.length === 0) continue;
				const block = [`## ${compact(section.heading) || "Conteúdo"}`, ...items].join("\n");
				lines.push(block);
				used += block.length;
			}
			if (lines.length > 1) parts.push(lines.join("\n"));
		}
		return {
			text: parts.join("\n\n").slice(0, MAX_SOURCE_CHARS),
			sourceUrls
		};
	};
	var parseJsonObject = (text) => {
		const clean = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
		const start = clean.indexOf("{");
		const end = clean.lastIndexOf("}");
		if (start === -1 || end <= start) throw new Error("A IA não devolveu um objeto JSON.");
		try {
			return JSON.parse(clean.slice(start, end + 1));
		} catch {
			throw new Error("O JSON devolvido pela IA é inválido.");
		}
	};
	var readGeminiError = (raw, status, url) => {
		console.error("[ARIA Gemini] Falha na chamada:", {
			status,
			url,
			body: raw
		});
		try {
			const parsed = JSON.parse(raw);
			if (parsed.error?.message) return `Gemini ${status}: ${parsed.error.message}`;
		} catch {}
		return `Gemini ${status}: ${raw.slice(0, 300) || "sem corpo de erro"}`;
	};
	var generateResumoJson = async ({ aggregated, apiKey }) => {
		const { text, sourceUrls } = buildSourceText(aggregated);
		if (!text.trim()) throw new Error("Nenhum conteúdo foi capturado para gerar o resumo.");
		const model = await getModel();
		const url = `${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent`;
		console.log("[ARIA Gemini] Gerando resumo com:", {
			model,
			url
		});
		const response = await fetch(url, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"x-goog-api-key": apiKey
			},
			body: JSON.stringify({
				systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
				contents: [{
					role: "user",
					parts: [{ text: `ID DO RESUMO: res_${crypto.randomUUID().replace(/-/g, "").slice(0, 6)}\nDATA ISO: ${(/* @__PURE__ */ new Date()).toISOString()}\nFONTES: ${sourceUrls.join(" | ") || "nenhuma"}\n\nCONTEÚDO:\n${text}` }]
				}],
				generationConfig: {
					responseMimeType: "application/json",
					temperature: .2,
					maxOutputTokens: 8192
				}
			})
		});
		const raw = await response.text();
		if (!response.ok) throw new Error(readGeminiError(raw, response.status, url));
		let parsed;
		try {
			parsed = JSON.parse(raw);
		} catch {
			throw new Error("Não foi possível ler a resposta do Gemini.");
		}
		const output = parsed.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
		if (!output) throw new Error("O Gemini não devolveu conteúdo para o resumo.");
		console.log("[ARIA Gemini] Resumo bruto da IA:", output);
		return {
			raw: parseJsonObject(output),
			sourceUrls
		};
	};
	//#endregion
	//#region src/content/summaryNormalizer.ts
	var isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
	var text = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
	var arrayOf = (value) => Array.isArray(value) ? value : [];
	var makeId = () => {
		const bytes = new Uint8Array(3);
		crypto.getRandomValues(bytes);
		return `res_${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
	};
	var categoryShort = (category) => (category.split(/[&,/|–—-]/)[0].trim() || "Geral").slice(0, 24);
	var colorFor = (category) => {
		const palette = [
			"#12B76A",
			"#2E90FA",
			"#7A5AF8",
			"#F79009",
			"#F04438",
			"#06B6D4"
		];
		let hash = 0;
		for (const char of category) hash = hash * 31 + char.charCodeAt(0) >>> 0;
		return palette[hash % palette.length];
	};
	var normalizeBlocks = (value) => {
		const blocks = [];
		for (const raw of arrayOf(value).slice(0, 500)) {
			if (typeof raw === "string") {
				const content = text(raw, 2e4);
				if (content) blocks.push({
					type: "paragraph",
					text: content
				});
				continue;
			}
			if (!isRecord(raw)) continue;
			if (raw.type === "list") {
				const items = arrayOf(raw.items).map((item) => text(item, 2e3)).filter(Boolean).slice(0, 200);
				if (items.length) blocks.push({
					type: "list",
					ordered: raw.ordered === true,
					items
				});
				continue;
			}
			const content = text(raw.text, 2e4);
			if (!content) continue;
			blocks.push({
				type: raw.type === "highlight" ? "highlight" : "paragraph",
				text: content
			});
		}
		return blocks;
	};
	var normalizeSections = (value) => {
		const sections = [];
		for (const raw of arrayOf(value).slice(0, 100)) {
			if (!isRecord(raw)) continue;
			const blocks = normalizeBlocks(Array.isArray(raw.blocks) ? raw.blocks : raw.text);
			const heading = text(raw.heading, 200);
			if (heading || blocks.length) sections.push({
				heading,
				blocks
			});
		}
		return sections;
	};
	var normalizeSteps = (value) => {
		const steps = [];
		const source = isRecord(value) && Array.isArray(value.steps) ? value.steps : value;
		for (const raw of arrayOf(source).slice(0, 50)) {
			if (!isRecord(raw)) continue;
			const title = text(raw.title, 200);
			if (!title) continue;
			steps.push({
				id: text(raw.id, 80) || `e${steps.length + 1}`,
				title,
				description: text(raw.description, 300),
				resumoId: null
			});
		}
		const used = /* @__PURE__ */ new Set();
		for (const step of steps) {
			let id = step.id || `e${used.size + 1}`;
			while (used.has(id)) id += "_";
			step.id = id;
			used.add(id);
		}
		return steps;
	};
	var normalizeCards = (value) => {
		const cards = [];
		for (const raw of arrayOf(value).slice(0, 200)) {
			if (!isRecord(raw)) continue;
			const f = text(raw.f, 1e3);
			const v = text(raw.v, 3e3);
			if (f && v) cards.push({
				f,
				v
			});
		}
		return cards;
	};
	var normalizeDate = (value) => {
		const date = new Date(text(value, 40));
		return Number.isNaN(date.getTime()) ? (/* @__PURE__ */ new Date()).toISOString() : date.toISOString();
	};
	var validSourceUrl = (value) => {
		const candidate = text(value, 2e3);
		try {
			const url = new URL(candidate);
			return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : void 0;
		} catch {
			return;
		}
	};
	var normalizeResumo = (raw, sourceUrls = []) => {
		const data = isRecord(raw) ? raw : {};
		const category = text(data.category, 80) || "Geral";
		const sections = normalizeSections(data.sections);
		const sourceUrl = validSourceUrl(data.sourceUrl) ?? sourceUrls.map((url) => validSourceUrl(url)).find(Boolean);
		const resumo = {
			id: text(data.id, 120) || makeId(),
			title: text(data.title, 200) || sections[0]?.heading || "Resumo ARIA",
			category,
			categoryShort: text(data.categoryShort, 24) || categoryShort(category),
			readMinutes: Math.min(600, Math.max(1, Math.round(Number(data.readMinutes) || 1))),
			tags: Array.from(new Set(arrayOf(data.tags).map((tag) => text(tag, 40)).filter(Boolean))).slice(0, 12),
			color: /^#[0-9a-f]{6}$/i.test(text(data.color, 7)) ? text(data.color, 7) : colorFor(category),
			createdAt: normalizeDate(data.createdAt),
			sections: sections.length ? sections : [{
				heading: "Resumo",
				blocks: [{
					type: "paragraph",
					text: text(data.body, 2e4) || "Resumo gerado pela IA."
				}]
			}],
			roadmap: { steps: normalizeSteps(data.roadmap) },
			flashcards: normalizeCards(data.flashcards)
		};
		if (sourceUrl) resumo.sourceUrl = sourceUrl;
		return resumo;
	};
	//#endregion
	//#region src/content/messages.ts
	var TOGGLE_MAIN_PANEL_MESSAGE = "ARIA_TOGGLE_MAIN_PANEL";
	var START_TRACKING_MESSAGE = "ARIA_START_TRACKING";
	var STOP_TRACKING_MESSAGE = "ARIA_STOP_TRACKING";
	var SUMMARY_STATUS_MESSAGE = "ARIA_SUMMARY_STATUS";
	var createToggleMainPanelMessage = () => ({ type: TOGGLE_MAIN_PANEL_MESSAGE });
	var isViewedContentMessage = (message) => typeof message === "object" && message !== null && "type" in message && "url" in message && "content" in message && message.type === "ARIA_VIEWED_CONTENT" && typeof message.url === "string" && Array.isArray(message.content) && message.content.every((item) => typeof item === "string");
	var isStopPayloadMessage = (message) => typeof message === "object" && message !== null && "type" in message && message.type === "ARIA_STOP_PAYLOAD" && "url" in message && "stoppedAt" in message && "totalElements" in message && "sections" in message && "keywords" in message;
	var createStartTrackingMessage = () => ({ type: START_TRACKING_MESSAGE });
	var createStopTrackingMessage = () => ({ type: STOP_TRACKING_MESSAGE });
	var isTabPayloadMessage = (message) => typeof message === "object" && message !== null && "type" in message && message.type === "ARIA_SEND_TAB_PAYLOAD" && "url" in message && "sections" in message && "keywords" in message;
	var createSummaryStatusMessage = (status, message, resumoId) => ({
		type: SUMMARY_STATUS_MESSAGE,
		status,
		message,
		...resumoId ? { resumoId } : {}
	});
	var isGetMonitoringSessionStatusMessage = (message) => typeof message === "object" && message !== null && "type" in message && message.type === "ARIA_GET_MONITORING_SESSION_STATUS";
	var isStartMonitoringSessionMessage = (message) => typeof message === "object" && message !== null && "type" in message && message.type === "ARIA_START_MONITORING_SESSION";
	var isStopMonitoringSessionMessage = (message) => typeof message === "object" && message !== null && "type" in message && message.type === "ARIA_STOP_MONITORING_SESSION";
	var isOpenTabMessage = (message) => typeof message === "object" && message !== null && "type" in message && "url" in message && message.type === "ARIA_OPEN_TAB" && typeof message.url === "string" && message.url.trim().length > 0;
	//#endregion
	//#region entrypoints/background.ts
	var RESUMOS_API_URL = "https://aria-backend-obdm.onrender.com/api/resumos";
	var SESSION_EMAIL_KEY = "aria:session-email";
	var MONITORING_ACTIVE_KEY = "aria:monitoring-active";
	var VIEWED_CONTENT_STORAGE_KEY = "aria:viewed-content";
	var SESSION_PAYLOADS_KEY = "aria:session-payloads";
	var MAX_PAGES = 25;
	var MAX_BLOCKS_PER_PAGE = 500;
	var MAX_SESSION_PAYLOADS = 60;
	var FINALIZE_DELAY_MS = 2500;
	var isFinalizing = false;
	var collectedPayloads = [];
	var persistMonitoringActive = async (active) => {
		await browser.storage.local.set({ [MONITORING_ACTIVE_KEY]: active });
	};
	var broadcastToAllTabs = async (message) => {
		const tabs = await browser.tabs.query({});
		for (const tab of tabs) {
			if (!tab.id) continue;
			browser.tabs.sendMessage(tab.id, message).catch(() => {});
		}
	};
	var reportStatus = async (status, message, resumoId) => {
		await broadcastToAllTabs(createSummaryStatusMessage(status, message, resumoId));
	};
	var saveViewedContent = async (url, content) => {
		const pages = (await browser.storage.local.get(VIEWED_CONTENT_STORAGE_KEY))[VIEWED_CONTENT_STORAGE_KEY] ?? {};
		const current = pages[url] ?? {
			url,
			updatedAt: "",
			content: []
		};
		const knownContent = new Set(current.content);
		for (const block of content) if (block) knownContent.add(block);
		pages[url] = {
			url,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			content: [...knownContent].slice(-MAX_BLOCKS_PER_PAGE)
		};
		const pageEntries = Object.entries(pages).sort(([, first], [, second]) => new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime());
		await browser.storage.local.set({ [VIEWED_CONTENT_STORAGE_KEY]: Object.fromEntries(pageEntries.slice(0, MAX_PAGES)) });
	};
	var persistPayloads = async (payloads) => {
		await browser.storage.local.set({ [SESSION_PAYLOADS_KEY]: payloads });
	};
	var readPersistedPayloads = async () => {
		return (await browser.storage.local.get(SESSION_PAYLOADS_KEY))[SESSION_PAYLOADS_KEY] ?? [];
	};
	var clearPersistedPayloads = async () => {
		await browser.storage.local.remove(SESSION_PAYLOADS_KEY);
	};
	var collectPayload = (payload) => {
		collectedPayloads = [...collectedPayloads, payload].slice(-MAX_SESSION_PAYLOADS);
		persistPayloads(collectedPayloads);
	};
	var readApiError = (raw, status) => {
		try {
			const body = JSON.parse(raw);
			return body.erro ?? body.message ?? body.error ?? `status ${status}`;
		} catch {
			return `status ${status}: ${raw.slice(0, 300) || "sem corpo de erro"}`;
		}
	};
	var saveResumo = async (resumo, email, token) => {
		const headers = { "Content-Type": "application/json" };
		if (token) headers.Authorization = `Bearer ${token}`;
		const response = await fetch(RESUMOS_API_URL, {
			method: "POST",
			headers,
			body: JSON.stringify({
				email,
				resumo
			})
		});
		const raw = await response.text();
		console.log("[ARIA Backend] POST /api/resumos:", {
			status: response.status,
			body: raw.slice(0, 1e3)
		});
		if (!response.ok) throw new Error(`Backend /api/resumos: ${readApiError(raw, response.status)}`);
	};
	var finalizeSession = async () => {
		if (isFinalizing) return;
		isFinalizing = true;
		await reportStatus("generating", "Gerando resumo com a IA…");
		let pendingPayloads = [];
		try {
			await new Promise((resolve) => setTimeout(resolve, FINALIZE_DELAY_MS));
			const allPayloads = [...await readPersistedPayloads(), ...collectedPayloads].slice(-MAX_SESSION_PAYLOADS);
			pendingPayloads = allPayloads;
			collectedPayloads = [];
			await clearPersistedPayloads();
			if (allPayloads.length === 0) {
				await reportStatus("error", "Nenhum conteúdo foi capturado para gerar o resumo.");
				return;
			}
			const stored = await browser.storage.local.get([
				API_KEY_STORAGE_KEY,
				AUTH_TOKEN_KEY,
				SESSION_EMAIL_KEY
			]);
			const apiKey = stored[API_KEY_STORAGE_KEY];
			const rawToken = stored[AUTH_TOKEN_KEY];
			const token = typeof rawToken === "string" && rawToken.trim() ? rawToken.trim() : null;
			const email = stored[SESSION_EMAIL_KEY];
			if (typeof apiKey !== "string" || !apiKey.trim()) {
				await persistPayloads(allPayloads);
				await reportStatus("error", "Cadastre uma chave de API do Gemini nas configurações.");
				return;
			}
			if (!token && (typeof email !== "string" || !email.trim())) {
				await persistPayloads(allPayloads);
				await reportStatus("error", "Faça login nas configurações para salvar o resumo.");
				return;
			}
			const generated = await generateResumoJson({
				aggregated: aggregatePayloads(allPayloads),
				apiKey: apiKey.trim()
			});
			const resumo = normalizeResumo(generated.raw, generated.sourceUrls);
			console.log("[ARIA] Resumo gerado pela IA:", JSON.stringify(resumo, null, 2));
			await saveResumo(resumo, typeof email === "string" ? email.trim() : "", token);
			await reportStatus("success", `Resumo salvo: ${resumo.title}`, resumo.id);
		} catch (error) {
			const detail = error instanceof Error ? error.message : String(error);
			console.error("ARIA finalize session error:", {
				message: detail,
				stack: error instanceof Error ? error.stack : void 0
			});
			if (pendingPayloads.length) await persistPayloads(pendingPayloads);
			await reportStatus("error", `Falha ao gerar o resumo: ${detail}`.slice(0, 300));
		} finally {
			isFinalizing = false;
		}
	};
	var background_default = defineBackground(() => {
		browser.storage.local.get(MONITORING_ACTIVE_KEY).then((result) => {
			result[MONITORING_ACTIVE_KEY];
		});
		browser.action.onClicked.addListener((tab) => {
			if (!tab.id) return;
			browser.tabs.sendMessage(tab.id, createToggleMainPanelMessage()).catch(() => {});
		});
		browser.runtime.onMessage.addListener(async (message, sender) => {
			if (isGetMonitoringSessionStatusMessage(message)) return (await browser.storage.local.get(MONITORING_ACTIVE_KEY))[MONITORING_ACTIVE_KEY] === true;
			if (isOpenTabMessage(message)) {
				if (message.url !== "https://aria-frontend-lemon.vercel.app/login.html") return;
				await browser.tabs.create({ url: message.url });
				return;
			}
			if (isStartMonitoringSessionMessage(message)) {
				collectedPayloads = [];
				await clearPersistedPayloads();
				await persistMonitoringActive(true);
				await broadcastToAllTabs(createStartTrackingMessage());
				return;
			}
			if (isStopMonitoringSessionMessage(message)) {
				await persistMonitoringActive(false);
				await broadcastToAllTabs(createStopTrackingMessage());
				finalizeSession();
				return;
			}
			if (isTabPayloadMessage(message)) {
				collectPayload({
					url: message.url,
					sections: message.sections,
					keywords: message.keywords
				});
				return;
			}
			if (!sender.tab?.id) return;
			if (isViewedContentMessage(message)) return saveViewedContent(message.url, message.content);
			if (isStopPayloadMessage(message)) console.log("ARIA stop payload:", message);
		});
	});
	//#endregion
	//#region node_modules/@webext-core/match-patterns/lib/index.js
	var _MatchPattern = class {
		constructor(matchPattern) {
			if (matchPattern === "<all_urls>") {
				this.isAllUrls = true;
				this.protocolMatches = [..._MatchPattern.PROTOCOLS];
				this.hostnameMatch = "*";
				this.pathnameMatch = "*";
			} else {
				const groups = /(.*):\/\/(.*?)(\/.*)/.exec(matchPattern);
				if (groups == null) throw new InvalidMatchPattern(matchPattern, "Incorrect format");
				const [_, protocol, hostname, pathname] = groups;
				validateProtocol(matchPattern, protocol);
				validateHostname(matchPattern, hostname);
				this.protocolMatches = protocol === "*" ? ["http", "https"] : [protocol];
				this.hostnameMatch = hostname;
				this.pathnameMatch = pathname;
			}
		}
		includes(url) {
			if (this.isAllUrls) return true;
			const u = typeof url === "string" ? new URL(url) : url instanceof Location ? new URL(url.href) : url;
			return !!this.protocolMatches.find((protocol) => {
				if (protocol === "http") return this.isHttpMatch(u);
				if (protocol === "https") return this.isHttpsMatch(u);
				if (protocol === "file") return this.isFileMatch(u);
				if (protocol === "ftp") return this.isFtpMatch(u);
				if (protocol === "urn") return this.isUrnMatch(u);
			});
		}
		isHttpMatch(url) {
			return url.protocol === "http:" && this.isHostPathMatch(url);
		}
		isHttpsMatch(url) {
			return url.protocol === "https:" && this.isHostPathMatch(url);
		}
		isHostPathMatch(url) {
			if (!this.hostnameMatch || !this.pathnameMatch) return false;
			const hostnameMatchRegexs = [this.convertPatternToRegex(this.hostnameMatch), this.convertPatternToRegex(this.hostnameMatch.replace(/^\*\./, ""))];
			const pathnameMatchRegex = this.convertPatternToRegex(this.pathnameMatch);
			return !!hostnameMatchRegexs.find((regex) => regex.test(url.hostname)) && pathnameMatchRegex.test(url.pathname);
		}
		isFileMatch(url) {
			throw Error("Not implemented: file:// pattern matching. Open a PR to add support");
		}
		isFtpMatch(url) {
			throw Error("Not implemented: ftp:// pattern matching. Open a PR to add support");
		}
		isUrnMatch(url) {
			throw Error("Not implemented: urn:// pattern matching. Open a PR to add support");
		}
		convertPatternToRegex(pattern) {
			const starsReplaced = this.escapeForRegex(pattern).replace(/\\\*/g, ".*");
			return RegExp(`^${starsReplaced}$`);
		}
		escapeForRegex(string) {
			return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		}
	};
	var MatchPattern = _MatchPattern;
	MatchPattern.PROTOCOLS = [
		"http",
		"https",
		"file",
		"ftp",
		"urn"
	];
	var InvalidMatchPattern = class extends Error {
		constructor(matchPattern, reason) {
			super(`Invalid match pattern "${matchPattern}": ${reason}`);
		}
	};
	function validateProtocol(matchPattern, protocol) {
		if (!MatchPattern.PROTOCOLS.includes(protocol) && protocol !== "*") throw new InvalidMatchPattern(matchPattern, `${protocol} not a valid protocol (${MatchPattern.PROTOCOLS.join(", ")})`);
	}
	function validateHostname(matchPattern, hostname) {
		if (hostname.includes(":")) throw new InvalidMatchPattern(matchPattern, `Hostname cannot include a port`);
		if (hostname.includes("*") && hostname.length > 1 && !hostname.startsWith("*.")) throw new InvalidMatchPattern(matchPattern, `If using a wildcard (*), it must go at the start of the hostname`);
	}
	//#endregion
	//#region \0virtual:wxt-background-entrypoint?C:/Users/victor/Documents/GitHub/aria/entrypoints/background.ts
	function print(method, ...args) {
		if (typeof args[0] === "string") method(`[wxt] ${args.shift()}`, ...args);
		else method("[wxt]", ...args);
	}
	/** Wrapper around `console` with a "[wxt]" prefix */
	var logger = {
		debug: (...args) => print(console.debug, ...args),
		log: (...args) => print(console.log, ...args),
		warn: (...args) => print(console.warn, ...args),
		error: (...args) => print(console.error, ...args)
	};
	var ws;
	/** Connect to the websocket and listen for messages. */
	function getDevServerWebSocket() {
		if (ws == null) {
			const serverUrl = "ws://localhost:3000";
			logger.debug("Connecting to dev server @", serverUrl);
			ws = new WebSocket(serverUrl, "vite-hmr");
			ws.addWxtEventListener = ws.addEventListener.bind(ws);
			ws.sendCustom = (event, payload) => ws?.send(JSON.stringify({
				type: "custom",
				event,
				payload
			}));
			ws.addEventListener("open", () => {
				logger.debug("Connected to dev server");
			});
			ws.addEventListener("close", () => {
				logger.debug("Disconnected from dev server");
			});
			ws.addEventListener("error", (event) => {
				logger.error("Failed to connect to dev server", event);
			});
			ws.addEventListener("message", (e) => {
				try {
					const message = JSON.parse(e.data);
					if (message.type === "custom") ws?.dispatchEvent(new CustomEvent(message.event, { detail: message.data }));
				} catch (err) {
					logger.error("Failed to handle message", err);
				}
			});
		}
		return ws;
	}
	/** https://developer.chrome.com/blog/longer-esw-lifetimes/ */
	function keepServiceWorkerAlive() {
		setInterval(async () => {
			await browser.runtime.getPlatformInfo();
		}, 5e3);
	}
	function reloadContentScript(payload) {
		if (browser.runtime.getManifest().manifest_version == 2) reloadContentScriptMv2(payload);
		else reloadContentScriptMv3(payload);
	}
	async function reloadContentScriptMv3({ registration, contentScript }) {
		if (registration === "runtime") await reloadRuntimeContentScriptMv3(contentScript);
		else await reloadManifestContentScriptMv3(contentScript);
	}
	async function reloadManifestContentScriptMv3(contentScript) {
		const id = `wxt:${contentScript.js[0]}`;
		logger.log("Reloading content script:", contentScript);
		const registered = await browser.scripting.getRegisteredContentScripts();
		logger.debug("Existing scripts:", registered);
		const existing = registered.find((cs) => cs.id === id);
		if (existing) {
			logger.debug("Updating content script", existing);
			await browser.scripting.updateContentScripts([{
				...contentScript,
				id,
				css: contentScript.css ?? []
			}]);
		} else {
			logger.debug("Registering new content script...");
			await browser.scripting.registerContentScripts([{
				...contentScript,
				id,
				css: contentScript.css ?? []
			}]);
		}
		await reloadTabsForContentScript(contentScript);
	}
	async function reloadRuntimeContentScriptMv3(contentScript) {
		logger.log("Reloading content script:", contentScript);
		const registered = await browser.scripting.getRegisteredContentScripts();
		logger.debug("Existing scripts:", registered);
		const matches = registered.filter((cs) => {
			const hasJs = contentScript.js?.find((js) => cs.js?.includes(js));
			const hasCss = contentScript.css?.find((css) => cs.css?.includes(css));
			return hasJs || hasCss;
		});
		if (matches.length === 0) {
			logger.log("Content script is not registered yet, nothing to reload", contentScript);
			return;
		}
		await browser.scripting.updateContentScripts(matches);
		await reloadTabsForContentScript(contentScript);
	}
	async function reloadTabsForContentScript(contentScript) {
		const allTabs = await browser.tabs.query({});
		const matchPatterns = contentScript.matches.map((match) => new MatchPattern(match));
		const matchingTabs = allTabs.filter((tab) => {
			const url = tab.url;
			if (!url) return false;
			return !!matchPatterns.find((pattern) => pattern.includes(url));
		});
		await Promise.all(matchingTabs.map(async (tab) => {
			try {
				await browser.tabs.reload(tab.id);
			} catch (err) {
				logger.warn("Failed to reload tab:", err);
			}
		}));
	}
	async function reloadContentScriptMv2(_payload) {
		throw Error("TODO: reloadContentScriptMv2");
	}
	try {
		const ws = getDevServerWebSocket();
		ws.addWxtEventListener("wxt:reload-extension", () => {
			browser.runtime.reload();
		});
		ws.addWxtEventListener("wxt:reload-content-script", (event) => {
			reloadContentScript(event.detail);
		});
		ws.addEventListener("open", () => ws.sendCustom("wxt:background-initialized"));
		keepServiceWorkerAlive();
	} catch (err) {
		logger.error("Failed to setup web socket connection with dev server", err);
	}
	browser.commands.onCommand.addListener((command) => {
		if (command === "wxt:reload-extension") browser.runtime.reload();
	});
	var result;
	try {
		result = background_default.main();
		if (result instanceof Promise) console.warn("The background's main() function return a promise, but it must be synchronous");
	} catch (err) {
		logger.error("The background crashed on startup!");
		throw err;
	}
	//#endregion
	return result;
})();

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYmFja2dyb3VuZC5qcyIsIm5hbWVzIjpbImJyb3dzZXIiXSwic291cmNlcyI6WyIuLi8uLi9ub2RlX21vZHVsZXMvQHd4dC1kZXYvYnJvd3Nlci9zcmMvaW5kZXgubWpzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL3d4dC9kaXN0L2Jyb3dzZXIubWpzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL3d4dC9kaXN0L3V0aWxzL2RlZmluZS1iYWNrZ3JvdW5kLm1qcyIsIi4uLy4uL3NyYy9jb250ZW50L0FwaV9LZXlfTWFuYWdlci50c3giLCIuLi8uLi9zcmMvY29udGVudC9BdXRoTWFuYWdlci50cyIsIi4uLy4uL25vZGVfbW9kdWxlcy9zdG9wd29yZC9zcmMvc3RvcHdvcmRzX18xMjMuanMiLCIuLi8uLi9zcmMvY29udGVudC9jb250ZW50VmFsaWRhdG9yLnRzIiwiLi4vLi4vc3JjL2NvbnRlbnQvQWlTdW1tYXJ5U2VydmljZS50cyIsIi4uLy4uL3NyYy9jb250ZW50L3N1bW1hcnlOb3JtYWxpemVyLnRzIiwiLi4vLi4vc3JjL2NvbnRlbnQvdXJscy50cyIsIi4uLy4uL3NyYy9jb250ZW50L21lc3NhZ2VzLnRzIiwiLi4vLi4vZW50cnlwb2ludHMvYmFja2dyb3VuZC50cyIsIi4uLy4uL25vZGVfbW9kdWxlcy9Ad2ViZXh0LWNvcmUvbWF0Y2gtcGF0dGVybnMvbGliL2luZGV4LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8vICNyZWdpb24gc25pcHBldFxuZXhwb3J0IGNvbnN0IGJyb3dzZXIgPSBnbG9iYWxUaGlzLmJyb3dzZXI/LnJ1bnRpbWU/LmlkXG4gID8gZ2xvYmFsVGhpcy5icm93c2VyXG4gIDogZ2xvYmFsVGhpcy5jaHJvbWU7XG4vLyAjZW5kcmVnaW9uIHNuaXBwZXRcbiIsImltcG9ydCB7IGJyb3dzZXIgYXMgYnJvd3NlciQxIH0gZnJvbSBcIkB3eHQtZGV2L2Jyb3dzZXJcIjtcbi8vI3JlZ2lvbiBzcmMvYnJvd3Nlci50c1xuLyoqXG4qIENvbnRhaW5zIHRoZSBgYnJvd3NlcmAgZXhwb3J0IHdoaWNoIHlvdSBzaG91bGQgdXNlIHRvIGFjY2VzcyB0aGUgZXh0ZW5zaW9uXG4qIEFQSXMgaW4geW91ciBwcm9qZWN0OlxuKlxuKiBgYGB0c1xuKiBpbXBvcnQgeyBicm93c2VyIH0gZnJvbSAnd3h0L2Jyb3dzZXInO1xuKlxuKiBicm93c2VyLnJ1bnRpbWUub25JbnN0YWxsZWQuYWRkTGlzdGVuZXIoKCkgPT4ge1xuKiAgIC8vIC4uLlxuKiB9KTtcbiogYGBgXG4qXG4qIEBtb2R1bGUgd3h0L2Jyb3dzZXJcbiovXG5jb25zdCBicm93c2VyID0gYnJvd3NlciQxO1xuLy8jZW5kcmVnaW9uXG5leHBvcnQgeyBicm93c2VyIH07XG4iLCIvLyNyZWdpb24gc3JjL3V0aWxzL2RlZmluZS1iYWNrZ3JvdW5kLnRzXG5mdW5jdGlvbiBkZWZpbmVCYWNrZ3JvdW5kKGFyZykge1xuXHRpZiAoYXJnID09IG51bGwgfHwgdHlwZW9mIGFyZyA9PT0gXCJmdW5jdGlvblwiKSByZXR1cm4geyBtYWluOiBhcmcgfTtcblx0cmV0dXJuIGFyZztcbn1cbi8vI2VuZHJlZ2lvblxuZXhwb3J0IHsgZGVmaW5lQmFja2dyb3VuZCB9O1xuIiwiZXhwb3J0IGNvbnN0IEFQSV9LRVlfU1RPUkFHRV9LRVkgPSBcImFyaWE6YXBpLWtleVwiO1xyXG5cclxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVBcGlLZXkoYXBpS2V5OiBzdHJpbmcpIHtcclxuICBjb25zdCB2YWx1ZSA9IGFwaUtleS50cmltKCk7XHJcblxyXG4gIGlmICghdmFsdWUpIHtcclxuICAgIHRocm93IG5ldyBFcnJvcihcIkEgY2hhdmUgZGUgQVBJIG7Do28gcG9kZSBlc3RhciB2YXppYS5cIik7XHJcbiAgfVxyXG5cclxuICBhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuc2V0KHtcclxuICAgIFtBUElfS0VZX1NUT1JBR0VfS0VZXTogdmFsdWUsXHJcbiAgfSk7XHJcbn1cclxuXHJcbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBnZXRBcGlLZXkoKTogUHJvbWlzZTxzdHJpbmcgfCBudWxsPiB7XG4gIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoQVBJX0tFWV9TVE9SQUdFX0tFWSk7XG4gIHJldHVybiAocmVzdWx0W0FQSV9LRVlfU1RPUkFHRV9LRVldIGFzIHN0cmluZykgPz8gbnVsbDtcbn1cblxyXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcmVtb3ZlQXBpS2V5KCkge1xyXG4gIGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5yZW1vdmUoQVBJX0tFWV9TVE9SQUdFX0tFWSk7XHJcbn1cclxuIiwiZXhwb3J0IGNvbnN0IEFVVEhfVE9LRU5fS0VZID0gXCJhcmlhOmF1dGgtdG9rZW5cIjtcbmV4cG9ydCBjb25zdCBBVVRIX1VTRVJfS0VZID0gXCJhcmlhOmF1dGgtdXNlclwiO1xuZXhwb3J0IGNvbnN0IExFR0FDWV9FTUFJTF9LRVkgPSBcImFyaWE6c2Vzc2lvbi1lbWFpbFwiO1xuXG5leHBvcnQgY29uc3QgQVVUSF9TVE9SQUdFX0tFWVMgPSBbXG5cdEFVVEhfVE9LRU5fS0VZLFxuXHRBVVRIX1VTRVJfS0VZLFxuXHRMRUdBQ1lfRU1BSUxfS0VZLFxuXTtcblxuZXhwb3J0IHR5cGUgQXV0aFVzZXIgPSB7XG5cdGlkPzogc3RyaW5nO1xuXHRuYW1lPzogc3RyaW5nO1xuXHRlbWFpbD86IHN0cmluZztcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlQXV0aFNlc3Npb24oXG5cdHRva2VuOiBzdHJpbmcsXG5cdHVzZXI6IEF1dGhVc2VyLFxuKTogUHJvbWlzZTx2b2lkPiB7XG5cdGNvbnN0IGVtYWlsID0gKHVzZXIuZW1haWwgPz8gXCJcIikudHJpbSgpO1xuXHRhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuc2V0KHtcblx0XHRbQVVUSF9UT0tFTl9LRVldOiB0b2tlbi50cmltKCksXG5cdFx0W0FVVEhfVVNFUl9LRVldOiB7XG5cdFx0XHRpZDogKHVzZXIuaWQgPz8gXCJcIikudHJpbSgpLFxuXHRcdFx0bmFtZTogKHVzZXIubmFtZSA/PyBcIlwiKS50cmltKCksXG5cdFx0XHRlbWFpbCxcblx0XHR9LFxuXHRcdC8vIENvbXBhdGliaWxpZGFkZSBjb20gc2Vzc8O1ZXMgYW50aWdhcyAoc8OzIGUtbWFpbCkuXG5cdFx0W0xFR0FDWV9FTUFJTF9LRVldOiBlbWFpbCxcblx0fSk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBnZXRBdXRoVG9rZW4oKTogUHJvbWlzZTxzdHJpbmcgfCBudWxsPiB7XG5cdGNvbnN0IHJlc3VsdCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoQVVUSF9UT0tFTl9LRVkpO1xuXHRjb25zdCB0b2tlbiA9IHJlc3VsdFtBVVRIX1RPS0VOX0tFWV07XG5cdHJldHVybiB0eXBlb2YgdG9rZW4gPT09IFwic3RyaW5nXCIgJiYgdG9rZW4udHJpbSgpID8gdG9rZW4udHJpbSgpIDogbnVsbDtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGdldEF1dGhVc2VyKCk6IFByb21pc2U8QXV0aFVzZXIgfCBudWxsPiB7XG5cdGNvbnN0IHJlc3VsdCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoQVVUSF9VU0VSX0tFWSk7XG5cdGNvbnN0IHVzZXIgPSByZXN1bHRbQVVUSF9VU0VSX0tFWV07XG5cdHJldHVybiB1c2VyICYmIHR5cGVvZiB1c2VyID09PSBcIm9iamVjdFwiID8gKHVzZXIgYXMgQXV0aFVzZXIpIDogbnVsbDtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGlzQXV0aGVudGljYXRlZCgpOiBQcm9taXNlPGJvb2xlYW4+IHtcblx0Y29uc3QgW3Rva2VuLCB1c2VyXSA9IGF3YWl0IFByb21pc2UuYWxsKFtnZXRBdXRoVG9rZW4oKSwgZ2V0QXV0aFVzZXIoKV0pO1xuXHRyZXR1cm4gQm9vbGVhbih0b2tlbiB8fCB1c2VyPy5lbWFpbD8udHJpbSgpKTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGNsZWFyQXV0aFNlc3Npb24oKTogUHJvbWlzZTx2b2lkPiB7XG5cdGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5yZW1vdmUoQVVUSF9TVE9SQUdFX0tFWVMpO1xufVxuIiwiY29uc3QgbnVtMTIzID0gWycwJywgJzEnLCAnMicsICczJywgJzQnLCAnNScsICc2JywgJzcnLCAnOCcsICc5J11cbmNvbnN0IG51bUZhcyA9IFsn27EnLCAn27InLCAn27MnLCAn27QnLCAn27UnLCAn27YnLCAn27cnLCAn27gnLCAn27knLCAn27AnXVxuY29uc3QgbnVtS29yID0gWyfvvJAnLCAn77yRJywgJ++8kicsICfvvJMnLCAn77yUJywgJ++8lScsICfvvJYnLCAn77yXJywgJ++8mCcsICfvvJknXVxuY29uc3QgbnVtTXlhID0gWyfhgYAnLCAn4YGBJywgJ+GBgicsICfhgYMnLCAn4YGEJywgJ+GBhScsICfhgYYnLCAn4YGHJywgJ+GBiCcsICfhgYknXVxuY29uc3QgbnVtVGVsID0gWyfgsaYnLCAn4LGnJywgJ+CxqCcsICfgsaknLCAn4LGqJywgJ+CxqycsICfgsawnLCAn4LGtJywgJ+CxricsICfgsa8nXVxuY29uc3QgXzEyMyA9IFsuLi5udW0xMjMsIC4uLm51bUZhcywgLi4ubnVtS29yLCAuLi5udW1NeWEsIC4uLm51bVRlbF1cbmV4cG9ydCB7IF8xMjMgfVxuIiwiaW1wb3J0IHsgcmVtb3ZlU3RvcHdvcmRzLCBlbmcsIHBvciwgcG9yQnIsIHNwYSwgZnJhIH0gZnJvbSBcInN0b3B3b3JkXCI7XG5cbmV4cG9ydCB0eXBlIENvbnRlbnRFbnRyeSA9IHtcbiAgdGV4dDogc3RyaW5nO1xuICBlbGVtZW50OiBFbGVtZW50O1xufTtcblxuZXhwb3J0IHR5cGUgQ29udGVudFNlY3Rpb24gPSB7XG4gIGhlYWRpbmc6IHN0cmluZztcbiAgaGVhZGluZ0xldmVsOiBudW1iZXI7XG4gIGl0ZW1zOiBzdHJpbmdbXTtcbn07XG5cbmV4cG9ydCB0eXBlIFN0b3BQYXlsb2FkID0ge1xuICB1cmw6IHN0cmluZztcbiAgc3RvcHBlZEF0OiBzdHJpbmc7XG4gIHRvdGFsRWxlbWVudHM6IG51bWJlcjtcbiAgc2VjdGlvbnM6IENvbnRlbnRTZWN0aW9uW107XG4gIGtleXdvcmRzOiBzdHJpbmdbXTtcbn07XG5cbmV4cG9ydCB0eXBlIFBhZ2VHcm91cCA9IHtcbiAgc2VjdGlvbnM6IENvbnRlbnRTZWN0aW9uW107XG4gIGtleXdvcmRzOiBzdHJpbmdbXTtcbn07XG5cbmV4cG9ydCB0eXBlIEFnZ3JlZ2F0ZWRQYXlsb2FkID0ge1xuICBzdG9wcGVkQXQ6IHN0cmluZztcbiAgcGFnZXM6IFJlY29yZDxzdHJpbmcsIFBhZ2VHcm91cD47XG59O1xuXG5jb25zdCBIRUFESU5HX1RBR1MgPSBuZXcgU2V0KFtcImgxXCIsIFwiaDJcIiwgXCJoM1wiLCBcImg0XCIsIFwiaDVcIiwgXCJoNlwiXSk7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX0tFWVdPUkRTOiBzdHJpbmdbXSA9IFtcbiAgXCJpbXBvcnRhbnRlXCIsXG4gIFwiaW1wb3J0YW50bHlcIixcbiAgXCJub3RhYmx5XCIsXG4gIFwiY3JpdGljYWxcIixcbiAgXCJlc3NlbnRpYWxcIixcbiAgXCJzaWduaWZpY2FudFwiLFxuICBcImtleVwiLFxuICBcImNydWNpYWxcIixcbiAgXCJ2aXRhbFwiLFxuICBcImZ1bmRhbWVudGFsXCIsXG4gIFwicHJpbmNpcGFsXCIsXG4gIFwibWFpblwiLFxuICBcInByaW1hcnlcIixcbiAgXCJtYWpvclwiLFxuICBcImNvcmVcIixcbiAgXCJjZW50cmFsXCIsXG4gIFwiZW1waGFzaXNcIixcbiAgXCJoaWdobGlnaHRcIixcbiAgXCJub3Rld29ydGh5XCIsXG4gIFwiYXR0ZW50aW9uXCIsXG4gIFwicmVtZW1iZXJcIixcbiAgXCJyZWNhbGxcIixcbiAgXCJzdW1tYXJ5XCIsXG4gIFwic3VtbWFyaXplXCIsXG4gIFwic3VtbWFyaXNlXCIsXG4gIFwiY29uY2x1c2lvblwiLFxuICBcImNvbmNsdWRlXCIsXG4gIFwidGhlcmVmb3JlXCIsXG4gIFwidGh1c1wiLFxuICBcImhlbmNlXCIsXG4gIFwib3ZlcmFsbFwiLFxuICBcIm92ZXJ2aWV3XCIsXG4gIFwicmVjYXBcIixcbiAgXCLopoHngrlcIixcbiAgXCLmgLvnu5NcIixcbiAgXCLph43opoFcIixcbiAgXCLlhbPplK5cIixcbiAgXCLmoLjlv4NcIixcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBmaW5kQ2xvc2VzdEhlYWRpbmcoZWxlbWVudDogRWxlbWVudCk6IHtcbiAgdGV4dDogc3RyaW5nO1xuICBsZXZlbDogbnVtYmVyO1xufSB7XG4gIGxldCBjdXJyZW50OiBFbGVtZW50IHwgbnVsbCA9IGVsZW1lbnQ7XG5cbiAgd2hpbGUgKGN1cnJlbnQgJiYgY3VycmVudCAhPT0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50KSB7XG4gICAgbGV0IHNpYmxpbmc6IEVsZW1lbnQgfCBudWxsID0gY3VycmVudC5wcmV2aW91c0VsZW1lbnRTaWJsaW5nO1xuICAgIHdoaWxlIChzaWJsaW5nKSB7XG4gICAgICBjb25zdCB0YWcgPSBzaWJsaW5nLnRhZ05hbWUudG9Mb3dlckNhc2UoKTtcbiAgICAgIGlmIChIRUFESU5HX1RBR1MuaGFzKHRhZykpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICB0ZXh0OiAoc2libGluZy50ZXh0Q29udGVudCA/PyBcIlwiKS5yZXBsYWNlKC9cXHMrL2csIFwiIFwiKS50cmltKCksXG4gICAgICAgICAgbGV2ZWw6IHBhcnNlSW50KHRhZ1sxXSwgMTApLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgc2libGluZyA9IHNpYmxpbmcucHJldmlvdXNFbGVtZW50U2libGluZztcbiAgICB9XG4gICAgY3VycmVudCA9IGN1cnJlbnQucGFyZW50RWxlbWVudDtcbiAgfVxuXG4gIHJldHVybiB7IHRleHQ6IFwiXCIsIGxldmVsOiAwIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBncm91cEJ5U2VjdGlvbnMoZW50cmllczogQ29udGVudEVudHJ5W10pOiBDb250ZW50U2VjdGlvbltdIHtcbiAgY29uc3Qgc2VjdGlvbk1hcCA9IG5ldyBNYXA8c3RyaW5nLCBDb250ZW50U2VjdGlvbj4oKTtcblxuICBmb3IgKGNvbnN0IGVudHJ5IG9mIGVudHJpZXMpIHtcbiAgICBjb25zdCBoZWFkaW5nID0gZmluZENsb3Nlc3RIZWFkaW5nKGVudHJ5LmVsZW1lbnQpO1xuICAgIGNvbnN0IGtleSA9IGAke2hlYWRpbmcubGV2ZWx9OiR7aGVhZGluZy50ZXh0fWA7XG5cbiAgICBsZXQgc2VjdGlvbiA9IHNlY3Rpb25NYXAuZ2V0KGtleSk7XG4gICAgaWYgKCFzZWN0aW9uKSB7XG4gICAgICBzZWN0aW9uID0geyBoZWFkaW5nOiBoZWFkaW5nLnRleHQsIGhlYWRpbmdMZXZlbDogaGVhZGluZy5sZXZlbCwgaXRlbXM6IFtdIH07XG4gICAgICBzZWN0aW9uTWFwLnNldChrZXksIHNlY3Rpb24pO1xuICAgIH1cbiAgICBzZWN0aW9uLml0ZW1zLnB1c2goZW50cnkudGV4dCk7XG4gIH1cblxuICByZXR1cm4gWy4uLnNlY3Rpb25NYXAudmFsdWVzKCldO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZmlsdGVyQnlLZXl3b3JkcyhcbiAgc2VjdGlvbnM6IENvbnRlbnRTZWN0aW9uW10sXG4gIGtleXdvcmRzOiBzdHJpbmdbXSA9IERFRkFVTFRfS0VZV09SRFMsXG4pOiBDb250ZW50U2VjdGlvbltdIHtcbiAgaWYgKGtleXdvcmRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIHNlY3Rpb25zO1xuXG4gIHJldHVybiBzZWN0aW9uc1xuICAgIC5tYXAoKHNlY3Rpb24pID0+ICh7XG4gICAgICAuLi5zZWN0aW9uLFxuICAgICAgaXRlbXM6IHNlY3Rpb24uaXRlbXMuZmlsdGVyKCh0ZXh0KSA9PlxuICAgICAgICBrZXl3b3Jkcy5zb21lKChrdykgPT4gdGV4dC50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKGt3LnRvTG93ZXJDYXNlKCkpKSxcbiAgICAgICksXG4gICAgfSkpXG4gICAgLmZpbHRlcigoc2VjdGlvbikgPT4gc2VjdGlvbi5pdGVtcy5sZW5ndGggPiAwKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHZhbGlkYXRlQ29udGVudChcbiAgZW50cmllczogQ29udGVudEVudHJ5W10sXG4gIGtleXdvcmRzOiBzdHJpbmdbXSA9IERFRkFVTFRfS0VZV09SRFMsXG4pOiBzdHJpbmdbXSB7XG4gIGlmIChlbnRyaWVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIFtdO1xuXG4gIGNvbnN0IHNlY3Rpb25zID0gZ3JvdXBCeVNlY3Rpb25zKGVudHJpZXMpO1xuICBjb25zdCBmaWx0ZXJlZFNlY3Rpb25zID0gZmlsdGVyQnlLZXl3b3JkcyhzZWN0aW9ucywga2V5d29yZHMpO1xuXG4gIHJldHVybiBmaWx0ZXJlZFNlY3Rpb25zLmZsYXRNYXAoKHNlY3Rpb24pID0+IHNlY3Rpb24uaXRlbXMpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXh0cmFjdEtleXdvcmRzKFxuICB0ZXh0czogc3RyaW5nW10sXG4gIHN0b3B3b3Jkcz86IHN0cmluZ1tdLFxuKTogc3RyaW5nW10ge1xuICBjb25zdCBsYW5nU3RvcHdvcmRzID0gc3RvcHdvcmRzID8/IFtcbiAgICAuLi5lbmcsXG4gICAgLi4ucG9yLFxuICAgIC4uLnBvckJyLFxuICAgIC4uLnNwYSxcbiAgICAuLi5mcmEsXG4gIF07XG5cbiAgY29uc3QgdG9rZW5zID0gdGV4dHNcbiAgICAuZmxhdE1hcCgodGV4dCkgPT5cbiAgICAgIHRleHRcbiAgICAgICAgLnRvTG93ZXJDYXNlKClcbiAgICAgICAgLnNwbGl0KC9bXFxzLC47OiE/KClcXFtcXF17fVwiJydcIlwiXFwvXFxcXHxgfkAjJCVeJiorPTw+XSsvKSxcbiAgICApXG4gICAgLmZpbHRlcihcbiAgICAgICh3b3JkKSA9PlxuICAgICAgICB3b3JkLmxlbmd0aCA+IDIgJiZcbiAgICAgICAgL1thLXpBLVpcXHUwMEMwLVxcdTAyNEZcXHU0ZTAwLVxcdTlmZmZdLy50ZXN0KHdvcmQpLFxuICAgICk7XG5cbiAgY29uc3QgZmlsdGVyZWQgPSByZW1vdmVTdG9wd29yZHModG9rZW5zLCBsYW5nU3RvcHdvcmRzKTtcblxuICBjb25zdCBmcmVxOiBSZWNvcmQ8c3RyaW5nLCBudW1iZXI+ID0ge307XG4gIGZvciAoY29uc3Qgd29yZCBvZiBmaWx0ZXJlZCkge1xuICAgIGZyZXFbd29yZF0gPSAoZnJlcVt3b3JkXSA/PyAwKSArIDE7XG4gIH1cblxuICByZXR1cm4gT2JqZWN0LmVudHJpZXMoZnJlcSlcbiAgICAuc29ydCgoWywgYV0sIFssIGJdKSA9PiBiIC0gYSlcbiAgICAubWFwKChbd29yZF0pID0+IHdvcmQpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRTdG9wUGF5bG9hZChcbiAgdXJsOiBzdHJpbmcsXG4gIGVudHJpZXM6IENvbnRlbnRFbnRyeVtdLFxuKTogU3RvcFBheWxvYWQge1xuICBjb25zdCBzZWN0aW9ucyA9IGdyb3VwQnlTZWN0aW9ucyhlbnRyaWVzKTtcbiAgY29uc3QgYWxsVGV4dHMgPSBzZWN0aW9ucy5mbGF0TWFwKChzKSA9PiBzLml0ZW1zKTtcbiAgY29uc3Qga2V5d29yZHMgPSBleHRyYWN0S2V5d29yZHMoYWxsVGV4dHMpO1xuXG4gIHJldHVybiB7XG4gICAgdXJsLFxuICAgIHN0b3BwZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgIHRvdGFsRWxlbWVudHM6IGVudHJpZXMubGVuZ3RoLFxuICAgIHNlY3Rpb25zLFxuICAgIGtleXdvcmRzLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYWdncmVnYXRlUGF5bG9hZHMoXG4gIHBheWxvYWRzOiB7IHVybDogc3RyaW5nOyBzZWN0aW9uczogQ29udGVudFNlY3Rpb25bXTsga2V5d29yZHM6IHN0cmluZ1tdIH1bXSxcbik6IEFnZ3JlZ2F0ZWRQYXlsb2FkIHtcbiAgY29uc3QgcGFnZXM6IFJlY29yZDxzdHJpbmcsIFBhZ2VHcm91cD4gPSB7fTtcblxuICBmb3IgKGNvbnN0IHAgb2YgcGF5bG9hZHMpIHtcbiAgICBpZiAoIXBhZ2VzW3AudXJsXSkge1xuICAgICAgcGFnZXNbcC51cmxdID0ge1xuICAgICAgICBzZWN0aW9uczogWy4uLnAuc2VjdGlvbnNdLFxuICAgICAgICBrZXl3b3JkczogWy4uLnAua2V5d29yZHNdLFxuICAgICAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZXhpc3RpbmcgPSBwYWdlc1twLnVybF07XG4gICAgICBleGlzdGluZy5zZWN0aW9ucy5wdXNoKC4uLnAuc2VjdGlvbnMpO1xuICAgICAgY29uc3Qgc2VlbiA9IG5ldyBTZXQoZXhpc3Rpbmcua2V5d29yZHMpO1xuICAgICAgZm9yIChjb25zdCBrdyBvZiBwLmtleXdvcmRzKSB7XG4gICAgICAgIGlmICghc2Vlbi5oYXMoa3cpKSB7XG4gICAgICAgICAgZXhpc3Rpbmcua2V5d29yZHMucHVzaChrdyk7XG4gICAgICAgICAgc2Vlbi5hZGQoa3cpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBzdG9wcGVkQXQ6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcbiAgICBwYWdlcyxcbiAgfTtcbn1cbiIsImltcG9ydCB0eXBlIHsgQWdncmVnYXRlZFBheWxvYWQgfSBmcm9tIFwiLi9jb250ZW50VmFsaWRhdG9yXCI7XG5cbmNvbnN0IEdFTUlOSV9FTkRQT0lOVCA9XG5cdFwiaHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVsc1wiO1xuY29uc3QgR0VNSU5JX01PREVMX1NUT1JBR0VfS0VZID0gXCJhcmlhOmFpLW1vZGVsXCI7XG5jb25zdCBERUZBVUxUX0dFTUlOSV9NT0RFTCA9IFwiZ2VtaW5pLTMuOC1mbGFzaFwiO1xuY29uc3QgTEVHQUNZX0dFTUlOSV9NT0RFTFMgPSBbXG5cdFwiZ2VtaW5pLTIuNS1mbGFzaFwiLFxuXHRcIm1vZGVscy9nZW1pbmktMi41LWZsYXNoXCIsXG5dO1xuXG5jb25zdCBNQVhfU09VUkNFX0NIQVJTID0gMjhfMDAwO1xuY29uc3QgTUFYX1NFQ1RJT05TID0gODA7XG5jb25zdCBNQVhfSVRFTVNfUEVSX1NFQ1RJT04gPSAzMDtcblxuY29uc3QgU1lTVEVNX1BST01QVCA9IGBWb2PDqiDDqSBvIGdlcmFkb3IgZGUgY29udGXDumRvIGRvIEFSSUEuIFRyYW5zZm9ybWUgbyBDT05URcOaRE8gcmVjZWJpZG8gZW0gVU0gb2JqZXRvIEpTT04gZGUgcmVzdW1vLlxuUmVzcG9uZGEgQVBFTkFTIGNvbSBvIEpTT046IHNlbSBjZXJjYSBkZSBjw7NkaWdvLCBzZW0gY29tZW50w6FyaW9zLCBzZW0gdGV4dG8gYW50ZXMgb3UgZGVwb2lzLlxuSWRpb21hOiBwb3J0dWd1w6pzIGRvIEJyYXNpbC4gU2VqYSBmaWVsIGFvIGNvbnRlw7pkbzsgbnVuY2EgaW52ZW50ZSBmYXRvcywgbsO6bWVyb3Mgb3UgY29uY2x1c8O1ZXMuXG5Ow6NvIHVzZSBIVE1MLiBOb3MgdGV4dG9zIHVzZSBzb21lbnRlIG1hcmtkb3duIG3DrW5pbW86ICoqbmVncml0byoqLCAqaXTDoWxpY28qIGUgXFxgY8OzZGlnb1xcYC5cblxuTyBKU09OIGRldmUgc2VndWlyIGV4YXRhbWVudGUgZXN0ZSBjb250cmF0bzpcbntcbiAgXCJpZFwiOiBcInJlc19YWFhYWFhcIixcbiAgXCJ0aXRsZVwiOiBcInN0cmluZyBhdMOpIDIwMFwiLFxuICBcImNhdGVnb3J5XCI6IFwic3RyaW5nIGF0w6kgODAsIHBhZHLDo28gR2VyYWxcIixcbiAgXCJjYXRlZ29yeVNob3J0XCI6IFwic3RyaW5nIGF0w6kgMjRcIixcbiAgXCJyZWFkTWludXRlc1wiOiBuw7ptZXJvIGludGVpcm8gZGUgMSBhIDYwMCxcbiAgXCJ0YWdzXCI6IFtcImF0w6kgMTIgc3RyaW5ncyBkZSBhdMOpIDQwIGNhcmFjdGVyZXNcIl0sXG4gIFwiY29sb3JcIjogXCIjUlJHR0JCXCIsXG4gIFwiY3JlYXRlZEF0XCI6IFwiSVNPLTg2MDEgVVRDXCIsXG4gIFwic291cmNlVXJsXCI6IFwiVVJMIGh0dHAocykgZW5jb250cmFkYSBuYXMgZm9udGVzOyBvbWl0YSBzZSBuw6NvIGhvdXZlclwiLFxuICBcInNlY3Rpb25zXCI6IFtcbiAgICB7XG4gICAgICBcImhlYWRpbmdcIjogXCJzdHJpbmcgYXTDqSAyMDBcIixcbiAgICAgIFwiYmxvY2tzXCI6IFtcbiAgICAgICAgeyBcInR5cGVcIjogXCJwYXJhZ3JhcGhcIiwgXCJ0ZXh0XCI6IFwic3RyaW5nXCIgfSxcbiAgICAgICAgeyBcInR5cGVcIjogXCJsaXN0XCIsIFwib3JkZXJlZFwiOiB0cnVlLCBcIml0ZW1zXCI6IFtcInN0cmluZ1wiLCBcInN0cmluZ1wiXSB9LFxuICAgICAgICB7IFwidHlwZVwiOiBcImhpZ2hsaWdodFwiLCBcInRleHRcIjogXCJzdHJpbmdcIiB9XG4gICAgICBdXG4gICAgfVxuICBdLFxuICBcInJvYWRtYXBcIjoge1xuICAgIFwic3RlcHNcIjogW1xuICAgICAgeyBcImlkXCI6IFwiZTFcIiwgXCJ0aXRsZVwiOiBcInN0cmluZ1wiLCBcImRlc2NyaXB0aW9uXCI6IFwic3RyaW5nXCIsIFwicmVzdW1vSWRcIjogbnVsbCB9LFxuICAgICAgeyBcImlkXCI6IFwiZTJcIiwgXCJ0aXRsZVwiOiBcInN0cmluZ1wiLCBcImRlc2NyaXB0aW9uXCI6IFwic3RyaW5nXCIsIFwicmVzdW1vSWRcIjogbnVsbCB9XG4gICAgXVxuICB9LFxuICBcImZsYXNoY2FyZHNcIjogW1xuICAgIHsgXCJmXCI6IFwicGVyZ3VudGEgY3VydGFcIiwgXCJ2XCI6IFwicmVzcG9zdGEgZGlyZXRhXCIgfVxuICBdXG59XG5cblJlZ3Jhczpcbi0gXCJpZFwiOiB1c2UgbyBJRCBmb3JuZWNpZG8gbm8gcHJvbXB0IG91IGdlcmUgXCJyZXNfXCIgc2VndWlkbyBkZSA2IGhleGFkZWNpbWFpcy5cbi0gT2JyaWdhdMOzcmlvczogaWQsIHRpdGxlLCBzZWN0aW9ucy4gQ3JpZSBkZSAzIGEgNiBzZcOnw7VlcywgY2FkYSB1bWEgY29tIHBlbG8gbWVub3MgMSBibG9jby5cbi0gXCJzb3VyY2VVcmxcIjogdXNlIHVtYSBkYXMgRk9OVEVTIGxpc3RhZGFzIG5vIHByb21wdDsgc2UgbmVuaHVtYSBmb3IgaHR0cChzKSwgb21pdGEgbyBjYW1wby5cbi0gXCJyb2FkbWFwLnN0ZXBzXCI6IGRlIDIgYSA0IGV0YXBhcyBzZWd1aW50ZXMsIGlkcyBzZXF1ZW5jaWFpcyBlIFwicmVzdW1vSWRcIjogbnVsbCBlbSB0b2Rhcy5cbi0gXCJmbGFzaGNhcmRzXCI6IGRlIDUgYSA4IGNhcmRzIGNvbSBcImZcIiBlIFwidlwiIHByZWVuY2hpZG9zLlxuLSBcImNyZWF0ZWRBdFwiOiB1c2UgbyB2YWxvciBJU08gZm9ybmVjaWRvIG5vIHByb21wdCBvdSBhIGRhdGEgYXR1YWwuXG4tIE7Do28gcmVwaXRhIG8gY29udGXDumRvIGRhcyBwZXJndW50YXMgbm9zIGZsYXNoY2FyZHMgY29tIGEgbWVzbWEgcmVkYcOnw6NvIGRvcyBwYXLDoWdyYWZvcy5cbi0gQW50ZXMgZGUgcmVzcG9uZGVyLCBjb25maXJhOiBKU09OIHbDoWxpZG8sIHNlbSBjYW1wb3MgZXh0cmFzLCBzZW0gdsOtcmd1bGEgZmluYWwuYDtcblxudHlwZSBHZW1pbmlSZXNwb25zZSA9IHtcblx0Y2FuZGlkYXRlcz86IHtcblx0XHRjb250ZW50PzogeyBwYXJ0cz86IHsgdGV4dD86IHN0cmluZyB9W10gfTtcblx0fVtdO1xuXHRlcnJvcj86IHsgbWVzc2FnZT86IHN0cmluZyB9O1xufTtcblxuZXhwb3J0IHR5cGUgR2VuZXJhdGVkUmVzdW1vID0ge1xuXHRyYXc6IHVua25vd247XG5cdHNvdXJjZVVybHM6IHN0cmluZ1tdO1xufTtcblxuY29uc3QgaXNIdHRwVXJsID0gKHZhbHVlOiBzdHJpbmcpOiBib29sZWFuID0+IC9eaHR0cHM/OlxcL1xcLy9pLnRlc3QodmFsdWUpO1xuXG5jb25zdCBnZXRNb2RlbCA9IGFzeW5jICgpOiBQcm9taXNlPHN0cmluZz4gPT4ge1xuXHRjb25zdCBzdG9yZWQgPSBhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuZ2V0KEdFTUlOSV9NT0RFTF9TVE9SQUdFX0tFWSk7XG5cdGNvbnN0IHJhd01vZGVsID0gc3RvcmVkW0dFTUlOSV9NT0RFTF9TVE9SQUdFX0tFWV07XG5cdGNvbnN0IG1vZGVsID0gdHlwZW9mIHJhd01vZGVsID09PSBcInN0cmluZ1wiID8gcmF3TW9kZWwudHJpbSgpIDogXCJcIjtcblxuXHQvLyBWZXJzw7VlcyBhbnRpZ2FzIHNhbHZhcmFtIGdlbWluaS0yLjUtZmxhc2g7IG8gbW9kZWxvIG7Do28gZXN0w6EgbWFpc1xuXHQvLyBkaXNwb27DrXZlbCBwYXJhIG5vdm9zIHVzdcOhcmlvcywgZW50w6NvIG1pZ3JhbW9zIGF1dG9tYXRpY2FtZW50ZS5cblx0aWYgKCFtb2RlbCB8fCBMRUdBQ1lfR0VNSU5JX01PREVMUy5pbmNsdWRlcyhtb2RlbC50b0xvd2VyQ2FzZSgpKSkge1xuXHRcdHJldHVybiBERUZBVUxUX0dFTUlOSV9NT0RFTDtcblx0fVxuXG5cdC8vIE8gZW5kcG9pbnQgasOhIGluY2x1aSBvIHByZWZpeG8gXCJtb2RlbHMvXCIuXG5cdHJldHVybiBtb2RlbC5yZXBsYWNlKC9ebW9kZWxzXFwvL2ksIFwiXCIpO1xufTtcblxuY29uc3QgY29tcGFjdCA9ICh2YWx1ZTogc3RyaW5nKTogc3RyaW5nID0+XG5cdHZhbHVlLnJlcGxhY2UoL1xccysvZywgXCIgXCIpLnRyaW0oKS5zbGljZSgwLCA0XzAwMCk7XG5cbmV4cG9ydCBjb25zdCBidWlsZFNvdXJjZVRleHQgPSAoXG5cdGFnZ3JlZ2F0ZWQ6IEFnZ3JlZ2F0ZWRQYXlsb2FkLFxuKTogeyB0ZXh0OiBzdHJpbmc7IHNvdXJjZVVybHM6IHN0cmluZ1tdIH0gPT4ge1xuXHRjb25zdCBzb3VyY2VVcmxzID0gT2JqZWN0LmtleXMoYWdncmVnYXRlZC5wYWdlcykuZmlsdGVyKGlzSHR0cFVybCk7XG5cdGNvbnN0IHBhcnRzOiBzdHJpbmdbXSA9IFtdO1xuXHRsZXQgdXNlZCA9IDA7XG5cblx0Zm9yIChjb25zdCBbdXJsLCBwYWdlXSBvZiBPYmplY3QuZW50cmllcyhhZ2dyZWdhdGVkLnBhZ2VzKSkge1xuXHRcdGlmIChwYXJ0cy5sZW5ndGggPj0gTUFYX1NFQ1RJT05TIHx8IHVzZWQgPj0gTUFYX1NPVVJDRV9DSEFSUykgYnJlYWs7XG5cblx0XHRjb25zdCBsaW5lcyA9IFtgRk9OVEU6ICR7dXJsfWBdO1xuXHRcdGZvciAoY29uc3Qgc2VjdGlvbiBvZiBwYWdlLnNlY3Rpb25zLnNsaWNlKDAsIE1BWF9TRUNUSU9OUykpIHtcblx0XHRcdGlmICh1c2VkID49IE1BWF9TT1VSQ0VfQ0hBUlMpIGJyZWFrO1xuXHRcdFx0Y29uc3QgaXRlbXMgPSBzZWN0aW9uLml0ZW1zXG5cdFx0XHRcdC5maWx0ZXIoKGl0ZW0pID0+IGl0ZW0udHJpbSgpKVxuXHRcdFx0XHQuc2xpY2UoMCwgTUFYX0lURU1TX1BFUl9TRUNUSU9OKVxuXHRcdFx0XHQubWFwKChpdGVtKSA9PiBgLSAke2NvbXBhY3QoaXRlbSl9YCk7XG5cdFx0XHRpZiAoaXRlbXMubGVuZ3RoID09PSAwKSBjb250aW51ZTtcblxuXHRcdFx0Y29uc3QgYmxvY2sgPSBbYCMjICR7Y29tcGFjdChzZWN0aW9uLmhlYWRpbmcpIHx8IFwiQ29udGXDumRvXCJ9YCwgLi4uaXRlbXNdLmpvaW4oXG5cdFx0XHRcdFwiXFxuXCIsXG5cdFx0XHQpO1xuXHRcdFx0bGluZXMucHVzaChibG9jayk7XG5cdFx0XHR1c2VkICs9IGJsb2NrLmxlbmd0aDtcblx0XHR9XG5cblx0XHRpZiAobGluZXMubGVuZ3RoID4gMSkgcGFydHMucHVzaChsaW5lcy5qb2luKFwiXFxuXCIpKTtcblx0fVxuXG5cdHJldHVybiB7IHRleHQ6IHBhcnRzLmpvaW4oXCJcXG5cXG5cIikuc2xpY2UoMCwgTUFYX1NPVVJDRV9DSEFSUyksIHNvdXJjZVVybHMgfTtcbn07XG5cbmNvbnN0IHBhcnNlSnNvbk9iamVjdCA9ICh0ZXh0OiBzdHJpbmcpOiB1bmtub3duID0+IHtcblx0Y29uc3QgY2xlYW4gPSB0ZXh0XG5cdFx0LnRyaW0oKVxuXHRcdC5yZXBsYWNlKC9eYGBgKD86anNvbik/XFxzKi9pLCBcIlwiKVxuXHRcdC5yZXBsYWNlKC9cXHMqYGBgJC9pLCBcIlwiKTtcblx0Y29uc3Qgc3RhcnQgPSBjbGVhbi5pbmRleE9mKFwie1wiKTtcblx0Y29uc3QgZW5kID0gY2xlYW4ubGFzdEluZGV4T2YoXCJ9XCIpO1xuXHRpZiAoc3RhcnQgPT09IC0xIHx8IGVuZCA8PSBzdGFydCkge1xuXHRcdHRocm93IG5ldyBFcnJvcihcIkEgSUEgbsOjbyBkZXZvbHZldSB1bSBvYmpldG8gSlNPTi5cIik7XG5cdH1cblxuXHR0cnkge1xuXHRcdHJldHVybiBKU09OLnBhcnNlKGNsZWFuLnNsaWNlKHN0YXJ0LCBlbmQgKyAxKSkgYXMgdW5rbm93bjtcblx0fSBjYXRjaCB7XG5cdFx0dGhyb3cgbmV3IEVycm9yKFwiTyBKU09OIGRldm9sdmlkbyBwZWxhIElBIMOpIGludsOhbGlkby5cIik7XG5cdH1cbn07XG5cbmNvbnN0IHJlYWRHZW1pbmlFcnJvciA9IChyYXc6IHN0cmluZywgc3RhdHVzOiBudW1iZXIsIHVybDogc3RyaW5nKTogc3RyaW5nID0+IHtcblx0Y29uc29sZS5lcnJvcihcIltBUklBIEdlbWluaV0gRmFsaGEgbmEgY2hhbWFkYTpcIiwgeyBzdGF0dXMsIHVybCwgYm9keTogcmF3IH0pO1xuXHR0cnkge1xuXHRcdGNvbnN0IHBhcnNlZCA9IEpTT04ucGFyc2UocmF3KSBhcyBHZW1pbmlSZXNwb25zZTtcblx0XHRpZiAocGFyc2VkLmVycm9yPy5tZXNzYWdlKSB7XG5cdFx0XHRyZXR1cm4gYEdlbWluaSAke3N0YXR1c306ICR7cGFyc2VkLmVycm9yLm1lc3NhZ2V9YDtcblx0XHR9XG5cdH0gY2F0Y2gge1xuXHRcdC8qIHJlc3Bvc3RhIHNlbSBjb3JwbyBKU09OICovXG5cdH1cblx0cmV0dXJuIGBHZW1pbmkgJHtzdGF0dXN9OiAke3Jhdy5zbGljZSgwLCAzMDApIHx8IFwic2VtIGNvcnBvIGRlIGVycm9cIn1gO1xufTtcblxuZXhwb3J0IGNvbnN0IGdlbmVyYXRlUmVzdW1vSnNvbiA9IGFzeW5jICh7XG5cdGFnZ3JlZ2F0ZWQsXG5cdGFwaUtleSxcbn06IHtcblx0YWdncmVnYXRlZDogQWdncmVnYXRlZFBheWxvYWQ7XG5cdGFwaUtleTogc3RyaW5nO1xufSk6IFByb21pc2U8R2VuZXJhdGVkUmVzdW1vPiA9PiB7XG5cdGNvbnN0IHsgdGV4dCwgc291cmNlVXJscyB9ID0gYnVpbGRTb3VyY2VUZXh0KGFnZ3JlZ2F0ZWQpO1xuXHRpZiAoIXRleHQudHJpbSgpKSB7XG5cdFx0dGhyb3cgbmV3IEVycm9yKFwiTmVuaHVtIGNvbnRlw7pkbyBmb2kgY2FwdHVyYWRvIHBhcmEgZ2VyYXIgbyByZXN1bW8uXCIpO1xuXHR9XG5cblx0Y29uc3QgbW9kZWwgPSBhd2FpdCBnZXRNb2RlbCgpO1xuXHRjb25zdCB1cmwgPSBgJHtHRU1JTklfRU5EUE9JTlR9LyR7ZW5jb2RlVVJJQ29tcG9uZW50KG1vZGVsKX06Z2VuZXJhdGVDb250ZW50YDtcblx0Y29uc29sZS5sb2coXCJbQVJJQSBHZW1pbmldIEdlcmFuZG8gcmVzdW1vIGNvbTpcIiwgeyBtb2RlbCwgdXJsIH0pO1xuXG5cdGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godXJsLCB7XG5cdFx0bWV0aG9kOiBcIlBPU1RcIixcblx0XHRoZWFkZXJzOiB7XG5cdFx0XHRcIkNvbnRlbnQtVHlwZVwiOiBcImFwcGxpY2F0aW9uL2pzb25cIixcblx0XHRcdFwieC1nb29nLWFwaS1rZXlcIjogYXBpS2V5LFxuXHRcdH0sXG5cdFx0Ym9keTogSlNPTi5zdHJpbmdpZnkoe1xuXHRcdFx0c3lzdGVtSW5zdHJ1Y3Rpb246IHsgcGFydHM6IFt7IHRleHQ6IFNZU1RFTV9QUk9NUFQgfV0gfSxcblx0XHRcdGNvbnRlbnRzOiBbXG5cdFx0XHRcdHtcblx0XHRcdFx0XHRyb2xlOiBcInVzZXJcIixcblx0XHRcdFx0XHRwYXJ0czogW1xuXHRcdFx0XHRcdFx0e1xuXHRcdFx0XHRcdFx0XHR0ZXh0OlxuXHRcdFx0XHRcdFx0XHRcdGBJRCBETyBSRVNVTU86IHJlc18ke2NyeXB0by5yYW5kb21VVUlEKCkucmVwbGFjZSgvLS9nLCBcIlwiKS5zbGljZSgwLCA2KX1cXG5gICtcblx0XHRcdFx0XHRcdFx0XHRgREFUQSBJU086ICR7bmV3IERhdGUoKS50b0lTT1N0cmluZygpfVxcbmAgK1xuXHRcdFx0XHRcdFx0XHRcdGBGT05URVM6ICR7c291cmNlVXJscy5qb2luKFwiIHwgXCIpIHx8IFwibmVuaHVtYVwifVxcblxcbmAgK1xuXHRcdFx0XHRcdFx0XHRcdGBDT05URcOaRE86XFxuJHt0ZXh0fWAsXG5cdFx0XHRcdFx0XHR9LFxuXHRcdFx0XHRcdF0sXG5cdFx0XHRcdH0sXG5cdFx0XHRdLFxuXHRcdFx0Z2VuZXJhdGlvbkNvbmZpZzoge1xuXHRcdFx0XHRyZXNwb25zZU1pbWVUeXBlOiBcImFwcGxpY2F0aW9uL2pzb25cIixcblx0XHRcdFx0dGVtcGVyYXR1cmU6IDAuMixcblx0XHRcdFx0bWF4T3V0cHV0VG9rZW5zOiA4XzE5Mixcblx0XHRcdH0sXG5cdFx0fSksXG5cdH0pO1xuXG5cdGNvbnN0IHJhdyA9IGF3YWl0IHJlc3BvbnNlLnRleHQoKTtcblx0aWYgKCFyZXNwb25zZS5vaykge1xuXHRcdHRocm93IG5ldyBFcnJvcihyZWFkR2VtaW5pRXJyb3IocmF3LCByZXNwb25zZS5zdGF0dXMsIHVybCkpO1xuXHR9XG5cblx0bGV0IHBhcnNlZDogR2VtaW5pUmVzcG9uc2U7XG5cdHRyeSB7XG5cdFx0cGFyc2VkID0gSlNPTi5wYXJzZShyYXcpIGFzIEdlbWluaVJlc3BvbnNlO1xuXHR9IGNhdGNoIHtcblx0XHR0aHJvdyBuZXcgRXJyb3IoXCJOw6NvIGZvaSBwb3Nzw612ZWwgbGVyIGEgcmVzcG9zdGEgZG8gR2VtaW5pLlwiKTtcblx0fVxuXG5cdGNvbnN0IG91dHB1dCA9IHBhcnNlZC5jYW5kaWRhdGVzPy5bMF0/LmNvbnRlbnQ/LnBhcnRzXG5cdFx0Py5tYXAoKHBhcnQpID0+IHBhcnQudGV4dCA/PyBcIlwiKVxuXHRcdC5qb2luKFwiXCIpXG5cdFx0LnRyaW0oKTtcblxuXHRpZiAoIW91dHB1dCkge1xuXHRcdHRocm93IG5ldyBFcnJvcihcIk8gR2VtaW5pIG7Do28gZGV2b2x2ZXUgY29udGXDumRvIHBhcmEgbyByZXN1bW8uXCIpO1xuXHR9XG5cblx0Y29uc29sZS5sb2coXCJbQVJJQSBHZW1pbmldIFJlc3VtbyBicnV0byBkYSBJQTpcIiwgb3V0cHV0KTtcblx0cmV0dXJuIHsgcmF3OiBwYXJzZUpzb25PYmplY3Qob3V0cHV0KSwgc291cmNlVXJscyB9O1xufTtcbiIsImV4cG9ydCB0eXBlIFJlc3Vtb0Jsb2NrID1cblx0fCB7IHR5cGU6IFwicGFyYWdyYXBoXCI7IHRleHQ6IHN0cmluZyB9XG5cdHwgeyB0eXBlOiBcImxpc3RcIjsgb3JkZXJlZDogYm9vbGVhbjsgaXRlbXM6IHN0cmluZ1tdIH1cblx0fCB7IHR5cGU6IFwiaGlnaGxpZ2h0XCI7IHRleHQ6IHN0cmluZyB9O1xuXG5leHBvcnQgdHlwZSBSZXN1bW9TdGVwID0ge1xuXHRpZDogc3RyaW5nO1xuXHR0aXRsZTogc3RyaW5nO1xuXHRkZXNjcmlwdGlvbjogc3RyaW5nO1xuXHRyZXN1bW9JZDogbnVsbDtcbn07XG5cbmV4cG9ydCB0eXBlIFJlc3Vtb0pzb24gPSB7XG5cdGlkOiBzdHJpbmc7XG5cdHRpdGxlOiBzdHJpbmc7XG5cdGNhdGVnb3J5OiBzdHJpbmc7XG5cdGNhdGVnb3J5U2hvcnQ6IHN0cmluZztcblx0cmVhZE1pbnV0ZXM6IG51bWJlcjtcblx0dGFnczogc3RyaW5nW107XG5cdGNvbG9yOiBzdHJpbmc7XG5cdGNyZWF0ZWRBdDogc3RyaW5nO1xuXHRzb3VyY2VVcmw/OiBzdHJpbmc7XG5cdHNlY3Rpb25zOiB7IGhlYWRpbmc6IHN0cmluZzsgYmxvY2tzOiBSZXN1bW9CbG9ja1tdIH1bXTtcblx0cm9hZG1hcDogeyBzdGVwczogUmVzdW1vU3RlcFtdIH07XG5cdGZsYXNoY2FyZHM6IHsgZjogc3RyaW5nOyB2OiBzdHJpbmcgfVtdO1xufTtcblxuY29uc3QgaXNSZWNvcmQgPSAodmFsdWU6IHVua25vd24pOiB2YWx1ZSBpcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiA9PlxuXHR0eXBlb2YgdmFsdWUgPT09IFwib2JqZWN0XCIgJiYgdmFsdWUgIT09IG51bGwgJiYgIUFycmF5LmlzQXJyYXkodmFsdWUpO1xuXG5jb25zdCB0ZXh0ID0gKHZhbHVlOiB1bmtub3duLCBtYXg6IG51bWJlcik6IHN0cmluZyA9PlxuXHR0eXBlb2YgdmFsdWUgPT09IFwic3RyaW5nXCIgPyB2YWx1ZS50cmltKCkuc2xpY2UoMCwgbWF4KSA6IFwiXCI7XG5cbmNvbnN0IGFycmF5T2YgPSAodmFsdWU6IHVua25vd24pOiB1bmtub3duW10gPT5cblx0QXJyYXkuaXNBcnJheSh2YWx1ZSkgPyB2YWx1ZSA6IFtdO1xuXG5jb25zdCBtYWtlSWQgPSAoKTogc3RyaW5nID0+IHtcblx0Y29uc3QgYnl0ZXMgPSBuZXcgVWludDhBcnJheSgzKTtcblx0Y3J5cHRvLmdldFJhbmRvbVZhbHVlcyhieXRlcyk7XG5cdHJldHVybiBgcmVzXyR7QXJyYXkuZnJvbShieXRlcywgKGJ5dGUpID0+IGJ5dGUudG9TdHJpbmcoMTYpLnBhZFN0YXJ0KDIsIFwiMFwiKSkuam9pbihcIlwiKX1gO1xufTtcblxuY29uc3QgY2F0ZWdvcnlTaG9ydCA9IChjYXRlZ29yeTogc3RyaW5nKTogc3RyaW5nID0+XG5cdChjYXRlZ29yeS5zcGxpdCgvWyYsL3zigJPigJQtXS8pWzBdLnRyaW0oKSB8fCBcIkdlcmFsXCIpLnNsaWNlKDAsIDI0KTtcblxuY29uc3QgY29sb3JGb3IgPSAoY2F0ZWdvcnk6IHN0cmluZyk6IHN0cmluZyA9PiB7XG5cdGNvbnN0IHBhbGV0dGUgPSBbXG5cdFx0XCIjMTJCNzZBXCIsXG5cdFx0XCIjMkU5MEZBXCIsXG5cdFx0XCIjN0E1QUY4XCIsXG5cdFx0XCIjRjc5MDA5XCIsXG5cdFx0XCIjRjA0NDM4XCIsXG5cdFx0XCIjMDZCNkQ0XCIsXG5cdF07XG5cdGxldCBoYXNoID0gMDtcblx0Zm9yIChjb25zdCBjaGFyIG9mIGNhdGVnb3J5KSBoYXNoID0gKGhhc2ggKiAzMSArIGNoYXIuY2hhckNvZGVBdCgwKSkgPj4+IDA7XG5cdHJldHVybiBwYWxldHRlW2hhc2ggJSBwYWxldHRlLmxlbmd0aF07XG59O1xuXG5jb25zdCBub3JtYWxpemVCbG9ja3MgPSAodmFsdWU6IHVua25vd24pOiBSZXN1bW9CbG9ja1tdID0+IHtcblx0Y29uc3QgYmxvY2tzOiBSZXN1bW9CbG9ja1tdID0gW107XG5cblx0Zm9yIChjb25zdCByYXcgb2YgYXJyYXlPZih2YWx1ZSkuc2xpY2UoMCwgNTAwKSkge1xuXHRcdGlmICh0eXBlb2YgcmF3ID09PSBcInN0cmluZ1wiKSB7XG5cdFx0XHRjb25zdCBjb250ZW50ID0gdGV4dChyYXcsIDIwXzAwMCk7XG5cdFx0XHRpZiAoY29udGVudCkgYmxvY2tzLnB1c2goeyB0eXBlOiBcInBhcmFncmFwaFwiLCB0ZXh0OiBjb250ZW50IH0pO1xuXHRcdFx0Y29udGludWU7XG5cdFx0fVxuXHRcdGlmICghaXNSZWNvcmQocmF3KSkgY29udGludWU7XG5cblx0XHRpZiAocmF3LnR5cGUgPT09IFwibGlzdFwiKSB7XG5cdFx0XHRjb25zdCBpdGVtcyA9IGFycmF5T2YocmF3Lml0ZW1zKVxuXHRcdFx0XHQubWFwKChpdGVtKSA9PiB0ZXh0KGl0ZW0sIDJfMDAwKSlcblx0XHRcdFx0LmZpbHRlcihCb29sZWFuKVxuXHRcdFx0XHQuc2xpY2UoMCwgMjAwKTtcblx0XHRcdGlmIChpdGVtcy5sZW5ndGgpIHtcblx0XHRcdFx0YmxvY2tzLnB1c2goeyB0eXBlOiBcImxpc3RcIiwgb3JkZXJlZDogcmF3Lm9yZGVyZWQgPT09IHRydWUsIGl0ZW1zIH0pO1xuXHRcdFx0fVxuXHRcdFx0Y29udGludWU7XG5cdFx0fVxuXG5cdFx0Y29uc3QgY29udGVudCA9IHRleHQocmF3LnRleHQsIDIwXzAwMCk7XG5cdFx0aWYgKCFjb250ZW50KSBjb250aW51ZTtcblx0XHRibG9ja3MucHVzaCh7XG5cdFx0XHR0eXBlOiByYXcudHlwZSA9PT0gXCJoaWdobGlnaHRcIiA/IFwiaGlnaGxpZ2h0XCIgOiBcInBhcmFncmFwaFwiLFxuXHRcdFx0dGV4dDogY29udGVudCxcblx0XHR9KTtcblx0fVxuXG5cdHJldHVybiBibG9ja3M7XG59O1xuXG5jb25zdCBub3JtYWxpemVTZWN0aW9ucyA9ICh2YWx1ZTogdW5rbm93bik6IFJlc3Vtb0pzb25bXCJzZWN0aW9uc1wiXSA9PiB7XG5cdGNvbnN0IHNlY3Rpb25zOiBSZXN1bW9Kc29uW1wic2VjdGlvbnNcIl0gPSBbXTtcblxuXHRmb3IgKGNvbnN0IHJhdyBvZiBhcnJheU9mKHZhbHVlKS5zbGljZSgwLCAxMDApKSB7XG5cdFx0aWYgKCFpc1JlY29yZChyYXcpKSBjb250aW51ZTtcblx0XHRjb25zdCBibG9ja3MgPSBub3JtYWxpemVCbG9ja3MoXG5cdFx0XHRBcnJheS5pc0FycmF5KHJhdy5ibG9ja3MpID8gcmF3LmJsb2NrcyA6IHJhdy50ZXh0LFxuXHRcdCk7XG5cdFx0Y29uc3QgaGVhZGluZyA9IHRleHQocmF3LmhlYWRpbmcsIDIwMCk7XG5cdFx0aWYgKGhlYWRpbmcgfHwgYmxvY2tzLmxlbmd0aCkgc2VjdGlvbnMucHVzaCh7IGhlYWRpbmcsIGJsb2NrcyB9KTtcblx0fVxuXG5cdHJldHVybiBzZWN0aW9ucztcbn07XG5cbmNvbnN0IG5vcm1hbGl6ZVN0ZXBzID0gKHZhbHVlOiB1bmtub3duKTogUmVzdW1vU3RlcFtdID0+IHtcblx0Y29uc3Qgc3RlcHM6IFJlc3Vtb1N0ZXBbXSA9IFtdO1xuXHRjb25zdCBzb3VyY2UgPSBpc1JlY29yZCh2YWx1ZSkgJiYgQXJyYXkuaXNBcnJheSh2YWx1ZS5zdGVwcykgPyB2YWx1ZS5zdGVwcyA6IHZhbHVlO1xuXG5cdGZvciAoY29uc3QgcmF3IG9mIGFycmF5T2Yoc291cmNlKS5zbGljZSgwLCA1MCkpIHtcblx0XHRpZiAoIWlzUmVjb3JkKHJhdykpIGNvbnRpbnVlO1xuXHRcdGNvbnN0IHRpdGxlID0gdGV4dChyYXcudGl0bGUsIDIwMCk7XG5cdFx0aWYgKCF0aXRsZSkgY29udGludWU7XG5cdFx0c3RlcHMucHVzaCh7XG5cdFx0XHRpZDogdGV4dChyYXcuaWQsIDgwKSB8fCBgZSR7c3RlcHMubGVuZ3RoICsgMX1gLFxuXHRcdFx0dGl0bGUsXG5cdFx0XHRkZXNjcmlwdGlvbjogdGV4dChyYXcuZGVzY3JpcHRpb24sIDMwMCksXG5cdFx0XHRyZXN1bW9JZDogbnVsbCxcblx0XHR9KTtcblx0fVxuXG5cdGNvbnN0IHVzZWQgPSBuZXcgU2V0PHN0cmluZz4oKTtcblx0Zm9yIChjb25zdCBzdGVwIG9mIHN0ZXBzKSB7XG5cdFx0bGV0IGlkID0gc3RlcC5pZCB8fCBgZSR7dXNlZC5zaXplICsgMX1gO1xuXHRcdHdoaWxlICh1c2VkLmhhcyhpZCkpIGlkICs9IFwiX1wiO1xuXHRcdHN0ZXAuaWQgPSBpZDtcblx0XHR1c2VkLmFkZChpZCk7XG5cdH1cblxuXHRyZXR1cm4gc3RlcHM7XG59O1xuXG5jb25zdCBub3JtYWxpemVDYXJkcyA9ICh2YWx1ZTogdW5rbm93bik6IFJlc3Vtb0pzb25bXCJmbGFzaGNhcmRzXCJdID0+IHtcblx0Y29uc3QgY2FyZHM6IFJlc3Vtb0pzb25bXCJmbGFzaGNhcmRzXCJdID0gW107XG5cblx0Zm9yIChjb25zdCByYXcgb2YgYXJyYXlPZih2YWx1ZSkuc2xpY2UoMCwgMjAwKSkge1xuXHRcdGlmICghaXNSZWNvcmQocmF3KSkgY29udGludWU7XG5cdFx0Y29uc3QgZiA9IHRleHQocmF3LmYsIDFfMDAwKTtcblx0XHRjb25zdCB2ID0gdGV4dChyYXcudiwgM18wMDApO1xuXHRcdGlmIChmICYmIHYpIGNhcmRzLnB1c2goeyBmLCB2IH0pO1xuXHR9XG5cblx0cmV0dXJuIGNhcmRzO1xufTtcblxuY29uc3Qgbm9ybWFsaXplRGF0ZSA9ICh2YWx1ZTogdW5rbm93bik6IHN0cmluZyA9PiB7XG5cdGNvbnN0IGRhdGUgPSBuZXcgRGF0ZSh0ZXh0KHZhbHVlLCA0MCkpO1xuXHRyZXR1cm4gTnVtYmVyLmlzTmFOKGRhdGUuZ2V0VGltZSgpKSA/IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSA6IGRhdGUudG9JU09TdHJpbmcoKTtcbn07XG5cbmNvbnN0IHZhbGlkU291cmNlVXJsID0gKHZhbHVlOiB1bmtub3duKTogc3RyaW5nIHwgdW5kZWZpbmVkID0+IHtcblx0Y29uc3QgY2FuZGlkYXRlID0gdGV4dCh2YWx1ZSwgMl8wMDApO1xuXHR0cnkge1xuXHRcdGNvbnN0IHVybCA9IG5ldyBVUkwoY2FuZGlkYXRlKTtcblx0XHRyZXR1cm4gdXJsLnByb3RvY29sID09PSBcImh0dHA6XCIgfHwgdXJsLnByb3RvY29sID09PSBcImh0dHBzOlwiXG5cdFx0XHQ/IHVybC50b1N0cmluZygpXG5cdFx0XHQ6IHVuZGVmaW5lZDtcblx0fSBjYXRjaCB7XG5cdFx0cmV0dXJuIHVuZGVmaW5lZDtcblx0fVxufTtcblxuZXhwb3J0IGNvbnN0IG5vcm1hbGl6ZVJlc3VtbyA9IChcblx0cmF3OiB1bmtub3duLFxuXHRzb3VyY2VVcmxzOiBzdHJpbmdbXSA9IFtdLFxuKTogUmVzdW1vSnNvbiA9PiB7XG5cdGNvbnN0IGRhdGEgPSBpc1JlY29yZChyYXcpID8gcmF3IDoge307XG5cdGNvbnN0IGNhdGVnb3J5ID0gdGV4dChkYXRhLmNhdGVnb3J5LCA4MCkgfHwgXCJHZXJhbFwiO1xuXHRjb25zdCBzZWN0aW9ucyA9IG5vcm1hbGl6ZVNlY3Rpb25zKGRhdGEuc2VjdGlvbnMpO1xuXHRjb25zdCBzb3VyY2VVcmwgPVxuXHRcdHZhbGlkU291cmNlVXJsKGRhdGEuc291cmNlVXJsKSA/P1xuXHRcdHNvdXJjZVVybHMubWFwKCh1cmwpID0+IHZhbGlkU291cmNlVXJsKHVybCkpLmZpbmQoQm9vbGVhbik7XG5cblx0Y29uc3QgcmVzdW1vOiBSZXN1bW9Kc29uID0ge1xuXHRcdGlkOiB0ZXh0KGRhdGEuaWQsIDEyMCkgfHwgbWFrZUlkKCksXG5cdFx0dGl0bGU6IHRleHQoZGF0YS50aXRsZSwgMjAwKSB8fCBzZWN0aW9uc1swXT8uaGVhZGluZyB8fCBcIlJlc3VtbyBBUklBXCIsXG5cdFx0Y2F0ZWdvcnksXG5cdFx0Y2F0ZWdvcnlTaG9ydDogdGV4dChkYXRhLmNhdGVnb3J5U2hvcnQsIDI0KSB8fCBjYXRlZ29yeVNob3J0KGNhdGVnb3J5KSxcblx0XHRyZWFkTWludXRlczogTWF0aC5taW4oXG5cdFx0XHQ2MDAsXG5cdFx0XHRNYXRoLm1heCgxLCBNYXRoLnJvdW5kKE51bWJlcihkYXRhLnJlYWRNaW51dGVzKSB8fCAxKSksXG5cdFx0KSxcblx0XHR0YWdzOiBBcnJheS5mcm9tKFxuXHRcdFx0bmV3IFNldChhcnJheU9mKGRhdGEudGFncykubWFwKCh0YWcpID0+IHRleHQodGFnLCA0MCkpLmZpbHRlcihCb29sZWFuKSksXG5cdFx0KS5zbGljZSgwLCAxMiksXG5cdFx0Y29sb3I6IC9eI1swLTlhLWZdezZ9JC9pLnRlc3QodGV4dChkYXRhLmNvbG9yLCA3KSlcblx0XHRcdD8gdGV4dChkYXRhLmNvbG9yLCA3KVxuXHRcdFx0OiBjb2xvckZvcihjYXRlZ29yeSksXG5cdFx0Y3JlYXRlZEF0OiBub3JtYWxpemVEYXRlKGRhdGEuY3JlYXRlZEF0KSxcblx0XHRzZWN0aW9uczogc2VjdGlvbnMubGVuZ3RoXG5cdFx0XHQ/IHNlY3Rpb25zXG5cdFx0XHQ6IFtcblx0XHRcdFx0XHR7XG5cdFx0XHRcdFx0XHRoZWFkaW5nOiBcIlJlc3Vtb1wiLFxuXHRcdFx0XHRcdFx0YmxvY2tzOiBbXG5cdFx0XHRcdFx0XHRcdHtcblx0XHRcdFx0XHRcdFx0XHR0eXBlOiBcInBhcmFncmFwaFwiLFxuXHRcdFx0XHRcdFx0XHRcdHRleHQ6IHRleHQoZGF0YS5ib2R5LCAyMF8wMDApIHx8IFwiUmVzdW1vIGdlcmFkbyBwZWxhIElBLlwiLFxuXHRcdFx0XHRcdFx0XHR9LFxuXHRcdFx0XHRcdFx0XSxcblx0XHRcdFx0XHR9LFxuXHRcdFx0XHRdLFxuXHRcdHJvYWRtYXA6IHsgc3RlcHM6IG5vcm1hbGl6ZVN0ZXBzKGRhdGEucm9hZG1hcCkgfSxcblx0XHRmbGFzaGNhcmRzOiBub3JtYWxpemVDYXJkcyhkYXRhLmZsYXNoY2FyZHMpLFxuXHR9O1xuXG5cdGlmIChzb3VyY2VVcmwpIHJlc3Vtby5zb3VyY2VVcmwgPSBzb3VyY2VVcmw7XG5cdHJldHVybiByZXN1bW87XG59O1xuIiwiZXhwb3J0IGNvbnN0IEFSSUFfTE9HSU5fVVJMID0gXCJodHRwczovL2FyaWEtZnJvbnRlbmQtbGVtb24udmVyY2VsLmFwcC9sb2dpbi5odG1sXCI7XG4iLCJleHBvcnQgY29uc3QgVE9HR0xFX01BSU5fUEFORUxfTUVTU0FHRSA9IFwiQVJJQV9UT0dHTEVfTUFJTl9QQU5FTFwiO1xuZXhwb3J0IGNvbnN0IFZJRVdFRF9DT05URU5UX01FU1NBR0UgPSBcIkFSSUFfVklFV0VEX0NPTlRFTlRcIjtcbmV4cG9ydCBjb25zdCBTVEFSVF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRSA9IFwiQVJJQV9TVEFSVF9NT05JVE9SSU5HX1NFU1NJT05cIjtcbmV4cG9ydCBjb25zdCBTVE9QX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFID0gXCJBUklBX1NUT1BfTU9OSVRPUklOR19TRVNTSU9OXCI7XG5leHBvcnQgY29uc3QgR0VUX01PTklUT1JJTkdfU0VTU0lPTl9TVEFUVVNfTUVTU0FHRSA9IFwiQVJJQV9HRVRfTU9OSVRPUklOR19TRVNTSU9OX1NUQVRVU1wiO1xuZXhwb3J0IGNvbnN0IFNUT1BfUEFZTE9BRF9NRVNTQUdFID0gXCJBUklBX1NUT1BfUEFZTE9BRFwiO1xuZXhwb3J0IGNvbnN0IFNUQVJUX1RSQUNLSU5HX01FU1NBR0UgPSBcIkFSSUFfU1RBUlRfVFJBQ0tJTkdcIjtcbmV4cG9ydCBjb25zdCBTVE9QX1RSQUNLSU5HX01FU1NBR0UgPSBcIkFSSUFfU1RPUF9UUkFDS0lOR1wiO1xuZXhwb3J0IGNvbnN0IFNFTkRfVEFCX1BBWUxPQURfTUVTU0FHRSA9IFwiQVJJQV9TRU5EX1RBQl9QQVlMT0FEXCI7XG5leHBvcnQgY29uc3QgU1VNTUFSWV9TVEFUVVNfTUVTU0FHRSA9IFwiQVJJQV9TVU1NQVJZX1NUQVRVU1wiO1xuZXhwb3J0IGNvbnN0IE9QRU5fVEFCX01FU1NBR0UgPSBcIkFSSUFfT1BFTl9UQUJcIjtcblxuZXhwb3J0IHR5cGUgVG9nZ2xlTWFpblBhbmVsTWVzc2FnZSA9IHtcblx0dHlwZTogdHlwZW9mIFRPR0dMRV9NQUlOX1BBTkVMX01FU1NBR0U7XG59O1xuXG5leHBvcnQgY29uc3QgY3JlYXRlVG9nZ2xlTWFpblBhbmVsTWVzc2FnZSA9ICgpOiBUb2dnbGVNYWluUGFuZWxNZXNzYWdlID0+ICh7XG5cdHR5cGU6IFRPR0dMRV9NQUlOX1BBTkVMX01FU1NBR0UsXG59KTtcblxuZXhwb3J0IGNvbnN0IGlzVG9nZ2xlTWFpblBhbmVsTWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IG1lc3NhZ2UgaXMgVG9nZ2xlTWFpblBhbmVsTWVzc2FnZSA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0bWVzc2FnZS50eXBlID09PSBUT0dHTEVfTUFJTl9QQU5FTF9NRVNTQUdFO1xuXG5leHBvcnQgdHlwZSBWaWV3ZWRDb250ZW50TWVzc2FnZSA9IHtcblx0dHlwZTogdHlwZW9mIFZJRVdFRF9DT05URU5UX01FU1NBR0U7XG5cdHVybDogc3RyaW5nO1xuXHRjb250ZW50OiBzdHJpbmdbXTtcbn07XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVWaWV3ZWRDb250ZW50TWVzc2FnZSA9IChcblx0dXJsOiBzdHJpbmcsXG5cdGNvbnRlbnQ6IHN0cmluZ1tdLFxuKTogVmlld2VkQ29udGVudE1lc3NhZ2UgPT4gKHtcblx0dHlwZTogVklFV0VEX0NPTlRFTlRfTUVTU0FHRSxcblx0dXJsLFxuXHRjb250ZW50LFxufSk7XG5cbmV4cG9ydCBjb25zdCBpc1ZpZXdlZENvbnRlbnRNZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogbWVzc2FnZSBpcyBWaWV3ZWRDb250ZW50TWVzc2FnZSA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0XCJ1cmxcIiBpbiBtZXNzYWdlICYmXG5cdFwiY29udGVudFwiIGluIG1lc3NhZ2UgJiZcblx0bWVzc2FnZS50eXBlID09PSBWSUVXRURfQ09OVEVOVF9NRVNTQUdFICYmXG5cdHR5cGVvZiBtZXNzYWdlLnVybCA9PT0gXCJzdHJpbmdcIiAmJlxuXHRBcnJheS5pc0FycmF5KG1lc3NhZ2UuY29udGVudCkgJiZcblx0bWVzc2FnZS5jb250ZW50LmV2ZXJ5KChpdGVtKSA9PiB0eXBlb2YgaXRlbSA9PT0gXCJzdHJpbmdcIik7XG5cbnR5cGUgTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0ge1xuXHR0eXBlOlxuXHRcdHwgdHlwZW9mIFNUQVJUX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFXG5cdFx0fCB0eXBlb2YgU1RPUF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRVxuXHRcdHwgdHlwZW9mIEdFVF9NT05JVE9SSU5HX1NFU1NJT05fU1RBVFVTX01FU1NBR0U7XG59O1xuXG5leHBvcnQgY29uc3QgY3JlYXRlU3RhcnRNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPSAoKTogTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0+ICh7XG5cdHR5cGU6IFNUQVJUX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFLFxufSk7XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVTdG9wTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0gKCk6IE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9PiAoe1xuXHR0eXBlOiBTVE9QX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFLFxufSk7XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVHZXRNb25pdG9yaW5nU2Vzc2lvblN0YXR1c01lc3NhZ2UgPSAoKTogTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0+ICh7XG5cdHR5cGU6IEdFVF9NT05JVE9SSU5HX1NFU1NJT05fU1RBVFVTX01FU1NBR0UsXG59KTtcblxuZXhwb3J0IGNvbnN0IGlzTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogbWVzc2FnZSBpcyBNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdChtZXNzYWdlLnR5cGUgPT09IFNUQVJUX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFIHx8XG5cdFx0bWVzc2FnZS50eXBlID09PSBTVE9QX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFIHx8XG5cdFx0bWVzc2FnZS50eXBlID09PSBHRVRfTU9OSVRPUklOR19TRVNTSU9OX1NUQVRVU19NRVNTQUdFKTtcblxuZXhwb3J0IHR5cGUgU3RvcFBheWxvYWRNZXNzYWdlID0ge1xuXHR0eXBlOiB0eXBlb2YgU1RPUF9QQVlMT0FEX01FU1NBR0U7XG5cdHVybDogc3RyaW5nO1xuXHRzdG9wcGVkQXQ6IHN0cmluZztcblx0dG90YWxFbGVtZW50czogbnVtYmVyO1xuXHRzZWN0aW9uczogeyBoZWFkaW5nOiBzdHJpbmc7IGhlYWRpbmdMZXZlbDogbnVtYmVyOyBpdGVtczogc3RyaW5nW10gfVtdO1xuXHRrZXl3b3Jkczogc3RyaW5nW107XG59O1xuXG5leHBvcnQgY29uc3QgY3JlYXRlU3RvcFBheWxvYWRNZXNzYWdlID0gKFxuXHR1cmw6IHN0cmluZyxcblx0c3RvcHBlZEF0OiBzdHJpbmcsXG5cdHRvdGFsRWxlbWVudHM6IG51bWJlcixcblx0c2VjdGlvbnM6IHsgaGVhZGluZzogc3RyaW5nOyBoZWFkaW5nTGV2ZWw6IG51bWJlcjsgaXRlbXM6IHN0cmluZ1tdIH1bXSxcblx0a2V5d29yZHM6IHN0cmluZ1tdLFxuKTogU3RvcFBheWxvYWRNZXNzYWdlID0+ICh7XG5cdHR5cGU6IFNUT1BfUEFZTE9BRF9NRVNTQUdFLFxuXHR1cmwsXG5cdHN0b3BwZWRBdCxcblx0dG90YWxFbGVtZW50cyxcblx0c2VjdGlvbnMsXG5cdGtleXdvcmRzLFxufSk7XG5cbmV4cG9ydCBjb25zdCBpc1N0b3BQYXlsb2FkTWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IG1lc3NhZ2UgaXMgU3RvcFBheWxvYWRNZXNzYWdlID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IFNUT1BfUEFZTE9BRF9NRVNTQUdFICYmXG5cdFwidXJsXCIgaW4gbWVzc2FnZSAmJlxuXHRcInN0b3BwZWRBdFwiIGluIG1lc3NhZ2UgJiZcblx0XCJ0b3RhbEVsZW1lbnRzXCIgaW4gbWVzc2FnZSAmJlxuXHRcInNlY3Rpb25zXCIgaW4gbWVzc2FnZSAmJlxuXHRcImtleXdvcmRzXCIgaW4gbWVzc2FnZTtcblxuZXhwb3J0IHR5cGUgU3RhcnRUcmFja2luZ01lc3NhZ2UgPSB7XG5cdHR5cGU6IHR5cGVvZiBTVEFSVF9UUkFDS0lOR19NRVNTQUdFO1xufTtcblxuZXhwb3J0IHR5cGUgU3RvcFRyYWNraW5nTWVzc2FnZSA9IHtcblx0dHlwZTogdHlwZW9mIFNUT1BfVFJBQ0tJTkdfTUVTU0FHRTtcbn07XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVTdGFydFRyYWNraW5nTWVzc2FnZSA9ICgpOiBTdGFydFRyYWNraW5nTWVzc2FnZSA9PiAoe1xuXHR0eXBlOiBTVEFSVF9UUkFDS0lOR19NRVNTQUdFLFxufSk7XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVTdG9wVHJhY2tpbmdNZXNzYWdlID0gKCk6IFN0b3BUcmFja2luZ01lc3NhZ2UgPT4gKHtcblx0dHlwZTogU1RPUF9UUkFDS0lOR19NRVNTQUdFLFxufSk7XG5cbmV4cG9ydCBjb25zdCBpc1N0YXJ0VHJhY2tpbmdNZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogbWVzc2FnZSBpcyBTdGFydFRyYWNraW5nTWVzc2FnZSA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0bWVzc2FnZS50eXBlID09PSBTVEFSVF9UUkFDS0lOR19NRVNTQUdFO1xuXG5leHBvcnQgY29uc3QgaXNTdG9wVHJhY2tpbmdNZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogbWVzc2FnZSBpcyBTdG9wVHJhY2tpbmdNZXNzYWdlID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IFNUT1BfVFJBQ0tJTkdfTUVTU0FHRTtcblxuZXhwb3J0IHR5cGUgVGFiUGF5bG9hZE1lc3NhZ2UgPSB7XG5cdHR5cGU6IHR5cGVvZiBTRU5EX1RBQl9QQVlMT0FEX01FU1NBR0U7XG5cdHVybDogc3RyaW5nO1xuXHRzZWN0aW9uczogeyBoZWFkaW5nOiBzdHJpbmc7IGhlYWRpbmdMZXZlbDogbnVtYmVyOyBpdGVtczogc3RyaW5nW10gfVtdO1xuXHRrZXl3b3Jkczogc3RyaW5nW107XG59O1xuXG5leHBvcnQgY29uc3QgY3JlYXRlVGFiUGF5bG9hZE1lc3NhZ2UgPSAoXG5cdHVybDogc3RyaW5nLFxuXHRzZWN0aW9uczogeyBoZWFkaW5nOiBzdHJpbmc7IGhlYWRpbmdMZXZlbDogbnVtYmVyOyBpdGVtczogc3RyaW5nW10gfVtdLFxuXHRrZXl3b3Jkczogc3RyaW5nW10sXG4pOiBUYWJQYXlsb2FkTWVzc2FnZSA9PiAoe1xuXHR0eXBlOiBTRU5EX1RBQl9QQVlMT0FEX01FU1NBR0UsXG5cdHVybCxcblx0c2VjdGlvbnMsXG5cdGtleXdvcmRzLFxufSk7XG5cbmV4cG9ydCBjb25zdCBpc1RhYlBheWxvYWRNZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogbWVzc2FnZSBpcyBUYWJQYXlsb2FkTWVzc2FnZSA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0bWVzc2FnZS50eXBlID09PSBTRU5EX1RBQl9QQVlMT0FEX01FU1NBR0UgJiZcblx0XCJ1cmxcIiBpbiBtZXNzYWdlICYmXG5cdFwic2VjdGlvbnNcIiBpbiBtZXNzYWdlICYmXG5cdFwia2V5d29yZHNcIiBpbiBtZXNzYWdlO1xuXG5leHBvcnQgdHlwZSBTdW1tYXJ5U3RhdHVzID0gXCJnZW5lcmF0aW5nXCIgfCBcInN1Y2Nlc3NcIiB8IFwiZXJyb3JcIjtcblxuZXhwb3J0IHR5cGUgU3VtbWFyeVN0YXR1c01lc3NhZ2UgPSB7XG5cdHR5cGU6IHR5cGVvZiBTVU1NQVJZX1NUQVRVU19NRVNTQUdFO1xuXHRzdGF0dXM6IFN1bW1hcnlTdGF0dXM7XG5cdG1lc3NhZ2U6IHN0cmluZztcblx0cmVzdW1vSWQ/OiBzdHJpbmc7XG59O1xuXG5leHBvcnQgY29uc3QgY3JlYXRlU3VtbWFyeVN0YXR1c01lc3NhZ2UgPSAoXG5cdHN0YXR1czogU3VtbWFyeVN0YXR1cyxcblx0bWVzc2FnZTogc3RyaW5nLFxuXHRyZXN1bW9JZD86IHN0cmluZyxcbik6IFN1bW1hcnlTdGF0dXNNZXNzYWdlID0+ICh7XG5cdHR5cGU6IFNVTU1BUllfU1RBVFVTX01FU1NBR0UsXG5cdHN0YXR1cyxcblx0bWVzc2FnZSxcblx0Li4uKHJlc3Vtb0lkID8geyByZXN1bW9JZCB9IDoge30pLFxufSk7XG5cbmV4cG9ydCBjb25zdCBpc1N1bW1hcnlTdGF0dXNNZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogbWVzc2FnZSBpcyBTdW1tYXJ5U3RhdHVzTWVzc2FnZSA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0bWVzc2FnZS50eXBlID09PSBTVU1NQVJZX1NUQVRVU19NRVNTQUdFICYmXG5cdFwic3RhdHVzXCIgaW4gbWVzc2FnZSAmJlxuXHQobWVzc2FnZS5zdGF0dXMgPT09IFwiZ2VuZXJhdGluZ1wiIHx8XG5cdFx0bWVzc2FnZS5zdGF0dXMgPT09IFwic3VjY2Vzc1wiIHx8XG5cdFx0bWVzc2FnZS5zdGF0dXMgPT09IFwiZXJyb3JcIikgJiZcblx0XCJtZXNzYWdlXCIgaW4gbWVzc2FnZSAmJlxuXHR0eXBlb2YgbWVzc2FnZS5tZXNzYWdlID09PSBcInN0cmluZ1wiO1xuXG5leHBvcnQgY29uc3QgaXNHZXRNb25pdG9yaW5nU2Vzc2lvblN0YXR1c01lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBib29sZWFuID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IEdFVF9NT05JVE9SSU5HX1NFU1NJT05fU1RBVFVTX01FU1NBR0U7XG5cbmV4cG9ydCBjb25zdCBpc1N0YXJ0TW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogYm9vbGVhbiA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0bWVzc2FnZS50eXBlID09PSBTVEFSVF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRTtcblxuZXhwb3J0IGNvbnN0IGlzU3RvcE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IGJvb2xlYW4gPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdG1lc3NhZ2UudHlwZSA9PT0gU1RPUF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRTtcblxuZXhwb3J0IHR5cGUgT3BlblRhYk1lc3NhZ2UgPSB7XG5cdHR5cGU6IHR5cGVvZiBPUEVOX1RBQl9NRVNTQUdFO1xuXHR1cmw6IHN0cmluZztcbn07XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVPcGVuVGFiTWVzc2FnZSA9ICh1cmw6IHN0cmluZyk6IE9wZW5UYWJNZXNzYWdlID0+ICh7XG5cdHR5cGU6IE9QRU5fVEFCX01FU1NBR0UsXG5cdHVybCxcbn0pO1xuXG5leHBvcnQgY29uc3QgaXNPcGVuVGFiTWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IG1lc3NhZ2UgaXMgT3BlblRhYk1lc3NhZ2UgPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdFwidXJsXCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IE9QRU5fVEFCX01FU1NBR0UgJiZcblx0dHlwZW9mIG1lc3NhZ2UudXJsID09PSBcInN0cmluZ1wiICYmXG5cdG1lc3NhZ2UudXJsLnRyaW0oKS5sZW5ndGggPiAwO1xuIiwiaW1wb3J0IHsgQVBJX0tFWV9TVE9SQUdFX0tFWSB9IGZyb20gXCIuLi9zcmMvY29udGVudC9BcGlfS2V5X01hbmFnZXJcIjtcbmltcG9ydCB7IEFVVEhfVE9LRU5fS0VZIH0gZnJvbSBcIi4uL3NyYy9jb250ZW50L0F1dGhNYW5hZ2VyXCI7XG5pbXBvcnQgeyBhZ2dyZWdhdGVQYXlsb2FkcyB9IGZyb20gXCIuLi9zcmMvY29udGVudC9jb250ZW50VmFsaWRhdG9yXCI7XG5pbXBvcnQgeyBnZW5lcmF0ZVJlc3Vtb0pzb24gfSBmcm9tIFwiLi4vc3JjL2NvbnRlbnQvQWlTdW1tYXJ5U2VydmljZVwiO1xuaW1wb3J0IHtcblx0bm9ybWFsaXplUmVzdW1vLFxuXHR0eXBlIFJlc3Vtb0pzb24sXG59IGZyb20gXCIuLi9zcmMvY29udGVudC9zdW1tYXJ5Tm9ybWFsaXplclwiO1xuaW1wb3J0IHsgQVJJQV9MT0dJTl9VUkwgfSBmcm9tIFwiLi4vc3JjL2NvbnRlbnQvdXJsc1wiO1xuaW1wb3J0IHtcblx0Y3JlYXRlU3RhcnRUcmFja2luZ01lc3NhZ2UsXG5cdGNyZWF0ZVN0b3BUcmFja2luZ01lc3NhZ2UsXG5cdGNyZWF0ZVN1bW1hcnlTdGF0dXNNZXNzYWdlLFxuXHRjcmVhdGVUb2dnbGVNYWluUGFuZWxNZXNzYWdlLFxuXHRpc0dldE1vbml0b3JpbmdTZXNzaW9uU3RhdHVzTWVzc2FnZSxcblx0aXNPcGVuVGFiTWVzc2FnZSxcblx0aXNTdGFydE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSxcblx0aXNTdG9wTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlLFxuXHRpc1N0b3BQYXlsb2FkTWVzc2FnZSxcblx0aXNUYWJQYXlsb2FkTWVzc2FnZSxcblx0aXNWaWV3ZWRDb250ZW50TWVzc2FnZSxcbn0gZnJvbSBcIi4uL3NyYy9jb250ZW50L21lc3NhZ2VzXCI7XG5cbmNvbnN0IFJFU1VNT1NfQVBJX1VSTCA9IFwiaHR0cHM6Ly9hcmlhLWJhY2tlbmQtb2JkbS5vbnJlbmRlci5jb20vYXBpL3Jlc3Vtb3NcIjtcbmNvbnN0IFNFU1NJT05fRU1BSUxfS0VZID0gXCJhcmlhOnNlc3Npb24tZW1haWxcIjtcbmNvbnN0IE1PTklUT1JJTkdfQUNUSVZFX0tFWSA9IFwiYXJpYTptb25pdG9yaW5nLWFjdGl2ZVwiO1xuY29uc3QgVklFV0VEX0NPTlRFTlRfU1RPUkFHRV9LRVkgPSBcImFyaWE6dmlld2VkLWNvbnRlbnRcIjtcbmNvbnN0IFNFU1NJT05fUEFZTE9BRFNfS0VZID0gXCJhcmlhOnNlc3Npb24tcGF5bG9hZHNcIjtcbmNvbnN0IE1BWF9QQUdFUyA9IDI1O1xuY29uc3QgTUFYX0JMT0NLU19QRVJfUEFHRSA9IDUwMDtcbmNvbnN0IE1BWF9TRVNTSU9OX1BBWUxPQURTID0gNjA7XG5jb25zdCBGSU5BTElaRV9ERUxBWV9NUyA9IDJfNTAwO1xuXG50eXBlIFZpZXdlZFBhZ2UgPSB7XG5cdHVybDogc3RyaW5nO1xuXHR1cGRhdGVkQXQ6IHN0cmluZztcblx0Y29udGVudDogc3RyaW5nW107XG59O1xuXG50eXBlIFZpZXdlZENvbnRlbnRTdG9yYWdlID0gUmVjb3JkPHN0cmluZywgVmlld2VkUGFnZT47XG5cbnR5cGUgVGFiUGF5bG9hZCA9IHtcblx0dXJsOiBzdHJpbmc7XG5cdHNlY3Rpb25zOiB7IGhlYWRpbmc6IHN0cmluZzsgaGVhZGluZ0xldmVsOiBudW1iZXI7IGl0ZW1zOiBzdHJpbmdbXSB9W107XG5cdGtleXdvcmRzOiBzdHJpbmdbXTtcbn07XG5cbmxldCBpc01vbml0b3JpbmdBY3RpdmUgPSBmYWxzZTtcbmxldCBpc0ZpbmFsaXppbmcgPSBmYWxzZTtcbmxldCBjb2xsZWN0ZWRQYXlsb2FkczogVGFiUGF5bG9hZFtdID0gW107XG5cbmNvbnN0IHBlcnNpc3RNb25pdG9yaW5nQWN0aXZlID0gYXN5bmMgKGFjdGl2ZTogYm9vbGVhbikgPT4ge1xuXHRpc01vbml0b3JpbmdBY3RpdmUgPSBhY3RpdmU7XG5cdGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5zZXQoeyBbTU9OSVRPUklOR19BQ1RJVkVfS0VZXTogYWN0aXZlIH0pO1xufTtcblxuY29uc3QgYnJvYWRjYXN0VG9BbGxUYWJzID0gYXN5bmMgKG1lc3NhZ2U6IHVua25vd24pID0+IHtcblx0Y29uc3QgdGFicyA9IGF3YWl0IGJyb3dzZXIudGFicy5xdWVyeSh7fSk7XG5cdGZvciAoY29uc3QgdGFiIG9mIHRhYnMpIHtcblx0XHRpZiAoIXRhYi5pZCkgY29udGludWU7XG5cdFx0YnJvd3Nlci50YWJzLnNlbmRNZXNzYWdlKHRhYi5pZCwgbWVzc2FnZSkuY2F0Y2goKCkgPT4ge1xuXHRcdFx0Ly8gVGFiIGRvZXMgbm90IHN1cHBvcnQgY29udGVudCBzY3JpcHRcblx0XHR9KTtcblx0fVxufTtcblxuY29uc3QgcmVwb3J0U3RhdHVzID0gYXN5bmMgKFxuXHRzdGF0dXM6IFwiZ2VuZXJhdGluZ1wiIHwgXCJzdWNjZXNzXCIgfCBcImVycm9yXCIsXG5cdG1lc3NhZ2U6IHN0cmluZyxcblx0cmVzdW1vSWQ/OiBzdHJpbmcsXG4pID0+IHtcblx0YXdhaXQgYnJvYWRjYXN0VG9BbGxUYWJzKGNyZWF0ZVN1bW1hcnlTdGF0dXNNZXNzYWdlKHN0YXR1cywgbWVzc2FnZSwgcmVzdW1vSWQpKTtcbn07XG5cbmNvbnN0IHNhdmVWaWV3ZWRDb250ZW50ID0gYXN5bmMgKHVybDogc3RyaW5nLCBjb250ZW50OiBzdHJpbmdbXSkgPT4ge1xuXHRjb25zdCBzdG9yZWQgPSBhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuZ2V0KFZJRVdFRF9DT05URU5UX1NUT1JBR0VfS0VZKTtcblx0Y29uc3QgcGFnZXMgPSAoc3RvcmVkW1ZJRVdFRF9DT05URU5UX1NUT1JBR0VfS0VZXSA/PyB7fSkgYXMgVmlld2VkQ29udGVudFN0b3JhZ2U7XG5cdGNvbnN0IGN1cnJlbnQgPSBwYWdlc1t1cmxdID8/IHsgdXJsLCB1cGRhdGVkQXQ6IFwiXCIsIGNvbnRlbnQ6IFtdIH07XG5cdGNvbnN0IGtub3duQ29udGVudCA9IG5ldyBTZXQoY3VycmVudC5jb250ZW50KTtcblxuXHRmb3IgKGNvbnN0IGJsb2NrIG9mIGNvbnRlbnQpIHtcblx0XHRpZiAoYmxvY2spIGtub3duQ29udGVudC5hZGQoYmxvY2spO1xuXHR9XG5cblx0cGFnZXNbdXJsXSA9IHtcblx0XHR1cmwsXG5cdFx0dXBkYXRlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG5cdFx0Y29udGVudDogWy4uLmtub3duQ29udGVudF0uc2xpY2UoLU1BWF9CTE9DS1NfUEVSX1BBR0UpLFxuXHR9O1xuXG5cdGNvbnN0IHBhZ2VFbnRyaWVzID0gT2JqZWN0LmVudHJpZXMocGFnZXMpLnNvcnQoXG5cdFx0KFssIGZpcnN0XSwgWywgc2Vjb25kXSkgPT5cblx0XHRcdG5ldyBEYXRlKHNlY29uZC51cGRhdGVkQXQpLmdldFRpbWUoKSAtIG5ldyBEYXRlKGZpcnN0LnVwZGF0ZWRBdCkuZ2V0VGltZSgpLFxuXHQpO1xuXHRhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuc2V0KHtcblx0XHRbVklFV0VEX0NPTlRFTlRfU1RPUkFHRV9LRVldOiBPYmplY3QuZnJvbUVudHJpZXMocGFnZUVudHJpZXMuc2xpY2UoMCwgTUFYX1BBR0VTKSksXG5cdH0pO1xufTtcblxuY29uc3QgcGVyc2lzdFBheWxvYWRzID0gYXN5bmMgKHBheWxvYWRzOiBUYWJQYXlsb2FkW10pID0+IHtcblx0YXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLnNldCh7IFtTRVNTSU9OX1BBWUxPQURTX0tFWV06IHBheWxvYWRzIH0pO1xufTtcblxuY29uc3QgcmVhZFBlcnNpc3RlZFBheWxvYWRzID0gYXN5bmMgKCk6IFByb21pc2U8VGFiUGF5bG9hZFtdPiA9PiB7XG5cdGNvbnN0IHN0b3JlZCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoU0VTU0lPTl9QQVlMT0FEU19LRVkpO1xuXHRyZXR1cm4gKHN0b3JlZFtTRVNTSU9OX1BBWUxPQURTX0tFWV0gPz8gW10pIGFzIFRhYlBheWxvYWRbXTtcbn07XG5cbmNvbnN0IGNsZWFyUGVyc2lzdGVkUGF5bG9hZHMgPSBhc3luYyAoKSA9PiB7XG5cdGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5yZW1vdmUoU0VTU0lPTl9QQVlMT0FEU19LRVkpO1xufTtcblxuY29uc3QgY29sbGVjdFBheWxvYWQgPSAocGF5bG9hZDogVGFiUGF5bG9hZCkgPT4ge1xuXHRjb2xsZWN0ZWRQYXlsb2FkcyA9IFsuLi5jb2xsZWN0ZWRQYXlsb2FkcywgcGF5bG9hZF0uc2xpY2UoLU1BWF9TRVNTSU9OX1BBWUxPQURTKTtcblx0dm9pZCBwZXJzaXN0UGF5bG9hZHMoY29sbGVjdGVkUGF5bG9hZHMpO1xufTtcblxuY29uc3QgcmVhZEFwaUVycm9yID0gKHJhdzogc3RyaW5nLCBzdGF0dXM6IG51bWJlcik6IHN0cmluZyA9PiB7XG5cdHRyeSB7XG5cdFx0Y29uc3QgYm9keSA9IEpTT04ucGFyc2UocmF3KSBhcyB7XG5cdFx0XHRlcnJvPzogc3RyaW5nO1xuXHRcdFx0bWVzc2FnZT86IHN0cmluZztcblx0XHRcdGVycm9yPzogc3RyaW5nO1xuXHRcdH07XG5cdFx0cmV0dXJuIGJvZHkuZXJybyA/PyBib2R5Lm1lc3NhZ2UgPz8gYm9keS5lcnJvciA/PyBgc3RhdHVzICR7c3RhdHVzfWA7XG5cdH0gY2F0Y2gge1xuXHRcdHJldHVybiBgc3RhdHVzICR7c3RhdHVzfTogJHtyYXcuc2xpY2UoMCwgMzAwKSB8fCBcInNlbSBjb3JwbyBkZSBlcnJvXCJ9YDtcblx0fVxufTtcblxuY29uc3Qgc2F2ZVJlc3VtbyA9IGFzeW5jIChcblx0cmVzdW1vOiBSZXN1bW9Kc29uLFxuXHRlbWFpbDogc3RyaW5nLFxuXHR0b2tlbjogc3RyaW5nIHwgbnVsbCxcbikgPT4ge1xuXHRjb25zdCBoZWFkZXJzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0geyBcIkNvbnRlbnQtVHlwZVwiOiBcImFwcGxpY2F0aW9uL2pzb25cIiB9O1xuXHRpZiAodG9rZW4pIGhlYWRlcnMuQXV0aG9yaXphdGlvbiA9IGBCZWFyZXIgJHt0b2tlbn1gO1xuXG5cdGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2goUkVTVU1PU19BUElfVVJMLCB7XG5cdFx0bWV0aG9kOiBcIlBPU1RcIixcblx0XHRoZWFkZXJzLFxuXHRcdGJvZHk6IEpTT04uc3RyaW5naWZ5KHsgZW1haWwsIHJlc3VtbyB9KSxcblx0fSk7XG5cblx0Y29uc3QgcmF3ID0gYXdhaXQgcmVzcG9uc2UudGV4dCgpO1xuXHRjb25zb2xlLmxvZyhcIltBUklBIEJhY2tlbmRdIFBPU1QgL2FwaS9yZXN1bW9zOlwiLCB7XG5cdFx0c3RhdHVzOiByZXNwb25zZS5zdGF0dXMsXG5cdFx0Ym9keTogcmF3LnNsaWNlKDAsIDFfMDAwKSxcblx0fSk7XG5cblx0aWYgKCFyZXNwb25zZS5vaykge1xuXHRcdHRocm93IG5ldyBFcnJvcihgQmFja2VuZCAvYXBpL3Jlc3Vtb3M6ICR7cmVhZEFwaUVycm9yKHJhdywgcmVzcG9uc2Uuc3RhdHVzKX1gKTtcblx0fVxufTtcblxuY29uc3QgZmluYWxpemVTZXNzaW9uID0gYXN5bmMgKCkgPT4ge1xuXHRpZiAoaXNGaW5hbGl6aW5nKSByZXR1cm47XG5cdGlzRmluYWxpemluZyA9IHRydWU7XG5cdGF3YWl0IHJlcG9ydFN0YXR1cyhcImdlbmVyYXRpbmdcIiwgXCJHZXJhbmRvIHJlc3VtbyBjb20gYSBJQeKAplwiKTtcblxuXHRsZXQgcGVuZGluZ1BheWxvYWRzOiBUYWJQYXlsb2FkW10gPSBbXTtcblx0dHJ5IHtcblx0XHQvLyBEw6EgdGVtcG8gw6BzIGFiYXMgZGUgZW50cmVnYXJlbSBvIHBheWxvYWQgZmluYWwgZGlzcGFyYWRvIHBlbG8gU3RvcC5cblx0XHRhd2FpdCBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCBGSU5BTElaRV9ERUxBWV9NUykpO1xuXG5cdFx0Y29uc3QgcGVyc2lzdGVkID0gYXdhaXQgcmVhZFBlcnNpc3RlZFBheWxvYWRzKCk7XG5cdFx0Y29uc3QgYWxsUGF5bG9hZHMgPSBbLi4ucGVyc2lzdGVkLCAuLi5jb2xsZWN0ZWRQYXlsb2Fkc10uc2xpY2UoXG5cdFx0XHQtTUFYX1NFU1NJT05fUEFZTE9BRFMsXG5cdFx0KTtcblx0XHRwZW5kaW5nUGF5bG9hZHMgPSBhbGxQYXlsb2Fkcztcblx0XHRjb2xsZWN0ZWRQYXlsb2FkcyA9IFtdO1xuXHRcdGF3YWl0IGNsZWFyUGVyc2lzdGVkUGF5bG9hZHMoKTtcblxuXHRcdGlmIChhbGxQYXlsb2Fkcy5sZW5ndGggPT09IDApIHtcblx0XHRcdGF3YWl0IHJlcG9ydFN0YXR1cyhcImVycm9yXCIsIFwiTmVuaHVtIGNvbnRlw7pkbyBmb2kgY2FwdHVyYWRvIHBhcmEgZ2VyYXIgbyByZXN1bW8uXCIpO1xuXHRcdFx0cmV0dXJuO1xuXHRcdH1cblxuXHRcdGNvbnN0IHN0b3JlZCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoW1xuXHRcdFx0QVBJX0tFWV9TVE9SQUdFX0tFWSxcblx0XHRcdEFVVEhfVE9LRU5fS0VZLFxuXHRcdFx0U0VTU0lPTl9FTUFJTF9LRVksXG5cdFx0XSk7XG5cdFx0Y29uc3QgYXBpS2V5ID0gc3RvcmVkW0FQSV9LRVlfU1RPUkFHRV9LRVldO1xuXHRcdGNvbnN0IHJhd1Rva2VuID0gc3RvcmVkW0FVVEhfVE9LRU5fS0VZXTtcblx0XHRjb25zdCB0b2tlbiA9IHR5cGVvZiByYXdUb2tlbiA9PT0gXCJzdHJpbmdcIiAmJiByYXdUb2tlbi50cmltKCkgPyByYXdUb2tlbi50cmltKCkgOiBudWxsO1xuXHRcdGNvbnN0IGVtYWlsID0gc3RvcmVkW1NFU1NJT05fRU1BSUxfS0VZXTtcblxuXHRcdGlmICh0eXBlb2YgYXBpS2V5ICE9PSBcInN0cmluZ1wiIHx8ICFhcGlLZXkudHJpbSgpKSB7XG5cdFx0XHRhd2FpdCBwZXJzaXN0UGF5bG9hZHMoYWxsUGF5bG9hZHMpO1xuXHRcdFx0YXdhaXQgcmVwb3J0U3RhdHVzKFxuXHRcdFx0XHRcImVycm9yXCIsXG5cdFx0XHRcdFwiQ2FkYXN0cmUgdW1hIGNoYXZlIGRlIEFQSSBkbyBHZW1pbmkgbmFzIGNvbmZpZ3VyYcOnw7Vlcy5cIixcblx0XHRcdCk7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXHRcdGlmICghdG9rZW4gJiYgKHR5cGVvZiBlbWFpbCAhPT0gXCJzdHJpbmdcIiB8fCAhZW1haWwudHJpbSgpKSkge1xuXHRcdFx0YXdhaXQgcGVyc2lzdFBheWxvYWRzKGFsbFBheWxvYWRzKTtcblx0XHRcdGF3YWl0IHJlcG9ydFN0YXR1cyhcImVycm9yXCIsIFwiRmHDp2EgbG9naW4gbmFzIGNvbmZpZ3VyYcOnw7VlcyBwYXJhIHNhbHZhciBvIHJlc3Vtby5cIik7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXG5cdFx0Y29uc3QgYWdncmVnYXRlZCA9IGFnZ3JlZ2F0ZVBheWxvYWRzKGFsbFBheWxvYWRzKTtcblx0XHRjb25zdCBnZW5lcmF0ZWQgPSBhd2FpdCBnZW5lcmF0ZVJlc3Vtb0pzb24oe1xuXHRcdFx0YWdncmVnYXRlZCxcblx0XHRcdGFwaUtleTogYXBpS2V5LnRyaW0oKSxcblx0XHR9KTtcblx0XHRjb25zdCByZXN1bW8gPSBub3JtYWxpemVSZXN1bW8oZ2VuZXJhdGVkLnJhdywgZ2VuZXJhdGVkLnNvdXJjZVVybHMpO1xuXHRcdGNvbnNvbGUubG9nKFxuXHRcdFx0XCJbQVJJQV0gUmVzdW1vIGdlcmFkbyBwZWxhIElBOlwiLFxuXHRcdFx0SlNPTi5zdHJpbmdpZnkocmVzdW1vLCBudWxsLCAyKSxcblx0XHQpO1xuXHRcdGF3YWl0IHNhdmVSZXN1bW8oXG5cdFx0XHRyZXN1bW8sXG5cdFx0XHR0eXBlb2YgZW1haWwgPT09IFwic3RyaW5nXCIgPyBlbWFpbC50cmltKCkgOiBcIlwiLFxuXHRcdFx0dG9rZW4sXG5cdFx0KTtcblxuXHRcdGF3YWl0IHJlcG9ydFN0YXR1cyhcblx0XHRcdFwic3VjY2Vzc1wiLFxuXHRcdFx0YFJlc3VtbyBzYWx2bzogJHtyZXN1bW8udGl0bGV9YCxcblx0XHRcdHJlc3Vtby5pZCxcblx0XHQpO1xuXHR9IGNhdGNoIChlcnJvcikge1xuXHRcdGNvbnN0IGRldGFpbCA9IGVycm9yIGluc3RhbmNlb2YgRXJyb3IgPyBlcnJvci5tZXNzYWdlIDogU3RyaW5nKGVycm9yKTtcblx0XHRjb25zb2xlLmVycm9yKFwiQVJJQSBmaW5hbGl6ZSBzZXNzaW9uIGVycm9yOlwiLCB7XG5cdFx0XHRtZXNzYWdlOiBkZXRhaWwsXG5cdFx0XHRzdGFjazogZXJyb3IgaW5zdGFuY2VvZiBFcnJvciA/IGVycm9yLnN0YWNrIDogdW5kZWZpbmVkLFxuXHRcdH0pO1xuXHRcdGlmIChwZW5kaW5nUGF5bG9hZHMubGVuZ3RoKSBhd2FpdCBwZXJzaXN0UGF5bG9hZHMocGVuZGluZ1BheWxvYWRzKTtcblx0XHRhd2FpdCByZXBvcnRTdGF0dXMoXCJlcnJvclwiLCBgRmFsaGEgYW8gZ2VyYXIgbyByZXN1bW86ICR7ZGV0YWlsfWAuc2xpY2UoMCwgMzAwKSk7XG5cdH0gZmluYWxseSB7XG5cdFx0aXNGaW5hbGl6aW5nID0gZmFsc2U7XG5cdH1cbn07XG5cbmV4cG9ydCBkZWZhdWx0IGRlZmluZUJhY2tncm91bmQoKCkgPT4ge1xuXHR2b2lkIGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoTU9OSVRPUklOR19BQ1RJVkVfS0VZKS50aGVuKChyZXN1bHQpID0+IHtcblx0XHRpc01vbml0b3JpbmdBY3RpdmUgPSByZXN1bHRbTU9OSVRPUklOR19BQ1RJVkVfS0VZXSA9PT0gdHJ1ZTtcblx0fSk7XG5cblx0YnJvd3Nlci5hY3Rpb24ub25DbGlja2VkLmFkZExpc3RlbmVyKCh0YWIpID0+IHtcblx0XHRpZiAoIXRhYi5pZCkgcmV0dXJuO1xuXG5cdFx0YnJvd3Nlci50YWJzLnNlbmRNZXNzYWdlKHRhYi5pZCwgY3JlYXRlVG9nZ2xlTWFpblBhbmVsTWVzc2FnZSgpKS5jYXRjaCgoKSA9PiB7XG5cdFx0XHQvLyBQw6FnaW5hcyBkbyBuYXZlZ2Fkb3IgZSBvdXRyYXMgVVJMcyByZXN0cml0YXMgbsOjbyBhY2VpdGFtIGNvbnRlbnQgc2NyaXB0cy5cblx0XHR9KTtcblx0fSk7XG5cblx0YnJvd3Nlci5ydW50aW1lLm9uTWVzc2FnZS5hZGRMaXN0ZW5lcihhc3luYyAobWVzc2FnZSwgc2VuZGVyKSA9PiB7XG5cdFx0aWYgKGlzR2V0TW9uaXRvcmluZ1Nlc3Npb25TdGF0dXNNZXNzYWdlKG1lc3NhZ2UpKSB7XG5cdFx0XHQvLyBMw6ogZGlyZXRvIGRvIHN0b3JhZ2U6IG8gc2VydmljZSB3b3JrZXIgcG9kZSB0ZXIgcmVpbmljaWFkbyBlIG9cblx0XHRcdC8vIGNhY2hlIGVtIG1lbcOzcmlhIGFpbmRhIG7Do28gZm9pIGhpZHJhdGFkby5cblx0XHRcdGNvbnN0IHN0b3JlZCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoTU9OSVRPUklOR19BQ1RJVkVfS0VZKTtcblx0XHRcdHJldHVybiBzdG9yZWRbTU9OSVRPUklOR19BQ1RJVkVfS0VZXSA9PT0gdHJ1ZTtcblx0XHR9XG5cblx0XHRpZiAoaXNPcGVuVGFiTWVzc2FnZShtZXNzYWdlKSkge1xuXHRcdFx0aWYgKG1lc3NhZ2UudXJsICE9PSBBUklBX0xPR0lOX1VSTCkgcmV0dXJuO1xuXHRcdFx0YXdhaXQgYnJvd3Nlci50YWJzLmNyZWF0ZSh7IHVybDogbWVzc2FnZS51cmwgfSk7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXG5cdFx0aWYgKGlzU3RhcnRNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UobWVzc2FnZSkpIHtcblx0XHRcdGNvbGxlY3RlZFBheWxvYWRzID0gW107XG5cdFx0XHRhd2FpdCBjbGVhclBlcnNpc3RlZFBheWxvYWRzKCk7XG5cdFx0XHRhd2FpdCBwZXJzaXN0TW9uaXRvcmluZ0FjdGl2ZSh0cnVlKTtcblx0XHRcdC8vIFBlcnNpc3RlIGFudGVzIGRlIGF2aXNhciBhcyBhYmFzIHBhcmEgcXVlIHVtYSBub3ZhIGFiYSBudW5jYVxuXHRcdFx0Ly8gcGVyY2EgbyBlc3RhZG8gYW8gY29uc3VsdGFyIG8gc3RhdHVzIGR1cmFudGUgYSBuYXZlZ2HDp8Ojby5cblx0XHRcdGF3YWl0IGJyb2FkY2FzdFRvQWxsVGFicyhjcmVhdGVTdGFydFRyYWNraW5nTWVzc2FnZSgpKTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cblx0XHRpZiAoaXNTdG9wTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlKG1lc3NhZ2UpKSB7XG5cdFx0XHRhd2FpdCBwZXJzaXN0TW9uaXRvcmluZ0FjdGl2ZShmYWxzZSk7XG5cdFx0XHRhd2FpdCBicm9hZGNhc3RUb0FsbFRhYnMoY3JlYXRlU3RvcFRyYWNraW5nTWVzc2FnZSgpKTtcblx0XHRcdHZvaWQgZmluYWxpemVTZXNzaW9uKCk7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXG5cdFx0aWYgKGlzVGFiUGF5bG9hZE1lc3NhZ2UobWVzc2FnZSkpIHtcblx0XHRcdGNvbGxlY3RQYXlsb2FkKHtcblx0XHRcdFx0dXJsOiBtZXNzYWdlLnVybCxcblx0XHRcdFx0c2VjdGlvbnM6IG1lc3NhZ2Uuc2VjdGlvbnMsXG5cdFx0XHRcdGtleXdvcmRzOiBtZXNzYWdlLmtleXdvcmRzLFxuXHRcdFx0fSk7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXG5cdFx0aWYgKCFzZW5kZXIudGFiPy5pZCkgcmV0dXJuO1xuXG5cdFx0aWYgKGlzVmlld2VkQ29udGVudE1lc3NhZ2UobWVzc2FnZSkpIHtcblx0XHRcdHJldHVybiBzYXZlVmlld2VkQ29udGVudChtZXNzYWdlLnVybCwgbWVzc2FnZS5jb250ZW50KTtcblx0XHR9XG5cblx0XHRpZiAoaXNTdG9wUGF5bG9hZE1lc3NhZ2UobWVzc2FnZSkpIHtcblx0XHRcdGNvbnNvbGUubG9nKFwiQVJJQSBzdG9wIHBheWxvYWQ6XCIsIG1lc3NhZ2UpO1xuXHRcdH1cblx0fSk7XG59KTtcbiIsIi8vIHNyYy9pbmRleC50c1xudmFyIF9NYXRjaFBhdHRlcm4gPSBjbGFzcyB7XG4gIGNvbnN0cnVjdG9yKG1hdGNoUGF0dGVybikge1xuICAgIGlmIChtYXRjaFBhdHRlcm4gPT09IFwiPGFsbF91cmxzPlwiKSB7XG4gICAgICB0aGlzLmlzQWxsVXJscyA9IHRydWU7XG4gICAgICB0aGlzLnByb3RvY29sTWF0Y2hlcyA9IFsuLi5fTWF0Y2hQYXR0ZXJuLlBST1RPQ09MU107XG4gICAgICB0aGlzLmhvc3RuYW1lTWF0Y2ggPSBcIipcIjtcbiAgICAgIHRoaXMucGF0aG5hbWVNYXRjaCA9IFwiKlwiO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBncm91cHMgPSAvKC4qKTpcXC9cXC8oLio/KShcXC8uKikvLmV4ZWMobWF0Y2hQYXR0ZXJuKTtcbiAgICAgIGlmIChncm91cHMgPT0gbnVsbClcbiAgICAgICAgdGhyb3cgbmV3IEludmFsaWRNYXRjaFBhdHRlcm4obWF0Y2hQYXR0ZXJuLCBcIkluY29ycmVjdCBmb3JtYXRcIik7XG4gICAgICBjb25zdCBbXywgcHJvdG9jb2wsIGhvc3RuYW1lLCBwYXRobmFtZV0gPSBncm91cHM7XG4gICAgICB2YWxpZGF0ZVByb3RvY29sKG1hdGNoUGF0dGVybiwgcHJvdG9jb2wpO1xuICAgICAgdmFsaWRhdGVIb3N0bmFtZShtYXRjaFBhdHRlcm4sIGhvc3RuYW1lKTtcbiAgICAgIHZhbGlkYXRlUGF0aG5hbWUobWF0Y2hQYXR0ZXJuLCBwYXRobmFtZSk7XG4gICAgICB0aGlzLnByb3RvY29sTWF0Y2hlcyA9IHByb3RvY29sID09PSBcIipcIiA/IFtcImh0dHBcIiwgXCJodHRwc1wiXSA6IFtwcm90b2NvbF07XG4gICAgICB0aGlzLmhvc3RuYW1lTWF0Y2ggPSBob3N0bmFtZTtcbiAgICAgIHRoaXMucGF0aG5hbWVNYXRjaCA9IHBhdGhuYW1lO1xuICAgIH1cbiAgfVxuICBpbmNsdWRlcyh1cmwpIHtcbiAgICBpZiAodGhpcy5pc0FsbFVybHMpXG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICBjb25zdCB1ID0gdHlwZW9mIHVybCA9PT0gXCJzdHJpbmdcIiA/IG5ldyBVUkwodXJsKSA6IHVybCBpbnN0YW5jZW9mIExvY2F0aW9uID8gbmV3IFVSTCh1cmwuaHJlZikgOiB1cmw7XG4gICAgcmV0dXJuICEhdGhpcy5wcm90b2NvbE1hdGNoZXMuZmluZCgocHJvdG9jb2wpID0+IHtcbiAgICAgIGlmIChwcm90b2NvbCA9PT0gXCJodHRwXCIpXG4gICAgICAgIHJldHVybiB0aGlzLmlzSHR0cE1hdGNoKHUpO1xuICAgICAgaWYgKHByb3RvY29sID09PSBcImh0dHBzXCIpXG4gICAgICAgIHJldHVybiB0aGlzLmlzSHR0cHNNYXRjaCh1KTtcbiAgICAgIGlmIChwcm90b2NvbCA9PT0gXCJmaWxlXCIpXG4gICAgICAgIHJldHVybiB0aGlzLmlzRmlsZU1hdGNoKHUpO1xuICAgICAgaWYgKHByb3RvY29sID09PSBcImZ0cFwiKVxuICAgICAgICByZXR1cm4gdGhpcy5pc0Z0cE1hdGNoKHUpO1xuICAgICAgaWYgKHByb3RvY29sID09PSBcInVyblwiKVxuICAgICAgICByZXR1cm4gdGhpcy5pc1Vybk1hdGNoKHUpO1xuICAgIH0pO1xuICB9XG4gIGlzSHR0cE1hdGNoKHVybCkge1xuICAgIHJldHVybiB1cmwucHJvdG9jb2wgPT09IFwiaHR0cDpcIiAmJiB0aGlzLmlzSG9zdFBhdGhNYXRjaCh1cmwpO1xuICB9XG4gIGlzSHR0cHNNYXRjaCh1cmwpIHtcbiAgICByZXR1cm4gdXJsLnByb3RvY29sID09PSBcImh0dHBzOlwiICYmIHRoaXMuaXNIb3N0UGF0aE1hdGNoKHVybCk7XG4gIH1cbiAgaXNIb3N0UGF0aE1hdGNoKHVybCkge1xuICAgIGlmICghdGhpcy5ob3N0bmFtZU1hdGNoIHx8ICF0aGlzLnBhdGhuYW1lTWF0Y2gpXG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgaG9zdG5hbWVNYXRjaFJlZ2V4cyA9IFtcbiAgICAgIHRoaXMuY29udmVydFBhdHRlcm5Ub1JlZ2V4KHRoaXMuaG9zdG5hbWVNYXRjaCksXG4gICAgICB0aGlzLmNvbnZlcnRQYXR0ZXJuVG9SZWdleCh0aGlzLmhvc3RuYW1lTWF0Y2gucmVwbGFjZSgvXlxcKlxcLi8sIFwiXCIpKVxuICAgIF07XG4gICAgY29uc3QgcGF0aG5hbWVNYXRjaFJlZ2V4ID0gdGhpcy5jb252ZXJ0UGF0dGVyblRvUmVnZXgodGhpcy5wYXRobmFtZU1hdGNoKTtcbiAgICByZXR1cm4gISFob3N0bmFtZU1hdGNoUmVnZXhzLmZpbmQoKHJlZ2V4KSA9PiByZWdleC50ZXN0KHVybC5ob3N0bmFtZSkpICYmIHBhdGhuYW1lTWF0Y2hSZWdleC50ZXN0KHVybC5wYXRobmFtZSk7XG4gIH1cbiAgaXNGaWxlTWF0Y2godXJsKSB7XG4gICAgdGhyb3cgRXJyb3IoXCJOb3QgaW1wbGVtZW50ZWQ6IGZpbGU6Ly8gcGF0dGVybiBtYXRjaGluZy4gT3BlbiBhIFBSIHRvIGFkZCBzdXBwb3J0XCIpO1xuICB9XG4gIGlzRnRwTWF0Y2godXJsKSB7XG4gICAgdGhyb3cgRXJyb3IoXCJOb3QgaW1wbGVtZW50ZWQ6IGZ0cDovLyBwYXR0ZXJuIG1hdGNoaW5nLiBPcGVuIGEgUFIgdG8gYWRkIHN1cHBvcnRcIik7XG4gIH1cbiAgaXNVcm5NYXRjaCh1cmwpIHtcbiAgICB0aHJvdyBFcnJvcihcIk5vdCBpbXBsZW1lbnRlZDogdXJuOi8vIHBhdHRlcm4gbWF0Y2hpbmcuIE9wZW4gYSBQUiB0byBhZGQgc3VwcG9ydFwiKTtcbiAgfVxuICBjb252ZXJ0UGF0dGVyblRvUmVnZXgocGF0dGVybikge1xuICAgIGNvbnN0IGVzY2FwZWQgPSB0aGlzLmVzY2FwZUZvclJlZ2V4KHBhdHRlcm4pO1xuICAgIGNvbnN0IHN0YXJzUmVwbGFjZWQgPSBlc2NhcGVkLnJlcGxhY2UoL1xcXFxcXCovZywgXCIuKlwiKTtcbiAgICByZXR1cm4gUmVnRXhwKGBeJHtzdGFyc1JlcGxhY2VkfSRgKTtcbiAgfVxuICBlc2NhcGVGb3JSZWdleChzdHJpbmcpIHtcbiAgICByZXR1cm4gc3RyaW5nLnJlcGxhY2UoL1suKis/XiR7fSgpfFtcXF1cXFxcXS9nLCBcIlxcXFwkJlwiKTtcbiAgfVxufTtcbnZhciBNYXRjaFBhdHRlcm4gPSBfTWF0Y2hQYXR0ZXJuO1xuTWF0Y2hQYXR0ZXJuLlBST1RPQ09MUyA9IFtcImh0dHBcIiwgXCJodHRwc1wiLCBcImZpbGVcIiwgXCJmdHBcIiwgXCJ1cm5cIl07XG52YXIgSW52YWxpZE1hdGNoUGF0dGVybiA9IGNsYXNzIGV4dGVuZHMgRXJyb3Ige1xuICBjb25zdHJ1Y3RvcihtYXRjaFBhdHRlcm4sIHJlYXNvbikge1xuICAgIHN1cGVyKGBJbnZhbGlkIG1hdGNoIHBhdHRlcm4gXCIke21hdGNoUGF0dGVybn1cIjogJHtyZWFzb259YCk7XG4gIH1cbn07XG5mdW5jdGlvbiB2YWxpZGF0ZVByb3RvY29sKG1hdGNoUGF0dGVybiwgcHJvdG9jb2wpIHtcbiAgaWYgKCFNYXRjaFBhdHRlcm4uUFJPVE9DT0xTLmluY2x1ZGVzKHByb3RvY29sKSAmJiBwcm90b2NvbCAhPT0gXCIqXCIpXG4gICAgdGhyb3cgbmV3IEludmFsaWRNYXRjaFBhdHRlcm4oXG4gICAgICBtYXRjaFBhdHRlcm4sXG4gICAgICBgJHtwcm90b2NvbH0gbm90IGEgdmFsaWQgcHJvdG9jb2wgKCR7TWF0Y2hQYXR0ZXJuLlBST1RPQ09MUy5qb2luKFwiLCBcIil9KWBcbiAgICApO1xufVxuZnVuY3Rpb24gdmFsaWRhdGVIb3N0bmFtZShtYXRjaFBhdHRlcm4sIGhvc3RuYW1lKSB7XG4gIGlmIChob3N0bmFtZS5pbmNsdWRlcyhcIjpcIikpXG4gICAgdGhyb3cgbmV3IEludmFsaWRNYXRjaFBhdHRlcm4obWF0Y2hQYXR0ZXJuLCBgSG9zdG5hbWUgY2Fubm90IGluY2x1ZGUgYSBwb3J0YCk7XG4gIGlmIChob3N0bmFtZS5pbmNsdWRlcyhcIipcIikgJiYgaG9zdG5hbWUubGVuZ3RoID4gMSAmJiAhaG9zdG5hbWUuc3RhcnRzV2l0aChcIiouXCIpKVxuICAgIHRocm93IG5ldyBJbnZhbGlkTWF0Y2hQYXR0ZXJuKFxuICAgICAgbWF0Y2hQYXR0ZXJuLFxuICAgICAgYElmIHVzaW5nIGEgd2lsZGNhcmQgKCopLCBpdCBtdXN0IGdvIGF0IHRoZSBzdGFydCBvZiB0aGUgaG9zdG5hbWVgXG4gICAgKTtcbn1cbmZ1bmN0aW9uIHZhbGlkYXRlUGF0aG5hbWUobWF0Y2hQYXR0ZXJuLCBwYXRobmFtZSkge1xuICByZXR1cm47XG59XG5leHBvcnQge1xuICBJbnZhbGlkTWF0Y2hQYXR0ZXJuLFxuICBNYXRjaFBhdHRlcm5cbn07XG4iXSwieF9nb29nbGVfaWdub3JlTGlzdCI6WzAsMSwyLDUsMTJdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Q0NnQkEsSUFBTSxVRGZpQixXQUFXLFNBQVMsU0FBUyxLQUNoRCxXQUFXLFVBQ1gsV0FBVzs7O0NFRmYsU0FBUyxpQkFBaUIsS0FBSztFQUM5QixJQUFJLE9BQU8sUUFBUSxPQUFPLFFBQVEsWUFBWSxPQUFPLEVBQUUsTUFBTSxLQUFLO0VBQ2xFLE9BQU87Ozs7Q0NIUixJQUFBLHNCQUFBOzs7Q0NBQSxJQUFBLGlCQUFBOzs7Q0NBQSxJQUFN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