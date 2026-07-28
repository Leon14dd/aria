import {
	createStartTrackingMessage,
	createStopTrackingMessage,
	createToggleMainPanelMessage,
	isGetMonitoringSessionStatusMessage,
	isStartMonitoringSessionMessage,
	isStopMonitoringSessionMessage,
	isStopPayloadMessage,
	isTabPayloadMessage,
	isViewedContentMessage,
} from "../src/content/messages";
import { aggregatePayloads } from "../src/content/contentValidator";

const API_URL = "https://aria-backend-obdm.onrender.com/api/search";
const SESSION_EMAIL_KEY = "aria:session-email";
const MONITORING_ACTIVE_KEY = "aria:monitoring-active";
const VIEWED_CONTENT_STORAGE_KEY = "aria:viewed-content";
const SESSION_PAYLOADS_KEY = "aria:session-payloads";
const MAX_PAGES = 25;
const MAX_BLOCKS_PER_PAGE = 500;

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
let collectedPayloads: TabPayload[] = [];
let aggregationTimer: ReturnType<typeof setTimeout> | null = null;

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

const flushAggregation = async () => {
	if (aggregationTimer !== null) {
		clearTimeout(aggregationTimer);
		aggregationTimer = null;
	}

	const persisted = await readPersistedPayloads();
	const allPayloads = [...persisted, ...collectedPayloads];
	collectedPayloads = [];

	if (allPayloads.length === 0) return;

	const aggregated = aggregatePayloads(allPayloads);
	console.log("ARIA aggregated payload:", JSON.stringify(aggregated, null, 2));
	await clearPersistedPayloads();

	const stored = await browser.storage.local.get(SESSION_EMAIL_KEY);
	const email = stored[SESSION_EMAIL_KEY] as string | undefined;
	if (email) {
		fetch(API_URL, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ email, sections: aggregated.pages }),
		}).catch((err) => console.error("ARIA send session error:", err));
	}
};

const collectPayload = (payload: TabPayload) => {
	collectedPayloads.push(payload);
	void persistPayloads(collectedPayloads);
	if (aggregationTimer !== null) clearTimeout(aggregationTimer);
	aggregationTimer = setTimeout(() => void flushAggregation(), 2000);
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

	browser.runtime.onMessage.addListener((message, sender) => {
		if (isGetMonitoringSessionStatusMessage(message)) {
			return isMonitoringActive;
		}

		if (isStartMonitoringSessionMessage(message)) {
			void persistMonitoringActive(true);
			void broadcastToAllTabs(createStartTrackingMessage());
			return;
		}

		if (isStopMonitoringSessionMessage(message)) {
			void persistMonitoringActive(false);
			void broadcastToAllTabs(createStopTrackingMessage());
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
