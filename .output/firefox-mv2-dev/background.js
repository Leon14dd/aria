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
	var DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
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
		const model = (await browser.storage.local.get(GEMINI_MODEL_STORAGE_KEY))[GEMINI_MODEL_STORAGE_KEY];
		return typeof model === "string" && model.trim() ? model.trim() : DEFAULT_GEMINI_MODEL;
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
	var readGeminiError = (raw, status) => {
		try {
			const parsed = JSON.parse(raw);
			if (parsed.error?.message) return parsed.error.message;
		} catch {}
		return `Gemini respondeu com status ${status}.`;
	};
	var generateResumoJson = async ({ aggregated, apiKey }) => {
		const { text, sourceUrls } = buildSourceText(aggregated);
		if (!text.trim()) throw new Error("Nenhum conteúdo foi capturado para gerar o resumo.");
		const model = await getModel();
		const response = await fetch(`${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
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
		if (!response.ok) throw new Error(readGeminiError(raw, response.status));
		let parsed;
		try {
			parsed = JSON.parse(raw);
		} catch {
			throw new Error("Não foi possível ler a resposta do Gemini.");
		}
		const output = parsed.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
		if (!output) throw new Error("O Gemini não devolveu conteúdo para o resumo.");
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
	var isMonitoringActive = false;
	var isFinalizing = false;
	var collectedPayloads = [];
	var persistMonitoringActive = async (active) => {
		isMonitoringActive = active;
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
	var readApiError = async (response) => {
		try {
			const body = await response.json();
			return body.erro ?? body.message ?? body.error ?? `status ${response.status}`;
		} catch {
			return `status ${response.status}`;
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
		if (!response.ok) throw new Error(await readApiError(response));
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
			await saveResumo(resumo, typeof email === "string" ? email.trim() : "", token);
			await reportStatus("success", `Resumo salvo: ${resumo.title}`, resumo.id);
		} catch (error) {
			const detail = error instanceof Error ? error.message : String(error);
			console.error("ARIA finalize session error:", error);
			if (pendingPayloads.length) await persistPayloads(pendingPayloads);
			await reportStatus("error", `Falha ao gerar o resumo: ${detail}`.slice(0, 300));
		} finally {
			isFinalizing = false;
		}
	};
	var background_default = defineBackground(() => {
		browser.storage.local.get(MONITORING_ACTIVE_KEY).then((result) => {
			isMonitoringActive = result[MONITORING_ACTIVE_KEY] === true;
		});
		browser.action.onClicked.addListener((tab) => {
			if (!tab.id) return;
			browser.tabs.sendMessage(tab.id, createToggleMainPanelMessage()).catch(() => {});
		});
		browser.runtime.onMessage.addListener((message, sender) => {
			if (isGetMonitoringSessionStatusMessage(message)) return isMonitoringActive;
			if (isStartMonitoringSessionMessage(message)) {
				persistMonitoringActive(true);
				broadcastToAllTabs(createStartTrackingMessage());
				return;
			}
			if (isStopMonitoringSessionMessage(message)) {
				persistMonitoringActive(false);
				broadcastToAllTabs(createStopTrackingMessage());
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYmFja2dyb3VuZC5qcyIsIm5hbWVzIjpbImJyb3dzZXIiXSwic291cmNlcyI6WyIuLi8uLi9ub2RlX21vZHVsZXMvQHd4dC1kZXYvYnJvd3Nlci9zcmMvaW5kZXgubWpzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL3d4dC9kaXN0L2Jyb3dzZXIubWpzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL3d4dC9kaXN0L3V0aWxzL2RlZmluZS1iYWNrZ3JvdW5kLm1qcyIsIi4uLy4uL3NyYy9jb250ZW50L0FwaV9LZXlfTWFuYWdlci50c3giLCIuLi8uLi9zcmMvY29udGVudC9BdXRoTWFuYWdlci50cyIsIi4uLy4uL25vZGVfbW9kdWxlcy9zdG9wd29yZC9zcmMvc3RvcHdvcmRzX18xMjMuanMiLCIuLi8uLi9zcmMvY29udGVudC9jb250ZW50VmFsaWRhdG9yLnRzIiwiLi4vLi4vc3JjL2NvbnRlbnQvQWlTdW1tYXJ5U2VydmljZS50cyIsIi4uLy4uL3NyYy9jb250ZW50L3N1bW1hcnlOb3JtYWxpemVyLnRzIiwiLi4vLi4vc3JjL2NvbnRlbnQvbWVzc2FnZXMudHMiLCIuLi8uLi9lbnRyeXBvaW50cy9iYWNrZ3JvdW5kLnRzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL0B3ZWJleHQtY29yZS9tYXRjaC1wYXR0ZXJucy9saWIvaW5kZXguanMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gI3JlZ2lvbiBzbmlwcGV0XG5leHBvcnQgY29uc3QgYnJvd3NlciA9IGdsb2JhbFRoaXMuYnJvd3Nlcj8ucnVudGltZT8uaWRcbiAgPyBnbG9iYWxUaGlzLmJyb3dzZXJcbiAgOiBnbG9iYWxUaGlzLmNocm9tZTtcbi8vICNlbmRyZWdpb24gc25pcHBldFxuIiwiaW1wb3J0IHsgYnJvd3NlciBhcyBicm93c2VyJDEgfSBmcm9tIFwiQHd4dC1kZXYvYnJvd3NlclwiO1xuLy8jcmVnaW9uIHNyYy9icm93c2VyLnRzXG4vKipcbiogQ29udGFpbnMgdGhlIGBicm93c2VyYCBleHBvcnQgd2hpY2ggeW91IHNob3VsZCB1c2UgdG8gYWNjZXNzIHRoZSBleHRlbnNpb25cbiogQVBJcyBpbiB5b3VyIHByb2plY3Q6XG4qXG4qIGBgYHRzXG4qIGltcG9ydCB7IGJyb3dzZXIgfSBmcm9tICd3eHQvYnJvd3Nlcic7XG4qXG4qIGJyb3dzZXIucnVudGltZS5vbkluc3RhbGxlZC5hZGRMaXN0ZW5lcigoKSA9PiB7XG4qICAgLy8gLi4uXG4qIH0pO1xuKiBgYGBcbipcbiogQG1vZHVsZSB3eHQvYnJvd3NlclxuKi9cbmNvbnN0IGJyb3dzZXIgPSBicm93c2VyJDE7XG4vLyNlbmRyZWdpb25cbmV4cG9ydCB7IGJyb3dzZXIgfTtcbiIsIi8vI3JlZ2lvbiBzcmMvdXRpbHMvZGVmaW5lLWJhY2tncm91bmQudHNcbmZ1bmN0aW9uIGRlZmluZUJhY2tncm91bmQoYXJnKSB7XG5cdGlmIChhcmcgPT0gbnVsbCB8fCB0eXBlb2YgYXJnID09PSBcImZ1bmN0aW9uXCIpIHJldHVybiB7IG1haW46IGFyZyB9O1xuXHRyZXR1cm4gYXJnO1xufVxuLy8jZW5kcmVnaW9uXG5leHBvcnQgeyBkZWZpbmVCYWNrZ3JvdW5kIH07XG4iLCJleHBvcnQgY29uc3QgQVBJX0tFWV9TVE9SQUdFX0tFWSA9IFwiYXJpYTphcGkta2V5XCI7XHJcblxyXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZUFwaUtleShhcGlLZXk6IHN0cmluZykge1xyXG4gIGNvbnN0IHZhbHVlID0gYXBpS2V5LnRyaW0oKTtcclxuXHJcbiAgaWYgKCF2YWx1ZSkge1xyXG4gICAgdGhyb3cgbmV3IEVycm9yKFwiQSBjaGF2ZSBkZSBBUEkgbsOjbyBwb2RlIGVzdGFyIHZhemlhLlwiKTtcclxuICB9XHJcblxyXG4gIGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5zZXQoe1xyXG4gICAgW0FQSV9LRVlfU1RPUkFHRV9LRVldOiB2YWx1ZSxcclxuICB9KTtcclxufVxyXG5cclxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGdldEFwaUtleSgpOiBQcm9taXNlPHN0cmluZyB8IG51bGw+IHtcbiAgY29uc3QgcmVzdWx0ID0gYXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLmdldChBUElfS0VZX1NUT1JBR0VfS0VZKTtcbiAgcmV0dXJuIChyZXN1bHRbQVBJX0tFWV9TVE9SQUdFX0tFWV0gYXMgc3RyaW5nKSA/PyBudWxsO1xufVxuXHJcbmV4cG9ydCBhc3luYyBmdW5jdGlvbiByZW1vdmVBcGlLZXkoKSB7XHJcbiAgYXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLnJlbW92ZShBUElfS0VZX1NUT1JBR0VfS0VZKTtcclxufVxyXG4iLCJleHBvcnQgY29uc3QgQVVUSF9UT0tFTl9LRVkgPSBcImFyaWE6YXV0aC10b2tlblwiO1xuZXhwb3J0IGNvbnN0IEFVVEhfVVNFUl9LRVkgPSBcImFyaWE6YXV0aC11c2VyXCI7XG5leHBvcnQgY29uc3QgTEVHQUNZX0VNQUlMX0tFWSA9IFwiYXJpYTpzZXNzaW9uLWVtYWlsXCI7XG5cbmV4cG9ydCBjb25zdCBBVVRIX1NUT1JBR0VfS0VZUyA9IFtcblx0QVVUSF9UT0tFTl9LRVksXG5cdEFVVEhfVVNFUl9LRVksXG5cdExFR0FDWV9FTUFJTF9LRVksXG5dO1xuXG5leHBvcnQgdHlwZSBBdXRoVXNlciA9IHtcblx0aWQ/OiBzdHJpbmc7XG5cdG5hbWU/OiBzdHJpbmc7XG5cdGVtYWlsPzogc3RyaW5nO1xufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVBdXRoU2Vzc2lvbihcblx0dG9rZW46IHN0cmluZyxcblx0dXNlcjogQXV0aFVzZXIsXG4pOiBQcm9taXNlPHZvaWQ+IHtcblx0Y29uc3QgZW1haWwgPSAodXNlci5lbWFpbCA/PyBcIlwiKS50cmltKCk7XG5cdGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5zZXQoe1xuXHRcdFtBVVRIX1RPS0VOX0tFWV06IHRva2VuLnRyaW0oKSxcblx0XHRbQVVUSF9VU0VSX0tFWV06IHtcblx0XHRcdGlkOiAodXNlci5pZCA/PyBcIlwiKS50cmltKCksXG5cdFx0XHRuYW1lOiAodXNlci5uYW1lID8/IFwiXCIpLnRyaW0oKSxcblx0XHRcdGVtYWlsLFxuXHRcdH0sXG5cdFx0Ly8gQ29tcGF0aWJpbGlkYWRlIGNvbSBzZXNzw7VlcyBhbnRpZ2FzIChzw7MgZS1tYWlsKS5cblx0XHRbTEVHQUNZX0VNQUlMX0tFWV06IGVtYWlsLFxuXHR9KTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGdldEF1dGhUb2tlbigpOiBQcm9taXNlPHN0cmluZyB8IG51bGw+IHtcblx0Y29uc3QgcmVzdWx0ID0gYXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLmdldChBVVRIX1RPS0VOX0tFWSk7XG5cdGNvbnN0IHRva2VuID0gcmVzdWx0W0FVVEhfVE9LRU5fS0VZXTtcblx0cmV0dXJuIHR5cGVvZiB0b2tlbiA9PT0gXCJzdHJpbmdcIiAmJiB0b2tlbi50cmltKCkgPyB0b2tlbi50cmltKCkgOiBudWxsO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZ2V0QXV0aFVzZXIoKTogUHJvbWlzZTxBdXRoVXNlciB8IG51bGw+IHtcblx0Y29uc3QgcmVzdWx0ID0gYXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLmdldChBVVRIX1VTRVJfS0VZKTtcblx0Y29uc3QgdXNlciA9IHJlc3VsdFtBVVRIX1VTRVJfS0VZXTtcblx0cmV0dXJuIHVzZXIgJiYgdHlwZW9mIHVzZXIgPT09IFwib2JqZWN0XCIgPyAodXNlciBhcyBBdXRoVXNlcikgOiBudWxsO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gaXNBdXRoZW50aWNhdGVkKCk6IFByb21pc2U8Ym9vbGVhbj4ge1xuXHRjb25zdCBbdG9rZW4sIHVzZXJdID0gYXdhaXQgUHJvbWlzZS5hbGwoW2dldEF1dGhUb2tlbigpLCBnZXRBdXRoVXNlcigpXSk7XG5cdHJldHVybiBCb29sZWFuKHRva2VuIHx8IHVzZXI/LmVtYWlsPy50cmltKCkpO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gY2xlYXJBdXRoU2Vzc2lvbigpOiBQcm9taXNlPHZvaWQ+IHtcblx0YXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLnJlbW92ZShBVVRIX1NUT1JBR0VfS0VZUyk7XG59XG4iLCJjb25zdCBudW0xMjMgPSBbJzAnLCAnMScsICcyJywgJzMnLCAnNCcsICc1JywgJzYnLCAnNycsICc4JywgJzknXVxuY29uc3QgbnVtRmFzID0gWyfbsScsICfbsicsICfbsycsICfbtCcsICfbtScsICfbticsICfbtycsICfbuCcsICfbuScsICfbsCddXG5jb25zdCBudW1Lb3IgPSBbJ++8kCcsICfvvJEnLCAn77ySJywgJ++8kycsICfvvJQnLCAn77yVJywgJ++8licsICfvvJcnLCAn77yYJywgJ++8mSddXG5jb25zdCBudW1NeWEgPSBbJ+GBgCcsICfhgYEnLCAn4YGCJywgJ+GBgycsICfhgYQnLCAn4YGFJywgJ+GBhicsICfhgYcnLCAn4YGIJywgJ+GBiSddXG5jb25zdCBudW1UZWwgPSBbJ+CxpicsICfgsacnLCAn4LGoJywgJ+CxqScsICfgsaonLCAn4LGrJywgJ+CxrCcsICfgsa0nLCAn4LGuJywgJ+CxryddXG5jb25zdCBfMTIzID0gWy4uLm51bTEyMywgLi4ubnVtRmFzLCAuLi5udW1Lb3IsIC4uLm51bU15YSwgLi4ubnVtVGVsXVxuZXhwb3J0IHsgXzEyMyB9XG4iLCJpbXBvcnQgeyByZW1vdmVTdG9wd29yZHMsIGVuZywgcG9yLCBwb3JCciwgc3BhLCBmcmEgfSBmcm9tIFwic3RvcHdvcmRcIjtcblxuZXhwb3J0IHR5cGUgQ29udGVudEVudHJ5ID0ge1xuICB0ZXh0OiBzdHJpbmc7XG4gIGVsZW1lbnQ6IEVsZW1lbnQ7XG59O1xuXG5leHBvcnQgdHlwZSBDb250ZW50U2VjdGlvbiA9IHtcbiAgaGVhZGluZzogc3RyaW5nO1xuICBoZWFkaW5nTGV2ZWw6IG51bWJlcjtcbiAgaXRlbXM6IHN0cmluZ1tdO1xufTtcblxuZXhwb3J0IHR5cGUgU3RvcFBheWxvYWQgPSB7XG4gIHVybDogc3RyaW5nO1xuICBzdG9wcGVkQXQ6IHN0cmluZztcbiAgdG90YWxFbGVtZW50czogbnVtYmVyO1xuICBzZWN0aW9uczogQ29udGVudFNlY3Rpb25bXTtcbiAga2V5d29yZHM6IHN0cmluZ1tdO1xufTtcblxuZXhwb3J0IHR5cGUgUGFnZUdyb3VwID0ge1xuICBzZWN0aW9uczogQ29udGVudFNlY3Rpb25bXTtcbiAga2V5d29yZHM6IHN0cmluZ1tdO1xufTtcblxuZXhwb3J0IHR5cGUgQWdncmVnYXRlZFBheWxvYWQgPSB7XG4gIHN0b3BwZWRBdDogc3RyaW5nO1xuICBwYWdlczogUmVjb3JkPHN0cmluZywgUGFnZUdyb3VwPjtcbn07XG5cbmNvbnN0IEhFQURJTkdfVEFHUyA9IG5ldyBTZXQoW1wiaDFcIiwgXCJoMlwiLCBcImgzXCIsIFwiaDRcIiwgXCJoNVwiLCBcImg2XCJdKTtcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfS0VZV09SRFM6IHN0cmluZ1tdID0gW1xuICBcImltcG9ydGFudGVcIixcbiAgXCJpbXBvcnRhbnRseVwiLFxuICBcIm5vdGFibHlcIixcbiAgXCJjcml0aWNhbFwiLFxuICBcImVzc2VudGlhbFwiLFxuICBcInNpZ25pZmljYW50XCIsXG4gIFwia2V5XCIsXG4gIFwiY3J1Y2lhbFwiLFxuICBcInZpdGFsXCIsXG4gIFwiZnVuZGFtZW50YWxcIixcbiAgXCJwcmluY2lwYWxcIixcbiAgXCJtYWluXCIsXG4gIFwicHJpbWFyeVwiLFxuICBcIm1ham9yXCIsXG4gIFwiY29yZVwiLFxuICBcImNlbnRyYWxcIixcbiAgXCJlbXBoYXNpc1wiLFxuICBcImhpZ2hsaWdodFwiLFxuICBcIm5vdGV3b3J0aHlcIixcbiAgXCJhdHRlbnRpb25cIixcbiAgXCJyZW1lbWJlclwiLFxuICBcInJlY2FsbFwiLFxuICBcInN1bW1hcnlcIixcbiAgXCJzdW1tYXJpemVcIixcbiAgXCJzdW1tYXJpc2VcIixcbiAgXCJjb25jbHVzaW9uXCIsXG4gIFwiY29uY2x1ZGVcIixcbiAgXCJ0aGVyZWZvcmVcIixcbiAgXCJ0aHVzXCIsXG4gIFwiaGVuY2VcIixcbiAgXCJvdmVyYWxsXCIsXG4gIFwib3ZlcnZpZXdcIixcbiAgXCJyZWNhcFwiLFxuICBcIuimgeeCuVwiLFxuICBcIuaAu+e7k1wiLFxuICBcIumHjeimgVwiLFxuICBcIuWFs+mUrlwiLFxuICBcIuaguOW/g1wiLFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGZpbmRDbG9zZXN0SGVhZGluZyhlbGVtZW50OiBFbGVtZW50KToge1xuICB0ZXh0OiBzdHJpbmc7XG4gIGxldmVsOiBudW1iZXI7XG59IHtcbiAgbGV0IGN1cnJlbnQ6IEVsZW1lbnQgfCBudWxsID0gZWxlbWVudDtcblxuICB3aGlsZSAoY3VycmVudCAmJiBjdXJyZW50ICE9PSBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQpIHtcbiAgICBsZXQgc2libGluZzogRWxlbWVudCB8IG51bGwgPSBjdXJyZW50LnByZXZpb3VzRWxlbWVudFNpYmxpbmc7XG4gICAgd2hpbGUgKHNpYmxpbmcpIHtcbiAgICAgIGNvbnN0IHRhZyA9IHNpYmxpbmcudGFnTmFtZS50b0xvd2VyQ2FzZSgpO1xuICAgICAgaWYgKEhFQURJTkdfVEFHUy5oYXModGFnKSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHRleHQ6IChzaWJsaW5nLnRleHRDb250ZW50ID8/IFwiXCIpLnJlcGxhY2UoL1xccysvZywgXCIgXCIpLnRyaW0oKSxcbiAgICAgICAgICBsZXZlbDogcGFyc2VJbnQodGFnWzFdLCAxMCksXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICBzaWJsaW5nID0gc2libGluZy5wcmV2aW91c0VsZW1lbnRTaWJsaW5nO1xuICAgIH1cbiAgICBjdXJyZW50ID0gY3VycmVudC5wYXJlbnRFbGVtZW50O1xuICB9XG5cbiAgcmV0dXJuIHsgdGV4dDogXCJcIiwgbGV2ZWw6IDAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdyb3VwQnlTZWN0aW9ucyhlbnRyaWVzOiBDb250ZW50RW50cnlbXSk6IENvbnRlbnRTZWN0aW9uW10ge1xuICBjb25zdCBzZWN0aW9uTWFwID0gbmV3IE1hcDxzdHJpbmcsIENvbnRlbnRTZWN0aW9uPigpO1xuXG4gIGZvciAoY29uc3QgZW50cnkgb2YgZW50cmllcykge1xuICAgIGNvbnN0IGhlYWRpbmcgPSBmaW5kQ2xvc2VzdEhlYWRpbmcoZW50cnkuZWxlbWVudCk7XG4gICAgY29uc3Qga2V5ID0gYCR7aGVhZGluZy5sZXZlbH06JHtoZWFkaW5nLnRleHR9YDtcblxuICAgIGxldCBzZWN0aW9uID0gc2VjdGlvbk1hcC5nZXQoa2V5KTtcbiAgICBpZiAoIXNlY3Rpb24pIHtcbiAgICAgIHNlY3Rpb24gPSB7IGhlYWRpbmc6IGhlYWRpbmcudGV4dCwgaGVhZGluZ0xldmVsOiBoZWFkaW5nLmxldmVsLCBpdGVtczogW10gfTtcbiAgICAgIHNlY3Rpb25NYXAuc2V0KGtleSwgc2VjdGlvbik7XG4gICAgfVxuICAgIHNlY3Rpb24uaXRlbXMucHVzaChlbnRyeS50ZXh0KTtcbiAgfVxuXG4gIHJldHVybiBbLi4uc2VjdGlvbk1hcC52YWx1ZXMoKV07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmaWx0ZXJCeUtleXdvcmRzKFxuICBzZWN0aW9uczogQ29udGVudFNlY3Rpb25bXSxcbiAga2V5d29yZHM6IHN0cmluZ1tdID0gREVGQVVMVF9LRVlXT1JEUyxcbik6IENvbnRlbnRTZWN0aW9uW10ge1xuICBpZiAoa2V5d29yZHMubGVuZ3RoID09PSAwKSByZXR1cm4gc2VjdGlvbnM7XG5cbiAgcmV0dXJuIHNlY3Rpb25zXG4gICAgLm1hcCgoc2VjdGlvbikgPT4gKHtcbiAgICAgIC4uLnNlY3Rpb24sXG4gICAgICBpdGVtczogc2VjdGlvbi5pdGVtcy5maWx0ZXIoKHRleHQpID0+XG4gICAgICAgIGtleXdvcmRzLnNvbWUoKGt3KSA9PiB0ZXh0LnRvTG93ZXJDYXNlKCkuaW5jbHVkZXMoa3cudG9Mb3dlckNhc2UoKSkpLFxuICAgICAgKSxcbiAgICB9KSlcbiAgICAuZmlsdGVyKChzZWN0aW9uKSA9PiBzZWN0aW9uLml0ZW1zLmxlbmd0aCA+IDApO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdmFsaWRhdGVDb250ZW50KFxuICBlbnRyaWVzOiBDb250ZW50RW50cnlbXSxcbiAga2V5d29yZHM6IHN0cmluZ1tdID0gREVGQVVMVF9LRVlXT1JEUyxcbik6IHN0cmluZ1tdIHtcbiAgaWYgKGVudHJpZXMubGVuZ3RoID09PSAwKSByZXR1cm4gW107XG5cbiAgY29uc3Qgc2VjdGlvbnMgPSBncm91cEJ5U2VjdGlvbnMoZW50cmllcyk7XG4gIGNvbnN0IGZpbHRlcmVkU2VjdGlvbnMgPSBmaWx0ZXJCeUtleXdvcmRzKHNlY3Rpb25zLCBrZXl3b3Jkcyk7XG5cbiAgcmV0dXJuIGZpbHRlcmVkU2VjdGlvbnMuZmxhdE1hcCgoc2VjdGlvbikgPT4gc2VjdGlvbi5pdGVtcyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBleHRyYWN0S2V5d29yZHMoXG4gIHRleHRzOiBzdHJpbmdbXSxcbiAgc3RvcHdvcmRzPzogc3RyaW5nW10sXG4pOiBzdHJpbmdbXSB7XG4gIGNvbnN0IGxhbmdTdG9wd29yZHMgPSBzdG9wd29yZHMgPz8gW1xuICAgIC4uLmVuZyxcbiAgICAuLi5wb3IsXG4gICAgLi4ucG9yQnIsXG4gICAgLi4uc3BhLFxuICAgIC4uLmZyYSxcbiAgXTtcblxuICBjb25zdCB0b2tlbnMgPSB0ZXh0c1xuICAgIC5mbGF0TWFwKCh0ZXh0KSA9PlxuICAgICAgdGV4dFxuICAgICAgICAudG9Mb3dlckNhc2UoKVxuICAgICAgICAuc3BsaXQoL1tcXHMsLjs6IT8oKVxcW1xcXXt9XCInJ1wiXCJcXC9cXFxcfGB+QCMkJV4mKis9PD5dKy8pLFxuICAgIClcbiAgICAuZmlsdGVyKFxuICAgICAgKHdvcmQpID0+XG4gICAgICAgIHdvcmQubGVuZ3RoID4gMiAmJlxuICAgICAgICAvW2EtekEtWlxcdTAwQzAtXFx1MDI0RlxcdTRlMDAtXFx1OWZmZl0vLnRlc3Qod29yZCksXG4gICAgKTtcblxuICBjb25zdCBmaWx0ZXJlZCA9IHJlbW92ZVN0b3B3b3Jkcyh0b2tlbnMsIGxhbmdTdG9wd29yZHMpO1xuXG4gIGNvbnN0IGZyZXE6IFJlY29yZDxzdHJpbmcsIG51bWJlcj4gPSB7fTtcbiAgZm9yIChjb25zdCB3b3JkIG9mIGZpbHRlcmVkKSB7XG4gICAgZnJlcVt3b3JkXSA9IChmcmVxW3dvcmRdID8/IDApICsgMTtcbiAgfVxuXG4gIHJldHVybiBPYmplY3QuZW50cmllcyhmcmVxKVxuICAgIC5zb3J0KChbLCBhXSwgWywgYl0pID0+IGIgLSBhKVxuICAgIC5tYXAoKFt3b3JkXSkgPT4gd29yZCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZFN0b3BQYXlsb2FkKFxuICB1cmw6IHN0cmluZyxcbiAgZW50cmllczogQ29udGVudEVudHJ5W10sXG4pOiBTdG9wUGF5bG9hZCB7XG4gIGNvbnN0IHNlY3Rpb25zID0gZ3JvdXBCeVNlY3Rpb25zKGVudHJpZXMpO1xuICBjb25zdCBhbGxUZXh0cyA9IHNlY3Rpb25zLmZsYXRNYXAoKHMpID0+IHMuaXRlbXMpO1xuICBjb25zdCBrZXl3b3JkcyA9IGV4dHJhY3RLZXl3b3JkcyhhbGxUZXh0cyk7XG5cbiAgcmV0dXJuIHtcbiAgICB1cmwsXG4gICAgc3RvcHBlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG4gICAgdG90YWxFbGVtZW50czogZW50cmllcy5sZW5ndGgsXG4gICAgc2VjdGlvbnMsXG4gICAga2V5d29yZHMsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhZ2dyZWdhdGVQYXlsb2FkcyhcbiAgcGF5bG9hZHM6IHsgdXJsOiBzdHJpbmc7IHNlY3Rpb25zOiBDb250ZW50U2VjdGlvbltdOyBrZXl3b3Jkczogc3RyaW5nW10gfVtdLFxuKTogQWdncmVnYXRlZFBheWxvYWQge1xuICBjb25zdCBwYWdlczogUmVjb3JkPHN0cmluZywgUGFnZUdyb3VwPiA9IHt9O1xuXG4gIGZvciAoY29uc3QgcCBvZiBwYXlsb2Fkcykge1xuICAgIGlmICghcGFnZXNbcC51cmxdKSB7XG4gICAgICBwYWdlc1twLnVybF0gPSB7XG4gICAgICAgIHNlY3Rpb25zOiBbLi4ucC5zZWN0aW9uc10sXG4gICAgICAgIGtleXdvcmRzOiBbLi4ucC5rZXl3b3Jkc10sXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBleGlzdGluZyA9IHBhZ2VzW3AudXJsXTtcbiAgICAgIGV4aXN0aW5nLnNlY3Rpb25zLnB1c2goLi4ucC5zZWN0aW9ucyk7XG4gICAgICBjb25zdCBzZWVuID0gbmV3IFNldChleGlzdGluZy5rZXl3b3Jkcyk7XG4gICAgICBmb3IgKGNvbnN0IGt3IG9mIHAua2V5d29yZHMpIHtcbiAgICAgICAgaWYgKCFzZWVuLmhhcyhrdykpIHtcbiAgICAgICAgICBleGlzdGluZy5rZXl3b3Jkcy5wdXNoKGt3KTtcbiAgICAgICAgICBzZWVuLmFkZChrdyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHN0b3BwZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgIHBhZ2VzLFxuICB9O1xufVxuIiwiaW1wb3J0IHR5cGUgeyBBZ2dyZWdhdGVkUGF5bG9hZCB9IGZyb20gXCIuL2NvbnRlbnRWYWxpZGF0b3JcIjtcblxuY29uc3QgR0VNSU5JX0VORFBPSU5UID1cblx0XCJodHRwczovL2dlbmVyYXRpdmVsYW5ndWFnZS5nb29nbGVhcGlzLmNvbS92MWJldGEvbW9kZWxzXCI7XG5jb25zdCBHRU1JTklfTU9ERUxfU1RPUkFHRV9LRVkgPSBcImFyaWE6YWktbW9kZWxcIjtcbmNvbnN0IERFRkFVTFRfR0VNSU5JX01PREVMID0gXCJnZW1pbmktMi41LWZsYXNoXCI7XG5cbmNvbnN0IE1BWF9TT1VSQ0VfQ0hBUlMgPSAyOF8wMDA7XG5jb25zdCBNQVhfU0VDVElPTlMgPSA4MDtcbmNvbnN0IE1BWF9JVEVNU19QRVJfU0VDVElPTiA9IDMwO1xuXG5jb25zdCBTWVNURU1fUFJPTVBUID0gYFZvY8OqIMOpIG8gZ2VyYWRvciBkZSBjb250ZcO6ZG8gZG8gQVJJQS4gVHJhbnNmb3JtZSBvIENPTlRFw5pETyByZWNlYmlkbyBlbSBVTSBvYmpldG8gSlNPTiBkZSByZXN1bW8uXG5SZXNwb25kYSBBUEVOQVMgY29tIG8gSlNPTjogc2VtIGNlcmNhIGRlIGPDs2RpZ28sIHNlbSBjb21lbnTDoXJpb3MsIHNlbSB0ZXh0byBhbnRlcyBvdSBkZXBvaXMuXG5JZGlvbWE6IHBvcnR1Z3XDqnMgZG8gQnJhc2lsLiBTZWphIGZpZWwgYW8gY29udGXDumRvOyBudW5jYSBpbnZlbnRlIGZhdG9zLCBuw7ptZXJvcyBvdSBjb25jbHVzw7Vlcy5cbk7Do28gdXNlIEhUTUwuIE5vcyB0ZXh0b3MgdXNlIHNvbWVudGUgbWFya2Rvd24gbcOtbmltbzogKipuZWdyaXRvKiosICppdMOhbGljbyogZSBcXGBjw7NkaWdvXFxgLlxuXG5PIEpTT04gZGV2ZSBzZWd1aXIgZXhhdGFtZW50ZSBlc3RlIGNvbnRyYXRvOlxue1xuICBcImlkXCI6IFwicmVzX1hYWFhYWFwiLFxuICBcInRpdGxlXCI6IFwic3RyaW5nIGF0w6kgMjAwXCIsXG4gIFwiY2F0ZWdvcnlcIjogXCJzdHJpbmcgYXTDqSA4MCwgcGFkcsOjbyBHZXJhbFwiLFxuICBcImNhdGVnb3J5U2hvcnRcIjogXCJzdHJpbmcgYXTDqSAyNFwiLFxuICBcInJlYWRNaW51dGVzXCI6IG7Dum1lcm8gaW50ZWlybyBkZSAxIGEgNjAwLFxuICBcInRhZ3NcIjogW1wiYXTDqSAxMiBzdHJpbmdzIGRlIGF0w6kgNDAgY2FyYWN0ZXJlc1wiXSxcbiAgXCJjb2xvclwiOiBcIiNSUkdHQkJcIixcbiAgXCJjcmVhdGVkQXRcIjogXCJJU08tODYwMSBVVENcIixcbiAgXCJzb3VyY2VVcmxcIjogXCJVUkwgaHR0cChzKSBlbmNvbnRyYWRhIG5hcyBmb250ZXM7IG9taXRhIHNlIG7Do28gaG91dmVyXCIsXG4gIFwic2VjdGlvbnNcIjogW1xuICAgIHtcbiAgICAgIFwiaGVhZGluZ1wiOiBcInN0cmluZyBhdMOpIDIwMFwiLFxuICAgICAgXCJibG9ja3NcIjogW1xuICAgICAgICB7IFwidHlwZVwiOiBcInBhcmFncmFwaFwiLCBcInRleHRcIjogXCJzdHJpbmdcIiB9LFxuICAgICAgICB7IFwidHlwZVwiOiBcImxpc3RcIiwgXCJvcmRlcmVkXCI6IHRydWUsIFwiaXRlbXNcIjogW1wic3RyaW5nXCIsIFwic3RyaW5nXCJdIH0sXG4gICAgICAgIHsgXCJ0eXBlXCI6IFwiaGlnaGxpZ2h0XCIsIFwidGV4dFwiOiBcInN0cmluZ1wiIH1cbiAgICAgIF1cbiAgICB9XG4gIF0sXG4gIFwicm9hZG1hcFwiOiB7XG4gICAgXCJzdGVwc1wiOiBbXG4gICAgICB7IFwiaWRcIjogXCJlMVwiLCBcInRpdGxlXCI6IFwic3RyaW5nXCIsIFwiZGVzY3JpcHRpb25cIjogXCJzdHJpbmdcIiwgXCJyZXN1bW9JZFwiOiBudWxsIH0sXG4gICAgICB7IFwiaWRcIjogXCJlMlwiLCBcInRpdGxlXCI6IFwic3RyaW5nXCIsIFwiZGVzY3JpcHRpb25cIjogXCJzdHJpbmdcIiwgXCJyZXN1bW9JZFwiOiBudWxsIH1cbiAgICBdXG4gIH0sXG4gIFwiZmxhc2hjYXJkc1wiOiBbXG4gICAgeyBcImZcIjogXCJwZXJndW50YSBjdXJ0YVwiLCBcInZcIjogXCJyZXNwb3N0YSBkaXJldGFcIiB9XG4gIF1cbn1cblxuUmVncmFzOlxuLSBcImlkXCI6IHVzZSBvIElEIGZvcm5lY2lkbyBubyBwcm9tcHQgb3UgZ2VyZSBcInJlc19cIiBzZWd1aWRvIGRlIDYgaGV4YWRlY2ltYWlzLlxuLSBPYnJpZ2F0w7NyaW9zOiBpZCwgdGl0bGUsIHNlY3Rpb25zLiBDcmllIGRlIDMgYSA2IHNlw6fDtWVzLCBjYWRhIHVtYSBjb20gcGVsbyBtZW5vcyAxIGJsb2NvLlxuLSBcInNvdXJjZVVybFwiOiB1c2UgdW1hIGRhcyBGT05URVMgbGlzdGFkYXMgbm8gcHJvbXB0OyBzZSBuZW5odW1hIGZvciBodHRwKHMpLCBvbWl0YSBvIGNhbXBvLlxuLSBcInJvYWRtYXAuc3RlcHNcIjogZGUgMiBhIDQgZXRhcGFzIHNlZ3VpbnRlcywgaWRzIHNlcXVlbmNpYWlzIGUgXCJyZXN1bW9JZFwiOiBudWxsIGVtIHRvZGFzLlxuLSBcImZsYXNoY2FyZHNcIjogZGUgNSBhIDggY2FyZHMgY29tIFwiZlwiIGUgXCJ2XCIgcHJlZW5jaGlkb3MuXG4tIFwiY3JlYXRlZEF0XCI6IHVzZSBvIHZhbG9yIElTTyBmb3JuZWNpZG8gbm8gcHJvbXB0IG91IGEgZGF0YSBhdHVhbC5cbi0gTsOjbyByZXBpdGEgbyBjb250ZcO6ZG8gZGFzIHBlcmd1bnRhcyBub3MgZmxhc2hjYXJkcyBjb20gYSBtZXNtYSByZWRhw6fDo28gZG9zIHBhcsOhZ3JhZm9zLlxuLSBBbnRlcyBkZSByZXNwb25kZXIsIGNvbmZpcmE6IEpTT04gdsOhbGlkbywgc2VtIGNhbXBvcyBleHRyYXMsIHNlbSB2w61yZ3VsYSBmaW5hbC5gO1xuXG50eXBlIEdlbWluaVJlc3BvbnNlID0ge1xuXHRjYW5kaWRhdGVzPzoge1xuXHRcdGNvbnRlbnQ/OiB7IHBhcnRzPzogeyB0ZXh0Pzogc3RyaW5nIH1bXSB9O1xuXHR9W107XG5cdGVycm9yPzogeyBtZXNzYWdlPzogc3RyaW5nIH07XG59O1xuXG5leHBvcnQgdHlwZSBHZW5lcmF0ZWRSZXN1bW8gPSB7XG5cdHJhdzogdW5rbm93bjtcblx0c291cmNlVXJsczogc3RyaW5nW107XG59O1xuXG5jb25zdCBpc0h0dHBVcmwgPSAodmFsdWU6IHN0cmluZyk6IGJvb2xlYW4gPT4gL15odHRwcz86XFwvXFwvL2kudGVzdCh2YWx1ZSk7XG5cbmNvbnN0IGdldE1vZGVsID0gYXN5bmMgKCk6IFByb21pc2U8c3RyaW5nPiA9PiB7XG5cdGNvbnN0IHN0b3JlZCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoR0VNSU5JX01PREVMX1NUT1JBR0VfS0VZKTtcblx0Y29uc3QgbW9kZWwgPSBzdG9yZWRbR0VNSU5JX01PREVMX1NUT1JBR0VfS0VZXTtcblx0cmV0dXJuIHR5cGVvZiBtb2RlbCA9PT0gXCJzdHJpbmdcIiAmJiBtb2RlbC50cmltKClcblx0XHQ/IG1vZGVsLnRyaW0oKVxuXHRcdDogREVGQVVMVF9HRU1JTklfTU9ERUw7XG59O1xuXG5jb25zdCBjb21wYWN0ID0gKHZhbHVlOiBzdHJpbmcpOiBzdHJpbmcgPT5cblx0dmFsdWUucmVwbGFjZSgvXFxzKy9nLCBcIiBcIikudHJpbSgpLnNsaWNlKDAsIDRfMDAwKTtcblxuZXhwb3J0IGNvbnN0IGJ1aWxkU291cmNlVGV4dCA9IChcblx0YWdncmVnYXRlZDogQWdncmVnYXRlZFBheWxvYWQsXG4pOiB7IHRleHQ6IHN0cmluZzsgc291cmNlVXJsczogc3RyaW5nW10gfSA9PiB7XG5cdGNvbnN0IHNvdXJjZVVybHMgPSBPYmplY3Qua2V5cyhhZ2dyZWdhdGVkLnBhZ2VzKS5maWx0ZXIoaXNIdHRwVXJsKTtcblx0Y29uc3QgcGFydHM6IHN0cmluZ1tdID0gW107XG5cdGxldCB1c2VkID0gMDtcblxuXHRmb3IgKGNvbnN0IFt1cmwsIHBhZ2VdIG9mIE9iamVjdC5lbnRyaWVzKGFnZ3JlZ2F0ZWQucGFnZXMpKSB7XG5cdFx0aWYgKHBhcnRzLmxlbmd0aCA+PSBNQVhfU0VDVElPTlMgfHwgdXNlZCA+PSBNQVhfU09VUkNFX0NIQVJTKSBicmVhaztcblxuXHRcdGNvbnN0IGxpbmVzID0gW2BGT05URTogJHt1cmx9YF07XG5cdFx0Zm9yIChjb25zdCBzZWN0aW9uIG9mIHBhZ2Uuc2VjdGlvbnMuc2xpY2UoMCwgTUFYX1NFQ1RJT05TKSkge1xuXHRcdFx0aWYgKHVzZWQgPj0gTUFYX1NPVVJDRV9DSEFSUykgYnJlYWs7XG5cdFx0XHRjb25zdCBpdGVtcyA9IHNlY3Rpb24uaXRlbXNcblx0XHRcdFx0LmZpbHRlcigoaXRlbSkgPT4gaXRlbS50cmltKCkpXG5cdFx0XHRcdC5zbGljZSgwLCBNQVhfSVRFTVNfUEVSX1NFQ1RJT04pXG5cdFx0XHRcdC5tYXAoKGl0ZW0pID0+IGAtICR7Y29tcGFjdChpdGVtKX1gKTtcblx0XHRcdGlmIChpdGVtcy5sZW5ndGggPT09IDApIGNvbnRpbnVlO1xuXG5cdFx0XHRjb25zdCBibG9jayA9IFtgIyMgJHtjb21wYWN0KHNlY3Rpb24uaGVhZGluZykgfHwgXCJDb250ZcO6ZG9cIn1gLCAuLi5pdGVtc10uam9pbihcblx0XHRcdFx0XCJcXG5cIixcblx0XHRcdCk7XG5cdFx0XHRsaW5lcy5wdXNoKGJsb2NrKTtcblx0XHRcdHVzZWQgKz0gYmxvY2subGVuZ3RoO1xuXHRcdH1cblxuXHRcdGlmIChsaW5lcy5sZW5ndGggPiAxKSBwYXJ0cy5wdXNoKGxpbmVzLmpvaW4oXCJcXG5cIikpO1xuXHR9XG5cblx0cmV0dXJuIHsgdGV4dDogcGFydHMuam9pbihcIlxcblxcblwiKS5zbGljZSgwLCBNQVhfU09VUkNFX0NIQVJTKSwgc291cmNlVXJscyB9O1xufTtcblxuY29uc3QgcGFyc2VKc29uT2JqZWN0ID0gKHRleHQ6IHN0cmluZyk6IHVua25vd24gPT4ge1xuXHRjb25zdCBjbGVhbiA9IHRleHRcblx0XHQudHJpbSgpXG5cdFx0LnJlcGxhY2UoL15gYGAoPzpqc29uKT9cXHMqL2ksIFwiXCIpXG5cdFx0LnJlcGxhY2UoL1xccypgYGAkL2ksIFwiXCIpO1xuXHRjb25zdCBzdGFydCA9IGNsZWFuLmluZGV4T2YoXCJ7XCIpO1xuXHRjb25zdCBlbmQgPSBjbGVhbi5sYXN0SW5kZXhPZihcIn1cIik7XG5cdGlmIChzdGFydCA9PT0gLTEgfHwgZW5kIDw9IHN0YXJ0KSB7XG5cdFx0dGhyb3cgbmV3IEVycm9yKFwiQSBJQSBuw6NvIGRldm9sdmV1IHVtIG9iamV0byBKU09OLlwiKTtcblx0fVxuXG5cdHRyeSB7XG5cdFx0cmV0dXJuIEpTT04ucGFyc2UoY2xlYW4uc2xpY2Uoc3RhcnQsIGVuZCArIDEpKSBhcyB1bmtub3duO1xuXHR9IGNhdGNoIHtcblx0XHR0aHJvdyBuZXcgRXJyb3IoXCJPIEpTT04gZGV2b2x2aWRvIHBlbGEgSUEgw6kgaW52w6FsaWRvLlwiKTtcblx0fVxufTtcblxuY29uc3QgcmVhZEdlbWluaUVycm9yID0gKHJhdzogc3RyaW5nLCBzdGF0dXM6IG51bWJlcik6IHN0cmluZyA9PiB7XG5cdHRyeSB7XG5cdFx0Y29uc3QgcGFyc2VkID0gSlNPTi5wYXJzZShyYXcpIGFzIEdlbWluaVJlc3BvbnNlO1xuXHRcdGlmIChwYXJzZWQuZXJyb3I/Lm1lc3NhZ2UpIHJldHVybiBwYXJzZWQuZXJyb3IubWVzc2FnZTtcblx0fSBjYXRjaCB7XG5cdFx0LyogcmVzcG9zdGEgc2VtIGNvcnBvIEpTT04gKi9cblx0fVxuXHRyZXR1cm4gYEdlbWluaSByZXNwb25kZXUgY29tIHN0YXR1cyAke3N0YXR1c30uYDtcbn07XG5cbmV4cG9ydCBjb25zdCBnZW5lcmF0ZVJlc3Vtb0pzb24gPSBhc3luYyAoe1xuXHRhZ2dyZWdhdGVkLFxuXHRhcGlLZXksXG59OiB7XG5cdGFnZ3JlZ2F0ZWQ6IEFnZ3JlZ2F0ZWRQYXlsb2FkO1xuXHRhcGlLZXk6IHN0cmluZztcbn0pOiBQcm9taXNlPEdlbmVyYXRlZFJlc3Vtbz4gPT4ge1xuXHRjb25zdCB7IHRleHQsIHNvdXJjZVVybHMgfSA9IGJ1aWxkU291cmNlVGV4dChhZ2dyZWdhdGVkKTtcblx0aWYgKCF0ZXh0LnRyaW0oKSkge1xuXHRcdHRocm93IG5ldyBFcnJvcihcIk5lbmh1bSBjb250ZcO6ZG8gZm9pIGNhcHR1cmFkbyBwYXJhIGdlcmFyIG8gcmVzdW1vLlwiKTtcblx0fVxuXG5cdGNvbnN0IG1vZGVsID0gYXdhaXQgZ2V0TW9kZWwoKTtcblx0Y29uc3QgcmVzcG9uc2UgPSBhd2FpdCBmZXRjaChcblx0XHRgJHtHRU1JTklfRU5EUE9JTlR9LyR7ZW5jb2RlVVJJQ29tcG9uZW50KG1vZGVsKX06Z2VuZXJhdGVDb250ZW50YCxcblx0XHR7XG5cdFx0XHRtZXRob2Q6IFwiUE9TVFwiLFxuXHRcdFx0aGVhZGVyczoge1xuXHRcdFx0XHRcIkNvbnRlbnQtVHlwZVwiOiBcImFwcGxpY2F0aW9uL2pzb25cIixcblx0XHRcdFx0XCJ4LWdvb2ctYXBpLWtleVwiOiBhcGlLZXksXG5cdFx0XHR9LFxuXHRcdFx0Ym9keTogSlNPTi5zdHJpbmdpZnkoe1xuXHRcdFx0XHRzeXN0ZW1JbnN0cnVjdGlvbjogeyBwYXJ0czogW3sgdGV4dDogU1lTVEVNX1BST01QVCB9XSB9LFxuXHRcdFx0XHRjb250ZW50czogW1xuXHRcdFx0XHRcdHtcblx0XHRcdFx0XHRcdHJvbGU6IFwidXNlclwiLFxuXHRcdFx0XHRcdFx0cGFydHM6IFtcblx0XHRcdFx0XHRcdFx0e1xuXHRcdFx0XHRcdFx0XHRcdHRleHQ6XG5cdFx0XHRcdFx0XHRcdFx0XHRgSUQgRE8gUkVTVU1POiByZXNfJHtjcnlwdG8ucmFuZG9tVVVJRCgpLnJlcGxhY2UoLy0vZywgXCJcIikuc2xpY2UoMCwgNil9XFxuYCArXG5cdFx0XHRcdFx0XHRcdFx0XHRgREFUQSBJU086ICR7bmV3IERhdGUoKS50b0lTT1N0cmluZygpfVxcbmAgK1xuXHRcdFx0XHRcdFx0XHRcdFx0YEZPTlRFUzogJHtzb3VyY2VVcmxzLmpvaW4oXCIgfCBcIikgfHwgXCJuZW5odW1hXCJ9XFxuXFxuYCArXG5cdFx0XHRcdFx0XHRcdFx0XHRgQ09OVEXDmkRPOlxcbiR7dGV4dH1gLFxuXHRcdFx0XHRcdFx0XHR9LFxuXHRcdFx0XHRcdFx0XSxcblx0XHRcdFx0XHR9LFxuXHRcdFx0XHRdLFxuXHRcdFx0XHRnZW5lcmF0aW9uQ29uZmlnOiB7XG5cdFx0XHRcdFx0cmVzcG9uc2VNaW1lVHlwZTogXCJhcHBsaWNhdGlvbi9qc29uXCIsXG5cdFx0XHRcdFx0dGVtcGVyYXR1cmU6IDAuMixcblx0XHRcdFx0XHRtYXhPdXRwdXRUb2tlbnM6IDhfMTkyLFxuXHRcdFx0XHR9LFxuXHRcdFx0fSksXG5cdFx0fSxcblx0KTtcblxuXHRjb25zdCByYXcgPSBhd2FpdCByZXNwb25zZS50ZXh0KCk7XG5cdGlmICghcmVzcG9uc2Uub2spIHtcblx0XHR0aHJvdyBuZXcgRXJyb3IocmVhZEdlbWluaUVycm9yKHJhdywgcmVzcG9uc2Uuc3RhdHVzKSk7XG5cdH1cblxuXHRsZXQgcGFyc2VkOiBHZW1pbmlSZXNwb25zZTtcblx0dHJ5IHtcblx0XHRwYXJzZWQgPSBKU09OLnBhcnNlKHJhdykgYXMgR2VtaW5pUmVzcG9uc2U7XG5cdH0gY2F0Y2gge1xuXHRcdHRocm93IG5ldyBFcnJvcihcIk7Do28gZm9pIHBvc3PDrXZlbCBsZXIgYSByZXNwb3N0YSBkbyBHZW1pbmkuXCIpO1xuXHR9XG5cblx0Y29uc3Qgb3V0cHV0ID0gcGFyc2VkLmNhbmRpZGF0ZXM/LlswXT8uY29udGVudD8ucGFydHNcblx0XHQ/Lm1hcCgocGFydCkgPT4gcGFydC50ZXh0ID8/IFwiXCIpXG5cdFx0LmpvaW4oXCJcIilcblx0XHQudHJpbSgpO1xuXG5cdGlmICghb3V0cHV0KSB7XG5cdFx0dGhyb3cgbmV3IEVycm9yKFwiTyBHZW1pbmkgbsOjbyBkZXZvbHZldSBjb250ZcO6ZG8gcGFyYSBvIHJlc3Vtby5cIik7XG5cdH1cblxuXHRyZXR1cm4geyByYXc6IHBhcnNlSnNvbk9iamVjdChvdXRwdXQpLCBzb3VyY2VVcmxzIH07XG59O1xuIiwiZXhwb3J0IHR5cGUgUmVzdW1vQmxvY2sgPVxuXHR8IHsgdHlwZTogXCJwYXJhZ3JhcGhcIjsgdGV4dDogc3RyaW5nIH1cblx0fCB7IHR5cGU6IFwibGlzdFwiOyBvcmRlcmVkOiBib29sZWFuOyBpdGVtczogc3RyaW5nW10gfVxuXHR8IHsgdHlwZTogXCJoaWdobGlnaHRcIjsgdGV4dDogc3RyaW5nIH07XG5cbmV4cG9ydCB0eXBlIFJlc3Vtb1N0ZXAgPSB7XG5cdGlkOiBzdHJpbmc7XG5cdHRpdGxlOiBzdHJpbmc7XG5cdGRlc2NyaXB0aW9uOiBzdHJpbmc7XG5cdHJlc3Vtb0lkOiBudWxsO1xufTtcblxuZXhwb3J0IHR5cGUgUmVzdW1vSnNvbiA9IHtcblx0aWQ6IHN0cmluZztcblx0dGl0bGU6IHN0cmluZztcblx0Y2F0ZWdvcnk6IHN0cmluZztcblx0Y2F0ZWdvcnlTaG9ydDogc3RyaW5nO1xuXHRyZWFkTWludXRlczogbnVtYmVyO1xuXHR0YWdzOiBzdHJpbmdbXTtcblx0Y29sb3I6IHN0cmluZztcblx0Y3JlYXRlZEF0OiBzdHJpbmc7XG5cdHNvdXJjZVVybD86IHN0cmluZztcblx0c2VjdGlvbnM6IHsgaGVhZGluZzogc3RyaW5nOyBibG9ja3M6IFJlc3Vtb0Jsb2NrW10gfVtdO1xuXHRyb2FkbWFwOiB7IHN0ZXBzOiBSZXN1bW9TdGVwW10gfTtcblx0Zmxhc2hjYXJkczogeyBmOiBzdHJpbmc7IHY6IHN0cmluZyB9W107XG59O1xuXG5jb25zdCBpc1JlY29yZCA9ICh2YWx1ZTogdW5rbm93bik6IHZhbHVlIGlzIFJlY29yZDxzdHJpbmcsIHVua25vd24+ID0+XG5cdHR5cGVvZiB2YWx1ZSA9PT0gXCJvYmplY3RcIiAmJiB2YWx1ZSAhPT0gbnVsbCAmJiAhQXJyYXkuaXNBcnJheSh2YWx1ZSk7XG5cbmNvbnN0IHRleHQgPSAodmFsdWU6IHVua25vd24sIG1heDogbnVtYmVyKTogc3RyaW5nID0+XG5cdHR5cGVvZiB2YWx1ZSA9PT0gXCJzdHJpbmdcIiA/IHZhbHVlLnRyaW0oKS5zbGljZSgwLCBtYXgpIDogXCJcIjtcblxuY29uc3QgYXJyYXlPZiA9ICh2YWx1ZTogdW5rbm93bik6IHVua25vd25bXSA9PlxuXHRBcnJheS5pc0FycmF5KHZhbHVlKSA/IHZhbHVlIDogW107XG5cbmNvbnN0IG1ha2VJZCA9ICgpOiBzdHJpbmcgPT4ge1xuXHRjb25zdCBieXRlcyA9IG5ldyBVaW50OEFycmF5KDMpO1xuXHRjcnlwdG8uZ2V0UmFuZG9tVmFsdWVzKGJ5dGVzKTtcblx0cmV0dXJuIGByZXNfJHtBcnJheS5mcm9tKGJ5dGVzLCAoYnl0ZSkgPT4gYnl0ZS50b1N0cmluZygxNikucGFkU3RhcnQoMiwgXCIwXCIpKS5qb2luKFwiXCIpfWA7XG59O1xuXG5jb25zdCBjYXRlZ29yeVNob3J0ID0gKGNhdGVnb3J5OiBzdHJpbmcpOiBzdHJpbmcgPT5cblx0KGNhdGVnb3J5LnNwbGl0KC9bJiwvfOKAk+KAlC1dLylbMF0udHJpbSgpIHx8IFwiR2VyYWxcIikuc2xpY2UoMCwgMjQpO1xuXG5jb25zdCBjb2xvckZvciA9IChjYXRlZ29yeTogc3RyaW5nKTogc3RyaW5nID0+IHtcblx0Y29uc3QgcGFsZXR0ZSA9IFtcblx0XHRcIiMxMkI3NkFcIixcblx0XHRcIiMyRTkwRkFcIixcblx0XHRcIiM3QTVBRjhcIixcblx0XHRcIiNGNzkwMDlcIixcblx0XHRcIiNGMDQ0MzhcIixcblx0XHRcIiMwNkI2RDRcIixcblx0XTtcblx0bGV0IGhhc2ggPSAwO1xuXHRmb3IgKGNvbnN0IGNoYXIgb2YgY2F0ZWdvcnkpIGhhc2ggPSAoaGFzaCAqIDMxICsgY2hhci5jaGFyQ29kZUF0KDApKSA+Pj4gMDtcblx0cmV0dXJuIHBhbGV0dGVbaGFzaCAlIHBhbGV0dGUubGVuZ3RoXTtcbn07XG5cbmNvbnN0IG5vcm1hbGl6ZUJsb2NrcyA9ICh2YWx1ZTogdW5rbm93bik6IFJlc3Vtb0Jsb2NrW10gPT4ge1xuXHRjb25zdCBibG9ja3M6IFJlc3Vtb0Jsb2NrW10gPSBbXTtcblxuXHRmb3IgKGNvbnN0IHJhdyBvZiBhcnJheU9mKHZhbHVlKS5zbGljZSgwLCA1MDApKSB7XG5cdFx0aWYgKHR5cGVvZiByYXcgPT09IFwic3RyaW5nXCIpIHtcblx0XHRcdGNvbnN0IGNvbnRlbnQgPSB0ZXh0KHJhdywgMjBfMDAwKTtcblx0XHRcdGlmIChjb250ZW50KSBibG9ja3MucHVzaCh7IHR5cGU6IFwicGFyYWdyYXBoXCIsIHRleHQ6IGNvbnRlbnQgfSk7XG5cdFx0XHRjb250aW51ZTtcblx0XHR9XG5cdFx0aWYgKCFpc1JlY29yZChyYXcpKSBjb250aW51ZTtcblxuXHRcdGlmIChyYXcudHlwZSA9PT0gXCJsaXN0XCIpIHtcblx0XHRcdGNvbnN0IGl0ZW1zID0gYXJyYXlPZihyYXcuaXRlbXMpXG5cdFx0XHRcdC5tYXAoKGl0ZW0pID0+IHRleHQoaXRlbSwgMl8wMDApKVxuXHRcdFx0XHQuZmlsdGVyKEJvb2xlYW4pXG5cdFx0XHRcdC5zbGljZSgwLCAyMDApO1xuXHRcdFx0aWYgKGl0ZW1zLmxlbmd0aCkge1xuXHRcdFx0XHRibG9ja3MucHVzaCh7IHR5cGU6IFwibGlzdFwiLCBvcmRlcmVkOiByYXcub3JkZXJlZCA9PT0gdHJ1ZSwgaXRlbXMgfSk7XG5cdFx0XHR9XG5cdFx0XHRjb250aW51ZTtcblx0XHR9XG5cblx0XHRjb25zdCBjb250ZW50ID0gdGV4dChyYXcudGV4dCwgMjBfMDAwKTtcblx0XHRpZiAoIWNvbnRlbnQpIGNvbnRpbnVlO1xuXHRcdGJsb2Nrcy5wdXNoKHtcblx0XHRcdHR5cGU6IHJhdy50eXBlID09PSBcImhpZ2hsaWdodFwiID8gXCJoaWdobGlnaHRcIiA6IFwicGFyYWdyYXBoXCIsXG5cdFx0XHR0ZXh0OiBjb250ZW50LFxuXHRcdH0pO1xuXHR9XG5cblx0cmV0dXJuIGJsb2Nrcztcbn07XG5cbmNvbnN0IG5vcm1hbGl6ZVNlY3Rpb25zID0gKHZhbHVlOiB1bmtub3duKTogUmVzdW1vSnNvbltcInNlY3Rpb25zXCJdID0+IHtcblx0Y29uc3Qgc2VjdGlvbnM6IFJlc3Vtb0pzb25bXCJzZWN0aW9uc1wiXSA9IFtdO1xuXG5cdGZvciAoY29uc3QgcmF3IG9mIGFycmF5T2YodmFsdWUpLnNsaWNlKDAsIDEwMCkpIHtcblx0XHRpZiAoIWlzUmVjb3JkKHJhdykpIGNvbnRpbnVlO1xuXHRcdGNvbnN0IGJsb2NrcyA9IG5vcm1hbGl6ZUJsb2Nrcyhcblx0XHRcdEFycmF5LmlzQXJyYXkocmF3LmJsb2NrcykgPyByYXcuYmxvY2tzIDogcmF3LnRleHQsXG5cdFx0KTtcblx0XHRjb25zdCBoZWFkaW5nID0gdGV4dChyYXcuaGVhZGluZywgMjAwKTtcblx0XHRpZiAoaGVhZGluZyB8fCBibG9ja3MubGVuZ3RoKSBzZWN0aW9ucy5wdXNoKHsgaGVhZGluZywgYmxvY2tzIH0pO1xuXHR9XG5cblx0cmV0dXJuIHNlY3Rpb25zO1xufTtcblxuY29uc3Qgbm9ybWFsaXplU3RlcHMgPSAodmFsdWU6IHVua25vd24pOiBSZXN1bW9TdGVwW10gPT4ge1xuXHRjb25zdCBzdGVwczogUmVzdW1vU3RlcFtdID0gW107XG5cdGNvbnN0IHNvdXJjZSA9IGlzUmVjb3JkKHZhbHVlKSAmJiBBcnJheS5pc0FycmF5KHZhbHVlLnN0ZXBzKSA/IHZhbHVlLnN0ZXBzIDogdmFsdWU7XG5cblx0Zm9yIChjb25zdCByYXcgb2YgYXJyYXlPZihzb3VyY2UpLnNsaWNlKDAsIDUwKSkge1xuXHRcdGlmICghaXNSZWNvcmQocmF3KSkgY29udGludWU7XG5cdFx0Y29uc3QgdGl0bGUgPSB0ZXh0KHJhdy50aXRsZSwgMjAwKTtcblx0XHRpZiAoIXRpdGxlKSBjb250aW51ZTtcblx0XHRzdGVwcy5wdXNoKHtcblx0XHRcdGlkOiB0ZXh0KHJhdy5pZCwgODApIHx8IGBlJHtzdGVwcy5sZW5ndGggKyAxfWAsXG5cdFx0XHR0aXRsZSxcblx0XHRcdGRlc2NyaXB0aW9uOiB0ZXh0KHJhdy5kZXNjcmlwdGlvbiwgMzAwKSxcblx0XHRcdHJlc3Vtb0lkOiBudWxsLFxuXHRcdH0pO1xuXHR9XG5cblx0Y29uc3QgdXNlZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXHRmb3IgKGNvbnN0IHN0ZXAgb2Ygc3RlcHMpIHtcblx0XHRsZXQgaWQgPSBzdGVwLmlkIHx8IGBlJHt1c2VkLnNpemUgKyAxfWA7XG5cdFx0d2hpbGUgKHVzZWQuaGFzKGlkKSkgaWQgKz0gXCJfXCI7XG5cdFx0c3RlcC5pZCA9IGlkO1xuXHRcdHVzZWQuYWRkKGlkKTtcblx0fVxuXG5cdHJldHVybiBzdGVwcztcbn07XG5cbmNvbnN0IG5vcm1hbGl6ZUNhcmRzID0gKHZhbHVlOiB1bmtub3duKTogUmVzdW1vSnNvbltcImZsYXNoY2FyZHNcIl0gPT4ge1xuXHRjb25zdCBjYXJkczogUmVzdW1vSnNvbltcImZsYXNoY2FyZHNcIl0gPSBbXTtcblxuXHRmb3IgKGNvbnN0IHJhdyBvZiBhcnJheU9mKHZhbHVlKS5zbGljZSgwLCAyMDApKSB7XG5cdFx0aWYgKCFpc1JlY29yZChyYXcpKSBjb250aW51ZTtcblx0XHRjb25zdCBmID0gdGV4dChyYXcuZiwgMV8wMDApO1xuXHRcdGNvbnN0IHYgPSB0ZXh0KHJhdy52LCAzXzAwMCk7XG5cdFx0aWYgKGYgJiYgdikgY2FyZHMucHVzaCh7IGYsIHYgfSk7XG5cdH1cblxuXHRyZXR1cm4gY2FyZHM7XG59O1xuXG5jb25zdCBub3JtYWxpemVEYXRlID0gKHZhbHVlOiB1bmtub3duKTogc3RyaW5nID0+IHtcblx0Y29uc3QgZGF0ZSA9IG5ldyBEYXRlKHRleHQodmFsdWUsIDQwKSk7XG5cdHJldHVybiBOdW1iZXIuaXNOYU4oZGF0ZS5nZXRUaW1lKCkpID8gbmV3IERhdGUoKS50b0lTT1N0cmluZygpIDogZGF0ZS50b0lTT1N0cmluZygpO1xufTtcblxuY29uc3QgdmFsaWRTb3VyY2VVcmwgPSAodmFsdWU6IHVua25vd24pOiBzdHJpbmcgfCB1bmRlZmluZWQgPT4ge1xuXHRjb25zdCBjYW5kaWRhdGUgPSB0ZXh0KHZhbHVlLCAyXzAwMCk7XG5cdHRyeSB7XG5cdFx0Y29uc3QgdXJsID0gbmV3IFVSTChjYW5kaWRhdGUpO1xuXHRcdHJldHVybiB1cmwucHJvdG9jb2wgPT09IFwiaHR0cDpcIiB8fCB1cmwucHJvdG9jb2wgPT09IFwiaHR0cHM6XCJcblx0XHRcdD8gdXJsLnRvU3RyaW5nKClcblx0XHRcdDogdW5kZWZpbmVkO1xuXHR9IGNhdGNoIHtcblx0XHRyZXR1cm4gdW5kZWZpbmVkO1xuXHR9XG59O1xuXG5leHBvcnQgY29uc3Qgbm9ybWFsaXplUmVzdW1vID0gKFxuXHRyYXc6IHVua25vd24sXG5cdHNvdXJjZVVybHM6IHN0cmluZ1tdID0gW10sXG4pOiBSZXN1bW9Kc29uID0+IHtcblx0Y29uc3QgZGF0YSA9IGlzUmVjb3JkKHJhdykgPyByYXcgOiB7fTtcblx0Y29uc3QgY2F0ZWdvcnkgPSB0ZXh0KGRhdGEuY2F0ZWdvcnksIDgwKSB8fCBcIkdlcmFsXCI7XG5cdGNvbnN0IHNlY3Rpb25zID0gbm9ybWFsaXplU2VjdGlvbnMoZGF0YS5zZWN0aW9ucyk7XG5cdGNvbnN0IHNvdXJjZVVybCA9XG5cdFx0dmFsaWRTb3VyY2VVcmwoZGF0YS5zb3VyY2VVcmwpID8/XG5cdFx0c291cmNlVXJscy5tYXAoKHVybCkgPT4gdmFsaWRTb3VyY2VVcmwodXJsKSkuZmluZChCb29sZWFuKTtcblxuXHRjb25zdCByZXN1bW86IFJlc3Vtb0pzb24gPSB7XG5cdFx0aWQ6IHRleHQoZGF0YS5pZCwgMTIwKSB8fCBtYWtlSWQoKSxcblx0XHR0aXRsZTogdGV4dChkYXRhLnRpdGxlLCAyMDApIHx8IHNlY3Rpb25zWzBdPy5oZWFkaW5nIHx8IFwiUmVzdW1vIEFSSUFcIixcblx0XHRjYXRlZ29yeSxcblx0XHRjYXRlZ29yeVNob3J0OiB0ZXh0KGRhdGEuY2F0ZWdvcnlTaG9ydCwgMjQpIHx8IGNhdGVnb3J5U2hvcnQoY2F0ZWdvcnkpLFxuXHRcdHJlYWRNaW51dGVzOiBNYXRoLm1pbihcblx0XHRcdDYwMCxcblx0XHRcdE1hdGgubWF4KDEsIE1hdGgucm91bmQoTnVtYmVyKGRhdGEucmVhZE1pbnV0ZXMpIHx8IDEpKSxcblx0XHQpLFxuXHRcdHRhZ3M6IEFycmF5LmZyb20oXG5cdFx0XHRuZXcgU2V0KGFycmF5T2YoZGF0YS50YWdzKS5tYXAoKHRhZykgPT4gdGV4dCh0YWcsIDQwKSkuZmlsdGVyKEJvb2xlYW4pKSxcblx0XHQpLnNsaWNlKDAsIDEyKSxcblx0XHRjb2xvcjogL14jWzAtOWEtZl17Nn0kL2kudGVzdCh0ZXh0KGRhdGEuY29sb3IsIDcpKVxuXHRcdFx0PyB0ZXh0KGRhdGEuY29sb3IsIDcpXG5cdFx0XHQ6IGNvbG9yRm9yKGNhdGVnb3J5KSxcblx0XHRjcmVhdGVkQXQ6IG5vcm1hbGl6ZURhdGUoZGF0YS5jcmVhdGVkQXQpLFxuXHRcdHNlY3Rpb25zOiBzZWN0aW9ucy5sZW5ndGhcblx0XHRcdD8gc2VjdGlvbnNcblx0XHRcdDogW1xuXHRcdFx0XHRcdHtcblx0XHRcdFx0XHRcdGhlYWRpbmc6IFwiUmVzdW1vXCIsXG5cdFx0XHRcdFx0XHRibG9ja3M6IFtcblx0XHRcdFx0XHRcdFx0e1xuXHRcdFx0XHRcdFx0XHRcdHR5cGU6IFwicGFyYWdyYXBoXCIsXG5cdFx0XHRcdFx0XHRcdFx0dGV4dDogdGV4dChkYXRhLmJvZHksIDIwXzAwMCkgfHwgXCJSZXN1bW8gZ2VyYWRvIHBlbGEgSUEuXCIsXG5cdFx0XHRcdFx0XHRcdH0sXG5cdFx0XHRcdFx0XHRdLFxuXHRcdFx0XHRcdH0sXG5cdFx0XHRcdF0sXG5cdFx0cm9hZG1hcDogeyBzdGVwczogbm9ybWFsaXplU3RlcHMoZGF0YS5yb2FkbWFwKSB9LFxuXHRcdGZsYXNoY2FyZHM6IG5vcm1hbGl6ZUNhcmRzKGRhdGEuZmxhc2hjYXJkcyksXG5cdH07XG5cblx0aWYgKHNvdXJjZVVybCkgcmVzdW1vLnNvdXJjZVVybCA9IHNvdXJjZVVybDtcblx0cmV0dXJuIHJlc3Vtbztcbn07XG4iLCJleHBvcnQgY29uc3QgVE9HR0xFX01BSU5fUEFORUxfTUVTU0FHRSA9IFwiQVJJQV9UT0dHTEVfTUFJTl9QQU5FTFwiO1xuZXhwb3J0IGNvbnN0IFZJRVdFRF9DT05URU5UX01FU1NBR0UgPSBcIkFSSUFfVklFV0VEX0NPTlRFTlRcIjtcbmV4cG9ydCBjb25zdCBTVEFSVF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRSA9IFwiQVJJQV9TVEFSVF9NT05JVE9SSU5HX1NFU1NJT05cIjtcbmV4cG9ydCBjb25zdCBTVE9QX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFID0gXCJBUklBX1NUT1BfTU9OSVRPUklOR19TRVNTSU9OXCI7XG5leHBvcnQgY29uc3QgR0VUX01PTklUT1JJTkdfU0VTU0lPTl9TVEFUVVNfTUVTU0FHRSA9IFwiQVJJQV9HRVRfTU9OSVRPUklOR19TRVNTSU9OX1NUQVRVU1wiO1xuZXhwb3J0IGNvbnN0IFNUT1BfUEFZTE9BRF9NRVNTQUdFID0gXCJBUklBX1NUT1BfUEFZTE9BRFwiO1xuZXhwb3J0IGNvbnN0IFNUQVJUX1RSQUNLSU5HX01FU1NBR0UgPSBcIkFSSUFfU1RBUlRfVFJBQ0tJTkdcIjtcbmV4cG9ydCBjb25zdCBTVE9QX1RSQUNLSU5HX01FU1NBR0UgPSBcIkFSSUFfU1RPUF9UUkFDS0lOR1wiO1xuZXhwb3J0IGNvbnN0IFNFTkRfVEFCX1BBWUxPQURfTUVTU0FHRSA9IFwiQVJJQV9TRU5EX1RBQl9QQVlMT0FEXCI7XG5leHBvcnQgY29uc3QgU1VNTUFSWV9TVEFUVVNfTUVTU0FHRSA9IFwiQVJJQV9TVU1NQVJZX1NUQVRVU1wiO1xuXG5leHBvcnQgdHlwZSBUb2dnbGVNYWluUGFuZWxNZXNzYWdlID0ge1xuXHR0eXBlOiB0eXBlb2YgVE9HR0xFX01BSU5fUEFORUxfTUVTU0FHRTtcbn07XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVUb2dnbGVNYWluUGFuZWxNZXNzYWdlID0gKCk6IFRvZ2dsZU1haW5QYW5lbE1lc3NhZ2UgPT4gKHtcblx0dHlwZTogVE9HR0xFX01BSU5fUEFORUxfTUVTU0FHRSxcbn0pO1xuXG5leHBvcnQgY29uc3QgaXNUb2dnbGVNYWluUGFuZWxNZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogbWVzc2FnZSBpcyBUb2dnbGVNYWluUGFuZWxNZXNzYWdlID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IFRPR0dMRV9NQUlOX1BBTkVMX01FU1NBR0U7XG5cbmV4cG9ydCB0eXBlIFZpZXdlZENvbnRlbnRNZXNzYWdlID0ge1xuXHR0eXBlOiB0eXBlb2YgVklFV0VEX0NPTlRFTlRfTUVTU0FHRTtcblx0dXJsOiBzdHJpbmc7XG5cdGNvbnRlbnQ6IHN0cmluZ1tdO1xufTtcblxuZXhwb3J0IGNvbnN0IGNyZWF0ZVZpZXdlZENvbnRlbnRNZXNzYWdlID0gKFxuXHR1cmw6IHN0cmluZyxcblx0Y29udGVudDogc3RyaW5nW10sXG4pOiBWaWV3ZWRDb250ZW50TWVzc2FnZSA9PiAoe1xuXHR0eXBlOiBWSUVXRURfQ09OVEVOVF9NRVNTQUdFLFxuXHR1cmwsXG5cdGNvbnRlbnQsXG59KTtcblxuZXhwb3J0IGNvbnN0IGlzVmlld2VkQ29udGVudE1lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBtZXNzYWdlIGlzIFZpZXdlZENvbnRlbnRNZXNzYWdlID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHRcInVybFwiIGluIG1lc3NhZ2UgJiZcblx0XCJjb250ZW50XCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IFZJRVdFRF9DT05URU5UX01FU1NBR0UgJiZcblx0dHlwZW9mIG1lc3NhZ2UudXJsID09PSBcInN0cmluZ1wiICYmXG5cdEFycmF5LmlzQXJyYXkobWVzc2FnZS5jb250ZW50KSAmJlxuXHRtZXNzYWdlLmNvbnRlbnQuZXZlcnkoKGl0ZW0pID0+IHR5cGVvZiBpdGVtID09PSBcInN0cmluZ1wiKTtcblxudHlwZSBNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPSB7XG5cdHR5cGU6XG5cdFx0fCB0eXBlb2YgU1RBUlRfTU9OSVRPUklOR19TRVNTSU9OX01FU1NBR0Vcblx0XHR8IHR5cGVvZiBTVE9QX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFXG5cdFx0fCB0eXBlb2YgR0VUX01PTklUT1JJTkdfU0VTU0lPTl9TVEFUVVNfTUVTU0FHRTtcbn07XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVTdGFydE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9ICgpOiBNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPT4gKHtcblx0dHlwZTogU1RBUlRfTU9OSVRPUklOR19TRVNTSU9OX01FU1NBR0UsXG59KTtcblxuZXhwb3J0IGNvbnN0IGNyZWF0ZVN0b3BNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPSAoKTogTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0+ICh7XG5cdHR5cGU6IFNUT1BfTU9OSVRPUklOR19TRVNTSU9OX01FU1NBR0UsXG59KTtcblxuZXhwb3J0IGNvbnN0IGNyZWF0ZUdldE1vbml0b3JpbmdTZXNzaW9uU3RhdHVzTWVzc2FnZSA9ICgpOiBNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPT4gKHtcblx0dHlwZTogR0VUX01PTklUT1JJTkdfU0VTU0lPTl9TVEFUVVNfTUVTU0FHRSxcbn0pO1xuXG5leHBvcnQgY29uc3QgaXNNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBtZXNzYWdlIGlzIE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0KG1lc3NhZ2UudHlwZSA9PT0gU1RBUlRfTU9OSVRPUklOR19TRVNTSU9OX01FU1NBR0UgfHxcblx0XHRtZXNzYWdlLnR5cGUgPT09IFNUT1BfTU9OSVRPUklOR19TRVNTSU9OX01FU1NBR0UgfHxcblx0XHRtZXNzYWdlLnR5cGUgPT09IEdFVF9NT05JVE9SSU5HX1NFU1NJT05fU1RBVFVTX01FU1NBR0UpO1xuXG5leHBvcnQgdHlwZSBTdG9wUGF5bG9hZE1lc3NhZ2UgPSB7XG5cdHR5cGU6IHR5cGVvZiBTVE9QX1BBWUxPQURfTUVTU0FHRTtcblx0dXJsOiBzdHJpbmc7XG5cdHN0b3BwZWRBdDogc3RyaW5nO1xuXHR0b3RhbEVsZW1lbnRzOiBudW1iZXI7XG5cdHNlY3Rpb25zOiB7IGhlYWRpbmc6IHN0cmluZzsgaGVhZGluZ0xldmVsOiBudW1iZXI7IGl0ZW1zOiBzdHJpbmdbXSB9W107XG5cdGtleXdvcmRzOiBzdHJpbmdbXTtcbn07XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVTdG9wUGF5bG9hZE1lc3NhZ2UgPSAoXG5cdHVybDogc3RyaW5nLFxuXHRzdG9wcGVkQXQ6IHN0cmluZyxcblx0dG90YWxFbGVtZW50czogbnVtYmVyLFxuXHRzZWN0aW9uczogeyBoZWFkaW5nOiBzdHJpbmc7IGhlYWRpbmdMZXZlbDogbnVtYmVyOyBpdGVtczogc3RyaW5nW10gfVtdLFxuXHRrZXl3b3Jkczogc3RyaW5nW10sXG4pOiBTdG9wUGF5bG9hZE1lc3NhZ2UgPT4gKHtcblx0dHlwZTogU1RPUF9QQVlMT0FEX01FU1NBR0UsXG5cdHVybCxcblx0c3RvcHBlZEF0LFxuXHR0b3RhbEVsZW1lbnRzLFxuXHRzZWN0aW9ucyxcblx0a2V5d29yZHMsXG59KTtcblxuZXhwb3J0IGNvbnN0IGlzU3RvcFBheWxvYWRNZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogbWVzc2FnZSBpcyBTdG9wUGF5bG9hZE1lc3NhZ2UgPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdG1lc3NhZ2UudHlwZSA9PT0gU1RPUF9QQVlMT0FEX01FU1NBR0UgJiZcblx0XCJ1cmxcIiBpbiBtZXNzYWdlICYmXG5cdFwic3RvcHBlZEF0XCIgaW4gbWVzc2FnZSAmJlxuXHRcInRvdGFsRWxlbWVudHNcIiBpbiBtZXNzYWdlICYmXG5cdFwic2VjdGlvbnNcIiBpbiBtZXNzYWdlICYmXG5cdFwia2V5d29yZHNcIiBpbiBtZXNzYWdlO1xuXG5leHBvcnQgdHlwZSBTdGFydFRyYWNraW5nTWVzc2FnZSA9IHtcblx0dHlwZTogdHlwZW9mIFNUQVJUX1RSQUNLSU5HX01FU1NBR0U7XG59O1xuXG5leHBvcnQgdHlwZSBTdG9wVHJhY2tpbmdNZXNzYWdlID0ge1xuXHR0eXBlOiB0eXBlb2YgU1RPUF9UUkFDS0lOR19NRVNTQUdFO1xufTtcblxuZXhwb3J0IGNvbnN0IGNyZWF0ZVN0YXJ0VHJhY2tpbmdNZXNzYWdlID0gKCk6IFN0YXJ0VHJhY2tpbmdNZXNzYWdlID0+ICh7XG5cdHR5cGU6IFNUQVJUX1RSQUNLSU5HX01FU1NBR0UsXG59KTtcblxuZXhwb3J0IGNvbnN0IGNyZWF0ZVN0b3BUcmFja2luZ01lc3NhZ2UgPSAoKTogU3RvcFRyYWNraW5nTWVzc2FnZSA9PiAoe1xuXHR0eXBlOiBTVE9QX1RSQUNLSU5HX01FU1NBR0UsXG59KTtcblxuZXhwb3J0IGNvbnN0IGlzU3RhcnRUcmFja2luZ01lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBtZXNzYWdlIGlzIFN0YXJ0VHJhY2tpbmdNZXNzYWdlID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IFNUQVJUX1RSQUNLSU5HX01FU1NBR0U7XG5cbmV4cG9ydCBjb25zdCBpc1N0b3BUcmFja2luZ01lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBtZXNzYWdlIGlzIFN0b3BUcmFja2luZ01lc3NhZ2UgPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdG1lc3NhZ2UudHlwZSA9PT0gU1RPUF9UUkFDS0lOR19NRVNTQUdFO1xuXG5leHBvcnQgdHlwZSBUYWJQYXlsb2FkTWVzc2FnZSA9IHtcblx0dHlwZTogdHlwZW9mIFNFTkRfVEFCX1BBWUxPQURfTUVTU0FHRTtcblx0dXJsOiBzdHJpbmc7XG5cdHNlY3Rpb25zOiB7IGhlYWRpbmc6IHN0cmluZzsgaGVhZGluZ0xldmVsOiBudW1iZXI7IGl0ZW1zOiBzdHJpbmdbXSB9W107XG5cdGtleXdvcmRzOiBzdHJpbmdbXTtcbn07XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVUYWJQYXlsb2FkTWVzc2FnZSA9IChcblx0dXJsOiBzdHJpbmcsXG5cdHNlY3Rpb25zOiB7IGhlYWRpbmc6IHN0cmluZzsgaGVhZGluZ0xldmVsOiBudW1iZXI7IGl0ZW1zOiBzdHJpbmdbXSB9W10sXG5cdGtleXdvcmRzOiBzdHJpbmdbXSxcbik6IFRhYlBheWxvYWRNZXNzYWdlID0+ICh7XG5cdHR5cGU6IFNFTkRfVEFCX1BBWUxPQURfTUVTU0FHRSxcblx0dXJsLFxuXHRzZWN0aW9ucyxcblx0a2V5d29yZHMsXG59KTtcblxuZXhwb3J0IGNvbnN0IGlzVGFiUGF5bG9hZE1lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBtZXNzYWdlIGlzIFRhYlBheWxvYWRNZXNzYWdlID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IFNFTkRfVEFCX1BBWUxPQURfTUVTU0FHRSAmJlxuXHRcInVybFwiIGluIG1lc3NhZ2UgJiZcblx0XCJzZWN0aW9uc1wiIGluIG1lc3NhZ2UgJiZcblx0XCJrZXl3b3Jkc1wiIGluIG1lc3NhZ2U7XG5cbmV4cG9ydCB0eXBlIFN1bW1hcnlTdGF0dXMgPSBcImdlbmVyYXRpbmdcIiB8IFwic3VjY2Vzc1wiIHwgXCJlcnJvclwiO1xuXG5leHBvcnQgdHlwZSBTdW1tYXJ5U3RhdHVzTWVzc2FnZSA9IHtcblx0dHlwZTogdHlwZW9mIFNVTU1BUllfU1RBVFVTX01FU1NBR0U7XG5cdHN0YXR1czogU3VtbWFyeVN0YXR1cztcblx0bWVzc2FnZTogc3RyaW5nO1xuXHRyZXN1bW9JZD86IHN0cmluZztcbn07XG5cbmV4cG9ydCBjb25zdCBjcmVhdGVTdW1tYXJ5U3RhdHVzTWVzc2FnZSA9IChcblx0c3RhdHVzOiBTdW1tYXJ5U3RhdHVzLFxuXHRtZXNzYWdlOiBzdHJpbmcsXG5cdHJlc3Vtb0lkPzogc3RyaW5nLFxuKTogU3VtbWFyeVN0YXR1c01lc3NhZ2UgPT4gKHtcblx0dHlwZTogU1VNTUFSWV9TVEFUVVNfTUVTU0FHRSxcblx0c3RhdHVzLFxuXHRtZXNzYWdlLFxuXHQuLi4ocmVzdW1vSWQgPyB7IHJlc3Vtb0lkIH0gOiB7fSksXG59KTtcblxuZXhwb3J0IGNvbnN0IGlzU3VtbWFyeVN0YXR1c01lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBtZXNzYWdlIGlzIFN1bW1hcnlTdGF0dXNNZXNzYWdlID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IFNVTU1BUllfU1RBVFVTX01FU1NBR0UgJiZcblx0XCJzdGF0dXNcIiBpbiBtZXNzYWdlICYmXG5cdChtZXNzYWdlLnN0YXR1cyA9PT0gXCJnZW5lcmF0aW5nXCIgfHxcblx0XHRtZXNzYWdlLnN0YXR1cyA9PT0gXCJzdWNjZXNzXCIgfHxcblx0XHRtZXNzYWdlLnN0YXR1cyA9PT0gXCJlcnJvclwiKSAmJlxuXHRcIm1lc3NhZ2VcIiBpbiBtZXNzYWdlICYmXG5cdHR5cGVvZiBtZXNzYWdlLm1lc3NhZ2UgPT09IFwic3RyaW5nXCI7XG5cbmV4cG9ydCBjb25zdCBpc0dldE1vbml0b3JpbmdTZXNzaW9uU3RhdHVzTWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IGJvb2xlYW4gPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdG1lc3NhZ2UudHlwZSA9PT0gR0VUX01PTklUT1JJTkdfU0VTU0lPTl9TVEFUVVNfTUVTU0FHRTtcblxuZXhwb3J0IGNvbnN0IGlzU3RhcnRNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBib29sZWFuID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IFNUQVJUX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFO1xuXG5leHBvcnQgY29uc3QgaXNTdG9wTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogYm9vbGVhbiA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0bWVzc2FnZS50eXBlID09PSBTVE9QX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFO1xuIiwiaW1wb3J0IHsgQVBJX0tFWV9TVE9SQUdFX0tFWSB9IGZyb20gXCIuLi9zcmMvY29udGVudC9BcGlfS2V5X01hbmFnZXJcIjtcbmltcG9ydCB7IEFVVEhfVE9LRU5fS0VZIH0gZnJvbSBcIi4uL3NyYy9jb250ZW50L0F1dGhNYW5hZ2VyXCI7XG5pbXBvcnQgeyBhZ2dyZWdhdGVQYXlsb2FkcyB9IGZyb20gXCIuLi9zcmMvY29udGVudC9jb250ZW50VmFsaWRhdG9yXCI7XG5pbXBvcnQgeyBnZW5lcmF0ZVJlc3Vtb0pzb24gfSBmcm9tIFwiLi4vc3JjL2NvbnRlbnQvQWlTdW1tYXJ5U2VydmljZVwiO1xuaW1wb3J0IHtcblx0bm9ybWFsaXplUmVzdW1vLFxuXHR0eXBlIFJlc3Vtb0pzb24sXG59IGZyb20gXCIuLi9zcmMvY29udGVudC9zdW1tYXJ5Tm9ybWFsaXplclwiO1xuaW1wb3J0IHtcblx0Y3JlYXRlU3RhcnRUcmFja2luZ01lc3NhZ2UsXG5cdGNyZWF0ZVN0b3BUcmFja2luZ01lc3NhZ2UsXG5cdGNyZWF0ZVN1bW1hcnlTdGF0dXNNZXNzYWdlLFxuXHRjcmVhdGVUb2dnbGVNYWluUGFuZWxNZXNzYWdlLFxuXHRpc0dldE1vbml0b3JpbmdTZXNzaW9uU3RhdHVzTWVzc2FnZSxcblx0aXNTdGFydE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSxcblx0aXNTdG9wTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlLFxuXHRpc1N0b3BQYXlsb2FkTWVzc2FnZSxcblx0aXNUYWJQYXlsb2FkTWVzc2FnZSxcblx0aXNWaWV3ZWRDb250ZW50TWVzc2FnZSxcbn0gZnJvbSBcIi4uL3NyYy9jb250ZW50L21lc3NhZ2VzXCI7XG5cbmNvbnN0IFJFU1VNT1NfQVBJX1VSTCA9IFwiaHR0cHM6Ly9hcmlhLWJhY2tlbmQtb2JkbS5vbnJlbmRlci5jb20vYXBpL3Jlc3Vtb3NcIjtcbmNvbnN0IFNFU1NJT05fRU1BSUxfS0VZID0gXCJhcmlhOnNlc3Npb24tZW1haWxcIjtcbmNvbnN0IE1PTklUT1JJTkdfQUNUSVZFX0tFWSA9IFwiYXJpYTptb25pdG9yaW5nLWFjdGl2ZVwiO1xuY29uc3QgVklFV0VEX0NPTlRFTlRfU1RPUkFHRV9LRVkgPSBcImFyaWE6dmlld2VkLWNvbnRlbnRcIjtcbmNvbnN0IFNFU1NJT05fUEFZTE9BRFNfS0VZID0gXCJhcmlhOnNlc3Npb24tcGF5bG9hZHNcIjtcbmNvbnN0IE1BWF9QQUdFUyA9IDI1O1xuY29uc3QgTUFYX0JMT0NLU19QRVJfUEFHRSA9IDUwMDtcbmNvbnN0IE1BWF9TRVNTSU9OX1BBWUxPQURTID0gNjA7XG5jb25zdCBGSU5BTElaRV9ERUxBWV9NUyA9IDJfNTAwO1xuXG50eXBlIFZpZXdlZFBhZ2UgPSB7XG5cdHVybDogc3RyaW5nO1xuXHR1cGRhdGVkQXQ6IHN0cmluZztcblx0Y29udGVudDogc3RyaW5nW107XG59O1xuXG50eXBlIFZpZXdlZENvbnRlbnRTdG9yYWdlID0gUmVjb3JkPHN0cmluZywgVmlld2VkUGFnZT47XG5cbnR5cGUgVGFiUGF5bG9hZCA9IHtcblx0dXJsOiBzdHJpbmc7XG5cdHNlY3Rpb25zOiB7IGhlYWRpbmc6IHN0cmluZzsgaGVhZGluZ0xldmVsOiBudW1iZXI7IGl0ZW1zOiBzdHJpbmdbXSB9W107XG5cdGtleXdvcmRzOiBzdHJpbmdbXTtcbn07XG5cbmxldCBpc01vbml0b3JpbmdBY3RpdmUgPSBmYWxzZTtcbmxldCBpc0ZpbmFsaXppbmcgPSBmYWxzZTtcbmxldCBjb2xsZWN0ZWRQYXlsb2FkczogVGFiUGF5bG9hZFtdID0gW107XG5cbmNvbnN0IHBlcnNpc3RNb25pdG9yaW5nQWN0aXZlID0gYXN5bmMgKGFjdGl2ZTogYm9vbGVhbikgPT4ge1xuXHRpc01vbml0b3JpbmdBY3RpdmUgPSBhY3RpdmU7XG5cdGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5zZXQoeyBbTU9OSVRPUklOR19BQ1RJVkVfS0VZXTogYWN0aXZlIH0pO1xufTtcblxuY29uc3QgYnJvYWRjYXN0VG9BbGxUYWJzID0gYXN5bmMgKG1lc3NhZ2U6IHVua25vd24pID0+IHtcblx0Y29uc3QgdGFicyA9IGF3YWl0IGJyb3dzZXIudGFicy5xdWVyeSh7fSk7XG5cdGZvciAoY29uc3QgdGFiIG9mIHRhYnMpIHtcblx0XHRpZiAoIXRhYi5pZCkgY29udGludWU7XG5cdFx0YnJvd3Nlci50YWJzLnNlbmRNZXNzYWdlKHRhYi5pZCwgbWVzc2FnZSkuY2F0Y2goKCkgPT4ge1xuXHRcdFx0Ly8gVGFiIGRvZXMgbm90IHN1cHBvcnQgY29udGVudCBzY3JpcHRcblx0XHR9KTtcblx0fVxufTtcblxuY29uc3QgcmVwb3J0U3RhdHVzID0gYXN5bmMgKFxuXHRzdGF0dXM6IFwiZ2VuZXJhdGluZ1wiIHwgXCJzdWNjZXNzXCIgfCBcImVycm9yXCIsXG5cdG1lc3NhZ2U6IHN0cmluZyxcblx0cmVzdW1vSWQ/OiBzdHJpbmcsXG4pID0+IHtcblx0YXdhaXQgYnJvYWRjYXN0VG9BbGxUYWJzKGNyZWF0ZVN1bW1hcnlTdGF0dXNNZXNzYWdlKHN0YXR1cywgbWVzc2FnZSwgcmVzdW1vSWQpKTtcbn07XG5cbmNvbnN0IHNhdmVWaWV3ZWRDb250ZW50ID0gYXN5bmMgKHVybDogc3RyaW5nLCBjb250ZW50OiBzdHJpbmdbXSkgPT4ge1xuXHRjb25zdCBzdG9yZWQgPSBhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuZ2V0KFZJRVdFRF9DT05URU5UX1NUT1JBR0VfS0VZKTtcblx0Y29uc3QgcGFnZXMgPSAoc3RvcmVkW1ZJRVdFRF9DT05URU5UX1NUT1JBR0VfS0VZXSA/PyB7fSkgYXMgVmlld2VkQ29udGVudFN0b3JhZ2U7XG5cdGNvbnN0IGN1cnJlbnQgPSBwYWdlc1t1cmxdID8/IHsgdXJsLCB1cGRhdGVkQXQ6IFwiXCIsIGNvbnRlbnQ6IFtdIH07XG5cdGNvbnN0IGtub3duQ29udGVudCA9IG5ldyBTZXQoY3VycmVudC5jb250ZW50KTtcblxuXHRmb3IgKGNvbnN0IGJsb2NrIG9mIGNvbnRlbnQpIHtcblx0XHRpZiAoYmxvY2spIGtub3duQ29udGVudC5hZGQoYmxvY2spO1xuXHR9XG5cblx0cGFnZXNbdXJsXSA9IHtcblx0XHR1cmwsXG5cdFx0dXBkYXRlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG5cdFx0Y29udGVudDogWy4uLmtub3duQ29udGVudF0uc2xpY2UoLU1BWF9CTE9DS1NfUEVSX1BBR0UpLFxuXHR9O1xuXG5cdGNvbnN0IHBhZ2VFbnRyaWVzID0gT2JqZWN0LmVudHJpZXMocGFnZXMpLnNvcnQoXG5cdFx0KFssIGZpcnN0XSwgWywgc2Vjb25kXSkgPT5cblx0XHRcdG5ldyBEYXRlKHNlY29uZC51cGRhdGVkQXQpLmdldFRpbWUoKSAtIG5ldyBEYXRlKGZpcnN0LnVwZGF0ZWRBdCkuZ2V0VGltZSgpLFxuXHQpO1xuXHRhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuc2V0KHtcblx0XHRbVklFV0VEX0NPTlRFTlRfU1RPUkFHRV9LRVldOiBPYmplY3QuZnJvbUVudHJpZXMocGFnZUVudHJpZXMuc2xpY2UoMCwgTUFYX1BBR0VTKSksXG5cdH0pO1xufTtcblxuY29uc3QgcGVyc2lzdFBheWxvYWRzID0gYXN5bmMgKHBheWxvYWRzOiBUYWJQYXlsb2FkW10pID0+IHtcblx0YXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLnNldCh7IFtTRVNTSU9OX1BBWUxPQURTX0tFWV06IHBheWxvYWRzIH0pO1xufTtcblxuY29uc3QgcmVhZFBlcnNpc3RlZFBheWxvYWRzID0gYXN5bmMgKCk6IFByb21pc2U8VGFiUGF5bG9hZFtdPiA9PiB7XG5cdGNvbnN0IHN0b3JlZCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoU0VTU0lPTl9QQVlMT0FEU19LRVkpO1xuXHRyZXR1cm4gKHN0b3JlZFtTRVNTSU9OX1BBWUxPQURTX0tFWV0gPz8gW10pIGFzIFRhYlBheWxvYWRbXTtcbn07XG5cbmNvbnN0IGNsZWFyUGVyc2lzdGVkUGF5bG9hZHMgPSBhc3luYyAoKSA9PiB7XG5cdGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5yZW1vdmUoU0VTU0lPTl9QQVlMT0FEU19LRVkpO1xufTtcblxuY29uc3QgY29sbGVjdFBheWxvYWQgPSAocGF5bG9hZDogVGFiUGF5bG9hZCkgPT4ge1xuXHRjb2xsZWN0ZWRQYXlsb2FkcyA9IFsuLi5jb2xsZWN0ZWRQYXlsb2FkcywgcGF5bG9hZF0uc2xpY2UoLU1BWF9TRVNTSU9OX1BBWUxPQURTKTtcblx0dm9pZCBwZXJzaXN0UGF5bG9hZHMoY29sbGVjdGVkUGF5bG9hZHMpO1xufTtcblxuY29uc3QgcmVhZEFwaUVycm9yID0gYXN5bmMgKHJlc3BvbnNlOiBSZXNwb25zZSk6IFByb21pc2U8c3RyaW5nPiA9PiB7XG5cdHRyeSB7XG5cdFx0Y29uc3QgYm9keSA9IChhd2FpdCByZXNwb25zZS5qc29uKCkpIGFzIHtcblx0XHRcdGVycm8/OiBzdHJpbmc7XG5cdFx0XHRtZXNzYWdlPzogc3RyaW5nO1xuXHRcdFx0ZXJyb3I/OiBzdHJpbmc7XG5cdFx0fTtcblx0XHRyZXR1cm4gYm9keS5lcnJvID8/IGJvZHkubWVzc2FnZSA/PyBib2R5LmVycm9yID8/IGBzdGF0dXMgJHtyZXNwb25zZS5zdGF0dXN9YDtcblx0fSBjYXRjaCB7XG5cdFx0cmV0dXJuIGBzdGF0dXMgJHtyZXNwb25zZS5zdGF0dXN9YDtcblx0fVxufTtcblxuY29uc3Qgc2F2ZVJlc3VtbyA9IGFzeW5jIChcblx0cmVzdW1vOiBSZXN1bW9Kc29uLFxuXHRlbWFpbDogc3RyaW5nLFxuXHR0b2tlbjogc3RyaW5nIHwgbnVsbCxcbikgPT4ge1xuXHRjb25zdCBoZWFkZXJzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0geyBcIkNvbnRlbnQtVHlwZVwiOiBcImFwcGxpY2F0aW9uL2pzb25cIiB9O1xuXHRpZiAodG9rZW4pIGhlYWRlcnMuQXV0aG9yaXphdGlvbiA9IGBCZWFyZXIgJHt0b2tlbn1gO1xuXG5cdGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2goUkVTVU1PU19BUElfVVJMLCB7XG5cdFx0bWV0aG9kOiBcIlBPU1RcIixcblx0XHRoZWFkZXJzLFxuXHRcdGJvZHk6IEpTT04uc3RyaW5naWZ5KHsgZW1haWwsIHJlc3VtbyB9KSxcblx0fSk7XG5cblx0aWYgKCFyZXNwb25zZS5vaykge1xuXHRcdHRocm93IG5ldyBFcnJvcihhd2FpdCByZWFkQXBpRXJyb3IocmVzcG9uc2UpKTtcblx0fVxufTtcblxuY29uc3QgZmluYWxpemVTZXNzaW9uID0gYXN5bmMgKCkgPT4ge1xuXHRpZiAoaXNGaW5hbGl6aW5nKSByZXR1cm47XG5cdGlzRmluYWxpemluZyA9IHRydWU7XG5cdGF3YWl0IHJlcG9ydFN0YXR1cyhcImdlbmVyYXRpbmdcIiwgXCJHZXJhbmRvIHJlc3VtbyBjb20gYSBJQeKAplwiKTtcblxuXHRsZXQgcGVuZGluZ1BheWxvYWRzOiBUYWJQYXlsb2FkW10gPSBbXTtcblx0dHJ5IHtcblx0XHQvLyBEw6EgdGVtcG8gw6BzIGFiYXMgZGUgZW50cmVnYXJlbSBvIHBheWxvYWQgZmluYWwgZGlzcGFyYWRvIHBlbG8gU3RvcC5cblx0XHRhd2FpdCBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCBGSU5BTElaRV9ERUxBWV9NUykpO1xuXG5cdFx0Y29uc3QgcGVyc2lzdGVkID0gYXdhaXQgcmVhZFBlcnNpc3RlZFBheWxvYWRzKCk7XG5cdFx0Y29uc3QgYWxsUGF5bG9hZHMgPSBbLi4ucGVyc2lzdGVkLCAuLi5jb2xsZWN0ZWRQYXlsb2Fkc10uc2xpY2UoXG5cdFx0XHQtTUFYX1NFU1NJT05fUEFZTE9BRFMsXG5cdFx0KTtcblx0XHRwZW5kaW5nUGF5bG9hZHMgPSBhbGxQYXlsb2Fkcztcblx0XHRjb2xsZWN0ZWRQYXlsb2FkcyA9IFtdO1xuXHRcdGF3YWl0IGNsZWFyUGVyc2lzdGVkUGF5bG9hZHMoKTtcblxuXHRcdGlmIChhbGxQYXlsb2Fkcy5sZW5ndGggPT09IDApIHtcblx0XHRcdGF3YWl0IHJlcG9ydFN0YXR1cyhcImVycm9yXCIsIFwiTmVuaHVtIGNvbnRlw7pkbyBmb2kgY2FwdHVyYWRvIHBhcmEgZ2VyYXIgbyByZXN1bW8uXCIpO1xuXHRcdFx0cmV0dXJuO1xuXHRcdH1cblxuXHRcdGNvbnN0IHN0b3JlZCA9IGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5nZXQoW1xuXHRcdFx0QVBJX0tFWV9TVE9SQUdFX0tFWSxcblx0XHRcdEFVVEhfVE9LRU5fS0VZLFxuXHRcdFx0U0VTU0lPTl9FTUFJTF9LRVksXG5cdFx0XSk7XG5cdFx0Y29uc3QgYXBpS2V5ID0gc3RvcmVkW0FQSV9LRVlfU1RPUkFHRV9LRVldO1xuXHRcdGNvbnN0IHJhd1Rva2VuID0gc3RvcmVkW0FVVEhfVE9LRU5fS0VZXTtcblx0XHRjb25zdCB0b2tlbiA9IHR5cGVvZiByYXdUb2tlbiA9PT0gXCJzdHJpbmdcIiAmJiByYXdUb2tlbi50cmltKCkgPyByYXdUb2tlbi50cmltKCkgOiBudWxsO1xuXHRcdGNvbnN0IGVtYWlsID0gc3RvcmVkW1NFU1NJT05fRU1BSUxfS0VZXTtcblxuXHRcdGlmICh0eXBlb2YgYXBpS2V5ICE9PSBcInN0cmluZ1wiIHx8ICFhcGlLZXkudHJpbSgpKSB7XG5cdFx0XHRhd2FpdCBwZXJzaXN0UGF5bG9hZHMoYWxsUGF5bG9hZHMpO1xuXHRcdFx0YXdhaXQgcmVwb3J0U3RhdHVzKFxuXHRcdFx0XHRcImVycm9yXCIsXG5cdFx0XHRcdFwiQ2FkYXN0cmUgdW1hIGNoYXZlIGRlIEFQSSBkbyBHZW1pbmkgbmFzIGNvbmZpZ3VyYcOnw7Vlcy5cIixcblx0XHRcdCk7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXHRcdGlmICghdG9rZW4gJiYgKHR5cGVvZiBlbWFpbCAhPT0gXCJzdHJpbmdcIiB8fCAhZW1haWwudHJpbSgpKSkge1xuXHRcdFx0YXdhaXQgcGVyc2lzdFBheWxvYWRzKGFsbFBheWxvYWRzKTtcblx0XHRcdGF3YWl0IHJlcG9ydFN0YXR1cyhcImVycm9yXCIsIFwiRmHDp2EgbG9naW4gbmFzIGNvbmZpZ3VyYcOnw7VlcyBwYXJhIHNhbHZhciBvIHJlc3Vtby5cIik7XG5cdFx0XHRyZXR1cm47XG5cdFx0fVxuXG5cdFx0Y29uc3QgYWdncmVnYXRlZCA9IGFnZ3JlZ2F0ZVBheWxvYWRzKGFsbFBheWxvYWRzKTtcblx0XHRjb25zdCBnZW5lcmF0ZWQgPSBhd2FpdCBnZW5lcmF0ZVJlc3Vtb0pzb24oe1xuXHRcdFx0YWdncmVnYXRlZCxcblx0XHRcdGFwaUtleTogYXBpS2V5LnRyaW0oKSxcblx0XHR9KTtcblx0XHRjb25zdCByZXN1bW8gPSBub3JtYWxpemVSZXN1bW8oZ2VuZXJhdGVkLnJhdywgZ2VuZXJhdGVkLnNvdXJjZVVybHMpO1xuXHRcdGF3YWl0IHNhdmVSZXN1bW8oXG5cdFx0XHRyZXN1bW8sXG5cdFx0XHR0eXBlb2YgZW1haWwgPT09IFwic3RyaW5nXCIgPyBlbWFpbC50cmltKCkgOiBcIlwiLFxuXHRcdFx0dG9rZW4sXG5cdFx0KTtcblxuXHRcdGF3YWl0IHJlcG9ydFN0YXR1cyhcblx0XHRcdFwic3VjY2Vzc1wiLFxuXHRcdFx0YFJlc3VtbyBzYWx2bzogJHtyZXN1bW8udGl0bGV9YCxcblx0XHRcdHJlc3Vtby5pZCxcblx0XHQpO1xuXHR9IGNhdGNoIChlcnJvcikge1xuXHRcdGNvbnN0IGRldGFpbCA9IGVycm9yIGluc3RhbmNlb2YgRXJyb3IgPyBlcnJvci5tZXNzYWdlIDogU3RyaW5nKGVycm9yKTtcblx0XHRjb25zb2xlLmVycm9yKFwiQVJJQSBmaW5hbGl6ZSBzZXNzaW9uIGVycm9yOlwiLCBlcnJvcik7XG5cdFx0aWYgKHBlbmRpbmdQYXlsb2Fkcy5sZW5ndGgpIGF3YWl0IHBlcnNpc3RQYXlsb2FkcyhwZW5kaW5nUGF5bG9hZHMpO1xuXHRcdGF3YWl0IHJlcG9ydFN0YXR1cyhcImVycm9yXCIsIGBGYWxoYSBhbyBnZXJhciBvIHJlc3VtbzogJHtkZXRhaWx9YC5zbGljZSgwLCAzMDApKTtcblx0fSBmaW5hbGx5IHtcblx0XHRpc0ZpbmFsaXppbmcgPSBmYWxzZTtcblx0fVxufTtcblxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQmFja2dyb3VuZCgoKSA9PiB7XG5cdHZvaWQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLmdldChNT05JVE9SSU5HX0FDVElWRV9LRVkpLnRoZW4oKHJlc3VsdCkgPT4ge1xuXHRcdGlzTW9uaXRvcmluZ0FjdGl2ZSA9IHJlc3VsdFtNT05JVE9SSU5HX0FDVElWRV9LRVldID09PSB0cnVlO1xuXHR9KTtcblxuXHRicm93c2VyLmFjdGlvbi5vbkNsaWNrZWQuYWRkTGlzdGVuZXIoKHRhYikgPT4ge1xuXHRcdGlmICghdGFiLmlkKSByZXR1cm47XG5cblx0XHRicm93c2VyLnRhYnMuc2VuZE1lc3NhZ2UodGFiLmlkLCBjcmVhdGVUb2dnbGVNYWluUGFuZWxNZXNzYWdlKCkpLmNhdGNoKCgpID0+IHtcblx0XHRcdC8vIFDDoWdpbmFzIGRvIG5hdmVnYWRvciBlIG91dHJhcyBVUkxzIHJlc3RyaXRhcyBuw6NvIGFjZWl0YW0gY29udGVudCBzY3JpcHRzLlxuXHRcdH0pO1xuXHR9KTtcblxuXHRicm93c2VyLnJ1bnRpbWUub25NZXNzYWdlLmFkZExpc3RlbmVyKChtZXNzYWdlLCBzZW5kZXIpID0+IHtcblx0XHRpZiAoaXNHZXRNb25pdG9yaW5nU2Vzc2lvblN0YXR1c01lc3NhZ2UobWVzc2FnZSkpIHtcblx0XHRcdHJldHVybiBpc01vbml0b3JpbmdBY3RpdmU7XG5cdFx0fVxuXG5cdFx0aWYgKGlzU3RhcnRNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UobWVzc2FnZSkpIHtcblx0XHRcdHZvaWQgcGVyc2lzdE1vbml0b3JpbmdBY3RpdmUodHJ1ZSk7XG5cdFx0XHR2b2lkIGJyb2FkY2FzdFRvQWxsVGFicyhjcmVhdGVTdGFydFRyYWNraW5nTWVzc2FnZSgpKTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cblx0XHRpZiAoaXNTdG9wTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlKG1lc3NhZ2UpKSB7XG5cdFx0XHR2b2lkIHBlcnNpc3RNb25pdG9yaW5nQWN0aXZlKGZhbHNlKTtcblx0XHRcdHZvaWQgYnJvYWRjYXN0VG9BbGxUYWJzKGNyZWF0ZVN0b3BUcmFja2luZ01lc3NhZ2UoKSk7XG5cdFx0XHR2b2lkIGZpbmFsaXplU2Vzc2lvbigpO1xuXHRcdFx0cmV0dXJuO1xuXHRcdH1cblxuXHRcdGlmIChpc1RhYlBheWxvYWRNZXNzYWdlKG1lc3NhZ2UpKSB7XG5cdFx0XHRjb2xsZWN0UGF5bG9hZCh7XG5cdFx0XHRcdHVybDogbWVzc2FnZS51cmwsXG5cdFx0XHRcdHNlY3Rpb25zOiBtZXNzYWdlLnNlY3Rpb25zLFxuXHRcdFx0XHRrZXl3b3JkczogbWVzc2FnZS5rZXl3b3Jkcyxcblx0XHRcdH0pO1xuXHRcdFx0cmV0dXJuO1xuXHRcdH1cblxuXHRcdGlmICghc2VuZGVyLnRhYj8uaWQpIHJldHVybjtcblxuXHRcdGlmIChpc1ZpZXdlZENvbnRlbnRNZXNzYWdlKG1lc3NhZ2UpKSB7XG5cdFx0XHRyZXR1cm4gc2F2ZVZpZXdlZENvbnRlbnQobWVzc2FnZS51cmwsIG1lc3NhZ2UuY29udGVudCk7XG5cdFx0fVxuXG5cdFx0aWYgKGlzU3RvcFBheWxvYWRNZXNzYWdlKG1lc3NhZ2UpKSB7XG5cdFx0XHRjb25zb2xlLmxvZyhcIkFSSUEgc3RvcCBwYXlsb2FkOlwiLCBtZXNzYWdlKTtcblx0XHR9XG5cdH0pO1xufSk7XG4iLCIvLyBzcmMvaW5kZXgudHNcbnZhciBfTWF0Y2hQYXR0ZXJuID0gY2xhc3Mge1xuICBjb25zdHJ1Y3RvcihtYXRjaFBhdHRlcm4pIHtcbiAgICBpZiAobWF0Y2hQYXR0ZXJuID09PSBcIjxhbGxfdXJscz5cIikge1xuICAgICAgdGhpcy5pc0FsbFVybHMgPSB0cnVlO1xuICAgICAgdGhpcy5wcm90b2NvbE1hdGNoZXMgPSBbLi4uX01hdGNoUGF0dGVybi5QUk9UT0NPTFNdO1xuICAgICAgdGhpcy5ob3N0bmFtZU1hdGNoID0gXCIqXCI7XG4gICAgICB0aGlzLnBhdGhuYW1lTWF0Y2ggPSBcIipcIjtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZ3JvdXBzID0gLyguKik6XFwvXFwvKC4qPykoXFwvLiopLy5leGVjKG1hdGNoUGF0dGVybik7XG4gICAgICBpZiAoZ3JvdXBzID09IG51bGwpXG4gICAgICAgIHRocm93IG5ldyBJbnZhbGlkTWF0Y2hQYXR0ZXJuKG1hdGNoUGF0dGVybiwgXCJJbmNvcnJlY3QgZm9ybWF0XCIpO1xuICAgICAgY29uc3QgW18sIHByb3RvY29sLCBob3N0bmFtZSwgcGF0aG5hbWVdID0gZ3JvdXBzO1xuICAgICAgdmFsaWRhdGVQcm90b2NvbChtYXRjaFBhdHRlcm4sIHByb3RvY29sKTtcbiAgICAgIHZhbGlkYXRlSG9zdG5hbWUobWF0Y2hQYXR0ZXJuLCBob3N0bmFtZSk7XG4gICAgICB2YWxpZGF0ZVBhdGhuYW1lKG1hdGNoUGF0dGVybiwgcGF0aG5hbWUpO1xuICAgICAgdGhpcy5wcm90b2NvbE1hdGNoZXMgPSBwcm90b2NvbCA9PT0gXCIqXCIgPyBbXCJodHRwXCIsIFwiaHR0cHNcIl0gOiBbcHJvdG9jb2xdO1xuICAgICAgdGhpcy5ob3N0bmFtZU1hdGNoID0gaG9zdG5hbWU7XG4gICAgICB0aGlzLnBhdGhuYW1lTWF0Y2ggPSBwYXRobmFtZTtcbiAgICB9XG4gIH1cbiAgaW5jbHVkZXModXJsKSB7XG4gICAgaWYgKHRoaXMuaXNBbGxVcmxzKVxuICAgICAgcmV0dXJuIHRydWU7XG4gICAgY29uc3QgdSA9IHR5cGVvZiB1cmwgPT09IFwic3RyaW5nXCIgPyBuZXcgVVJMKHVybCkgOiB1cmwgaW5zdGFuY2VvZiBMb2NhdGlvbiA/IG5ldyBVUkwodXJsLmhyZWYpIDogdXJsO1xuICAgIHJldHVybiAhIXRoaXMucHJvdG9jb2xNYXRjaGVzLmZpbmQoKHByb3RvY29sKSA9PiB7XG4gICAgICBpZiAocHJvdG9jb2wgPT09IFwiaHR0cFwiKVxuICAgICAgICByZXR1cm4gdGhpcy5pc0h0dHBNYXRjaCh1KTtcbiAgICAgIGlmIChwcm90b2NvbCA9PT0gXCJodHRwc1wiKVxuICAgICAgICByZXR1cm4gdGhpcy5pc0h0dHBzTWF0Y2godSk7XG4gICAgICBpZiAocHJvdG9jb2wgPT09IFwiZmlsZVwiKVxuICAgICAgICByZXR1cm4gdGhpcy5pc0ZpbGVNYXRjaCh1KTtcbiAgICAgIGlmIChwcm90b2NvbCA9PT0gXCJmdHBcIilcbiAgICAgICAgcmV0dXJuIHRoaXMuaXNGdHBNYXRjaCh1KTtcbiAgICAgIGlmIChwcm90b2NvbCA9PT0gXCJ1cm5cIilcbiAgICAgICAgcmV0dXJuIHRoaXMuaXNVcm5NYXRjaCh1KTtcbiAgICB9KTtcbiAgfVxuICBpc0h0dHBNYXRjaCh1cmwpIHtcbiAgICByZXR1cm4gdXJsLnByb3RvY29sID09PSBcImh0dHA6XCIgJiYgdGhpcy5pc0hvc3RQYXRoTWF0Y2godXJsKTtcbiAgfVxuICBpc0h0dHBzTWF0Y2godXJsKSB7XG4gICAgcmV0dXJuIHVybC5wcm90b2NvbCA9PT0gXCJodHRwczpcIiAmJiB0aGlzLmlzSG9zdFBhdGhNYXRjaCh1cmwpO1xuICB9XG4gIGlzSG9zdFBhdGhNYXRjaCh1cmwpIHtcbiAgICBpZiAoIXRoaXMuaG9zdG5hbWVNYXRjaCB8fCAhdGhpcy5wYXRobmFtZU1hdGNoKVxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGhvc3RuYW1lTWF0Y2hSZWdleHMgPSBbXG4gICAgICB0aGlzLmNvbnZlcnRQYXR0ZXJuVG9SZWdleCh0aGlzLmhvc3RuYW1lTWF0Y2gpLFxuICAgICAgdGhpcy5jb252ZXJ0UGF0dGVyblRvUmVnZXgodGhpcy5ob3N0bmFtZU1hdGNoLnJlcGxhY2UoL15cXCpcXC4vLCBcIlwiKSlcbiAgICBdO1xuICAgIGNvbnN0IHBhdGhuYW1lTWF0Y2hSZWdleCA9IHRoaXMuY29udmVydFBhdHRlcm5Ub1JlZ2V4KHRoaXMucGF0aG5hbWVNYXRjaCk7XG4gICAgcmV0dXJuICEhaG9zdG5hbWVNYXRjaFJlZ2V4cy5maW5kKChyZWdleCkgPT4gcmVnZXgudGVzdCh1cmwuaG9zdG5hbWUpKSAmJiBwYXRobmFtZU1hdGNoUmVnZXgudGVzdCh1cmwucGF0aG5hbWUpO1xuICB9XG4gIGlzRmlsZU1hdGNoKHVybCkge1xuICAgIHRocm93IEVycm9yKFwiTm90IGltcGxlbWVudGVkOiBmaWxlOi8vIHBhdHRlcm4gbWF0Y2hpbmcuIE9wZW4gYSBQUiB0byBhZGQgc3VwcG9ydFwiKTtcbiAgfVxuICBpc0Z0cE1hdGNoKHVybCkge1xuICAgIHRocm93IEVycm9yKFwiTm90IGltcGxlbWVudGVkOiBmdHA6Ly8gcGF0dGVybiBtYXRjaGluZy4gT3BlbiBhIFBSIHRvIGFkZCBzdXBwb3J0XCIpO1xuICB9XG4gIGlzVXJuTWF0Y2godXJsKSB7XG4gICAgdGhyb3cgRXJyb3IoXCJOb3QgaW1wbGVtZW50ZWQ6IHVybjovLyBwYXR0ZXJuIG1hdGNoaW5nLiBPcGVuIGEgUFIgdG8gYWRkIHN1cHBvcnRcIik7XG4gIH1cbiAgY29udmVydFBhdHRlcm5Ub1JlZ2V4KHBhdHRlcm4pIHtcbiAgICBjb25zdCBlc2NhcGVkID0gdGhpcy5lc2NhcGVGb3JSZWdleChwYXR0ZXJuKTtcbiAgICBjb25zdCBzdGFyc1JlcGxhY2VkID0gZXNjYXBlZC5yZXBsYWNlKC9cXFxcXFwqL2csIFwiLipcIik7XG4gICAgcmV0dXJuIFJlZ0V4cChgXiR7c3RhcnNSZXBsYWNlZH0kYCk7XG4gIH1cbiAgZXNjYXBlRm9yUmVnZXgoc3RyaW5nKSB7XG4gICAgcmV0dXJuIHN0cmluZy5yZXBsYWNlKC9bLiorP14ke30oKXxbXFxdXFxcXF0vZywgXCJcXFxcJCZcIik7XG4gIH1cbn07XG52YXIgTWF0Y2hQYXR0ZXJuID0gX01hdGNoUGF0dGVybjtcbk1hdGNoUGF0dGVybi5QUk9UT0NPTFMgPSBbXCJodHRwXCIsIFwiaHR0cHNcIiwgXCJmaWxlXCIsIFwiZnRwXCIsIFwidXJuXCJdO1xudmFyIEludmFsaWRNYXRjaFBhdHRlcm4gPSBjbGFzcyBleHRlbmRzIEVycm9yIHtcbiAgY29uc3RydWN0b3IobWF0Y2hQYXR0ZXJuLCByZWFzb24pIHtcbiAgICBzdXBlcihgSW52YWxpZCBtYXRjaCBwYXR0ZXJuIFwiJHttYXRjaFBhdHRlcm59XCI6ICR7cmVhc29ufWApO1xuICB9XG59O1xuZnVuY3Rpb24gdmFsaWRhdGVQcm90b2NvbChtYXRjaFBhdHRlcm4sIHByb3RvY29sKSB7XG4gIGlmICghTWF0Y2hQYXR0ZXJuLlBST1RPQ09MUy5pbmNsdWRlcyhwcm90b2NvbCkgJiYgcHJvdG9jb2wgIT09IFwiKlwiKVxuICAgIHRocm93IG5ldyBJbnZhbGlkTWF0Y2hQYXR0ZXJuKFxuICAgICAgbWF0Y2hQYXR0ZXJuLFxuICAgICAgYCR7cHJvdG9jb2x9IG5vdCBhIHZhbGlkIHByb3RvY29sICgke01hdGNoUGF0dGVybi5QUk9UT0NPTFMuam9pbihcIiwgXCIpfSlgXG4gICAgKTtcbn1cbmZ1bmN0aW9uIHZhbGlkYXRlSG9zdG5hbWUobWF0Y2hQYXR0ZXJuLCBob3N0bmFtZSkge1xuICBpZiAoaG9zdG5hbWUuaW5jbHVkZXMoXCI6XCIpKVxuICAgIHRocm93IG5ldyBJbnZhbGlkTWF0Y2hQYXR0ZXJuKG1hdGNoUGF0dGVybiwgYEhvc3RuYW1lIGNhbm5vdCBpbmNsdWRlIGEgcG9ydGApO1xuICBpZiAoaG9zdG5hbWUuaW5jbHVkZXMoXCIqXCIpICYmIGhvc3RuYW1lLmxlbmd0aCA+IDEgJiYgIWhvc3RuYW1lLnN0YXJ0c1dpdGgoXCIqLlwiKSlcbiAgICB0aHJvdyBuZXcgSW52YWxpZE1hdGNoUGF0dGVybihcbiAgICAgIG1hdGNoUGF0dGVybixcbiAgICAgIGBJZiB1c2luZyBhIHdpbGRjYXJkICgqKSwgaXQgbXVzdCBnbyBhdCB0aGUgc3RhcnQgb2YgdGhlIGhvc3RuYW1lYFxuICAgICk7XG59XG5mdW5jdGlvbiB2YWxpZGF0ZVBhdGhuYW1lKG1hdGNoUGF0dGVybiwgcGF0aG5hbWUpIHtcbiAgcmV0dXJuO1xufVxuZXhwb3J0IHtcbiAgSW52YWxpZE1hdGNoUGF0dGVybixcbiAgTWF0Y2hQYXR0ZXJuXG59O1xuIl0sInhfZ29vZ2xlX2lnbm9yZUxpc3QiOlsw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