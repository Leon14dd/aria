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
	//#region \0virtual:wxt-background-entrypoint?C:/Users/Usuário/Documents/GitHub/aria/entrypoints/background.ts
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYmFja2dyb3VuZC5qcyIsIm5hbWVzIjpbImJyb3dzZXIiXSwic291cmNlcyI6WyIuLi8uLi9ub2RlX21vZHVsZXMvQHd4dC1kZXYvYnJvd3Nlci9zcmMvaW5kZXgubWpzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL3d4dC9kaXN0L2Jyb3dzZXIubWpzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL3d4dC9kaXN0L3V0aWxzL2RlZmluZS1iYWNrZ3JvdW5kLm1qcyIsIi4uLy4uL3NyYy9jb250ZW50L0FwaV9LZXlfTWFuYWdlci50c3giLCIuLi8uLi9zcmMvY29udGVudC9BdXRoTWFuYWdlci50cyIsIi4uLy4uL25vZGVfbW9kdWxlcy9zdG9wd29yZC9zcmMvc3RvcHdvcmRzX18xMjMuanMiLCIuLi8uLi9zcmMvY29udGVudC9jb250ZW50VmFsaWRhdG9yLnRzIiwiLi4vLi4vc3JjL2NvbnRlbnQvQWlTdW1tYXJ5U2VydmljZS50cyIsIi4uLy4uL3NyYy9jb250ZW50L3N1bW1hcnlOb3JtYWxpemVyLnRzIiwiLi4vLi4vc3JjL2NvbnRlbnQvdXJscy50cyIsIi4uLy4uL3NyYy9jb250ZW50L21lc3NhZ2VzLnRzIiwiLi4vLi4vZW50cnlwb2ludHMvYmFja2dyb3VuZC50cyIsIi4uLy4uL25vZGVfbW9kdWxlcy9Ad2ViZXh0LWNvcmUvbWF0Y2gtcGF0dGVybnMvbGliL2luZGV4LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8vICNyZWdpb24gc25pcHBldFxuZXhwb3J0IGNvbnN0IGJyb3dzZXIgPSBnbG9iYWxUaGlzLmJyb3dzZXI/LnJ1bnRpbWU/LmlkXG4gID8gZ2xvYmFsVGhpcy5icm93c2VyXG4gIDogZ2xvYmFsVGhpcy5jaHJvbWU7XG4vLyAjZW5kcmVnaW9uIHNuaXBwZXRcbiIsImltcG9ydCB7IGJyb3dzZXIgYXMgYnJvd3NlciQxIH0gZnJvbSBcIkB3eHQtZGV2L2Jyb3dzZXJcIjtcbi8vI3JlZ2lvbiBzcmMvYnJvd3Nlci50c1xuLyoqXG4qIENvbnRhaW5zIHRoZSBgYnJvd3NlcmAgZXhwb3J0IHdoaWNoIHlvdSBzaG91bGQgdXNlIHRvIGFjY2VzcyB0aGUgZXh0ZW5zaW9uXG4qIEFQSXMgaW4geW91ciBwcm9qZWN0OlxuKlxuKiBgYGB0c1xuKiBpbXBvcnQgeyBicm93c2VyIH0gZnJvbSAnd3h0L2Jyb3dzZXInO1xuKlxuKiBicm93c2VyLnJ1bnRpbWUub25JbnN0YWxsZWQuYWRkTGlzdGVuZXIoKCkgPT4ge1xuKiAgIC8vIC4uLlxuKiB9KTtcbiogYGBgXG4qXG4qIEBtb2R1bGUgd3h0L2Jyb3dzZXJcbiovXG5jb25zdCBicm93c2VyID0gYnJvd3NlciQxO1xuLy8jZW5kcmVnaW9uXG5leHBvcnQgeyBicm93c2VyIH07XG4iLCIvLyNyZWdpb24gc3JjL3V0aWxzL2RlZmluZS1iYWNrZ3JvdW5kLnRzXG5mdW5jdGlvbiBkZWZpbmVCYWNrZ3JvdW5kKGFyZykge1xuXHRpZiAoYXJnID09IG51bGwgfHwgdHlwZW9mIGFyZyA9PT0gXCJmdW5jdGlvblwiKSByZXR1cm4geyBtYWluOiBhcmcgfTtcblx0cmV0dXJuIGFyZztcbn1cbi8vI2VuZHJlZ2lvblxuZXhwb3J0IHsgZGVmaW5lQmFja2dyb3VuZCB9O1xuIiwiZXhwb3J0IGNvbnN0IEFQSV9LRVlfU1RPUkFHRV9LRVkgPSBcImFyaWE6YXBpLWtleVwiO1xyXG5cclxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVBcGlLZXkoYXBpS2V5OiBzdHJpbmcpIHtcclxuICBjb25zdCB2YWx1ZSA9IGFwaUtleS50cmltKCk7XHJcblxyXG4gIGlmICghdmFsdWUpIHtcclxuICAgIHRocm93IG5ldyBFcnJvcihcIkEgY2hhdmUgZGUgQVBJIG7Do28gcG9kZSBlc3RhciB2YXppYS5cIik7XHJcbiAgfVxyXG5cclxuICBhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuc2V0KHtcclxuICAgIFtBUElfS0VZX1NUT1JBR0VfS0VZXTogdmFsdWUsXHJcbiAgfSk7XHJcbn1cclxuXHJcbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBnZXRBcGlLZXkoKTogUHJvbWlzZTxzdHJpbmcgfCBudWxsPiB7XHJcbiAgY29uc3QgcmVzdWx0ID0gYXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLmdldChBUElfS0VZX1NUT1JBR0VfS0VZKTtcclxuICByZXR1cm4gKHJlc3VsdFtBUElfS0VZX1NUT1JBR0VfS0VZXSBhcyBzdHJpbmcpID8/IG51bGw7XHJcbn1cclxuXHJcbmV4cG9ydCBhc3luYyBmdW5jdGlvbiByZW1vdmVBcGlLZXkoKSB7XHJcbiAgYXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLnJlbW92ZShBUElfS0VZX1NUT1JBR0VfS0VZKTtcclxufVxyXG4iLCJleHBvcnQgY29uc3QgQVVUSF9UT0tFTl9LRVkgPSBcImFyaWE6YXV0aC10b2tlblwiO1xyXG5leHBvcnQgY29uc3QgQVVUSF9VU0VSX0tFWSA9IFwiYXJpYTphdXRoLXVzZXJcIjtcclxuZXhwb3J0IGNvbnN0IExFR0FDWV9FTUFJTF9LRVkgPSBcImFyaWE6c2Vzc2lvbi1lbWFpbFwiO1xyXG5cclxuZXhwb3J0IGNvbnN0IEFVVEhfU1RPUkFHRV9LRVlTID0gW1xyXG5cdEFVVEhfVE9LRU5fS0VZLFxyXG5cdEFVVEhfVVNFUl9LRVksXHJcblx0TEVHQUNZX0VNQUlMX0tFWSxcclxuXTtcclxuXHJcbmV4cG9ydCB0eXBlIEF1dGhVc2VyID0ge1xyXG5cdGlkPzogc3RyaW5nO1xyXG5cdG5hbWU/OiBzdHJpbmc7XHJcblx0ZW1haWw/OiBzdHJpbmc7XHJcbn07XHJcblxyXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZUF1dGhTZXNzaW9uKFxyXG5cdHRva2VuOiBzdHJpbmcsXHJcblx0dXNlcjogQXV0aFVzZXIsXHJcbik6IFByb21pc2U8dm9pZD4ge1xyXG5cdGNvbnN0IGVtYWlsID0gKHVzZXIuZW1haWwgPz8gXCJcIikudHJpbSgpO1xyXG5cdGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5zZXQoe1xyXG5cdFx0W0FVVEhfVE9LRU5fS0VZXTogdG9rZW4udHJpbSgpLFxyXG5cdFx0W0FVVEhfVVNFUl9LRVldOiB7XHJcblx0XHRcdGlkOiAodXNlci5pZCA/PyBcIlwiKS50cmltKCksXHJcblx0XHRcdG5hbWU6ICh1c2VyLm5hbWUgPz8gXCJcIikudHJpbSgpLFxyXG5cdFx0XHRlbWFpbCxcclxuXHRcdH0sXHJcblx0XHQvLyBDb21wYXRpYmlsaWRhZGUgY29tIHNlc3PDtWVzIGFudGlnYXMgKHPDsyBlLW1haWwpLlxyXG5cdFx0W0xFR0FDWV9FTUFJTF9LRVldOiBlbWFpbCxcclxuXHR9KTtcclxufVxyXG5cclxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGdldEF1dGhUb2tlbigpOiBQcm9taXNlPHN0cmluZyB8IG51bGw+IHtcclxuXHRjb25zdCByZXN1bHQgPSBhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuZ2V0KEFVVEhfVE9LRU5fS0VZKTtcclxuXHRjb25zdCB0b2tlbiA9IHJlc3VsdFtBVVRIX1RPS0VOX0tFWV07XHJcblx0cmV0dXJuIHR5cGVvZiB0b2tlbiA9PT0gXCJzdHJpbmdcIiAmJiB0b2tlbi50cmltKCkgPyB0b2tlbi50cmltKCkgOiBudWxsO1xyXG59XHJcblxyXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZ2V0QXV0aFVzZXIoKTogUHJvbWlzZTxBdXRoVXNlciB8IG51bGw+IHtcclxuXHRjb25zdCByZXN1bHQgPSBhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuZ2V0KEFVVEhfVVNFUl9LRVkpO1xyXG5cdGNvbnN0IHVzZXIgPSByZXN1bHRbQVVUSF9VU0VSX0tFWV07XHJcblx0cmV0dXJuIHVzZXIgJiYgdHlwZW9mIHVzZXIgPT09IFwib2JqZWN0XCIgPyAodXNlciBhcyBBdXRoVXNlcikgOiBudWxsO1xyXG59XHJcblxyXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gaXNBdXRoZW50aWNhdGVkKCk6IFByb21pc2U8Ym9vbGVhbj4ge1xyXG5cdGNvbnN0IFt0b2tlbiwgdXNlcl0gPSBhd2FpdCBQcm9taXNlLmFsbChbZ2V0QXV0aFRva2VuKCksIGdldEF1dGhVc2VyKCldKTtcclxuXHRyZXR1cm4gQm9vbGVhbih0b2tlbiB8fCB1c2VyPy5lbWFpbD8udHJpbSgpKTtcclxufVxyXG5cclxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGNsZWFyQXV0aFNlc3Npb24oKTogUHJvbWlzZTx2b2lkPiB7XHJcblx0YXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLnJlbW92ZShBVVRIX1NUT1JBR0VfS0VZUyk7XHJcbn1cclxuIiwiY29uc3QgbnVtMTIzID0gWycwJywgJzEnLCAnMicsICczJywgJzQnLCAnNScsICc2JywgJzcnLCAnOCcsICc5J11cbmNvbnN0IG51bUZhcyA9IFsn27EnLCAn27InLCAn27MnLCAn27QnLCAn27UnLCAn27YnLCAn27cnLCAn27gnLCAn27knLCAn27AnXVxuY29uc3QgbnVtS29yID0gWyfvvJAnLCAn77yRJywgJ++8kicsICfvvJMnLCAn77yUJywgJ++8lScsICfvvJYnLCAn77yXJywgJ++8mCcsICfvvJknXVxuY29uc3QgbnVtTXlhID0gWyfhgYAnLCAn4YGBJywgJ+GBgicsICfhgYMnLCAn4YGEJywgJ+GBhScsICfhgYYnLCAn4YGHJywgJ+GBiCcsICfhgYknXVxuY29uc3QgbnVtVGVsID0gWyfgsaYnLCAn4LGnJywgJ+CxqCcsICfgsaknLCAn4LGqJywgJ+CxqycsICfgsawnLCAn4LGtJywgJ+CxricsICfgsa8nXVxuY29uc3QgXzEyMyA9IFsuLi5udW0xMjMsIC4uLm51bUZhcywgLi4ubnVtS29yLCAuLi5udW1NeWEsIC4uLm51bVRlbF1cbmV4cG9ydCB7IF8xMjMgfVxuIiwiaW1wb3J0IHsgcmVtb3ZlU3RvcHdvcmRzLCBlbmcsIHBvciwgcG9yQnIsIHNwYSwgZnJhIH0gZnJvbSBcInN0b3B3b3JkXCI7XHJcblxyXG5leHBvcnQgdHlwZSBDb250ZW50RW50cnkgPSB7XHJcbiAgdGV4dDogc3RyaW5nO1xyXG4gIGVsZW1lbnQ6IEVsZW1lbnQ7XHJcbn07XHJcblxyXG5leHBvcnQgdHlwZSBDb250ZW50U2VjdGlvbiA9IHtcclxuICBoZWFkaW5nOiBzdHJpbmc7XHJcbiAgaGVhZGluZ0xldmVsOiBudW1iZXI7XHJcbiAgaXRlbXM6IHN0cmluZ1tdO1xyXG59O1xyXG5cclxuZXhwb3J0IHR5cGUgU3RvcFBheWxvYWQgPSB7XHJcbiAgdXJsOiBzdHJpbmc7XHJcbiAgc3RvcHBlZEF0OiBzdHJpbmc7XHJcbiAgdG90YWxFbGVtZW50czogbnVtYmVyO1xyXG4gIHNlY3Rpb25zOiBDb250ZW50U2VjdGlvbltdO1xyXG4gIGtleXdvcmRzOiBzdHJpbmdbXTtcclxufTtcclxuXHJcbmV4cG9ydCB0eXBlIFBhZ2VHcm91cCA9IHtcclxuICBzZWN0aW9uczogQ29udGVudFNlY3Rpb25bXTtcclxuICBrZXl3b3Jkczogc3RyaW5nW107XHJcbn07XHJcblxyXG5leHBvcnQgdHlwZSBBZ2dyZWdhdGVkUGF5bG9hZCA9IHtcclxuICBzdG9wcGVkQXQ6IHN0cmluZztcclxuICBwYWdlczogUmVjb3JkPHN0cmluZywgUGFnZUdyb3VwPjtcclxufTtcclxuXHJcbmNvbnN0IEhFQURJTkdfVEFHUyA9IG5ldyBTZXQoW1wiaDFcIiwgXCJoMlwiLCBcImgzXCIsIFwiaDRcIiwgXCJoNVwiLCBcImg2XCJdKTtcclxuXHJcbmV4cG9ydCBjb25zdCBERUZBVUxUX0tFWVdPUkRTOiBzdHJpbmdbXSA9IFtcclxuICBcImltcG9ydGFudGVcIixcclxuICBcImltcG9ydGFudGx5XCIsXHJcbiAgXCJub3RhYmx5XCIsXHJcbiAgXCJjcml0aWNhbFwiLFxyXG4gIFwiZXNzZW50aWFsXCIsXHJcbiAgXCJzaWduaWZpY2FudFwiLFxyXG4gIFwia2V5XCIsXHJcbiAgXCJjcnVjaWFsXCIsXHJcbiAgXCJ2aXRhbFwiLFxyXG4gIFwiZnVuZGFtZW50YWxcIixcclxuICBcInByaW5jaXBhbFwiLFxyXG4gIFwibWFpblwiLFxyXG4gIFwicHJpbWFyeVwiLFxyXG4gIFwibWFqb3JcIixcclxuICBcImNvcmVcIixcclxuICBcImNlbnRyYWxcIixcclxuICBcImVtcGhhc2lzXCIsXHJcbiAgXCJoaWdobGlnaHRcIixcclxuICBcIm5vdGV3b3J0aHlcIixcclxuICBcImF0dGVudGlvblwiLFxyXG4gIFwicmVtZW1iZXJcIixcclxuICBcInJlY2FsbFwiLFxyXG4gIFwic3VtbWFyeVwiLFxyXG4gIFwic3VtbWFyaXplXCIsXHJcbiAgXCJzdW1tYXJpc2VcIixcclxuICBcImNvbmNsdXNpb25cIixcclxuICBcImNvbmNsdWRlXCIsXHJcbiAgXCJ0aGVyZWZvcmVcIixcclxuICBcInRodXNcIixcclxuICBcImhlbmNlXCIsXHJcbiAgXCJvdmVyYWxsXCIsXHJcbiAgXCJvdmVydmlld1wiLFxyXG4gIFwicmVjYXBcIixcclxuICBcIuimgeeCuVwiLFxyXG4gIFwi5oC757uTXCIsXHJcbiAgXCLph43opoFcIixcclxuICBcIuWFs+mUrlwiLFxyXG4gIFwi5qC45b+DXCIsXHJcbl07XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gZmluZENsb3Nlc3RIZWFkaW5nKGVsZW1lbnQ6IEVsZW1lbnQpOiB7XHJcbiAgdGV4dDogc3RyaW5nO1xyXG4gIGxldmVsOiBudW1iZXI7XHJcbn0ge1xyXG4gIGxldCBjdXJyZW50OiBFbGVtZW50IHwgbnVsbCA9IGVsZW1lbnQ7XHJcblxyXG4gIHdoaWxlIChjdXJyZW50ICYmIGN1cnJlbnQgIT09IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudCkge1xyXG4gICAgbGV0IHNpYmxpbmc6IEVsZW1lbnQgfCBudWxsID0gY3VycmVudC5wcmV2aW91c0VsZW1lbnRTaWJsaW5nO1xyXG4gICAgd2hpbGUgKHNpYmxpbmcpIHtcclxuICAgICAgY29uc3QgdGFnID0gc2libGluZy50YWdOYW1lLnRvTG93ZXJDYXNlKCk7XHJcbiAgICAgIGlmIChIRUFESU5HX1RBR1MuaGFzKHRhZykpIHtcclxuICAgICAgICByZXR1cm4ge1xyXG4gICAgICAgICAgdGV4dDogKHNpYmxpbmcudGV4dENvbnRlbnQgPz8gXCJcIikucmVwbGFjZSgvXFxzKy9nLCBcIiBcIikudHJpbSgpLFxyXG4gICAgICAgICAgbGV2ZWw6IHBhcnNlSW50KHRhZ1sxXSwgMTApLFxyXG4gICAgICAgIH07XHJcbiAgICAgIH1cclxuICAgICAgc2libGluZyA9IHNpYmxpbmcucHJldmlvdXNFbGVtZW50U2libGluZztcclxuICAgIH1cclxuICAgIGN1cnJlbnQgPSBjdXJyZW50LnBhcmVudEVsZW1lbnQ7XHJcbiAgfVxyXG5cclxuICByZXR1cm4geyB0ZXh0OiBcIlwiLCBsZXZlbDogMCB9O1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gZ3JvdXBCeVNlY3Rpb25zKGVudHJpZXM6IENvbnRlbnRFbnRyeVtdKTogQ29udGVudFNlY3Rpb25bXSB7XHJcbiAgY29uc3Qgc2VjdGlvbk1hcCA9IG5ldyBNYXA8c3RyaW5nLCBDb250ZW50U2VjdGlvbj4oKTtcclxuXHJcbiAgZm9yIChjb25zdCBlbnRyeSBvZiBlbnRyaWVzKSB7XHJcbiAgICBjb25zdCBoZWFkaW5nID0gZmluZENsb3Nlc3RIZWFkaW5nKGVudHJ5LmVsZW1lbnQpO1xyXG4gICAgY29uc3Qga2V5ID0gYCR7aGVhZGluZy5sZXZlbH06JHtoZWFkaW5nLnRleHR9YDtcclxuXHJcbiAgICBsZXQgc2VjdGlvbiA9IHNlY3Rpb25NYXAuZ2V0KGtleSk7XHJcbiAgICBpZiAoIXNlY3Rpb24pIHtcclxuICAgICAgc2VjdGlvbiA9IHsgaGVhZGluZzogaGVhZGluZy50ZXh0LCBoZWFkaW5nTGV2ZWw6IGhlYWRpbmcubGV2ZWwsIGl0ZW1zOiBbXSB9O1xyXG4gICAgICBzZWN0aW9uTWFwLnNldChrZXksIHNlY3Rpb24pO1xyXG4gICAgfVxyXG4gICAgc2VjdGlvbi5pdGVtcy5wdXNoKGVudHJ5LnRleHQpO1xyXG4gIH1cclxuXHJcbiAgcmV0dXJuIFsuLi5zZWN0aW9uTWFwLnZhbHVlcygpXTtcclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIGZpbHRlckJ5S2V5d29yZHMoXHJcbiAgc2VjdGlvbnM6IENvbnRlbnRTZWN0aW9uW10sXHJcbiAga2V5d29yZHM6IHN0cmluZ1tdID0gREVGQVVMVF9LRVlXT1JEUyxcclxuKTogQ29udGVudFNlY3Rpb25bXSB7XHJcbiAgaWYgKGtleXdvcmRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIHNlY3Rpb25zO1xyXG5cclxuICByZXR1cm4gc2VjdGlvbnNcclxuICAgIC5tYXAoKHNlY3Rpb24pID0+ICh7XHJcbiAgICAgIC4uLnNlY3Rpb24sXHJcbiAgICAgIGl0ZW1zOiBzZWN0aW9uLml0ZW1zLmZpbHRlcigodGV4dCkgPT5cclxuICAgICAgICBrZXl3b3Jkcy5zb21lKChrdykgPT4gdGV4dC50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKGt3LnRvTG93ZXJDYXNlKCkpKSxcclxuICAgICAgKSxcclxuICAgIH0pKVxyXG4gICAgLmZpbHRlcigoc2VjdGlvbikgPT4gc2VjdGlvbi5pdGVtcy5sZW5ndGggPiAwKTtcclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIHZhbGlkYXRlQ29udGVudChcclxuICBlbnRyaWVzOiBDb250ZW50RW50cnlbXSxcclxuICBrZXl3b3Jkczogc3RyaW5nW10gPSBERUZBVUxUX0tFWVdPUkRTLFxyXG4pOiBzdHJpbmdbXSB7XHJcbiAgaWYgKGVudHJpZXMubGVuZ3RoID09PSAwKSByZXR1cm4gW107XHJcblxyXG4gIGNvbnN0IHNlY3Rpb25zID0gZ3JvdXBCeVNlY3Rpb25zKGVudHJpZXMpO1xyXG4gIGNvbnN0IGZpbHRlcmVkU2VjdGlvbnMgPSBmaWx0ZXJCeUtleXdvcmRzKHNlY3Rpb25zLCBrZXl3b3Jkcyk7XHJcblxyXG4gIHJldHVybiBmaWx0ZXJlZFNlY3Rpb25zLmZsYXRNYXAoKHNlY3Rpb24pID0+IHNlY3Rpb24uaXRlbXMpO1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gZXh0cmFjdEtleXdvcmRzKFxyXG4gIHRleHRzOiBzdHJpbmdbXSxcclxuICBzdG9wd29yZHM/OiBzdHJpbmdbXSxcclxuKTogc3RyaW5nW10ge1xyXG4gIGNvbnN0IGxhbmdTdG9wd29yZHMgPSBzdG9wd29yZHMgPz8gW1xyXG4gICAgLi4uZW5nLFxyXG4gICAgLi4ucG9yLFxyXG4gICAgLi4ucG9yQnIsXHJcbiAgICAuLi5zcGEsXHJcbiAgICAuLi5mcmEsXHJcbiAgXTtcclxuXHJcbiAgY29uc3QgdG9rZW5zID0gdGV4dHNcclxuICAgIC5mbGF0TWFwKCh0ZXh0KSA9PlxyXG4gICAgICB0ZXh0XHJcbiAgICAgICAgLnRvTG93ZXJDYXNlKClcclxuICAgICAgICAuc3BsaXQoL1tcXHMsLjs6IT8oKVxcW1xcXXt9XCInJ1wiXCJcXC9cXFxcfGB+QCMkJV4mKis9PD5dKy8pLFxyXG4gICAgKVxyXG4gICAgLmZpbHRlcihcclxuICAgICAgKHdvcmQpID0+XHJcbiAgICAgICAgd29yZC5sZW5ndGggPiAyICYmXHJcbiAgICAgICAgL1thLXpBLVpcXHUwMEMwLVxcdTAyNEZcXHU0ZTAwLVxcdTlmZmZdLy50ZXN0KHdvcmQpLFxyXG4gICAgKTtcclxuXHJcbiAgY29uc3QgZmlsdGVyZWQgPSByZW1vdmVTdG9wd29yZHModG9rZW5zLCBsYW5nU3RvcHdvcmRzKTtcclxuXHJcbiAgY29uc3QgZnJlcTogUmVjb3JkPHN0cmluZywgbnVtYmVyPiA9IHt9O1xyXG4gIGZvciAoY29uc3Qgd29yZCBvZiBmaWx0ZXJlZCkge1xyXG4gICAgZnJlcVt3b3JkXSA9IChmcmVxW3dvcmRdID8/IDApICsgMTtcclxuICB9XHJcblxyXG4gIHJldHVybiBPYmplY3QuZW50cmllcyhmcmVxKVxyXG4gICAgLnNvcnQoKFssIGFdLCBbLCBiXSkgPT4gYiAtIGEpXHJcbiAgICAubWFwKChbd29yZF0pID0+IHdvcmQpO1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRTdG9wUGF5bG9hZChcclxuICB1cmw6IHN0cmluZyxcclxuICBlbnRyaWVzOiBDb250ZW50RW50cnlbXSxcclxuKTogU3RvcFBheWxvYWQge1xyXG4gIGNvbnN0IHNlY3Rpb25zID0gZ3JvdXBCeVNlY3Rpb25zKGVudHJpZXMpO1xyXG4gIGNvbnN0IGFsbFRleHRzID0gc2VjdGlvbnMuZmxhdE1hcCgocykgPT4gcy5pdGVtcyk7XHJcbiAgY29uc3Qga2V5d29yZHMgPSBleHRyYWN0S2V5d29yZHMoYWxsVGV4dHMpO1xyXG5cclxuICByZXR1cm4ge1xyXG4gICAgdXJsLFxyXG4gICAgc3RvcHBlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXHJcbiAgICB0b3RhbEVsZW1lbnRzOiBlbnRyaWVzLmxlbmd0aCxcclxuICAgIHNlY3Rpb25zLFxyXG4gICAga2V5d29yZHMsXHJcbiAgfTtcclxufVxyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIGFnZ3JlZ2F0ZVBheWxvYWRzKFxyXG4gIHBheWxvYWRzOiB7IHVybDogc3RyaW5nOyBzZWN0aW9uczogQ29udGVudFNlY3Rpb25bXTsga2V5d29yZHM6IHN0cmluZ1tdIH1bXSxcclxuKTogQWdncmVnYXRlZFBheWxvYWQge1xyXG4gIGNvbnN0IHBhZ2VzOiBSZWNvcmQ8c3RyaW5nLCBQYWdlR3JvdXA+ID0ge307XHJcblxyXG4gIGZvciAoY29uc3QgcCBvZiBwYXlsb2Fkcykge1xyXG4gICAgaWYgKCFwYWdlc1twLnVybF0pIHtcclxuICAgICAgcGFnZXNbcC51cmxdID0ge1xyXG4gICAgICAgIHNlY3Rpb25zOiBbLi4ucC5zZWN0aW9uc10sXHJcbiAgICAgICAga2V5d29yZHM6IFsuLi5wLmtleXdvcmRzXSxcclxuICAgICAgfTtcclxuICAgIH0gZWxzZSB7XHJcbiAgICAgIGNvbnN0IGV4aXN0aW5nID0gcGFnZXNbcC51cmxdO1xyXG4gICAgICBleGlzdGluZy5zZWN0aW9ucy5wdXNoKC4uLnAuc2VjdGlvbnMpO1xyXG4gICAgICBjb25zdCBzZWVuID0gbmV3IFNldChleGlzdGluZy5rZXl3b3Jkcyk7XHJcbiAgICAgIGZvciAoY29uc3Qga3cgb2YgcC5rZXl3b3Jkcykge1xyXG4gICAgICAgIGlmICghc2Vlbi5oYXMoa3cpKSB7XHJcbiAgICAgICAgICBleGlzdGluZy5rZXl3b3Jkcy5wdXNoKGt3KTtcclxuICAgICAgICAgIHNlZW4uYWRkKGt3KTtcclxuICAgICAgICB9XHJcbiAgICAgIH1cclxuICAgIH1cclxuICB9XHJcblxyXG4gIHJldHVybiB7XHJcbiAgICBzdG9wcGVkQXQ6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcclxuICAgIHBhZ2VzLFxyXG4gIH07XHJcbn1cclxuIiwiaW1wb3J0IHR5cGUgeyBBZ2dyZWdhdGVkUGF5bG9hZCB9IGZyb20gXCIuL2NvbnRlbnRWYWxpZGF0b3JcIjtcclxuXHJcbmNvbnN0IEdFTUlOSV9FTkRQT0lOVCA9XHJcblx0XCJodHRwczovL2dlbmVyYXRpdmVsYW5ndWFnZS5nb29nbGVhcGlzLmNvbS92MWJldGEvbW9kZWxzXCI7XHJcbmNvbnN0IEdFTUlOSV9NT0RFTF9TVE9SQUdFX0tFWSA9IFwiYXJpYTphaS1tb2RlbFwiO1xyXG5jb25zdCBERUZBVUxUX0dFTUlOSV9NT0RFTCA9IFwiZ2VtaW5pLTMuOC1mbGFzaFwiO1xyXG5jb25zdCBMRUdBQ1lfR0VNSU5JX01PREVMUyA9IFtcclxuXHRcImdlbWluaS0yLjUtZmxhc2hcIixcclxuXHRcIm1vZGVscy9nZW1pbmktMi41LWZsYXNoXCIsXHJcbl07XHJcblxyXG5jb25zdCBNQVhfU09VUkNFX0NIQVJTID0gMjhfMDAwO1xyXG5jb25zdCBNQVhfU0VDVElPTlMgPSA4MDtcclxuY29uc3QgTUFYX0lURU1TX1BFUl9TRUNUSU9OID0gMzA7XHJcblxyXG5jb25zdCBTWVNURU1fUFJPTVBUID0gYFZvY8OqIMOpIG8gZ2VyYWRvciBkZSBjb250ZcO6ZG8gZG8gQVJJQS4gVHJhbnNmb3JtZSBvIENPTlRFw5pETyByZWNlYmlkbyBlbSBVTSBvYmpldG8gSlNPTiBkZSByZXN1bW8uXHJcblJlc3BvbmRhIEFQRU5BUyBjb20gbyBKU09OOiBzZW0gY2VyY2EgZGUgY8OzZGlnbywgc2VtIGNvbWVudMOhcmlvcywgc2VtIHRleHRvIGFudGVzIG91IGRlcG9pcy5cclxuSWRpb21hOiBwb3J0dWd1w6pzIGRvIEJyYXNpbC4gU2VqYSBmaWVsIGFvIGNvbnRlw7pkbzsgbnVuY2EgaW52ZW50ZSBmYXRvcywgbsO6bWVyb3Mgb3UgY29uY2x1c8O1ZXMuXHJcbk7Do28gdXNlIEhUTUwuIE5vcyB0ZXh0b3MgdXNlIHNvbWVudGUgbWFya2Rvd24gbcOtbmltbzogKipuZWdyaXRvKiosICppdMOhbGljbyogZSBcXGBjw7NkaWdvXFxgLlxyXG5cclxuTyBKU09OIGRldmUgc2VndWlyIGV4YXRhbWVudGUgZXN0ZSBjb250cmF0bzpcclxue1xyXG4gIFwiaWRcIjogXCJyZXNfWFhYWFhYXCIsXHJcbiAgXCJ0aXRsZVwiOiBcInN0cmluZyBhdMOpIDIwMFwiLFxyXG4gIFwiY2F0ZWdvcnlcIjogXCJzdHJpbmcgYXTDqSA4MCwgcGFkcsOjbyBHZXJhbFwiLFxyXG4gIFwiY2F0ZWdvcnlTaG9ydFwiOiBcInN0cmluZyBhdMOpIDI0XCIsXHJcbiAgXCJyZWFkTWludXRlc1wiOiBuw7ptZXJvIGludGVpcm8gZGUgMSBhIDYwMCxcclxuICBcInRhZ3NcIjogW1wiYXTDqSAxMiBzdHJpbmdzIGRlIGF0w6kgNDAgY2FyYWN0ZXJlc1wiXSxcclxuICBcImNvbG9yXCI6IFwiI1JSR0dCQlwiLFxyXG4gIFwiY3JlYXRlZEF0XCI6IFwiSVNPLTg2MDEgVVRDXCIsXHJcbiAgXCJzb3VyY2VVcmxcIjogXCJVUkwgaHR0cChzKSBlbmNvbnRyYWRhIG5hcyBmb250ZXM7IG9taXRhIHNlIG7Do28gaG91dmVyXCIsXHJcbiAgXCJzZWN0aW9uc1wiOiBbXHJcbiAgICB7XHJcbiAgICAgIFwiaGVhZGluZ1wiOiBcInN0cmluZyBhdMOpIDIwMFwiLFxyXG4gICAgICBcImJsb2Nrc1wiOiBbXHJcbiAgICAgICAgeyBcInR5cGVcIjogXCJwYXJhZ3JhcGhcIiwgXCJ0ZXh0XCI6IFwic3RyaW5nXCIgfSxcclxuICAgICAgICB7IFwidHlwZVwiOiBcImxpc3RcIiwgXCJvcmRlcmVkXCI6IHRydWUsIFwiaXRlbXNcIjogW1wic3RyaW5nXCIsIFwic3RyaW5nXCJdIH0sXHJcbiAgICAgICAgeyBcInR5cGVcIjogXCJoaWdobGlnaHRcIiwgXCJ0ZXh0XCI6IFwic3RyaW5nXCIgfVxyXG4gICAgICBdXHJcbiAgICB9XHJcbiAgXSxcclxuICBcInJvYWRtYXBcIjoge1xyXG4gICAgXCJzdGVwc1wiOiBbXHJcbiAgICAgIHsgXCJpZFwiOiBcImUxXCIsIFwidGl0bGVcIjogXCJzdHJpbmdcIiwgXCJkZXNjcmlwdGlvblwiOiBcInN0cmluZ1wiLCBcInJlc3Vtb0lkXCI6IG51bGwgfSxcclxuICAgICAgeyBcImlkXCI6IFwiZTJcIiwgXCJ0aXRsZVwiOiBcInN0cmluZ1wiLCBcImRlc2NyaXB0aW9uXCI6IFwic3RyaW5nXCIsIFwicmVzdW1vSWRcIjogbnVsbCB9XHJcbiAgICBdXHJcbiAgfSxcclxuICBcImZsYXNoY2FyZHNcIjogW1xyXG4gICAgeyBcImZcIjogXCJwZXJndW50YSBjdXJ0YVwiLCBcInZcIjogXCJyZXNwb3N0YSBkaXJldGFcIiB9XHJcbiAgXVxyXG59XHJcblxyXG5SZWdyYXM6XHJcbi0gXCJpZFwiOiB1c2UgbyBJRCBmb3JuZWNpZG8gbm8gcHJvbXB0IG91IGdlcmUgXCJyZXNfXCIgc2VndWlkbyBkZSA2IGhleGFkZWNpbWFpcy5cclxuLSBPYnJpZ2F0w7NyaW9zOiBpZCwgdGl0bGUsIHNlY3Rpb25zLiBDcmllIGRlIDMgYSA2IHNlw6fDtWVzLCBjYWRhIHVtYSBjb20gcGVsbyBtZW5vcyAxIGJsb2NvLlxyXG4tIFwic291cmNlVXJsXCI6IHVzZSB1bWEgZGFzIEZPTlRFUyBsaXN0YWRhcyBubyBwcm9tcHQ7IHNlIG5lbmh1bWEgZm9yIGh0dHAocyksIG9taXRhIG8gY2FtcG8uXHJcbi0gXCJyb2FkbWFwLnN0ZXBzXCI6IGRlIDIgYSA0IGV0YXBhcyBzZWd1aW50ZXMsIGlkcyBzZXF1ZW5jaWFpcyBlIFwicmVzdW1vSWRcIjogbnVsbCBlbSB0b2Rhcy5cclxuLSBcImZsYXNoY2FyZHNcIjogZGUgNSBhIDggY2FyZHMgY29tIFwiZlwiIGUgXCJ2XCIgcHJlZW5jaGlkb3MuXHJcbi0gXCJjcmVhdGVkQXRcIjogdXNlIG8gdmFsb3IgSVNPIGZvcm5lY2lkbyBubyBwcm9tcHQgb3UgYSBkYXRhIGF0dWFsLlxyXG4tIE7Do28gcmVwaXRhIG8gY29udGXDumRvIGRhcyBwZXJndW50YXMgbm9zIGZsYXNoY2FyZHMgY29tIGEgbWVzbWEgcmVkYcOnw6NvIGRvcyBwYXLDoWdyYWZvcy5cclxuLSBBbnRlcyBkZSByZXNwb25kZXIsIGNvbmZpcmE6IEpTT04gdsOhbGlkbywgc2VtIGNhbXBvcyBleHRyYXMsIHNlbSB2w61yZ3VsYSBmaW5hbC5gO1xyXG5cclxudHlwZSBHZW1pbmlSZXNwb25zZSA9IHtcclxuXHRjYW5kaWRhdGVzPzoge1xyXG5cdFx0Y29udGVudD86IHsgcGFydHM/OiB7IHRleHQ/OiBzdHJpbmcgfVtdIH07XHJcblx0fVtdO1xyXG5cdGVycm9yPzogeyBtZXNzYWdlPzogc3RyaW5nIH07XHJcbn07XHJcblxyXG5leHBvcnQgdHlwZSBHZW5lcmF0ZWRSZXN1bW8gPSB7XHJcblx0cmF3OiB1bmtub3duO1xyXG5cdHNvdXJjZVVybHM6IHN0cmluZ1tdO1xyXG59O1xyXG5cclxuY29uc3QgaXNIdHRwVXJsID0gKHZhbHVlOiBzdHJpbmcpOiBib29sZWFuID0+IC9eaHR0cHM/OlxcL1xcLy9pLnRlc3QodmFsdWUpO1xyXG5cclxuY29uc3QgZ2V0TW9kZWwgPSBhc3luYyAoKTogUHJvbWlzZTxzdHJpbmc+ID0+IHtcclxuXHRjb25zdCBzdG9yZWQgPSBhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuZ2V0KEdFTUlOSV9NT0RFTF9TVE9SQUdFX0tFWSk7XHJcblx0Y29uc3QgcmF3TW9kZWwgPSBzdG9yZWRbR0VNSU5JX01PREVMX1NUT1JBR0VfS0VZXTtcclxuXHRjb25zdCBtb2RlbCA9IHR5cGVvZiByYXdNb2RlbCA9PT0gXCJzdHJpbmdcIiA/IHJhd01vZGVsLnRyaW0oKSA6IFwiXCI7XHJcblxyXG5cdC8vIFZlcnPDtWVzIGFudGlnYXMgc2FsdmFyYW0gZ2VtaW5pLTIuNS1mbGFzaDsgbyBtb2RlbG8gbsOjbyBlc3TDoSBtYWlzXHJcblx0Ly8gZGlzcG9uw612ZWwgcGFyYSBub3ZvcyB1c3XDoXJpb3MsIGVudMOjbyBtaWdyYW1vcyBhdXRvbWF0aWNhbWVudGUuXHJcblx0aWYgKCFtb2RlbCB8fCBMRUdBQ1lfR0VNSU5JX01PREVMUy5pbmNsdWRlcyhtb2RlbC50b0xvd2VyQ2FzZSgpKSkge1xyXG5cdFx0cmV0dXJuIERFRkFVTFRfR0VNSU5JX01PREVMO1xyXG5cdH1cclxuXHJcblx0Ly8gTyBlbmRwb2ludCBqw6EgaW5jbHVpIG8gcHJlZml4byBcIm1vZGVscy9cIi5cclxuXHRyZXR1cm4gbW9kZWwucmVwbGFjZSgvXm1vZGVsc1xcLy9pLCBcIlwiKTtcclxufTtcclxuXHJcbmNvbnN0IGNvbXBhY3QgPSAodmFsdWU6IHN0cmluZyk6IHN0cmluZyA9PlxyXG5cdHZhbHVlLnJlcGxhY2UoL1xccysvZywgXCIgXCIpLnRyaW0oKS5zbGljZSgwLCA0XzAwMCk7XHJcblxyXG5leHBvcnQgY29uc3QgYnVpbGRTb3VyY2VUZXh0ID0gKFxyXG5cdGFnZ3JlZ2F0ZWQ6IEFnZ3JlZ2F0ZWRQYXlsb2FkLFxyXG4pOiB7IHRleHQ6IHN0cmluZzsgc291cmNlVXJsczogc3RyaW5nW10gfSA9PiB7XHJcblx0Y29uc3Qgc291cmNlVXJscyA9IE9iamVjdC5rZXlzKGFnZ3JlZ2F0ZWQucGFnZXMpLmZpbHRlcihpc0h0dHBVcmwpO1xyXG5cdGNvbnN0IHBhcnRzOiBzdHJpbmdbXSA9IFtdO1xyXG5cdGxldCB1c2VkID0gMDtcclxuXHJcblx0Zm9yIChjb25zdCBbdXJsLCBwYWdlXSBvZiBPYmplY3QuZW50cmllcyhhZ2dyZWdhdGVkLnBhZ2VzKSkge1xyXG5cdFx0aWYgKHBhcnRzLmxlbmd0aCA+PSBNQVhfU0VDVElPTlMgfHwgdXNlZCA+PSBNQVhfU09VUkNFX0NIQVJTKSBicmVhaztcclxuXHJcblx0XHRjb25zdCBsaW5lcyA9IFtgRk9OVEU6ICR7dXJsfWBdO1xyXG5cdFx0Zm9yIChjb25zdCBzZWN0aW9uIG9mIHBhZ2Uuc2VjdGlvbnMuc2xpY2UoMCwgTUFYX1NFQ1RJT05TKSkge1xyXG5cdFx0XHRpZiAodXNlZCA+PSBNQVhfU09VUkNFX0NIQVJTKSBicmVhaztcclxuXHRcdFx0Y29uc3QgaXRlbXMgPSBzZWN0aW9uLml0ZW1zXHJcblx0XHRcdFx0LmZpbHRlcigoaXRlbSkgPT4gaXRlbS50cmltKCkpXHJcblx0XHRcdFx0LnNsaWNlKDAsIE1BWF9JVEVNU19QRVJfU0VDVElPTilcclxuXHRcdFx0XHQubWFwKChpdGVtKSA9PiBgLSAke2NvbXBhY3QoaXRlbSl9YCk7XHJcblx0XHRcdGlmIChpdGVtcy5sZW5ndGggPT09IDApIGNvbnRpbnVlO1xyXG5cclxuXHRcdFx0Y29uc3QgYmxvY2sgPSBbYCMjICR7Y29tcGFjdChzZWN0aW9uLmhlYWRpbmcpIHx8IFwiQ29udGXDumRvXCJ9YCwgLi4uaXRlbXNdLmpvaW4oXHJcblx0XHRcdFx0XCJcXG5cIixcclxuXHRcdFx0KTtcclxuXHRcdFx0bGluZXMucHVzaChibG9jayk7XHJcblx0XHRcdHVzZWQgKz0gYmxvY2subGVuZ3RoO1xyXG5cdFx0fVxyXG5cclxuXHRcdGlmIChsaW5lcy5sZW5ndGggPiAxKSBwYXJ0cy5wdXNoKGxpbmVzLmpvaW4oXCJcXG5cIikpO1xyXG5cdH1cclxuXHJcblx0cmV0dXJuIHsgdGV4dDogcGFydHMuam9pbihcIlxcblxcblwiKS5zbGljZSgwLCBNQVhfU09VUkNFX0NIQVJTKSwgc291cmNlVXJscyB9O1xyXG59O1xyXG5cclxuY29uc3QgcGFyc2VKc29uT2JqZWN0ID0gKHRleHQ6IHN0cmluZyk6IHVua25vd24gPT4ge1xyXG5cdGNvbnN0IGNsZWFuID0gdGV4dFxyXG5cdFx0LnRyaW0oKVxyXG5cdFx0LnJlcGxhY2UoL15gYGAoPzpqc29uKT9cXHMqL2ksIFwiXCIpXHJcblx0XHQucmVwbGFjZSgvXFxzKmBgYCQvaSwgXCJcIik7XHJcblx0Y29uc3Qgc3RhcnQgPSBjbGVhbi5pbmRleE9mKFwie1wiKTtcclxuXHRjb25zdCBlbmQgPSBjbGVhbi5sYXN0SW5kZXhPZihcIn1cIik7XHJcblx0aWYgKHN0YXJ0ID09PSAtMSB8fCBlbmQgPD0gc3RhcnQpIHtcclxuXHRcdHRocm93IG5ldyBFcnJvcihcIkEgSUEgbsOjbyBkZXZvbHZldSB1bSBvYmpldG8gSlNPTi5cIik7XHJcblx0fVxyXG5cclxuXHR0cnkge1xyXG5cdFx0cmV0dXJuIEpTT04ucGFyc2UoY2xlYW4uc2xpY2Uoc3RhcnQsIGVuZCArIDEpKSBhcyB1bmtub3duO1xyXG5cdH0gY2F0Y2gge1xyXG5cdFx0dGhyb3cgbmV3IEVycm9yKFwiTyBKU09OIGRldm9sdmlkbyBwZWxhIElBIMOpIGludsOhbGlkby5cIik7XHJcblx0fVxyXG59O1xyXG5cclxuY29uc3QgcmVhZEdlbWluaUVycm9yID0gKHJhdzogc3RyaW5nLCBzdGF0dXM6IG51bWJlciwgdXJsOiBzdHJpbmcpOiBzdHJpbmcgPT4ge1xyXG5cdGNvbnNvbGUuZXJyb3IoXCJbQVJJQSBHZW1pbmldIEZhbGhhIG5hIGNoYW1hZGE6XCIsIHsgc3RhdHVzLCB1cmwsIGJvZHk6IHJhdyB9KTtcclxuXHR0cnkge1xyXG5cdFx0Y29uc3QgcGFyc2VkID0gSlNPTi5wYXJzZShyYXcpIGFzIEdlbWluaVJlc3BvbnNlO1xyXG5cdFx0aWYgKHBhcnNlZC5lcnJvcj8ubWVzc2FnZSkge1xyXG5cdFx0XHRyZXR1cm4gYEdlbWluaSAke3N0YXR1c306ICR7cGFyc2VkLmVycm9yLm1lc3NhZ2V9YDtcclxuXHRcdH1cclxuXHR9IGNhdGNoIHtcclxuXHRcdC8qIHJlc3Bvc3RhIHNlbSBjb3JwbyBKU09OICovXHJcblx0fVxyXG5cdHJldHVybiBgR2VtaW5pICR7c3RhdHVzfTogJHtyYXcuc2xpY2UoMCwgMzAwKSB8fCBcInNlbSBjb3JwbyBkZSBlcnJvXCJ9YDtcclxufTtcclxuXHJcbmV4cG9ydCBjb25zdCBnZW5lcmF0ZVJlc3Vtb0pzb24gPSBhc3luYyAoe1xyXG5cdGFnZ3JlZ2F0ZWQsXHJcblx0YXBpS2V5LFxyXG59OiB7XHJcblx0YWdncmVnYXRlZDogQWdncmVnYXRlZFBheWxvYWQ7XHJcblx0YXBpS2V5OiBzdHJpbmc7XHJcbn0pOiBQcm9taXNlPEdlbmVyYXRlZFJlc3Vtbz4gPT4ge1xyXG5cdGNvbnN0IHsgdGV4dCwgc291cmNlVXJscyB9ID0gYnVpbGRTb3VyY2VUZXh0KGFnZ3JlZ2F0ZWQpO1xyXG5cdGlmICghdGV4dC50cmltKCkpIHtcclxuXHRcdHRocm93IG5ldyBFcnJvcihcIk5lbmh1bSBjb250ZcO6ZG8gZm9pIGNhcHR1cmFkbyBwYXJhIGdlcmFyIG8gcmVzdW1vLlwiKTtcclxuXHR9XHJcblxyXG5cdGNvbnN0IG1vZGVsID0gYXdhaXQgZ2V0TW9kZWwoKTtcclxuXHRjb25zdCB1cmwgPSBgJHtHRU1JTklfRU5EUE9JTlR9LyR7ZW5jb2RlVVJJQ29tcG9uZW50KG1vZGVsKX06Z2VuZXJhdGVDb250ZW50YDtcclxuXHRjb25zb2xlLmxvZyhcIltBUklBIEdlbWluaV0gR2VyYW5kbyByZXN1bW8gY29tOlwiLCB7IG1vZGVsLCB1cmwgfSk7XHJcblxyXG5cdGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godXJsLCB7XHJcblx0XHRtZXRob2Q6IFwiUE9TVFwiLFxyXG5cdFx0aGVhZGVyczoge1xyXG5cdFx0XHRcIkNvbnRlbnQtVHlwZVwiOiBcImFwcGxpY2F0aW9uL2pzb25cIixcclxuXHRcdFx0XCJ4LWdvb2ctYXBpLWtleVwiOiBhcGlLZXksXHJcblx0XHR9LFxyXG5cdFx0Ym9keTogSlNPTi5zdHJpbmdpZnkoe1xyXG5cdFx0XHRzeXN0ZW1JbnN0cnVjdGlvbjogeyBwYXJ0czogW3sgdGV4dDogU1lTVEVNX1BST01QVCB9XSB9LFxyXG5cdFx0XHRjb250ZW50czogW1xyXG5cdFx0XHRcdHtcclxuXHRcdFx0XHRcdHJvbGU6IFwidXNlclwiLFxyXG5cdFx0XHRcdFx0cGFydHM6IFtcclxuXHRcdFx0XHRcdFx0e1xyXG5cdFx0XHRcdFx0XHRcdHRleHQ6XHJcblx0XHRcdFx0XHRcdFx0XHRgSUQgRE8gUkVTVU1POiByZXNfJHtjcnlwdG8ucmFuZG9tVVVJRCgpLnJlcGxhY2UoLy0vZywgXCJcIikuc2xpY2UoMCwgNil9XFxuYCArXHJcblx0XHRcdFx0XHRcdFx0XHRgREFUQSBJU086ICR7bmV3IERhdGUoKS50b0lTT1N0cmluZygpfVxcbmAgK1xyXG5cdFx0XHRcdFx0XHRcdFx0YEZPTlRFUzogJHtzb3VyY2VVcmxzLmpvaW4oXCIgfCBcIikgfHwgXCJuZW5odW1hXCJ9XFxuXFxuYCArXHJcblx0XHRcdFx0XHRcdFx0XHRgQ09OVEXDmkRPOlxcbiR7dGV4dH1gLFxyXG5cdFx0XHRcdFx0XHR9LFxyXG5cdFx0XHRcdFx0XSxcclxuXHRcdFx0XHR9LFxyXG5cdFx0XHRdLFxyXG5cdFx0XHRnZW5lcmF0aW9uQ29uZmlnOiB7XHJcblx0XHRcdFx0cmVzcG9uc2VNaW1lVHlwZTogXCJhcHBsaWNhdGlvbi9qc29uXCIsXHJcblx0XHRcdFx0dGVtcGVyYXR1cmU6IDAuMixcclxuXHRcdFx0XHRtYXhPdXRwdXRUb2tlbnM6IDhfMTkyLFxyXG5cdFx0XHR9LFxyXG5cdFx0fSksXHJcblx0fSk7XHJcblxyXG5cdGNvbnN0IHJhdyA9IGF3YWl0IHJlc3BvbnNlLnRleHQoKTtcclxuXHRpZiAoIXJlc3BvbnNlLm9rKSB7XHJcblx0XHR0aHJvdyBuZXcgRXJyb3IocmVhZEdlbWluaUVycm9yKHJhdywgcmVzcG9uc2Uuc3RhdHVzLCB1cmwpKTtcclxuXHR9XHJcblxyXG5cdGxldCBwYXJzZWQ6IEdlbWluaVJlc3BvbnNlO1xyXG5cdHRyeSB7XHJcblx0XHRwYXJzZWQgPSBKU09OLnBhcnNlKHJhdykgYXMgR2VtaW5pUmVzcG9uc2U7XHJcblx0fSBjYXRjaCB7XHJcblx0XHR0aHJvdyBuZXcgRXJyb3IoXCJOw6NvIGZvaSBwb3Nzw612ZWwgbGVyIGEgcmVzcG9zdGEgZG8gR2VtaW5pLlwiKTtcclxuXHR9XHJcblxyXG5cdGNvbnN0IG91dHB1dCA9IHBhcnNlZC5jYW5kaWRhdGVzPy5bMF0/LmNvbnRlbnQ/LnBhcnRzXHJcblx0XHQ/Lm1hcCgocGFydCkgPT4gcGFydC50ZXh0ID8/IFwiXCIpXHJcblx0XHQuam9pbihcIlwiKVxyXG5cdFx0LnRyaW0oKTtcclxuXHJcblx0aWYgKCFvdXRwdXQpIHtcclxuXHRcdHRocm93IG5ldyBFcnJvcihcIk8gR2VtaW5pIG7Do28gZGV2b2x2ZXUgY29udGXDumRvIHBhcmEgbyByZXN1bW8uXCIpO1xyXG5cdH1cclxuXHJcblx0Y29uc29sZS5sb2coXCJbQVJJQSBHZW1pbmldIFJlc3VtbyBicnV0byBkYSBJQTpcIiwgb3V0cHV0KTtcclxuXHRyZXR1cm4geyByYXc6IHBhcnNlSnNvbk9iamVjdChvdXRwdXQpLCBzb3VyY2VVcmxzIH07XHJcbn07XHJcbiIsImV4cG9ydCB0eXBlIFJlc3Vtb0Jsb2NrID1cclxuXHR8IHsgdHlwZTogXCJwYXJhZ3JhcGhcIjsgdGV4dDogc3RyaW5nIH1cclxuXHR8IHsgdHlwZTogXCJsaXN0XCI7IG9yZGVyZWQ6IGJvb2xlYW47IGl0ZW1zOiBzdHJpbmdbXSB9XHJcblx0fCB7IHR5cGU6IFwiaGlnaGxpZ2h0XCI7IHRleHQ6IHN0cmluZyB9O1xyXG5cclxuZXhwb3J0IHR5cGUgUmVzdW1vU3RlcCA9IHtcclxuXHRpZDogc3RyaW5nO1xyXG5cdHRpdGxlOiBzdHJpbmc7XHJcblx0ZGVzY3JpcHRpb246IHN0cmluZztcclxuXHRyZXN1bW9JZDogbnVsbDtcclxufTtcclxuXHJcbmV4cG9ydCB0eXBlIFJlc3Vtb0pzb24gPSB7XHJcblx0aWQ6IHN0cmluZztcclxuXHR0aXRsZTogc3RyaW5nO1xyXG5cdGNhdGVnb3J5OiBzdHJpbmc7XHJcblx0Y2F0ZWdvcnlTaG9ydDogc3RyaW5nO1xyXG5cdHJlYWRNaW51dGVzOiBudW1iZXI7XHJcblx0dGFnczogc3RyaW5nW107XHJcblx0Y29sb3I6IHN0cmluZztcclxuXHRjcmVhdGVkQXQ6IHN0cmluZztcclxuXHRzb3VyY2VVcmw/OiBzdHJpbmc7XHJcblx0c2VjdGlvbnM6IHsgaGVhZGluZzogc3RyaW5nOyBibG9ja3M6IFJlc3Vtb0Jsb2NrW10gfVtdO1xyXG5cdHJvYWRtYXA6IHsgc3RlcHM6IFJlc3Vtb1N0ZXBbXSB9O1xyXG5cdGZsYXNoY2FyZHM6IHsgZjogc3RyaW5nOyB2OiBzdHJpbmcgfVtdO1xyXG59O1xyXG5cclxuY29uc3QgaXNSZWNvcmQgPSAodmFsdWU6IHVua25vd24pOiB2YWx1ZSBpcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiA9PlxyXG5cdHR5cGVvZiB2YWx1ZSA9PT0gXCJvYmplY3RcIiAmJiB2YWx1ZSAhPT0gbnVsbCAmJiAhQXJyYXkuaXNBcnJheSh2YWx1ZSk7XHJcblxyXG5jb25zdCB0ZXh0ID0gKHZhbHVlOiB1bmtub3duLCBtYXg6IG51bWJlcik6IHN0cmluZyA9PlxyXG5cdHR5cGVvZiB2YWx1ZSA9PT0gXCJzdHJpbmdcIiA/IHZhbHVlLnRyaW0oKS5zbGljZSgwLCBtYXgpIDogXCJcIjtcclxuXHJcbmNvbnN0IGFycmF5T2YgPSAodmFsdWU6IHVua25vd24pOiB1bmtub3duW10gPT5cclxuXHRBcnJheS5pc0FycmF5KHZhbHVlKSA/IHZhbHVlIDogW107XHJcblxyXG5jb25zdCBtYWtlSWQgPSAoKTogc3RyaW5nID0+IHtcclxuXHRjb25zdCBieXRlcyA9IG5ldyBVaW50OEFycmF5KDMpO1xyXG5cdGNyeXB0by5nZXRSYW5kb21WYWx1ZXMoYnl0ZXMpO1xyXG5cdHJldHVybiBgcmVzXyR7QXJyYXkuZnJvbShieXRlcywgKGJ5dGUpID0+IGJ5dGUudG9TdHJpbmcoMTYpLnBhZFN0YXJ0KDIsIFwiMFwiKSkuam9pbihcIlwiKX1gO1xyXG59O1xyXG5cclxuY29uc3QgY2F0ZWdvcnlTaG9ydCA9IChjYXRlZ29yeTogc3RyaW5nKTogc3RyaW5nID0+XHJcblx0KGNhdGVnb3J5LnNwbGl0KC9bJiwvfOKAk+KAlC1dLylbMF0udHJpbSgpIHx8IFwiR2VyYWxcIikuc2xpY2UoMCwgMjQpO1xyXG5cclxuY29uc3QgY29sb3JGb3IgPSAoY2F0ZWdvcnk6IHN0cmluZyk6IHN0cmluZyA9PiB7XHJcblx0Y29uc3QgcGFsZXR0ZSA9IFtcclxuXHRcdFwiIzEyQjc2QVwiLFxyXG5cdFx0XCIjMkU5MEZBXCIsXHJcblx0XHRcIiM3QTVBRjhcIixcclxuXHRcdFwiI0Y3OTAwOVwiLFxyXG5cdFx0XCIjRjA0NDM4XCIsXHJcblx0XHRcIiMwNkI2RDRcIixcclxuXHRdO1xyXG5cdGxldCBoYXNoID0gMDtcclxuXHRmb3IgKGNvbnN0IGNoYXIgb2YgY2F0ZWdvcnkpIGhhc2ggPSAoaGFzaCAqIDMxICsgY2hhci5jaGFyQ29kZUF0KDApKSA+Pj4gMDtcclxuXHRyZXR1cm4gcGFsZXR0ZVtoYXNoICUgcGFsZXR0ZS5sZW5ndGhdO1xyXG59O1xyXG5cclxuY29uc3Qgbm9ybWFsaXplQmxvY2tzID0gKHZhbHVlOiB1bmtub3duKTogUmVzdW1vQmxvY2tbXSA9PiB7XHJcblx0Y29uc3QgYmxvY2tzOiBSZXN1bW9CbG9ja1tdID0gW107XHJcblxyXG5cdGZvciAoY29uc3QgcmF3IG9mIGFycmF5T2YodmFsdWUpLnNsaWNlKDAsIDUwMCkpIHtcclxuXHRcdGlmICh0eXBlb2YgcmF3ID09PSBcInN0cmluZ1wiKSB7XHJcblx0XHRcdGNvbnN0IGNvbnRlbnQgPSB0ZXh0KHJhdywgMjBfMDAwKTtcclxuXHRcdFx0aWYgKGNvbnRlbnQpIGJsb2Nrcy5wdXNoKHsgdHlwZTogXCJwYXJhZ3JhcGhcIiwgdGV4dDogY29udGVudCB9KTtcclxuXHRcdFx0Y29udGludWU7XHJcblx0XHR9XHJcblx0XHRpZiAoIWlzUmVjb3JkKHJhdykpIGNvbnRpbnVlO1xyXG5cclxuXHRcdGlmIChyYXcudHlwZSA9PT0gXCJsaXN0XCIpIHtcclxuXHRcdFx0Y29uc3QgaXRlbXMgPSBhcnJheU9mKHJhdy5pdGVtcylcclxuXHRcdFx0XHQubWFwKChpdGVtKSA9PiB0ZXh0KGl0ZW0sIDJfMDAwKSlcclxuXHRcdFx0XHQuZmlsdGVyKEJvb2xlYW4pXHJcblx0XHRcdFx0LnNsaWNlKDAsIDIwMCk7XHJcblx0XHRcdGlmIChpdGVtcy5sZW5ndGgpIHtcclxuXHRcdFx0XHRibG9ja3MucHVzaCh7IHR5cGU6IFwibGlzdFwiLCBvcmRlcmVkOiByYXcub3JkZXJlZCA9PT0gdHJ1ZSwgaXRlbXMgfSk7XHJcblx0XHRcdH1cclxuXHRcdFx0Y29udGludWU7XHJcblx0XHR9XHJcblxyXG5cdFx0Y29uc3QgY29udGVudCA9IHRleHQocmF3LnRleHQsIDIwXzAwMCk7XHJcblx0XHRpZiAoIWNvbnRlbnQpIGNvbnRpbnVlO1xyXG5cdFx0YmxvY2tzLnB1c2goe1xyXG5cdFx0XHR0eXBlOiByYXcudHlwZSA9PT0gXCJoaWdobGlnaHRcIiA/IFwiaGlnaGxpZ2h0XCIgOiBcInBhcmFncmFwaFwiLFxyXG5cdFx0XHR0ZXh0OiBjb250ZW50LFxyXG5cdFx0fSk7XHJcblx0fVxyXG5cclxuXHRyZXR1cm4gYmxvY2tzO1xyXG59O1xyXG5cclxuY29uc3Qgbm9ybWFsaXplU2VjdGlvbnMgPSAodmFsdWU6IHVua25vd24pOiBSZXN1bW9Kc29uW1wic2VjdGlvbnNcIl0gPT4ge1xyXG5cdGNvbnN0IHNlY3Rpb25zOiBSZXN1bW9Kc29uW1wic2VjdGlvbnNcIl0gPSBbXTtcclxuXHJcblx0Zm9yIChjb25zdCByYXcgb2YgYXJyYXlPZih2YWx1ZSkuc2xpY2UoMCwgMTAwKSkge1xyXG5cdFx0aWYgKCFpc1JlY29yZChyYXcpKSBjb250aW51ZTtcclxuXHRcdGNvbnN0IGJsb2NrcyA9IG5vcm1hbGl6ZUJsb2NrcyhcclxuXHRcdFx0QXJyYXkuaXNBcnJheShyYXcuYmxvY2tzKSA/IHJhdy5ibG9ja3MgOiByYXcudGV4dCxcclxuXHRcdCk7XHJcblx0XHRjb25zdCBoZWFkaW5nID0gdGV4dChyYXcuaGVhZGluZywgMjAwKTtcclxuXHRcdGlmIChoZWFkaW5nIHx8IGJsb2Nrcy5sZW5ndGgpIHNlY3Rpb25zLnB1c2goeyBoZWFkaW5nLCBibG9ja3MgfSk7XHJcblx0fVxyXG5cclxuXHRyZXR1cm4gc2VjdGlvbnM7XHJcbn07XHJcblxyXG5jb25zdCBub3JtYWxpemVTdGVwcyA9ICh2YWx1ZTogdW5rbm93bik6IFJlc3Vtb1N0ZXBbXSA9PiB7XHJcblx0Y29uc3Qgc3RlcHM6IFJlc3Vtb1N0ZXBbXSA9IFtdO1xyXG5cdGNvbnN0IHNvdXJjZSA9IGlzUmVjb3JkKHZhbHVlKSAmJiBBcnJheS5pc0FycmF5KHZhbHVlLnN0ZXBzKSA/IHZhbHVlLnN0ZXBzIDogdmFsdWU7XHJcblxyXG5cdGZvciAoY29uc3QgcmF3IG9mIGFycmF5T2Yoc291cmNlKS5zbGljZSgwLCA1MCkpIHtcclxuXHRcdGlmICghaXNSZWNvcmQocmF3KSkgY29udGludWU7XHJcblx0XHRjb25zdCB0aXRsZSA9IHRleHQocmF3LnRpdGxlLCAyMDApO1xyXG5cdFx0aWYgKCF0aXRsZSkgY29udGludWU7XHJcblx0XHRzdGVwcy5wdXNoKHtcclxuXHRcdFx0aWQ6IHRleHQocmF3LmlkLCA4MCkgfHwgYGUke3N0ZXBzLmxlbmd0aCArIDF9YCxcclxuXHRcdFx0dGl0bGUsXHJcblx0XHRcdGRlc2NyaXB0aW9uOiB0ZXh0KHJhdy5kZXNjcmlwdGlvbiwgMzAwKSxcclxuXHRcdFx0cmVzdW1vSWQ6IG51bGwsXHJcblx0XHR9KTtcclxuXHR9XHJcblxyXG5cdGNvbnN0IHVzZWQgPSBuZXcgU2V0PHN0cmluZz4oKTtcclxuXHRmb3IgKGNvbnN0IHN0ZXAgb2Ygc3RlcHMpIHtcclxuXHRcdGxldCBpZCA9IHN0ZXAuaWQgfHwgYGUke3VzZWQuc2l6ZSArIDF9YDtcclxuXHRcdHdoaWxlICh1c2VkLmhhcyhpZCkpIGlkICs9IFwiX1wiO1xyXG5cdFx0c3RlcC5pZCA9IGlkO1xyXG5cdFx0dXNlZC5hZGQoaWQpO1xyXG5cdH1cclxuXHJcblx0cmV0dXJuIHN0ZXBzO1xyXG59O1xyXG5cclxuY29uc3Qgbm9ybWFsaXplQ2FyZHMgPSAodmFsdWU6IHVua25vd24pOiBSZXN1bW9Kc29uW1wiZmxhc2hjYXJkc1wiXSA9PiB7XHJcblx0Y29uc3QgY2FyZHM6IFJlc3Vtb0pzb25bXCJmbGFzaGNhcmRzXCJdID0gW107XHJcblxyXG5cdGZvciAoY29uc3QgcmF3IG9mIGFycmF5T2YodmFsdWUpLnNsaWNlKDAsIDIwMCkpIHtcclxuXHRcdGlmICghaXNSZWNvcmQocmF3KSkgY29udGludWU7XHJcblx0XHRjb25zdCBmID0gdGV4dChyYXcuZiwgMV8wMDApO1xyXG5cdFx0Y29uc3QgdiA9IHRleHQocmF3LnYsIDNfMDAwKTtcclxuXHRcdGlmIChmICYmIHYpIGNhcmRzLnB1c2goeyBmLCB2IH0pO1xyXG5cdH1cclxuXHJcblx0cmV0dXJuIGNhcmRzO1xyXG59O1xyXG5cclxuY29uc3Qgbm9ybWFsaXplRGF0ZSA9ICh2YWx1ZTogdW5rbm93bik6IHN0cmluZyA9PiB7XHJcblx0Y29uc3QgZGF0ZSA9IG5ldyBEYXRlKHRleHQodmFsdWUsIDQwKSk7XHJcblx0cmV0dXJuIE51bWJlci5pc05hTihkYXRlLmdldFRpbWUoKSkgPyBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCkgOiBkYXRlLnRvSVNPU3RyaW5nKCk7XHJcbn07XHJcblxyXG5jb25zdCB2YWxpZFNvdXJjZVVybCA9ICh2YWx1ZTogdW5rbm93bik6IHN0cmluZyB8IHVuZGVmaW5lZCA9PiB7XHJcblx0Y29uc3QgY2FuZGlkYXRlID0gdGV4dCh2YWx1ZSwgMl8wMDApO1xyXG5cdHRyeSB7XHJcblx0XHRjb25zdCB1cmwgPSBuZXcgVVJMKGNhbmRpZGF0ZSk7XHJcblx0XHRyZXR1cm4gdXJsLnByb3RvY29sID09PSBcImh0dHA6XCIgfHwgdXJsLnByb3RvY29sID09PSBcImh0dHBzOlwiXHJcblx0XHRcdD8gdXJsLnRvU3RyaW5nKClcclxuXHRcdFx0OiB1bmRlZmluZWQ7XHJcblx0fSBjYXRjaCB7XHJcblx0XHRyZXR1cm4gdW5kZWZpbmVkO1xyXG5cdH1cclxufTtcclxuXHJcbmV4cG9ydCBjb25zdCBub3JtYWxpemVSZXN1bW8gPSAoXHJcblx0cmF3OiB1bmtub3duLFxyXG5cdHNvdXJjZVVybHM6IHN0cmluZ1tdID0gW10sXHJcbik6IFJlc3Vtb0pzb24gPT4ge1xyXG5cdGNvbnN0IGRhdGEgPSBpc1JlY29yZChyYXcpID8gcmF3IDoge307XHJcblx0Y29uc3QgY2F0ZWdvcnkgPSB0ZXh0KGRhdGEuY2F0ZWdvcnksIDgwKSB8fCBcIkdlcmFsXCI7XHJcblx0Y29uc3Qgc2VjdGlvbnMgPSBub3JtYWxpemVTZWN0aW9ucyhkYXRhLnNlY3Rpb25zKTtcclxuXHRjb25zdCBzb3VyY2VVcmwgPVxyXG5cdFx0dmFsaWRTb3VyY2VVcmwoZGF0YS5zb3VyY2VVcmwpID8/XHJcblx0XHRzb3VyY2VVcmxzLm1hcCgodXJsKSA9PiB2YWxpZFNvdXJjZVVybCh1cmwpKS5maW5kKEJvb2xlYW4pO1xyXG5cclxuXHRjb25zdCByZXN1bW86IFJlc3Vtb0pzb24gPSB7XHJcblx0XHRpZDogdGV4dChkYXRhLmlkLCAxMjApIHx8IG1ha2VJZCgpLFxyXG5cdFx0dGl0bGU6IHRleHQoZGF0YS50aXRsZSwgMjAwKSB8fCBzZWN0aW9uc1swXT8uaGVhZGluZyB8fCBcIlJlc3VtbyBBUklBXCIsXHJcblx0XHRjYXRlZ29yeSxcclxuXHRcdGNhdGVnb3J5U2hvcnQ6IHRleHQoZGF0YS5jYXRlZ29yeVNob3J0LCAyNCkgfHwgY2F0ZWdvcnlTaG9ydChjYXRlZ29yeSksXHJcblx0XHRyZWFkTWludXRlczogTWF0aC5taW4oXHJcblx0XHRcdDYwMCxcclxuXHRcdFx0TWF0aC5tYXgoMSwgTWF0aC5yb3VuZChOdW1iZXIoZGF0YS5yZWFkTWludXRlcykgfHwgMSkpLFxyXG5cdFx0KSxcclxuXHRcdHRhZ3M6IEFycmF5LmZyb20oXHJcblx0XHRcdG5ldyBTZXQoYXJyYXlPZihkYXRhLnRhZ3MpLm1hcCgodGFnKSA9PiB0ZXh0KHRhZywgNDApKS5maWx0ZXIoQm9vbGVhbikpLFxyXG5cdFx0KS5zbGljZSgwLCAxMiksXHJcblx0XHRjb2xvcjogL14jWzAtOWEtZl17Nn0kL2kudGVzdCh0ZXh0KGRhdGEuY29sb3IsIDcpKVxyXG5cdFx0XHQ/IHRleHQoZGF0YS5jb2xvciwgNylcclxuXHRcdFx0OiBjb2xvckZvcihjYXRlZ29yeSksXHJcblx0XHRjcmVhdGVkQXQ6IG5vcm1hbGl6ZURhdGUoZGF0YS5jcmVhdGVkQXQpLFxyXG5cdFx0c2VjdGlvbnM6IHNlY3Rpb25zLmxlbmd0aFxyXG5cdFx0XHQ/IHNlY3Rpb25zXHJcblx0XHRcdDogW1xyXG5cdFx0XHRcdFx0e1xyXG5cdFx0XHRcdFx0XHRoZWFkaW5nOiBcIlJlc3Vtb1wiLFxyXG5cdFx0XHRcdFx0XHRibG9ja3M6IFtcclxuXHRcdFx0XHRcdFx0XHR7XHJcblx0XHRcdFx0XHRcdFx0XHR0eXBlOiBcInBhcmFncmFwaFwiLFxyXG5cdFx0XHRcdFx0XHRcdFx0dGV4dDogdGV4dChkYXRhLmJvZHksIDIwXzAwMCkgfHwgXCJSZXN1bW8gZ2VyYWRvIHBlbGEgSUEuXCIsXHJcblx0XHRcdFx0XHRcdFx0fSxcclxuXHRcdFx0XHRcdFx0XSxcclxuXHRcdFx0XHRcdH0sXHJcblx0XHRcdFx0XSxcclxuXHRcdHJvYWRtYXA6IHsgc3RlcHM6IG5vcm1hbGl6ZVN0ZXBzKGRhdGEucm9hZG1hcCkgfSxcclxuXHRcdGZsYXNoY2FyZHM6IG5vcm1hbGl6ZUNhcmRzKGRhdGEuZmxhc2hjYXJkcyksXHJcblx0fTtcclxuXHJcblx0aWYgKHNvdXJjZVVybCkgcmVzdW1vLnNvdXJjZVVybCA9IHNvdXJjZVVybDtcclxuXHRyZXR1cm4gcmVzdW1vO1xyXG59O1xyXG4iLCJleHBvcnQgY29uc3QgQVJJQV9MT0dJTl9VUkwgPSBcImh0dHBzOi8vYXJpYS1mcm9udGVuZC1sZW1vbi52ZXJjZWwuYXBwL2xvZ2luLmh0bWxcIjtcclxuIiwiZXhwb3J0IGNvbnN0IFRPR0dMRV9NQUlOX1BBTkVMX01FU1NBR0UgPSBcIkFSSUFfVE9HR0xFX01BSU5fUEFORUxcIjtcclxuZXhwb3J0IGNvbnN0IFZJRVdFRF9DT05URU5UX01FU1NBR0UgPSBcIkFSSUFfVklFV0VEX0NPTlRFTlRcIjtcclxuZXhwb3J0IGNvbnN0IFNUQVJUX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFID0gXCJBUklBX1NUQVJUX01PTklUT1JJTkdfU0VTU0lPTlwiO1xyXG5leHBvcnQgY29uc3QgU1RPUF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRSA9IFwiQVJJQV9TVE9QX01PTklUT1JJTkdfU0VTU0lPTlwiO1xyXG5leHBvcnQgY29uc3QgR0VUX01PTklUT1JJTkdfU0VTU0lPTl9TVEFUVVNfTUVTU0FHRSA9IFwiQVJJQV9HRVRfTU9OSVRPUklOR19TRVNTSU9OX1NUQVRVU1wiO1xyXG5leHBvcnQgY29uc3QgU1RPUF9QQVlMT0FEX01FU1NBR0UgPSBcIkFSSUFfU1RPUF9QQVlMT0FEXCI7XHJcbmV4cG9ydCBjb25zdCBTVEFSVF9UUkFDS0lOR19NRVNTQUdFID0gXCJBUklBX1NUQVJUX1RSQUNLSU5HXCI7XHJcbmV4cG9ydCBjb25zdCBTVE9QX1RSQUNLSU5HX01FU1NBR0UgPSBcIkFSSUFfU1RPUF9UUkFDS0lOR1wiO1xyXG5leHBvcnQgY29uc3QgU0VORF9UQUJfUEFZTE9BRF9NRVNTQUdFID0gXCJBUklBX1NFTkRfVEFCX1BBWUxPQURcIjtcclxuZXhwb3J0IGNvbnN0IFNVTU1BUllfU1RBVFVTX01FU1NBR0UgPSBcIkFSSUFfU1VNTUFSWV9TVEFUVVNcIjtcclxuZXhwb3J0IGNvbnN0IE9QRU5fVEFCX01FU1NBR0UgPSBcIkFSSUFfT1BFTl9UQUJcIjtcclxuXHJcbmV4cG9ydCB0eXBlIFRvZ2dsZU1haW5QYW5lbE1lc3NhZ2UgPSB7XHJcblx0dHlwZTogdHlwZW9mIFRPR0dMRV9NQUlOX1BBTkVMX01FU1NBR0U7XHJcbn07XHJcblxyXG5leHBvcnQgY29uc3QgY3JlYXRlVG9nZ2xlTWFpblBhbmVsTWVzc2FnZSA9ICgpOiBUb2dnbGVNYWluUGFuZWxNZXNzYWdlID0+ICh7XHJcblx0dHlwZTogVE9HR0xFX01BSU5fUEFORUxfTUVTU0FHRSxcclxufSk7XHJcblxyXG5leHBvcnQgY29uc3QgaXNUb2dnbGVNYWluUGFuZWxNZXNzYWdlID0gKFxyXG5cdG1lc3NhZ2U6IHVua25vd24sXHJcbik6IG1lc3NhZ2UgaXMgVG9nZ2xlTWFpblBhbmVsTWVzc2FnZSA9PlxyXG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXHJcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxyXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcclxuXHRtZXNzYWdlLnR5cGUgPT09IFRPR0dMRV9NQUlOX1BBTkVMX01FU1NBR0U7XHJcblxyXG5leHBvcnQgdHlwZSBWaWV3ZWRDb250ZW50TWVzc2FnZSA9IHtcclxuXHR0eXBlOiB0eXBlb2YgVklFV0VEX0NPTlRFTlRfTUVTU0FHRTtcclxuXHR1cmw6IHN0cmluZztcclxuXHRjb250ZW50OiBzdHJpbmdbXTtcclxufTtcclxuXHJcbmV4cG9ydCBjb25zdCBjcmVhdGVWaWV3ZWRDb250ZW50TWVzc2FnZSA9IChcclxuXHR1cmw6IHN0cmluZyxcclxuXHRjb250ZW50OiBzdHJpbmdbXSxcclxuKTogVmlld2VkQ29udGVudE1lc3NhZ2UgPT4gKHtcclxuXHR0eXBlOiBWSUVXRURfQ09OVEVOVF9NRVNTQUdFLFxyXG5cdHVybCxcclxuXHRjb250ZW50LFxyXG59KTtcclxuXHJcbmV4cG9ydCBjb25zdCBpc1ZpZXdlZENvbnRlbnRNZXNzYWdlID0gKFxyXG5cdG1lc3NhZ2U6IHVua25vd24sXHJcbik6IG1lc3NhZ2UgaXMgVmlld2VkQ29udGVudE1lc3NhZ2UgPT5cclxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxyXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcclxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXHJcblx0XCJ1cmxcIiBpbiBtZXNzYWdlICYmXHJcblx0XCJjb250ZW50XCIgaW4gbWVzc2FnZSAmJlxyXG5cdG1lc3NhZ2UudHlwZSA9PT0gVklFV0VEX0NPTlRFTlRfTUVTU0FHRSAmJlxyXG5cdHR5cGVvZiBtZXNzYWdlLnVybCA9PT0gXCJzdHJpbmdcIiAmJlxyXG5cdEFycmF5LmlzQXJyYXkobWVzc2FnZS5jb250ZW50KSAmJlxyXG5cdG1lc3NhZ2UuY29udGVudC5ldmVyeSgoaXRlbSkgPT4gdHlwZW9mIGl0ZW0gPT09IFwic3RyaW5nXCIpO1xyXG5cclxudHlwZSBNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPSB7XHJcblx0dHlwZTpcclxuXHRcdHwgdHlwZW9mIFNUQVJUX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFXHJcblx0XHR8IHR5cGVvZiBTVE9QX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFXHJcblx0XHR8IHR5cGVvZiBHRVRfTU9OSVRPUklOR19TRVNTSU9OX1NUQVRVU19NRVNTQUdFO1xyXG59O1xyXG5cclxuZXhwb3J0IGNvbnN0IGNyZWF0ZVN0YXJ0TW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0gKCk6IE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9PiAoe1xyXG5cdHR5cGU6IFNUQVJUX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFLFxyXG59KTtcclxuXHJcbmV4cG9ydCBjb25zdCBjcmVhdGVTdG9wTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0gKCk6IE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9PiAoe1xyXG5cdHR5cGU6IFNUT1BfTU9OSVRPUklOR19TRVNTSU9OX01FU1NBR0UsXHJcbn0pO1xyXG5cclxuZXhwb3J0IGNvbnN0IGNyZWF0ZUdldE1vbml0b3JpbmdTZXNzaW9uU3RhdHVzTWVzc2FnZSA9ICgpOiBNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPT4gKHtcclxuXHR0eXBlOiBHRVRfTU9OSVRPUklOR19TRVNTSU9OX1NUQVRVU19NRVNTQUdFLFxyXG59KTtcclxuXHJcbmV4cG9ydCBjb25zdCBpc01vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9IChcclxuXHRtZXNzYWdlOiB1bmtub3duLFxyXG4pOiBtZXNzYWdlIGlzIE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9PlxyXG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXHJcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxyXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcclxuXHQobWVzc2FnZS50eXBlID09PSBTVEFSVF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRSB8fFxyXG5cdFx0bWVzc2FnZS50eXBlID09PSBTVE9QX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFIHx8XHJcblx0XHRtZXNzYWdlLnR5cGUgPT09IEdFVF9NT05JVE9SSU5HX1NFU1NJT05fU1RBVFVTX01FU1NBR0UpO1xyXG5cclxuZXhwb3J0IHR5cGUgU3RvcFBheWxvYWRNZXNzYWdlID0ge1xyXG5cdHR5cGU6IHR5cGVvZiBTVE9QX1BBWUxPQURfTUVTU0FHRTtcclxuXHR1cmw6IHN0cmluZztcclxuXHRzdG9wcGVkQXQ6IHN0cmluZztcclxuXHR0b3RhbEVsZW1lbnRzOiBudW1iZXI7XHJcblx0c2VjdGlvbnM6IHsgaGVhZGluZzogc3RyaW5nOyBoZWFkaW5nTGV2ZWw6IG51bWJlcjsgaXRlbXM6IHN0cmluZ1tdIH1bXTtcclxuXHRrZXl3b3Jkczogc3RyaW5nW107XHJcbn07XHJcblxyXG5leHBvcnQgY29uc3QgY3JlYXRlU3RvcFBheWxvYWRNZXNzYWdlID0gKFxyXG5cdHVybDogc3RyaW5nLFxyXG5cdHN0b3BwZWRBdDogc3RyaW5nLFxyXG5cdHRvdGFsRWxlbWVudHM6IG51bWJlcixcclxuXHRzZWN0aW9uczogeyBoZWFkaW5nOiBzdHJpbmc7IGhlYWRpbmdMZXZlbDogbnVtYmVyOyBpdGVtczogc3RyaW5nW10gfVtdLFxyXG5cdGtleXdvcmRzOiBzdHJpbmdbXSxcclxuKTogU3RvcFBheWxvYWRNZXNzYWdlID0+ICh7XHJcblx0dHlwZTogU1RPUF9QQVlMT0FEX01FU1NBR0UsXHJcblx0dXJsLFxyXG5cdHN0b3BwZWRBdCxcclxuXHR0b3RhbEVsZW1lbnRzLFxyXG5cdHNlY3Rpb25zLFxyXG5cdGtleXdvcmRzLFxyXG59KTtcclxuXHJcbmV4cG9ydCBjb25zdCBpc1N0b3BQYXlsb2FkTWVzc2FnZSA9IChcclxuXHRtZXNzYWdlOiB1bmtub3duLFxyXG4pOiBtZXNzYWdlIGlzIFN0b3BQYXlsb2FkTWVzc2FnZSA9PlxyXG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXHJcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxyXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcclxuXHRtZXNzYWdlLnR5cGUgPT09IFNUT1BfUEFZTE9BRF9NRVNTQUdFICYmXHJcblx0XCJ1cmxcIiBpbiBtZXNzYWdlICYmXHJcblx0XCJzdG9wcGVkQXRcIiBpbiBtZXNzYWdlICYmXHJcblx0XCJ0b3RhbEVsZW1lbnRzXCIgaW4gbWVzc2FnZSAmJlxyXG5cdFwic2VjdGlvbnNcIiBpbiBtZXNzYWdlICYmXHJcblx0XCJrZXl3b3Jkc1wiIGluIG1lc3NhZ2U7XHJcblxyXG5leHBvcnQgdHlwZSBTdGFydFRyYWNraW5nTWVzc2FnZSA9IHtcclxuXHR0eXBlOiB0eXBlb2YgU1RBUlRfVFJBQ0tJTkdfTUVTU0FHRTtcclxufTtcclxuXHJcbmV4cG9ydCB0eXBlIFN0b3BUcmFja2luZ01lc3NhZ2UgPSB7XHJcblx0dHlwZTogdHlwZW9mIFNUT1BfVFJBQ0tJTkdfTUVTU0FHRTtcclxufTtcclxuXHJcbmV4cG9ydCBjb25zdCBjcmVhdGVTdGFydFRyYWNraW5nTWVzc2FnZSA9ICgpOiBTdGFydFRyYWNraW5nTWVzc2FnZSA9PiAoe1xyXG5cdHR5cGU6IFNUQVJUX1RSQUNLSU5HX01FU1NBR0UsXHJcbn0pO1xyXG5cclxuZXhwb3J0IGNvbnN0IGNyZWF0ZVN0b3BUcmFja2luZ01lc3NhZ2UgPSAoKTogU3RvcFRyYWNraW5nTWVzc2FnZSA9PiAoe1xyXG5cdHR5cGU6IFNUT1BfVFJBQ0tJTkdfTUVTU0FHRSxcclxufSk7XHJcblxyXG5leHBvcnQgY29uc3QgaXNTdGFydFRyYWNraW5nTWVzc2FnZSA9IChcclxuXHRtZXNzYWdlOiB1bmtub3duLFxyXG4pOiBtZXNzYWdlIGlzIFN0YXJ0VHJhY2tpbmdNZXNzYWdlID0+XHJcblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcclxuXHRtZXNzYWdlICE9PSBudWxsICYmXHJcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxyXG5cdG1lc3NhZ2UudHlwZSA9PT0gU1RBUlRfVFJBQ0tJTkdfTUVTU0FHRTtcclxuXHJcbmV4cG9ydCBjb25zdCBpc1N0b3BUcmFja2luZ01lc3NhZ2UgPSAoXHJcblx0bWVzc2FnZTogdW5rbm93bixcclxuKTogbWVzc2FnZSBpcyBTdG9wVHJhY2tpbmdNZXNzYWdlID0+XHJcblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcclxuXHRtZXNzYWdlICE9PSBudWxsICYmXHJcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxyXG5cdG1lc3NhZ2UudHlwZSA9PT0gU1RPUF9UUkFDS0lOR19NRVNTQUdFO1xyXG5cclxuZXhwb3J0IHR5cGUgVGFiUGF5bG9hZE1lc3NhZ2UgPSB7XHJcblx0dHlwZTogdHlwZW9mIFNFTkRfVEFCX1BBWUxPQURfTUVTU0FHRTtcclxuXHR1cmw6IHN0cmluZztcclxuXHRzZWN0aW9uczogeyBoZWFkaW5nOiBzdHJpbmc7IGhlYWRpbmdMZXZlbDogbnVtYmVyOyBpdGVtczogc3RyaW5nW10gfVtdO1xyXG5cdGtleXdvcmRzOiBzdHJpbmdbXTtcclxufTtcclxuXHJcbmV4cG9ydCBjb25zdCBjcmVhdGVUYWJQYXlsb2FkTWVzc2FnZSA9IChcclxuXHR1cmw6IHN0cmluZyxcclxuXHRzZWN0aW9uczogeyBoZWFkaW5nOiBzdHJpbmc7IGhlYWRpbmdMZXZlbDogbnVtYmVyOyBpdGVtczogc3RyaW5nW10gfVtdLFxyXG5cdGtleXdvcmRzOiBzdHJpbmdbXSxcclxuKTogVGFiUGF5bG9hZE1lc3NhZ2UgPT4gKHtcclxuXHR0eXBlOiBTRU5EX1RBQl9QQVlMT0FEX01FU1NBR0UsXHJcblx0dXJsLFxyXG5cdHNlY3Rpb25zLFxyXG5cdGtleXdvcmRzLFxyXG59KTtcclxuXHJcbmV4cG9ydCBjb25zdCBpc1RhYlBheWxvYWRNZXNzYWdlID0gKFxyXG5cdG1lc3NhZ2U6IHVua25vd24sXHJcbik6IG1lc3NhZ2UgaXMgVGFiUGF5bG9hZE1lc3NhZ2UgPT5cclxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxyXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcclxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXHJcblx0bWVzc2FnZS50eXBlID09PSBTRU5EX1RBQl9QQVlMT0FEX01FU1NBR0UgJiZcclxuXHRcInVybFwiIGluIG1lc3NhZ2UgJiZcclxuXHRcInNlY3Rpb25zXCIgaW4gbWVzc2FnZSAmJlxyXG5cdFwia2V5d29yZHNcIiBpbiBtZXNzYWdlO1xyXG5cclxuZXhwb3J0IHR5cGUgU3VtbWFyeVN0YXR1cyA9IFwiZ2VuZXJhdGluZ1wiIHwgXCJzdWNjZXNzXCIgfCBcImVycm9yXCI7XHJcblxyXG5leHBvcnQgdHlwZSBTdW1tYXJ5U3RhdHVzTWVzc2FnZSA9IHtcclxuXHR0eXBlOiB0eXBlb2YgU1VNTUFSWV9TVEFUVVNfTUVTU0FHRTtcclxuXHRzdGF0dXM6IFN1bW1hcnlTdGF0dXM7XHJcblx0bWVzc2FnZTogc3RyaW5nO1xyXG5cdHJlc3Vtb0lkPzogc3RyaW5nO1xyXG59O1xyXG5cclxuZXhwb3J0IGNvbnN0IGNyZWF0ZVN1bW1hcnlTdGF0dXNNZXNzYWdlID0gKFxyXG5cdHN0YXR1czogU3VtbWFyeVN0YXR1cyxcclxuXHRtZXNzYWdlOiBzdHJpbmcsXHJcblx0cmVzdW1vSWQ/OiBzdHJpbmcsXHJcbik6IFN1bW1hcnlTdGF0dXNNZXNzYWdlID0+ICh7XHJcblx0dHlwZTogU1VNTUFSWV9TVEFUVVNfTUVTU0FHRSxcclxuXHRzdGF0dXMsXHJcblx0bWVzc2FnZSxcclxuXHQuLi4ocmVzdW1vSWQgPyB7IHJlc3Vtb0lkIH0gOiB7fSksXHJcbn0pO1xyXG5cclxuZXhwb3J0IGNvbnN0IGlzU3VtbWFyeVN0YXR1c01lc3NhZ2UgPSAoXHJcblx0bWVzc2FnZTogdW5rbm93bixcclxuKTogbWVzc2FnZSBpcyBTdW1tYXJ5U3RhdHVzTWVzc2FnZSA9PlxyXG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXHJcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxyXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcclxuXHRtZXNzYWdlLnR5cGUgPT09IFNVTU1BUllfU1RBVFVTX01FU1NBR0UgJiZcclxuXHRcInN0YXR1c1wiIGluIG1lc3NhZ2UgJiZcclxuXHQobWVzc2FnZS5zdGF0dXMgPT09IFwiZ2VuZXJhdGluZ1wiIHx8XHJcblx0XHRtZXNzYWdlLnN0YXR1cyA9PT0gXCJzdWNjZXNzXCIgfHxcclxuXHRcdG1lc3NhZ2Uuc3RhdHVzID09PSBcImVycm9yXCIpICYmXHJcblx0XCJtZXNzYWdlXCIgaW4gbWVzc2FnZSAmJlxyXG5cdHR5cGVvZiBtZXNzYWdlLm1lc3NhZ2UgPT09IFwic3RyaW5nXCI7XHJcblxyXG5leHBvcnQgY29uc3QgaXNHZXRNb25pdG9yaW5nU2Vzc2lvblN0YXR1c01lc3NhZ2UgPSAoXHJcblx0bWVzc2FnZTogdW5rbm93bixcclxuKTogYm9vbGVhbiA9PlxyXG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXHJcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxyXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcclxuXHRtZXNzYWdlLnR5cGUgPT09IEdFVF9NT05JVE9SSU5HX1NFU1NJT05fU1RBVFVTX01FU1NBR0U7XHJcblxyXG5leHBvcnQgY29uc3QgaXNTdGFydE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9IChcclxuXHRtZXNzYWdlOiB1bmtub3duLFxyXG4pOiBib29sZWFuID0+XHJcblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcclxuXHRtZXNzYWdlICE9PSBudWxsICYmXHJcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxyXG5cdG1lc3NhZ2UudHlwZSA9PT0gU1RBUlRfTU9OSVRPUklOR19TRVNTSU9OX01FU1NBR0U7XHJcblxyXG5leHBvcnQgY29uc3QgaXNTdG9wTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0gKFxyXG5cdG1lc3NhZ2U6IHVua25vd24sXHJcbik6IGJvb2xlYW4gPT5cclxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxyXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcclxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXHJcblx0bWVzc2FnZS50eXBlID09PSBTVE9QX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFO1xyXG5cclxuZXhwb3J0IHR5cGUgT3BlblRhYk1lc3NhZ2UgPSB7XHJcblx0dHlwZTogdHlwZW9mIE9QRU5fVEFCX01FU1NBR0U7XHJcblx0dXJsOiBzdHJpbmc7XHJcbn07XHJcblxyXG5leHBvcnQgY29uc3QgY3JlYXRlT3BlblRhYk1lc3NhZ2UgPSAodXJsOiBzdHJpbmcpOiBPcGVuVGFiTWVzc2FnZSA9PiAoe1xyXG5cdHR5cGU6IE9QRU5fVEFCX01FU1NBR0UsXHJcblx0dXJsLFxyXG59KTtcclxuXHJcbmV4cG9ydCBjb25zdCBpc09wZW5UYWJNZXNzYWdlID0gKFxyXG5cdG1lc3NhZ2U6IHVua25vd24sXHJcbik6IG1lc3NhZ2UgaXMgT3BlblRhYk1lc3NhZ2UgPT5cclxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxyXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcclxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXHJcblx0XCJ1cmxcIiBpbiBtZXNzYWdlICYmXHJcblx0bWVzc2FnZS50eXBlID09PSBPUEVOX1RBQl9NRVNTQUdFICYmXHJcblx0dHlwZW9mIG1lc3NhZ2UudXJsID09PSBcInN0cmluZ1wiICYmXHJcblx0bWVzc2FnZS51cmwudHJpbSgpLmxlbmd0aCA+IDA7XHJcbiIsImltcG9ydCB7IEFQSV9LRVlfU1RPUkFHRV9LRVkgfSBmcm9tIFwiLi4vc3JjL2NvbnRlbnQvQXBpX0tleV9NYW5hZ2VyXCI7XHJcbmltcG9ydCB7IEFVVEhfVE9LRU5fS0VZIH0gZnJvbSBcIi4uL3NyYy9jb250ZW50L0F1dGhNYW5hZ2VyXCI7XHJcbmltcG9ydCB7IGFnZ3JlZ2F0ZVBheWxvYWRzIH0gZnJvbSBcIi4uL3NyYy9jb250ZW50L2NvbnRlbnRWYWxpZGF0b3JcIjtcclxuaW1wb3J0IHsgZ2VuZXJhdGVSZXN1bW9Kc29uIH0gZnJvbSBcIi4uL3NyYy9jb250ZW50L0FpU3VtbWFyeVNlcnZpY2VcIjtcclxuaW1wb3J0IHtcclxuXHRub3JtYWxpemVSZXN1bW8sXHJcblx0dHlwZSBSZXN1bW9Kc29uLFxyXG59IGZyb20gXCIuLi9zcmMvY29udGVudC9zdW1tYXJ5Tm9ybWFsaXplclwiO1xyXG5pbXBvcnQgeyBBUklBX0xPR0lOX1VSTCB9IGZyb20gXCIuLi9zcmMvY29udGVudC91cmxzXCI7XHJcbmltcG9ydCB7XHJcblx0Y3JlYXRlU3RhcnRUcmFja2luZ01lc3NhZ2UsXHJcblx0Y3JlYXRlU3RvcFRyYWNraW5nTWVzc2FnZSxcclxuXHRjcmVhdGVTdW1tYXJ5U3RhdHVzTWVzc2FnZSxcclxuXHRjcmVhdGVUb2dnbGVNYWluUGFuZWxNZXNzYWdlLFxyXG5cdGlzR2V0TW9uaXRvcmluZ1Nlc3Npb25TdGF0dXNNZXNzYWdlLFxyXG5cdGlzT3BlblRhYk1lc3NhZ2UsXHJcblx0aXNTdGFydE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSxcclxuXHRpc1N0b3BNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UsXHJcblx0aXNTdG9wUGF5bG9hZE1lc3NhZ2UsXHJcblx0aXNUYWJQYXlsb2FkTWVzc2FnZSxcclxuXHRpc1ZpZXdlZENvbnRlbnRNZXNzYWdlLFxyXG59IGZyb20gXCIuLi9zcmMvY29udGVudC9tZXNzYWdlc1wiO1xyXG5cclxuY29uc3QgUkVTVU1PU19BUElfVVJMID0gXCJodHRwczovL2FyaWEtYmFja2VuZC1vYmRtLm9ucmVuZGVyLmNvbS9hcGkvcmVzdW1vc1wiO1xyXG5jb25zdCBTRVNTSU9OX0VNQUlMX0tFWSA9IFwiYXJpYTpzZXNzaW9uLWVtYWlsXCI7XHJcbmNvbnN0IE1PTklUT1JJTkdfQUNUSVZFX0tFWSA9IFwiYXJpYTptb25pdG9yaW5nLWFjdGl2ZVwiO1xyXG5jb25zdCBWSUVXRURfQ09OVEVOVF9TVE9SQUdFX0tFWSA9IFwiYXJpYTp2aWV3ZWQtY29udGVudFwiO1xyXG5jb25zdCBTRVNTSU9OX1BBWUxPQURTX0tFWSA9IFwiYXJpYTpzZXNzaW9uLXBheWxvYWRzXCI7XHJcbmNvbnN0IE1BWF9QQUdFUyA9IDI1O1xyXG5jb25zdCBNQVhfQkxPQ0tTX1BFUl9QQUdFID0gNTAwO1xyXG5jb25zdCBNQVhfU0VTU0lPTl9QQVlMT0FEUyA9IDYwO1xyXG5jb25zdCBGSU5BTElaRV9ERUxBWV9NUyA9IDJfNTAwO1xyXG5cclxudHlwZSBWaWV3ZWRQYWdlID0ge1xyXG5cdHVybDogc3RyaW5nO1xyXG5cdHVwZGF0ZWRBdDogc3RyaW5nO1xyXG5cdGNvbnRlbnQ6IHN0cmluZ1tdO1xyXG59O1xyXG5cclxudHlwZSBWaWV3ZWRDb250ZW50U3RvcmFnZSA9IFJlY29yZDxzdHJpbmcsIFZpZXdlZFBhZ2U+O1xyXG5cclxudHlwZSBUYWJQYXlsb2FkID0ge1xyXG5cdHVybDogc3RyaW5nO1xyXG5cdHNlY3Rpb25zOiB7IGhlYWRpbmc6IHN0cmluZzsgaGVhZGluZ0xldmVsOiBudW1iZXI7IGl0ZW1zOiBzdHJpbmdbXSB9W107XHJcblx0a2V5d29yZHM6IHN0cmluZ1tdO1xyXG59O1xyXG5cclxubGV0IGlzTW9uaXRvcmluZ0FjdGl2ZSA9IGZhbHNlO1xyXG5sZXQgaXNGaW5hbGl6aW5nID0gZmFsc2U7XHJcbmxldCBjb2xsZWN0ZWRQYXlsb2FkczogVGFiUGF5bG9hZFtdID0gW107XHJcblxyXG5jb25zdCBwZXJzaXN0TW9uaXRvcmluZ0FjdGl2ZSA9IGFzeW5jIChhY3RpdmU6IGJvb2xlYW4pID0+IHtcclxuXHRpc01vbml0b3JpbmdBY3RpdmUgPSBhY3RpdmU7XHJcblx0YXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLnNldCh7IFtNT05JVE9SSU5HX0FDVElWRV9LRVldOiBhY3RpdmUgfSk7XHJcbn07XHJcblxyXG5jb25zdCBicm9hZGNhc3RUb0FsbFRhYnMgPSBhc3luYyAobWVzc2FnZTogdW5rbm93bikgPT4ge1xyXG5cdGNvbnN0IHRhYnMgPSBhd2FpdCBicm93c2VyLnRhYnMucXVlcnkoe30pO1xyXG5cdGZvciAoY29uc3QgdGFiIG9mIHRhYnMpIHtcclxuXHRcdGlmICghdGFiLmlkKSBjb250aW51ZTtcclxuXHRcdGJyb3dzZXIudGFicy5zZW5kTWVzc2FnZSh0YWIuaWQsIG1lc3NhZ2UpLmNhdGNoKCgpID0+IHtcclxuXHRcdFx0Ly8gVGFiIGRvZXMgbm90IHN1cHBvcnQgY29udGVudCBzY3JpcHRcclxuXHRcdH0pO1xyXG5cdH1cclxufTtcclxuXHJcbmNvbnN0IHJlcG9ydFN0YXR1cyA9IGFzeW5jIChcclxuXHRzdGF0dXM6IFwiZ2VuZXJhdGluZ1wiIHwgXCJzdWNjZXNzXCIgfCBcImVycm9yXCIsXHJcblx0bWVzc2FnZTogc3RyaW5nLFxyXG5cdHJlc3Vtb0lkPzogc3RyaW5nLFxyXG4pID0+IHtcclxuXHRhd2FpdCBicm9hZGNhc3RUb0FsbFRhYnMoY3JlYXRlU3VtbWFyeVN0YXR1c01lc3NhZ2Uoc3RhdHVzLCBtZXNzYWdlLCByZXN1bW9JZCkpO1xyXG59O1xyXG5cclxuY29uc3Qgc2F2ZVZpZXdlZENvbnRlbnQgPSBhc3luYyAodXJsOiBzdHJpbmcsIGNvbnRlbnQ6IHN0cmluZ1tdKSA9PiB7XHJcblx0Y29uc3Qgc3RvcmVkID0gYXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLmdldChWSUVXRURfQ09OVEVOVF9TVE9SQUdFX0tFWSk7XHJcblx0Y29uc3QgcGFnZXMgPSAoc3RvcmVkW1ZJRVdFRF9DT05URU5UX1NUT1JBR0VfS0VZXSA/PyB7fSkgYXMgVmlld2VkQ29udGVudFN0b3JhZ2U7XHJcblx0Y29uc3QgY3VycmVudCA9IHBhZ2VzW3VybF0gPz8geyB1cmwsIHVwZGF0ZWRBdDogXCJcIiwgY29udGVudDogW10gfTtcclxuXHRjb25zdCBrbm93bkNvbnRlbnQgPSBuZXcgU2V0KGN1cnJlbnQuY29udGVudCk7XHJcblxyXG5cdGZvciAoY29uc3QgYmxvY2sgb2YgY29udGVudCkge1xyXG5cdFx0aWYgKGJsb2NrKSBrbm93bkNvbnRlbnQuYWRkKGJsb2NrKTtcclxuXHR9XHJcblxyXG5cdHBhZ2VzW3VybF0gPSB7XHJcblx0XHR1cmwsXHJcblx0XHR1cGRhdGVkQXQ6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcclxuXHRcdGNvbnRlbnQ6IFsuLi5rbm93bkNvbnRlbnRdLnNsaWNlKC1NQVhfQkxPQ0tTX1BFUl9QQUdFKSxcclxuXHR9O1xyXG5cclxuXHRjb25zdCBwYWdlRW50cmllcyA9IE9iamVjdC5lbnRyaWVzKHBhZ2VzKS5zb3J0KFxyXG5cdFx0KFssIGZpcnN0XSwgWywgc2Vjb25kXSkgPT5cclxuXHRcdFx0bmV3IERhdGUoc2Vjb25kLnVwZGF0ZWRBdCkuZ2V0VGltZSgpIC0gbmV3IERhdGUoZmlyc3QudXBkYXRlZEF0KS5nZXRUaW1lKCksXHJcblx0KTtcclxuXHRhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuc2V0KHtcclxuXHRcdFtWSUVXRURfQ09OVEVOVF9TVE9SQUdFX0tFWV06IE9iamVjdC5mcm9tRW50cmllcyhwYWdlRW50cmllcy5zbGljZSgwLCBNQVhfUEFHRVMpKSxcclxuXHR9KTtcclxufTtcclxuXHJcbmNvbnN0IHBlcnNpc3RQYXlsb2FkcyA9IGFzeW5jIChwYXlsb2FkczogVGFiUGF5bG9hZFtdKSA9PiB7XHJcblx0YXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLnNldCh7IFtTRVNTSU9OX1BBWUxPQURTX0tFWV06IHBheWxvYWRzIH0pO1xyXG59O1xyXG5cclxuY29uc3QgcmVhZFBlcnNpc3RlZFBheWxvYWRzID0gYXN5bmMgKCk6IFByb21pc2U8VGFiUGF5bG9hZFtdPiA9PiB7XHJcblx0Y29uc3Qgc3RvcmVkID0gYXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLmdldChTRVNTSU9OX1BBWUxPQURTX0tFWSk7XHJcblx0cmV0dXJuIChzdG9yZWRbU0VTU0lPTl9QQVlMT0FEU19LRVldID8/IFtdKSBhcyBUYWJQYXlsb2FkW107XHJcbn07XHJcblxyXG5jb25zdCBjbGVhclBlcnNpc3RlZFBheWxvYWRzID0gYXN5bmMgKCkgPT4ge1xyXG5cdGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5yZW1vdmUoU0VTU0lPTl9QQVlMT0FEU19LRVkpO1xyXG59O1xyXG5cclxuY29uc3QgY29sbGVjdFBheWxvYWQgPSAocGF5bG9hZDogVGFiUGF5bG9hZCkgPT4ge1xyXG5cdGNvbGxlY3RlZFBheWxvYWRzID0gWy4uLmNvbGxlY3RlZFBheWxvYWRzLCBwYXlsb2FkXS5zbGljZSgtTUFYX1NFU1NJT05fUEFZTE9BRFMpO1xyXG5cdHZvaWQgcGVyc2lzdFBheWxvYWRzKGNvbGxlY3RlZFBheWxvYWRzKTtcclxufTtcclxuXHJcbmNvbnN0IHJlYWRBcGlFcnJvciA9IChyYXc6IHN0cmluZywgc3RhdHVzOiBudW1iZXIpOiBzdHJpbmcgPT4ge1xyXG5cdHRyeSB7XHJcblx0XHRjb25zdCBib2R5ID0gSlNPTi5wYXJzZShyYXcpIGFzIHtcclxuXHRcdFx0ZXJybz86IHN0cmluZztcclxuXHRcdFx0bWVzc2FnZT86IHN0cmluZztcclxuXHRcdFx0ZXJyb3I/OiBzdHJpbmc7XHJcblx0XHR9O1xyXG5cdFx0cmV0dXJuIGJvZHkuZXJybyA/PyBib2R5Lm1lc3NhZ2UgPz8gYm9keS5lcnJvciA/PyBgc3RhdHVzICR7c3RhdHVzfWA7XHJcblx0fSBjYXRjaCB7XHJcblx0XHRyZXR1cm4gYHN0YXR1cyAke3N0YXR1c306ICR7cmF3LnNsaWNlKDAsIDMwMCkgfHwgXCJzZW0gY29ycG8gZGUgZXJyb1wifWA7XHJcblx0fVxyXG59O1xyXG5cclxuY29uc3Qgc2F2ZVJlc3VtbyA9IGFzeW5jIChcclxuXHRyZXN1bW86IFJlc3Vtb0pzb24sXHJcblx0ZW1haWw6IHN0cmluZyxcclxuXHR0b2tlbjogc3RyaW5nIHwgbnVsbCxcclxuKSA9PiB7XHJcblx0Y29uc3QgaGVhZGVyczogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHsgXCJDb250ZW50LVR5cGVcIjogXCJhcHBsaWNhdGlvbi9qc29uXCIgfTtcclxuXHRpZiAodG9rZW4pIGhlYWRlcnMuQXV0aG9yaXphdGlvbiA9IGBCZWFyZXIgJHt0b2tlbn1gO1xyXG5cclxuXHRjb25zdCByZXNwb25zZSA9IGF3YWl0IGZldGNoKFJFU1VNT1NfQVBJX1VSTCwge1xyXG5cdFx0bWV0aG9kOiBcIlBPU1RcIixcclxuXHRcdGhlYWRlcnMsXHJcblx0XHRib2R5OiBKU09OLnN0cmluZ2lmeSh7IGVtYWlsLCByZXN1bW8gfSksXHJcblx0fSk7XHJcblxyXG5cdGNvbnN0IHJhdyA9IGF3YWl0IHJlc3BvbnNlLnRleHQoKTtcclxuXHRjb25zb2xlLmxvZyhcIltBUklBIEJhY2tlbmRdIFBPU1QgL2FwaS9yZXN1bW9zOlwiLCB7XHJcblx0XHRzdGF0dXM6IHJlc3BvbnNlLnN0YXR1cyxcclxuXHRcdGJvZHk6IHJhdy5zbGljZSgwLCAxXzAwMCksXHJcblx0fSk7XHJcblxyXG5cdGlmICghcmVzcG9uc2Uub2spIHtcclxuXHRcdHRocm93IG5ldyBFcnJvcihgQmFja2VuZCAvYXBpL3Jlc3Vtb3M6ICR7cmVhZEFwaUVycm9yKHJhdywgcmVzcG9uc2Uuc3RhdHVzKX1gKTtcclxuXHR9XHJcbn07XHJcblxyXG5jb25zdCBmaW5hbGl6ZVNlc3Npb24gPSBhc3luYyAoKSA9PiB7XHJcblx0aWYgKGlzRmluYWxpemluZykgcmV0dXJuO1xyXG5cdGlzRmluYWxpemluZyA9IHRydWU7XHJcblx0YXdhaXQgcmVwb3J0U3RhdHVzKFwiZ2VuZXJhdGluZ1wiLCBcIkdlcmFuZG8gcmVzdW1vIGNvbSBhIElB4oCmXCIpO1xyXG5cclxuXHRsZXQgcGVuZGluZ1BheWxvYWRzOiBUYWJQYXlsb2FkW10gPSBbXTtcclxuXHR0cnkge1xyXG5cdFx0Ly8gRMOhIHRlbXBvIMOgcyBhYmFzIGRlIGVudHJlZ2FyZW0gbyBwYXlsb2FkIGZpbmFsIGRpc3BhcmFkbyBwZWxvIFN0b3AuXHJcblx0XHRhd2FpdCBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCBGSU5BTElaRV9ERUxBWV9NUykpO1xyXG5cclxuXHRcdGNvbnN0IHBlcnNpc3RlZCA9IGF3YWl0IHJlYWRQZXJzaXN0ZWRQYXlsb2FkcygpO1xyXG5cdFx0Y29uc3QgYWxsUGF5bG9hZHMgPSBbLi4ucGVyc2lzdGVkLCAuLi5jb2xsZWN0ZWRQYXlsb2Fkc10uc2xpY2UoXHJcblx0XHRcdC1NQVhfU0VTU0lPTl9QQVlMT0FEUyxcclxuXHRcdCk7XHJcblx0XHRwZW5kaW5nUGF5bG9hZHMgPSBhbGxQYXlsb2FkcztcclxuXHRcdGNvbGxlY3RlZFBheWxvYWRzID0gW107XHJcblx0XHRhd2FpdCBjbGVhclBlcnNpc3RlZFBheWxvYWRzKCk7XHJcblxyXG5cdFx0aWYgKGFsbFBheWxvYWRzLmxlbmd0aCA9PT0gMCkge1xyXG5cdFx0XHRhd2FpdCByZXBvcnRTdGF0dXMoXCJlcnJvclwiLCBcIk5lbmh1bSBjb250ZcO6ZG8gZm9pIGNhcHR1cmFkbyBwYXJhIGdlcmFyIG8gcmVzdW1vLlwiKTtcclxuXHRcdFx0cmV0dXJuO1xyXG5cdFx0fVxyXG5cclxuXHRcdGNvbnN0IHN0b3JlZCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoW1xyXG5cdFx0XHRBUElfS0VZX1NUT1JBR0VfS0VZLFxyXG5cdFx0XHRBVVRIX1RPS0VOX0tFWSxcclxuXHRcdFx0U0VTU0lPTl9FTUFJTF9LRVksXHJcblx0XHRdKTtcclxuXHRcdGNvbnN0IGFwaUtleSA9IHN0b3JlZFtBUElfS0VZX1NUT1JBR0VfS0VZXTtcclxuXHRcdGNvbnN0IHJhd1Rva2VuID0gc3RvcmVkW0FVVEhfVE9LRU5fS0VZXTtcclxuXHRcdGNvbnN0IHRva2VuID0gdHlwZW9mIHJhd1Rva2VuID09PSBcInN0cmluZ1wiICYmIHJhd1Rva2VuLnRyaW0oKSA/IHJhd1Rva2VuLnRyaW0oKSA6IG51bGw7XHJcblx0XHRjb25zdCBlbWFpbCA9IHN0b3JlZFtTRVNTSU9OX0VNQUlMX0tFWV07XHJcblxyXG5cdFx0aWYgKHR5cGVvZiBhcGlLZXkgIT09IFwic3RyaW5nXCIgfHwgIWFwaUtleS50cmltKCkpIHtcclxuXHRcdFx0YXdhaXQgcGVyc2lzdFBheWxvYWRzKGFsbFBheWxvYWRzKTtcclxuXHRcdFx0YXdhaXQgcmVwb3J0U3RhdHVzKFxyXG5cdFx0XHRcdFwiZXJyb3JcIixcclxuXHRcdFx0XHRcIkNhZGFzdHJlIHVtYSBjaGF2ZSBkZSBBUEkgZG8gR2VtaW5pIG5hcyBjb25maWd1cmHDp8O1ZXMuXCIsXHJcblx0XHRcdCk7XHJcblx0XHRcdHJldHVybjtcclxuXHRcdH1cclxuXHRcdGlmICghdG9rZW4gJiYgKHR5cGVvZiBlbWFpbCAhPT0gXCJzdHJpbmdcIiB8fCAhZW1haWwudHJpbSgpKSkge1xyXG5cdFx0XHRhd2FpdCBwZXJzaXN0UGF5bG9hZHMoYWxsUGF5bG9hZHMpO1xyXG5cdFx0XHRhd2FpdCByZXBvcnRTdGF0dXMoXCJlcnJvclwiLCBcIkZhw6dhIGxvZ2luIG5hcyBjb25maWd1cmHDp8O1ZXMgcGFyYSBzYWx2YXIgbyByZXN1bW8uXCIpO1xyXG5cdFx0XHRyZXR1cm47XHJcblx0XHR9XHJcblxyXG5cdFx0Y29uc3QgYWdncmVnYXRlZCA9IGFnZ3JlZ2F0ZVBheWxvYWRzKGFsbFBheWxvYWRzKTtcclxuXHRcdGNvbnN0IGdlbmVyYXRlZCA9IGF3YWl0IGdlbmVyYXRlUmVzdW1vSnNvbih7XHJcblx0XHRcdGFnZ3JlZ2F0ZWQsXHJcblx0XHRcdGFwaUtleTogYXBpS2V5LnRyaW0oKSxcclxuXHRcdH0pO1xyXG5cdFx0Y29uc3QgcmVzdW1vID0gbm9ybWFsaXplUmVzdW1vKGdlbmVyYXRlZC5yYXcsIGdlbmVyYXRlZC5zb3VyY2VVcmxzKTtcclxuXHRcdGNvbnNvbGUubG9nKFxyXG5cdFx0XHRcIltBUklBXSBSZXN1bW8gZ2VyYWRvIHBlbGEgSUE6XCIsXHJcblx0XHRcdEpTT04uc3RyaW5naWZ5KHJlc3VtbywgbnVsbCwgMiksXHJcblx0XHQpO1xyXG5cdFx0YXdhaXQgc2F2ZVJlc3VtbyhcclxuXHRcdFx0cmVzdW1vLFxyXG5cdFx0XHR0eXBlb2YgZW1haWwgPT09IFwic3RyaW5nXCIgPyBlbWFpbC50cmltKCkgOiBcIlwiLFxyXG5cdFx0XHR0b2tlbixcclxuXHRcdCk7XHJcblxyXG5cdFx0YXdhaXQgcmVwb3J0U3RhdHVzKFxyXG5cdFx0XHRcInN1Y2Nlc3NcIixcclxuXHRcdFx0YFJlc3VtbyBzYWx2bzogJHtyZXN1bW8udGl0bGV9YCxcclxuXHRcdFx0cmVzdW1vLmlkLFxyXG5cdFx0KTtcclxuXHR9IGNhdGNoIChlcnJvcikge1xyXG5cdFx0Y29uc3QgZGV0YWlsID0gZXJyb3IgaW5zdGFuY2VvZiBFcnJvciA/IGVycm9yLm1lc3NhZ2UgOiBTdHJpbmcoZXJyb3IpO1xyXG5cdFx0Y29uc29sZS5lcnJvcihcIkFSSUEgZmluYWxpemUgc2Vzc2lvbiBlcnJvcjpcIiwge1xyXG5cdFx0XHRtZXNzYWdlOiBkZXRhaWwsXHJcblx0XHRcdHN0YWNrOiBlcnJvciBpbnN0YW5jZW9mIEVycm9yID8gZXJyb3Iuc3RhY2sgOiB1bmRlZmluZWQsXHJcblx0XHR9KTtcclxuXHRcdGlmIChwZW5kaW5nUGF5bG9hZHMubGVuZ3RoKSBhd2FpdCBwZXJzaXN0UGF5bG9hZHMocGVuZGluZ1BheWxvYWRzKTtcclxuXHRcdGF3YWl0IHJlcG9ydFN0YXR1cyhcImVycm9yXCIsIGBGYWxoYSBhbyBnZXJhciBvIHJlc3VtbzogJHtkZXRhaWx9YC5zbGljZSgwLCAzMDApKTtcclxuXHR9IGZpbmFsbHkge1xyXG5cdFx0aXNGaW5hbGl6aW5nID0gZmFsc2U7XHJcblx0fVxyXG59O1xyXG5cclxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQmFja2dyb3VuZCgoKSA9PiB7XHJcblx0dm9pZCBicm93c2VyLnN0b3JhZ2UubG9jYWwuZ2V0KE1PTklUT1JJTkdfQUNUSVZFX0tFWSkudGhlbigocmVzdWx0KSA9PiB7XHJcblx0XHRpc01vbml0b3JpbmdBY3RpdmUgPSByZXN1bHRbTU9OSVRPUklOR19BQ1RJVkVfS0VZXSA9PT0gdHJ1ZTtcclxuXHR9KTtcclxuXHJcblx0YnJvd3Nlci5hY3Rpb24ub25DbGlja2VkLmFkZExpc3RlbmVyKCh0YWIpID0+IHtcclxuXHRcdGlmICghdGFiLmlkKSByZXR1cm47XHJcblxyXG5cdFx0YnJvd3Nlci50YWJzLnNlbmRNZXNzYWdlKHRhYi5pZCwgY3JlYXRlVG9nZ2xlTWFpblBhbmVsTWVzc2FnZSgpKS5jYXRjaCgoKSA9PiB7XHJcblx0XHRcdC8vIFDDoWdpbmFzIGRvIG5hdmVnYWRvciBlIG91dHJhcyBVUkxzIHJlc3RyaXRhcyBuw6NvIGFjZWl0YW0gY29udGVudCBzY3JpcHRzLlxyXG5cdFx0fSk7XHJcblx0fSk7XHJcblxyXG5cdGJyb3dzZXIucnVudGltZS5vbk1lc3NhZ2UuYWRkTGlzdGVuZXIoYXN5bmMgKG1lc3NhZ2UsIHNlbmRlcikgPT4ge1xyXG5cdFx0aWYgKGlzR2V0TW9uaXRvcmluZ1Nlc3Npb25TdGF0dXNNZXNzYWdlKG1lc3NhZ2UpKSB7XHJcblx0XHRcdC8vIEzDqiBkaXJldG8gZG8gc3RvcmFnZTogbyBzZXJ2aWNlIHdvcmtlciBwb2RlIHRlciByZWluaWNpYWRvIGUgb1xyXG5cdFx0XHQvLyBjYWNoZSBlbSBtZW3Ds3JpYSBhaW5kYSBuw6NvIGZvaSBoaWRyYXRhZG8uXHJcblx0XHRcdGNvbnN0IHN0b3JlZCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoTU9OSVRPUklOR19BQ1RJVkVfS0VZKTtcclxuXHRcdFx0cmV0dXJuIHN0b3JlZFtNT05JVE9SSU5HX0FDVElWRV9LRVldID09PSB0cnVlO1xyXG5cdFx0fVxyXG5cclxuXHRcdGlmIChpc09wZW5UYWJNZXNzYWdlKG1lc3NhZ2UpKSB7XHJcblx0XHRcdGlmIChtZXNzYWdlLnVybCAhPT0gQVJJQV9MT0dJTl9VUkwpIHJldHVybjtcclxuXHRcdFx0YXdhaXQgYnJvd3Nlci50YWJzLmNyZWF0ZSh7IHVybDogbWVzc2FnZS51cmwgfSk7XHJcblx0XHRcdHJldHVybjtcclxuXHRcdH1cclxuXHJcblx0XHRpZiAoaXNTdGFydE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZShtZXNzYWdlKSkge1xyXG5cdFx0XHRjb2xsZWN0ZWRQYXlsb2FkcyA9IFtdO1xyXG5cdFx0XHRhd2FpdCBjbGVhclBlcnNpc3RlZFBheWxvYWRzKCk7XHJcblx0XHRcdGF3YWl0IHBlcnNpc3RNb25pdG9yaW5nQWN0aXZlKHRydWUpO1xyXG5cdFx0XHQvLyBQZXJzaXN0ZSBhbnRlcyBkZSBhdmlzYXIgYXMgYWJhcyBwYXJhIHF1ZSB1bWEgbm92YSBhYmEgbnVuY2FcclxuXHRcdFx0Ly8gcGVyY2EgbyBlc3RhZG8gYW8gY29uc3VsdGFyIG8gc3RhdHVzIGR1cmFudGUgYSBuYXZlZ2HDp8Ojby5cclxuXHRcdFx0YXdhaXQgYnJvYWRjYXN0VG9BbGxUYWJzKGNyZWF0ZVN0YXJ0VHJhY2tpbmdNZXNzYWdlKCkpO1xyXG5cdFx0XHRyZXR1cm47XHJcblx0XHR9XHJcblxyXG5cdFx0aWYgKGlzU3RvcE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZShtZXNzYWdlKSkge1xyXG5cdFx0XHRhd2FpdCBwZXJzaXN0TW9uaXRvcmluZ0FjdGl2ZShmYWxzZSk7XHJcblx0XHRcdGF3YWl0IGJyb2FkY2FzdFRvQWxsVGFicyhjcmVhdGVTdG9wVHJhY2tpbmdNZXNzYWdlKCkpO1xyXG5cdFx0XHR2b2lkIGZpbmFsaXplU2Vzc2lvbigpO1xyXG5cdFx0XHRyZXR1cm47XHJcblx0XHR9XHJcblxyXG5cdFx0aWYgKGlzVGFiUGF5bG9hZE1lc3NhZ2UobWVzc2FnZSkpIHtcclxuXHRcdFx0Y29sbGVjdFBheWxvYWQoe1xyXG5cdFx0XHRcdHVybDogbWVzc2FnZS51cmwsXHJcblx0XHRcdFx0c2VjdGlvbnM6IG1lc3NhZ2Uuc2VjdGlvbnMsXHJcblx0XHRcdFx0a2V5d29yZHM6IG1lc3NhZ2Uua2V5d29yZHMsXHJcblx0XHRcdH0pO1xyXG5cdFx0XHRyZXR1cm47XHJcblx0XHR9XHJcblxyXG5cdFx0aWYgKCFzZW5kZXIudGFiPy5pZCkgcmV0dXJuO1xyXG5cclxuXHRcdGlmIChpc1ZpZXdlZENvbnRlbnRNZXNzYWdlKG1lc3NhZ2UpKSB7XHJcblx0XHRcdHJldHVybiBzYXZlVmlld2VkQ29udGVudChtZXNzYWdlLnVybCwgbWVzc2FnZS5jb250ZW50KTtcclxuXHRcdH1cclxuXHJcblx0XHRpZiAoaXNTdG9wUGF5bG9hZE1lc3NhZ2UobWVzc2FnZSkpIHtcclxuXHRcdFx0Y29uc29sZS5sb2coXCJBUklBIHN0b3AgcGF5bG9hZDpcIiwgbWVzc2FnZSk7XHJcblx0XHR9XHJcblx0fSk7XHJcbn0pO1xyXG4iLCIvLyBzcmMvaW5kZXgudHNcbnZhciBfTWF0Y2hQYXR0ZXJuID0gY2xhc3Mge1xuICBjb25zdHJ1Y3RvcihtYXRjaFBhdHRlcm4pIHtcbiAgICBpZiAobWF0Y2hQYXR0ZXJuID09PSBcIjxhbGxfdXJscz5cIikge1xuICAgICAgdGhpcy5pc0FsbFVybHMgPSB0cnVlO1xuICAgICAgdGhpcy5wcm90b2NvbE1hdGNoZXMgPSBbLi4uX01hdGNoUGF0dGVybi5QUk9UT0NPTFNdO1xuICAgICAgdGhpcy5ob3N0bmFtZU1hdGNoID0gXCIqXCI7XG4gICAgICB0aGlzLnBhdGhuYW1lTWF0Y2ggPSBcIipcIjtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZ3JvdXBzID0gLyguKik6XFwvXFwvKC4qPykoXFwvLiopLy5leGVjKG1hdGNoUGF0dGVybik7XG4gICAgICBpZiAoZ3JvdXBzID09IG51bGwpXG4gICAgICAgIHRocm93IG5ldyBJbnZhbGlkTWF0Y2hQYXR0ZXJuKG1hdGNoUGF0dGVybiwgXCJJbmNvcnJlY3QgZm9ybWF0XCIpO1xuICAgICAgY29uc3QgW18sIHByb3RvY29sLCBob3N0bmFtZSwgcGF0aG5hbWVdID0gZ3JvdXBzO1xuICAgICAgdmFsaWRhdGVQcm90b2NvbChtYXRjaFBhdHRlcm4sIHByb3RvY29sKTtcbiAgICAgIHZhbGlkYXRlSG9zdG5hbWUobWF0Y2hQYXR0ZXJuLCBob3N0bmFtZSk7XG4gICAgICB2YWxpZGF0ZVBhdGhuYW1lKG1hdGNoUGF0dGVybiwgcGF0aG5hbWUpO1xuICAgICAgdGhpcy5wcm90b2NvbE1hdGNoZXMgPSBwcm90b2NvbCA9PT0gXCIqXCIgPyBbXCJodHRwXCIsIFwiaHR0cHNcIl0gOiBbcHJvdG9jb2xdO1xuICAgICAgdGhpcy5ob3N0bmFtZU1hdGNoID0gaG9zdG5hbWU7XG4gICAgICB0aGlzLnBhdGhuYW1lTWF0Y2ggPSBwYXRobmFtZTtcbiAgICB9XG4gIH1cbiAgaW5jbHVkZXModXJsKSB7XG4gICAgaWYgKHRoaXMuaXNBbGxVcmxzKVxuICAgICAgcmV0dXJuIHRydWU7XG4gICAgY29uc3QgdSA9IHR5cGVvZiB1cmwgPT09IFwic3RyaW5nXCIgPyBuZXcgVVJMKHVybCkgOiB1cmwgaW5zdGFuY2VvZiBMb2NhdGlvbiA/IG5ldyBVUkwodXJsLmhyZWYpIDogdXJsO1xuICAgIHJldHVybiAhIXRoaXMucHJvdG9jb2xNYXRjaGVzLmZpbmQoKHByb3RvY29sKSA9PiB7XG4gICAgICBpZiAocHJvdG9jb2wgPT09IFwiaHR0cFwiKVxuICAgICAgICByZXR1cm4gdGhpcy5pc0h0dHBNYXRjaCh1KTtcbiAgICAgIGlmIChwcm90b2NvbCA9PT0gXCJodHRwc1wiKVxuICAgICAgICByZXR1cm4gdGhpcy5pc0h0dHBzTWF0Y2godSk7XG4gICAgICBpZiAocHJvdG9jb2wgPT09IFwiZmlsZVwiKVxuICAgICAgICByZXR1cm4gdGhpcy5pc0ZpbGVNYXRjaCh1KTtcbiAgICAgIGlmIChwcm90b2NvbCA9PT0gXCJmdHBcIilcbiAgICAgICAgcmV0dXJuIHRoaXMuaXNGdHBNYXRjaCh1KTtcbiAgICAgIGlmIChwcm90b2NvbCA9PT0gXCJ1cm5cIilcbiAgICAgICAgcmV0dXJuIHRoaXMuaXNVcm5NYXRjaCh1KTtcbiAgICB9KTtcbiAgfVxuICBpc0h0dHBNYXRjaCh1cmwpIHtcbiAgICByZXR1cm4gdXJsLnByb3RvY29sID09PSBcImh0dHA6XCIgJiYgdGhpcy5pc0hvc3RQYXRoTWF0Y2godXJsKTtcbiAgfVxuICBpc0h0dHBzTWF0Y2godXJsKSB7XG4gICAgcmV0dXJuIHVybC5wcm90b2NvbCA9PT0gXCJodHRwczpcIiAmJiB0aGlzLmlzSG9zdFBhdGhNYXRjaCh1cmwpO1xuICB9XG4gIGlzSG9zdFBhdGhNYXRjaCh1cmwpIHtcbiAgICBpZiAoIXRoaXMuaG9zdG5hbWVNYXRjaCB8fCAhdGhpcy5wYXRobmFtZU1hdGNoKVxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGhvc3RuYW1lTWF0Y2hSZWdleHMgPSBbXG4gICAgICB0aGlzLmNvbnZlcnRQYXR0ZXJuVG9SZWdleCh0aGlzLmhvc3RuYW1lTWF0Y2gpLFxuICAgICAgdGhpcy5jb252ZXJ0UGF0dGVyblRvUmVnZXgodGhpcy5ob3N0bmFtZU1hdGNoLnJlcGxhY2UoL15cXCpcXC4vLCBcIlwiKSlcbiAgICBdO1xuICAgIGNvbnN0IHBhdGhuYW1lTWF0Y2hSZWdleCA9IHRoaXMuY29udmVydFBhdHRlcm5Ub1JlZ2V4KHRoaXMucGF0aG5hbWVNYXRjaCk7XG4gICAgcmV0dXJuICEhaG9zdG5hbWVNYXRjaFJlZ2V4cy5maW5kKChyZWdleCkgPT4gcmVnZXgudGVzdCh1cmwuaG9zdG5hbWUpKSAmJiBwYXRobmFtZU1hdGNoUmVnZXgudGVzdCh1cmwucGF0aG5hbWUpO1xuICB9XG4gIGlzRmlsZU1hdGNoKHVybCkge1xuICAgIHRocm93IEVycm9yKFwiTm90IGltcGxlbWVudGVkOiBmaWxlOi8vIHBhdHRlcm4gbWF0Y2hpbmcuIE9wZW4gYSBQUiB0byBhZGQgc3VwcG9ydFwiKTtcbiAgfVxuICBpc0Z0cE1hdGNoKHVybCkge1xuICAgIHRocm93IEVycm9yKFwiTm90IGltcGxlbWVudGVkOiBmdHA6Ly8gcGF0dGVybiBtYXRjaGluZy4gT3BlbiBhIFBSIHRvIGFkZCBzdXBwb3J0XCIpO1xuICB9XG4gIGlzVXJuTWF0Y2godXJsKSB7XG4gICAgdGhyb3cgRXJyb3IoXCJOb3QgaW1wbGVtZW50ZWQ6IHVybjovLyBwYXR0ZXJuIG1hdGNoaW5nLiBPcGVuIGEgUFIgdG8gYWRkIHN1cHBvcnRcIik7XG4gIH1cbiAgY29udmVydFBhdHRlcm5Ub1JlZ2V4KHBhdHRlcm4pIHtcbiAgICBjb25zdCBlc2NhcGVkID0gdGhpcy5lc2NhcGVGb3JSZWdleChwYXR0ZXJuKTtcbiAgICBjb25zdCBzdGFyc1JlcGxhY2VkID0gZXNjYXBlZC5yZXBsYWNlKC9cXFxcXFwqL2csIFwiLipcIik7XG4gICAgcmV0dXJuIFJlZ0V4cChgXiR7c3RhcnNSZXBsYWNlZH0kYCk7XG4gIH1cbiAgZXNjYXBlRm9yUmVnZXgoc3RyaW5nKSB7XG4gICAgcmV0dXJuIHN0cmluZy5yZXBsYWNlKC9bLiorP14ke30oKXxbXFxdXFxcXF0vZywgXCJcXFxcJCZcIik7XG4gIH1cbn07XG52YXIgTWF0Y2hQYXR0ZXJuID0gX01hdGNoUGF0dGVybjtcbk1hdGNoUGF0dGVybi5QUk9UT0NPTFMgPSBbXCJodHRwXCIsIFwiaHR0cHNcIiwgXCJmaWxlXCIsIFwiZnRwXCIsIFwidXJuXCJdO1xudmFyIEludmFsaWRNYXRjaFBhdHRlcm4gPSBjbGFzcyBleHRlbmRzIEVycm9yIHtcbiAgY29uc3RydWN0b3IobWF0Y2hQYXR0ZXJuLCByZWFzb24pIHtcbiAgICBzdXBlcihgSW52YWxpZCBtYXRjaCBwYXR0ZXJuIFwiJHttYXRjaFBhdHRlcm59XCI6ICR7cmVhc29ufWApO1xuICB9XG59O1xuZnVuY3Rpb24gdmFsaWRhdGVQcm90b2NvbChtYXRjaFBhdHRlcm4sIHByb3RvY29sKSB7XG4gIGlmICghTWF0Y2hQYXR0ZXJuLlBST1RPQ09MUy5pbmNsdWRlcyhwcm90b2NvbCkgJiYgcHJvdG9jb2wgIT09IFwiKlwiKVxuICAgIHRocm93IG5ldyBJbnZhbGlkTWF0Y2hQYXR0ZXJuKFxuICAgICAgbWF0Y2hQYXR0ZXJuLFxuICAgICAgYCR7cHJvdG9jb2x9IG5vdCBhIHZhbGlkIHByb3RvY29sICgke01hdGNoUGF0dGVybi5QUk9UT0NPTFMuam9pbihcIiwgXCIpfSlgXG4gICAgKTtcbn1cbmZ1bmN0aW9uIHZhbGlkYXRlSG9zdG5hbWUobWF0Y2hQYXR0ZXJuLCBob3N0bmFtZSkge1xuICBpZiAoaG9zdG5hbWUuaW5jbHVkZXMoXCI6XCIpKVxuICAgIHRocm93IG5ldyBJbnZhbGlkTWF0Y2hQYXR0ZXJuKG1hdGNoUGF0dGVybiwgYEhvc3RuYW1lIGNhbm5vdCBpbmNsdWRlIGEgcG9ydGApO1xuICBpZiAoaG9zdG5hbWUuaW5jbHVkZXMoXCIqXCIpICYmIGhvc3RuYW1lLmxlbmd0aCA+IDEgJiYgIWhvc3RuYW1lLnN0YXJ0c1dpdGgoXCIqLlwiKSlcbiAgICB0aHJvdyBuZXcgSW52YWxpZE1hdGNoUGF0dGVybihcbiAgICAgIG1hdGNoUGF0dGVybixcbiAgICAgIGBJZiB1c2luZyBhIHdpbGRjYXJkICgqKSwgaXQgbXVzdCBnbyBhdCB0aGUgc3RhcnQgb2YgdGhlIGhvc3RuYW1lYFxuICAgICk7XG59XG5mdW5jdGlvbiB2YWxpZGF0ZVBhdGhuYW1lKG1hdGNoUGF0dGVybiwgcGF0aG5hbWUpIHtcbiAgcmV0dXJuO1xufVxuZXhwb3J0IHtcbiAgSW52YWxpZE1hdGNoUGF0dGVybixcbiAgTWF0Y2hQYXR0ZXJuXG59O1xuIl0sInhfZ29vZ2xlX2lnbm9yZUxpc3QiOlswLDEsMiw1LDEyXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7O0NDZ0JBLElBQU0sVURmaUIsV0FBVyxTQUFTLFNBQVMsS0FDaEQsV0FBVyxVQUNYLFdBQVc7OztDRUZmLFNBQVMsaUJBQWlCLEtBQUs7RUFDOUIsSUFBSSxPQUFPLFFBQVEsT0FBTyxRQUFRLFlBQVksT0FBTyxFQUFFLE1BQU0sS0FBSztFQUNsRSxPQUFPOzs7O0NDSFIsSUFBQSxzQkFBQTs7O0NDQUEsSUFBQSxpQkFBQTs7O0NDQUEsSUFBTSxTQUFTO0VBQUM7RUFBSztFQUFLO0VBQUs7RUFBSztFQUFLO0VBQUs7RUFBSztFQUFLO0VBQUs7RUFBSTtDQUNqRSxJQUFNLFNBQVM7RUFBQztFQUFLO0VBQUs7RUFBSztFQUFLO0VBQUs7RUFBSztFQUFLO0VBQUs7RUFBSztFQUFJO0NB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