import { API_KEY_STORAGE_KEY } from "../src/content/Api_Key_Manager";
import { AUTH_TOKEN_KEY } from "../src/content/AuthManager";
import { aggregatePayloads } from "../src/content/contentValidator";
import { generateResumoJson } from "../src/content/AiSummaryService";
import {
	normalizeResumo,
	type ResumoJson,
} from "../src/content/summaryNormalizer";
import { ARIA_LOGIN_URL } from "../src/content/urls";
import {
	createStartTrackingMessage,
	createStopTrackingMessage,
	createSummaryStatusMessage,
	createToggleMainPanelMessage,
	isGetMonitoringSessionStatusMessage,
	isOpenTabMessage,
	isStartMonitoringSessionMessage,
	isStopMonitoringSessionMessage,
	isStopPayloadMessage,
	isTabPayloadMessage,
	isViewedContentMessage,
} from "../src/content/messages";

const RESUMOS_API_URL = "https://aria-backend-obdm.onrender.com/api/resumos";
const SESSION_EMAIL_KEY = "aria:session-email";
const MONITORING_ACTIVE_KEY = "aria:monitoring-active";
const VIEWED_CONTENT_STORAGE_KEY = "aria:viewed-content";
const SESSION_PAYLOADS_KEY = "aria:session-payloads";
const MAX_PAGES = 25;
const MAX_BLOCKS_PER_PAGE = 500;
const MAX_SESSION_PAYLOADS = 60;
const FINALIZE_DELAY_MS = 2_500;

type ViewedPage = {
	url: string;
	updatedAt: string;
	content: string[];
};

type ViewedContentStorage = Record<string, ViewedPage>;

type TabPayload = {
	url: string;
	sections: { heading: string; headingLevel: number; items: string[] }[];
	keywords: string[];
};

let isMonitoringActive = false;
let isFinalizing = false;
let collectedPayloads: TabPayload[] = [];

const persistMonitoringActive = async (active: boolean) => {
	isMonitoringActive = active;
	await browser.storage.local.set({ [MONITORING_ACTIVE_KEY]: active });
};

const broadcastToAllTabs = async (message: unknown) => {
	const tabs = await browser.tabs.query({});
	for (const tab of tabs) {
		if (!tab.id) continue;
		browser.tabs.sendMessage(tab.id, message).catch(() => {
			// Tab does not support content script
		});
	}
};

const reportStatus = async (
	status: "generating" | "success" | "error",
	message: string,
	resumoId?: string,
) => {
	await broadcastToAllTabs(createSummaryStatusMessage(status, message, resumoId));
};

const saveViewedContent = async (url: string, content: string[]) => {
	const stored = await browser.storage.local.get(VIEWED_CONTENT_STORAGE_KEY);
	const pages = (stored[VIEWED_CONTENT_STORAGE_KEY] ?? {}) as ViewedContentStorage;
	const current = pages[url] ?? { url, updatedAt: "", content: [] };
	const knownContent = new Set(current.content);

	for (const block of content) {
		if (block) knownContent.add(block);
	}

	pages[url] = {
		url,
		updatedAt: new Date().toISOString(),
		content: [...knownContent].slice(-MAX_BLOCKS_PER_PAGE),
	};

	const pageEntries = Object.entries(pages).sort(
		([, first], [, second]) =>
			new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime(),
	);
	await browser.storage.local.set({
		[VIEWED_CONTENT_STORAGE_KEY]: Object.fromEntries(pageEntries.slice(0, MAX_PAGES)),
	});
};

const persistPayloads = async (payloads: TabPayload[]) => {
	await browser.storage.local.set({ [SESSION_PAYLOADS_KEY]: payloads });
};

const readPersistedPayloads = async (): Promise<TabPayload[]> => {
	const stored = await browser.storage.local.get(SESSION_PAYLOADS_KEY);
	return (stored[SESSION_PAYLOADS_KEY] ?? []) as TabPayload[];
};

const clearPersistedPayloads = async () => {
	await browser.storage.local.remove(SESSION_PAYLOADS_KEY);
};

const collectPayload = (payload: TabPayload) => {
	collectedPayloads = [...collectedPayloads, payload].slice(-MAX_SESSION_PAYLOADS);
	void persistPayloads(collectedPayloads);
};

const readApiError = (raw: string, status: number): string => {
	try {
		const body = JSON.parse(raw) as {
			erro?: string;
			message?: string;
			error?: string;
		};
		return body.erro ?? body.message ?? body.error ?? `status ${status}`;
	} catch {
		return `status ${status}: ${raw.slice(0, 300) || "sem corpo de erro"}`;
	}
};

const saveResumo = async (
	resumo: ResumoJson,
	email: string,
	token: string | null,
) => {
	const headers: Record<string, string> = { "Content-Type": "application/json" };
	if (token) headers.Authorization = `Bearer ${token}`;

	const response = await fetch(RESUMOS_API_URL, {
		method: "POST",
		headers,
		body: JSON.stringify({ email, resumo }),
	});

	const raw = await response.text();
	console.log("[ARIA Backend] POST /api/resumos:", {
		status: response.status,
		body: raw.slice(0, 1_000),
	});

	if (!response.ok) {
		throw new Error(`Backend /api/resumos: ${readApiError(raw, response.status)}`);
	}
};

const finalizeSession = async () => {
	if (isFinalizing) return;
	isFinalizing = true;
	await reportStatus("generating", "Gerando resumo com a IA…");

	let pendingPayloads: TabPayload[] = [];
	try {
		// Dá tempo às abas de entregarem o payload final disparado pelo Stop.
		await new Promise((resolve) => setTimeout(resolve, FINALIZE_DELAY_MS));

		const persisted = await readPersistedPayloads();
		const allPayloads = [...persisted, ...collectedPayloads].slice(
			-MAX_SESSION_PAYLOADS,
		);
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
			SESSION_EMAIL_KEY,
		]);
		const apiKey = stored[API_KEY_STORAGE_KEY];
		const rawToken = stored[AUTH_TOKEN_KEY];
		const token = typeof rawToken === "string" && rawToken.trim() ? rawToken.trim() : null;
		const email = stored[SESSION_EMAIL_KEY];

		if (typeof apiKey !== "string" || !apiKey.trim()) {
			await persistPayloads(allPayloads);
			await reportStatus(
				"error",
				"Cadastre uma chave de API do Gemini nas configurações.",
			);
			return;
		}
		if (!token && (typeof email !== "string" || !email.trim())) {
			await persistPayloads(allPayloads);
			await reportStatus("error", "Faça login nas configurações para salvar o resumo.");
			return;
		}

		const aggregated = aggregatePayloads(allPayloads);
		const generated = await generateResumoJson({
			aggregated,
			apiKey: apiKey.trim(),
		});
		const resumo = normalizeResumo(generated.raw, generated.sourceUrls);
		console.log(
			"[ARIA] Resumo gerado pela IA:",
			JSON.stringify(resumo, null, 2),
		);
		await saveResumo(
			resumo,
			typeof email === "string" ? email.trim() : "",
			token,
		);

		await reportStatus(
			"success",
			`Resumo salvo: ${resumo.title}`,
			resumo.id,
		);
	} catch (error) {
		const detail = error instanceof Error ? error.message : String(error);
		console.error("ARIA finalize session error:", {
			message: detail,
			stack: error instanceof Error ? error.stack : undefined,
		});
		if (pendingPayloads.length) await persistPayloads(pendingPayloads);
		await reportStatus("error", `Falha ao gerar o resumo: ${detail}`.slice(0, 300));
	} finally {
		isFinalizing = false;
	}
};

export default defineBackground(() => {
	void browser.storage.local.get(MONITORING_ACTIVE_KEY).then((result) => {
		isMonitoringActive = result[MONITORING_ACTIVE_KEY] === true;
	});

	browser.action.onClicked.addListener((tab) => {
		if (!tab.id) return;

		browser.tabs.sendMessage(tab.id, createToggleMainPanelMessage()).catch(() => {
			// Páginas do navegador e outras URLs restritas não aceitam content scripts.
		});
	});

	browser.runtime.onMessage.addListener(async (message, sender) => {
		if (isGetMonitoringSessionStatusMessage(message)) {
			// Lê direto do storage: o service worker pode ter reiniciado e o
			// cache em memória ainda não foi hidratado.
			const stored = await browser.storage.local.get(MONITORING_ACTIVE_KEY);
			return stored[MONITORING_ACTIVE_KEY] === true;
		}

		if (isOpenTabMessage(message)) {
			if (message.url !== ARIA_LOGIN_URL) return;
			await browser.tabs.create({ url: message.url });
			return;
		}

		if (isStartMonitoringSessionMessage(message)) {
			collectedPayloads = [];
			await clearPersistedPayloads();
			await persistMonitoringActive(true);
			// Persiste antes de avisar as abas para que uma nova aba nunca
			// perca o estado ao consultar o status durante a navegação.
			await broadcastToAllTabs(createStartTrackingMessage());
			return;
		}

		if (isStopMonitoringSessionMessage(message)) {
			await persistMonitoringActive(false);
			await broadcastToAllTabs(createStopTrackingMessage());
			void finalizeSession();
			return;
		}

		if (isTabPayloadMessage(message)) {
			collectPayload({
				url: message.url,
				sections: message.sections,
				keywords: message.keywords,
			});
			return;
		}

		if (!sender.tab?.id) return;

		if (isViewedContentMessage(message)) {
			return saveViewedContent(message.url, message.content);
		}

		if (isStopPayloadMessage(message)) {
			console.log("ARIA stop payload:", message);
		}
	});
});
