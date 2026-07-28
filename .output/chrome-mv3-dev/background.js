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
	//#region src/content/messages.ts
	var TOGGLE_MAIN_PANEL_MESSAGE = "ARIA_TOGGLE_MAIN_PANEL";
	var START_TRACKING_MESSAGE = "ARIA_START_TRACKING";
	var STOP_TRACKING_MESSAGE = "ARIA_STOP_TRACKING";
	var createToggleMainPanelMessage = () => ({ type: TOGGLE_MAIN_PANEL_MESSAGE });
	var isViewedContentMessage = (message) => typeof message === "object" && message !== null && "type" in message && "url" in message && "content" in message && message.type === "ARIA_VIEWED_CONTENT" && typeof message.url === "string" && Array.isArray(message.content) && message.content.every((item) => typeof item === "string");
	var isStopPayloadMessage = (message) => typeof message === "object" && message !== null && "type" in message && message.type === "ARIA_STOP_PAYLOAD" && "url" in message && "stoppedAt" in message && "totalElements" in message && "sections" in message && "keywords" in message;
	var createStartTrackingMessage = () => ({ type: START_TRACKING_MESSAGE });
	var createStopTrackingMessage = () => ({ type: STOP_TRACKING_MESSAGE });
	var isTabPayloadMessage = (message) => typeof message === "object" && message !== null && "type" in message && message.type === "ARIA_SEND_TAB_PAYLOAD" && "url" in message && "sections" in message && "keywords" in message;
	var isGetMonitoringSessionStatusMessage = (message) => typeof message === "object" && message !== null && "type" in message && message.type === "ARIA_GET_MONITORING_SESSION_STATUS";
	var isStartMonitoringSessionMessage = (message) => typeof message === "object" && message !== null && "type" in message && message.type === "ARIA_START_MONITORING_SESSION";
	var isStopMonitoringSessionMessage = (message) => typeof message === "object" && message !== null && "type" in message && message.type === "ARIA_STOP_MONITORING_SESSION";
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
	//#region entrypoints/background.ts
	var API_URL = "https://aria-backend-obdm.onrender.com/api/search";
	var SESSION_EMAIL_KEY = "aria:session-email";
	var MONITORING_ACTIVE_KEY = "aria:monitoring-active";
	var VIEWED_CONTENT_STORAGE_KEY = "aria:viewed-content";
	var SESSION_PAYLOADS_KEY = "aria:session-payloads";
	var MAX_PAGES = 25;
	var MAX_BLOCKS_PER_PAGE = 500;
	var isMonitoringActive = false;
	var collectedPayloads = [];
	var aggregationTimer = null;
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
	var flushAggregation = async () => {
		if (aggregationTimer !== null) {
			clearTimeout(aggregationTimer);
			aggregationTimer = null;
		}
		const allPayloads = [...await readPersistedPayloads(), ...collectedPayloads];
		collectedPayloads = [];
		if (allPayloads.length === 0) return;
		const aggregated = aggregatePayloads(allPayloads);
		console.log("ARIA aggregated payload:", JSON.stringify(aggregated, null, 2));
		await clearPersistedPayloads();
		const email = (await browser.storage.local.get(SESSION_EMAIL_KEY))[SESSION_EMAIL_KEY];
		if (email) fetch(API_URL, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				email,
				sections: aggregated.pages
			})
		}).catch((err) => console.error("ARIA send session error:", err));
	};
	var collectPayload = (payload) => {
		collectedPayloads.push(payload);
		persistPayloads(collectedPayloads);
		if (aggregationTimer !== null) clearTimeout(aggregationTimer);
		aggregationTimer = setTimeout(() => void flushAggregation(), 2e3);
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYmFja2dyb3VuZC5qcyIsIm5hbWVzIjpbImJyb3dzZXIiXSwic291cmNlcyI6WyIuLi8uLi9ub2RlX21vZHVsZXMvQHd4dC1kZXYvYnJvd3Nlci9zcmMvaW5kZXgubWpzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL3d4dC9kaXN0L2Jyb3dzZXIubWpzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL3d4dC9kaXN0L3V0aWxzL2RlZmluZS1iYWNrZ3JvdW5kLm1qcyIsIi4uLy4uL3NyYy9jb250ZW50L21lc3NhZ2VzLnRzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL3N0b3B3b3JkL3NyYy9zdG9wd29yZHNfXzEyMy5qcyIsIi4uLy4uL3NyYy9jb250ZW50L2NvbnRlbnRWYWxpZGF0b3IudHMiLCIuLi8uLi9lbnRyeXBvaW50cy9iYWNrZ3JvdW5kLnRzIiwiLi4vLi4vbm9kZV9tb2R1bGVzL0B3ZWJleHQtY29yZS9tYXRjaC1wYXR0ZXJucy9saWIvaW5kZXguanMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gI3JlZ2lvbiBzbmlwcGV0XG5leHBvcnQgY29uc3QgYnJvd3NlciA9IGdsb2JhbFRoaXMuYnJvd3Nlcj8ucnVudGltZT8uaWRcbiAgPyBnbG9iYWxUaGlzLmJyb3dzZXJcbiAgOiBnbG9iYWxUaGlzLmNocm9tZTtcbi8vICNlbmRyZWdpb24gc25pcHBldFxuIiwiaW1wb3J0IHsgYnJvd3NlciBhcyBicm93c2VyJDEgfSBmcm9tIFwiQHd4dC1kZXYvYnJvd3NlclwiO1xuLy8jcmVnaW9uIHNyYy9icm93c2VyLnRzXG4vKipcbiogQ29udGFpbnMgdGhlIGBicm93c2VyYCBleHBvcnQgd2hpY2ggeW91IHNob3VsZCB1c2UgdG8gYWNjZXNzIHRoZSBleHRlbnNpb25cbiogQVBJcyBpbiB5b3VyIHByb2plY3Q6XG4qXG4qIGBgYHRzXG4qIGltcG9ydCB7IGJyb3dzZXIgfSBmcm9tICd3eHQvYnJvd3Nlcic7XG4qXG4qIGJyb3dzZXIucnVudGltZS5vbkluc3RhbGxlZC5hZGRMaXN0ZW5lcigoKSA9PiB7XG4qICAgLy8gLi4uXG4qIH0pO1xuKiBgYGBcbipcbiogQG1vZHVsZSB3eHQvYnJvd3NlclxuKi9cbmNvbnN0IGJyb3dzZXIgPSBicm93c2VyJDE7XG4vLyNlbmRyZWdpb25cbmV4cG9ydCB7IGJyb3dzZXIgfTtcbiIsIi8vI3JlZ2lvbiBzcmMvdXRpbHMvZGVmaW5lLWJhY2tncm91bmQudHNcbmZ1bmN0aW9uIGRlZmluZUJhY2tncm91bmQoYXJnKSB7XG5cdGlmIChhcmcgPT0gbnVsbCB8fCB0eXBlb2YgYXJnID09PSBcImZ1bmN0aW9uXCIpIHJldHVybiB7IG1haW46IGFyZyB9O1xuXHRyZXR1cm4gYXJnO1xufVxuLy8jZW5kcmVnaW9uXG5leHBvcnQgeyBkZWZpbmVCYWNrZ3JvdW5kIH07XG4iLCJleHBvcnQgY29uc3QgVE9HR0xFX01BSU5fUEFORUxfTUVTU0FHRSA9IFwiQVJJQV9UT0dHTEVfTUFJTl9QQU5FTFwiO1xuZXhwb3J0IGNvbnN0IFZJRVdFRF9DT05URU5UX01FU1NBR0UgPSBcIkFSSUFfVklFV0VEX0NPTlRFTlRcIjtcbmV4cG9ydCBjb25zdCBTVEFSVF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRSA9IFwiQVJJQV9TVEFSVF9NT05JVE9SSU5HX1NFU1NJT05cIjtcbmV4cG9ydCBjb25zdCBTVE9QX01PTklUT1JJTkdfU0VTU0lPTl9NRVNTQUdFID0gXCJBUklBX1NUT1BfTU9OSVRPUklOR19TRVNTSU9OXCI7XG5leHBvcnQgY29uc3QgR0VUX01PTklUT1JJTkdfU0VTU0lPTl9TVEFUVVNfTUVTU0FHRSA9IFwiQVJJQV9HRVRfTU9OSVRPUklOR19TRVNTSU9OX1NUQVRVU1wiO1xuZXhwb3J0IGNvbnN0IFNUT1BfUEFZTE9BRF9NRVNTQUdFID0gXCJBUklBX1NUT1BfUEFZTE9BRFwiO1xuZXhwb3J0IGNvbnN0IFNUQVJUX1RSQUNLSU5HX01FU1NBR0UgPSBcIkFSSUFfU1RBUlRfVFJBQ0tJTkdcIjtcbmV4cG9ydCBjb25zdCBTVE9QX1RSQUNLSU5HX01FU1NBR0UgPSBcIkFSSUFfU1RPUF9UUkFDS0lOR1wiO1xuZXhwb3J0IGNvbnN0IFNFTkRfVEFCX1BBWUxPQURfTUVTU0FHRSA9IFwiQVJJQV9TRU5EX1RBQl9QQVlMT0FEXCI7XG5cbmV4cG9ydCB0eXBlIFRvZ2dsZU1haW5QYW5lbE1lc3NhZ2UgPSB7XG5cdHR5cGU6IHR5cGVvZiBUT0dHTEVfTUFJTl9QQU5FTF9NRVNTQUdFO1xufTtcblxuZXhwb3J0IGNvbnN0IGNyZWF0ZVRvZ2dsZU1haW5QYW5lbE1lc3NhZ2UgPSAoKTogVG9nZ2xlTWFpblBhbmVsTWVzc2FnZSA9PiAoe1xuXHR0eXBlOiBUT0dHTEVfTUFJTl9QQU5FTF9NRVNTQUdFLFxufSk7XG5cbmV4cG9ydCBjb25zdCBpc1RvZ2dsZU1haW5QYW5lbE1lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBtZXNzYWdlIGlzIFRvZ2dsZU1haW5QYW5lbE1lc3NhZ2UgPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdG1lc3NhZ2UudHlwZSA9PT0gVE9HR0xFX01BSU5fUEFORUxfTUVTU0FHRTtcblxuZXhwb3J0IHR5cGUgVmlld2VkQ29udGVudE1lc3NhZ2UgPSB7XG5cdHR5cGU6IHR5cGVvZiBWSUVXRURfQ09OVEVOVF9NRVNTQUdFO1xuXHR1cmw6IHN0cmluZztcblx0Y29udGVudDogc3RyaW5nW107XG59O1xuXG5leHBvcnQgY29uc3QgY3JlYXRlVmlld2VkQ29udGVudE1lc3NhZ2UgPSAoXG5cdHVybDogc3RyaW5nLFxuXHRjb250ZW50OiBzdHJpbmdbXSxcbik6IFZpZXdlZENvbnRlbnRNZXNzYWdlID0+ICh7XG5cdHR5cGU6IFZJRVdFRF9DT05URU5UX01FU1NBR0UsXG5cdHVybCxcblx0Y29udGVudCxcbn0pO1xuXG5leHBvcnQgY29uc3QgaXNWaWV3ZWRDb250ZW50TWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IG1lc3NhZ2UgaXMgVmlld2VkQ29udGVudE1lc3NhZ2UgPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdFwidXJsXCIgaW4gbWVzc2FnZSAmJlxuXHRcImNvbnRlbnRcIiBpbiBtZXNzYWdlICYmXG5cdG1lc3NhZ2UudHlwZSA9PT0gVklFV0VEX0NPTlRFTlRfTUVTU0FHRSAmJlxuXHR0eXBlb2YgbWVzc2FnZS51cmwgPT09IFwic3RyaW5nXCIgJiZcblx0QXJyYXkuaXNBcnJheShtZXNzYWdlLmNvbnRlbnQpICYmXG5cdG1lc3NhZ2UuY29udGVudC5ldmVyeSgoaXRlbSkgPT4gdHlwZW9mIGl0ZW0gPT09IFwic3RyaW5nXCIpO1xuXG50eXBlIE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9IHtcblx0dHlwZTpcblx0XHR8IHR5cGVvZiBTVEFSVF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRVxuXHRcdHwgdHlwZW9mIFNUT1BfTU9OSVRPUklOR19TRVNTSU9OX01FU1NBR0Vcblx0XHR8IHR5cGVvZiBHRVRfTU9OSVRPUklOR19TRVNTSU9OX1NUQVRVU19NRVNTQUdFO1xufTtcblxuZXhwb3J0IGNvbnN0IGNyZWF0ZVN0YXJ0TW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0gKCk6IE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9PiAoe1xuXHR0eXBlOiBTVEFSVF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRSxcbn0pO1xuXG5leHBvcnQgY29uc3QgY3JlYXRlU3RvcE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9ICgpOiBNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPT4gKHtcblx0dHlwZTogU1RPUF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRSxcbn0pO1xuXG5leHBvcnQgY29uc3QgY3JlYXRlR2V0TW9uaXRvcmluZ1Nlc3Npb25TdGF0dXNNZXNzYWdlID0gKCk6IE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9PiAoe1xuXHR0eXBlOiBHRVRfTU9OSVRPUklOR19TRVNTSU9OX1NUQVRVU19NRVNTQUdFLFxufSk7XG5cbmV4cG9ydCBjb25zdCBpc01vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IG1lc3NhZ2UgaXMgTW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHQobWVzc2FnZS50eXBlID09PSBTVEFSVF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRSB8fFxuXHRcdG1lc3NhZ2UudHlwZSA9PT0gU1RPUF9NT05JVE9SSU5HX1NFU1NJT05fTUVTU0FHRSB8fFxuXHRcdG1lc3NhZ2UudHlwZSA9PT0gR0VUX01PTklUT1JJTkdfU0VTU0lPTl9TVEFUVVNfTUVTU0FHRSk7XG5cbmV4cG9ydCB0eXBlIFN0b3BQYXlsb2FkTWVzc2FnZSA9IHtcblx0dHlwZTogdHlwZW9mIFNUT1BfUEFZTE9BRF9NRVNTQUdFO1xuXHR1cmw6IHN0cmluZztcblx0c3RvcHBlZEF0OiBzdHJpbmc7XG5cdHRvdGFsRWxlbWVudHM6IG51bWJlcjtcblx0c2VjdGlvbnM6IHsgaGVhZGluZzogc3RyaW5nOyBoZWFkaW5nTGV2ZWw6IG51bWJlcjsgaXRlbXM6IHN0cmluZ1tdIH1bXTtcblx0a2V5d29yZHM6IHN0cmluZ1tdO1xufTtcblxuZXhwb3J0IGNvbnN0IGNyZWF0ZVN0b3BQYXlsb2FkTWVzc2FnZSA9IChcblx0dXJsOiBzdHJpbmcsXG5cdHN0b3BwZWRBdDogc3RyaW5nLFxuXHR0b3RhbEVsZW1lbnRzOiBudW1iZXIsXG5cdHNlY3Rpb25zOiB7IGhlYWRpbmc6IHN0cmluZzsgaGVhZGluZ0xldmVsOiBudW1iZXI7IGl0ZW1zOiBzdHJpbmdbXSB9W10sXG5cdGtleXdvcmRzOiBzdHJpbmdbXSxcbik6IFN0b3BQYXlsb2FkTWVzc2FnZSA9PiAoe1xuXHR0eXBlOiBTVE9QX1BBWUxPQURfTUVTU0FHRSxcblx0dXJsLFxuXHRzdG9wcGVkQXQsXG5cdHRvdGFsRWxlbWVudHMsXG5cdHNlY3Rpb25zLFxuXHRrZXl3b3Jkcyxcbn0pO1xuXG5leHBvcnQgY29uc3QgaXNTdG9wUGF5bG9hZE1lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBtZXNzYWdlIGlzIFN0b3BQYXlsb2FkTWVzc2FnZSA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0bWVzc2FnZS50eXBlID09PSBTVE9QX1BBWUxPQURfTUVTU0FHRSAmJlxuXHRcInVybFwiIGluIG1lc3NhZ2UgJiZcblx0XCJzdG9wcGVkQXRcIiBpbiBtZXNzYWdlICYmXG5cdFwidG90YWxFbGVtZW50c1wiIGluIG1lc3NhZ2UgJiZcblx0XCJzZWN0aW9uc1wiIGluIG1lc3NhZ2UgJiZcblx0XCJrZXl3b3Jkc1wiIGluIG1lc3NhZ2U7XG5cbmV4cG9ydCB0eXBlIFN0YXJ0VHJhY2tpbmdNZXNzYWdlID0ge1xuXHR0eXBlOiB0eXBlb2YgU1RBUlRfVFJBQ0tJTkdfTUVTU0FHRTtcbn07XG5cbmV4cG9ydCB0eXBlIFN0b3BUcmFja2luZ01lc3NhZ2UgPSB7XG5cdHR5cGU6IHR5cGVvZiBTVE9QX1RSQUNLSU5HX01FU1NBR0U7XG59O1xuXG5leHBvcnQgY29uc3QgY3JlYXRlU3RhcnRUcmFja2luZ01lc3NhZ2UgPSAoKTogU3RhcnRUcmFja2luZ01lc3NhZ2UgPT4gKHtcblx0dHlwZTogU1RBUlRfVFJBQ0tJTkdfTUVTU0FHRSxcbn0pO1xuXG5leHBvcnQgY29uc3QgY3JlYXRlU3RvcFRyYWNraW5nTWVzc2FnZSA9ICgpOiBTdG9wVHJhY2tpbmdNZXNzYWdlID0+ICh7XG5cdHR5cGU6IFNUT1BfVFJBQ0tJTkdfTUVTU0FHRSxcbn0pO1xuXG5leHBvcnQgY29uc3QgaXNTdGFydFRyYWNraW5nTWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IG1lc3NhZ2UgaXMgU3RhcnRUcmFja2luZ01lc3NhZ2UgPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdG1lc3NhZ2UudHlwZSA9PT0gU1RBUlRfVFJBQ0tJTkdfTUVTU0FHRTtcblxuZXhwb3J0IGNvbnN0IGlzU3RvcFRyYWNraW5nTWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IG1lc3NhZ2UgaXMgU3RvcFRyYWNraW5nTWVzc2FnZSA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0bWVzc2FnZS50eXBlID09PSBTVE9QX1RSQUNLSU5HX01FU1NBR0U7XG5cbmV4cG9ydCB0eXBlIFRhYlBheWxvYWRNZXNzYWdlID0ge1xuXHR0eXBlOiB0eXBlb2YgU0VORF9UQUJfUEFZTE9BRF9NRVNTQUdFO1xuXHR1cmw6IHN0cmluZztcblx0c2VjdGlvbnM6IHsgaGVhZGluZzogc3RyaW5nOyBoZWFkaW5nTGV2ZWw6IG51bWJlcjsgaXRlbXM6IHN0cmluZ1tdIH1bXTtcblx0a2V5d29yZHM6IHN0cmluZ1tdO1xufTtcblxuZXhwb3J0IGNvbnN0IGNyZWF0ZVRhYlBheWxvYWRNZXNzYWdlID0gKFxuXHR1cmw6IHN0cmluZyxcblx0c2VjdGlvbnM6IHsgaGVhZGluZzogc3RyaW5nOyBoZWFkaW5nTGV2ZWw6IG51bWJlcjsgaXRlbXM6IHN0cmluZ1tdIH1bXSxcblx0a2V5d29yZHM6IHN0cmluZ1tdLFxuKTogVGFiUGF5bG9hZE1lc3NhZ2UgPT4gKHtcblx0dHlwZTogU0VORF9UQUJfUEFZTE9BRF9NRVNTQUdFLFxuXHR1cmwsXG5cdHNlY3Rpb25zLFxuXHRrZXl3b3Jkcyxcbn0pO1xuXG5leHBvcnQgY29uc3QgaXNUYWJQYXlsb2FkTWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IG1lc3NhZ2UgaXMgVGFiUGF5bG9hZE1lc3NhZ2UgPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdG1lc3NhZ2UudHlwZSA9PT0gU0VORF9UQUJfUEFZTE9BRF9NRVNTQUdFICYmXG5cdFwidXJsXCIgaW4gbWVzc2FnZSAmJlxuXHRcInNlY3Rpb25zXCIgaW4gbWVzc2FnZSAmJlxuXHRcImtleXdvcmRzXCIgaW4gbWVzc2FnZTtcblxuZXhwb3J0IGNvbnN0IGlzR2V0TW9uaXRvcmluZ1Nlc3Npb25TdGF0dXNNZXNzYWdlID0gKFxuXHRtZXNzYWdlOiB1bmtub3duLFxuKTogYm9vbGVhbiA9PlxuXHR0eXBlb2YgbWVzc2FnZSA9PT0gXCJvYmplY3RcIiAmJlxuXHRtZXNzYWdlICE9PSBudWxsICYmXG5cdFwidHlwZVwiIGluIG1lc3NhZ2UgJiZcblx0bWVzc2FnZS50eXBlID09PSBHRVRfTU9OSVRPUklOR19TRVNTSU9OX1NUQVRVU19NRVNTQUdFO1xuXG5leHBvcnQgY29uc3QgaXNTdGFydE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZSA9IChcblx0bWVzc2FnZTogdW5rbm93bixcbik6IGJvb2xlYW4gPT5cblx0dHlwZW9mIG1lc3NhZ2UgPT09IFwib2JqZWN0XCIgJiZcblx0bWVzc2FnZSAhPT0gbnVsbCAmJlxuXHRcInR5cGVcIiBpbiBtZXNzYWdlICYmXG5cdG1lc3NhZ2UudHlwZSA9PT0gU1RBUlRfTU9OSVRPUklOR19TRVNTSU9OX01FU1NBR0U7XG5cbmV4cG9ydCBjb25zdCBpc1N0b3BNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UgPSAoXG5cdG1lc3NhZ2U6IHVua25vd24sXG4pOiBib29sZWFuID0+XG5cdHR5cGVvZiBtZXNzYWdlID09PSBcIm9iamVjdFwiICYmXG5cdG1lc3NhZ2UgIT09IG51bGwgJiZcblx0XCJ0eXBlXCIgaW4gbWVzc2FnZSAmJlxuXHRtZXNzYWdlLnR5cGUgPT09IFNUT1BfTU9OSVRPUklOR19TRVNTSU9OX01FU1NBR0U7XG4iLCJjb25zdCBudW0xMjMgPSBbJzAnLCAnMScsICcyJywgJzMnLCAnNCcsICc1JywgJzYnLCAnNycsICc4JywgJzknXVxuY29uc3QgbnVtRmFzID0gWyfbsScsICfbsicsICfbsycsICfbtCcsICfbtScsICfbticsICfbtycsICfbuCcsICfbuScsICfbsCddXG5jb25zdCBudW1Lb3IgPSBbJ++8kCcsICfvvJEnLCAn77ySJywgJ++8kycsICfvvJQnLCAn77yVJywgJ++8licsICfvvJcnLCAn77yYJywgJ++8mSddXG5jb25zdCBudW1NeWEgPSBbJ+GBgCcsICfhgYEnLCAn4YGCJywgJ+GBgycsICfhgYQnLCAn4YGFJywgJ+GBhicsICfhgYcnLCAn4YGIJywgJ+GBiSddXG5jb25zdCBudW1UZWwgPSBbJ+CxpicsICfgsacnLCAn4LGoJywgJ+CxqScsICfgsaonLCAn4LGrJywgJ+CxrCcsICfgsa0nLCAn4LGuJywgJ+CxryddXG5jb25zdCBfMTIzID0gWy4uLm51bTEyMywgLi4ubnVtRmFzLCAuLi5udW1Lb3IsIC4uLm51bU15YSwgLi4ubnVtVGVsXVxuZXhwb3J0IHsgXzEyMyB9XG4iLCJpbXBvcnQgeyByZW1vdmVTdG9wd29yZHMsIGVuZywgcG9yLCBwb3JCciwgc3BhLCBmcmEgfSBmcm9tIFwic3RvcHdvcmRcIjtcblxuZXhwb3J0IHR5cGUgQ29udGVudEVudHJ5ID0ge1xuICB0ZXh0OiBzdHJpbmc7XG4gIGVsZW1lbnQ6IEVsZW1lbnQ7XG59O1xuXG5leHBvcnQgdHlwZSBDb250ZW50U2VjdGlvbiA9IHtcbiAgaGVhZGluZzogc3RyaW5nO1xuICBoZWFkaW5nTGV2ZWw6IG51bWJlcjtcbiAgaXRlbXM6IHN0cmluZ1tdO1xufTtcblxuZXhwb3J0IHR5cGUgU3RvcFBheWxvYWQgPSB7XG4gIHVybDogc3RyaW5nO1xuICBzdG9wcGVkQXQ6IHN0cmluZztcbiAgdG90YWxFbGVtZW50czogbnVtYmVyO1xuICBzZWN0aW9uczogQ29udGVudFNlY3Rpb25bXTtcbiAga2V5d29yZHM6IHN0cmluZ1tdO1xufTtcblxuZXhwb3J0IHR5cGUgUGFnZUdyb3VwID0ge1xuICBzZWN0aW9uczogQ29udGVudFNlY3Rpb25bXTtcbiAga2V5d29yZHM6IHN0cmluZ1tdO1xufTtcblxuZXhwb3J0IHR5cGUgQWdncmVnYXRlZFBheWxvYWQgPSB7XG4gIHN0b3BwZWRBdDogc3RyaW5nO1xuICBwYWdlczogUmVjb3JkPHN0cmluZywgUGFnZUdyb3VwPjtcbn07XG5cbmNvbnN0IEhFQURJTkdfVEFHUyA9IG5ldyBTZXQoW1wiaDFcIiwgXCJoMlwiLCBcImgzXCIsIFwiaDRcIiwgXCJoNVwiLCBcImg2XCJdKTtcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfS0VZV09SRFM6IHN0cmluZ1tdID0gW1xuICBcImltcG9ydGFudGVcIixcbiAgXCJpbXBvcnRhbnRseVwiLFxuICBcIm5vdGFibHlcIixcbiAgXCJjcml0aWNhbFwiLFxuICBcImVzc2VudGlhbFwiLFxuICBcInNpZ25pZmljYW50XCIsXG4gIFwia2V5XCIsXG4gIFwiY3J1Y2lhbFwiLFxuICBcInZpdGFsXCIsXG4gIFwiZnVuZGFtZW50YWxcIixcbiAgXCJwcmluY2lwYWxcIixcbiAgXCJtYWluXCIsXG4gIFwicHJpbWFyeVwiLFxuICBcIm1ham9yXCIsXG4gIFwiY29yZVwiLFxuICBcImNlbnRyYWxcIixcbiAgXCJlbXBoYXNpc1wiLFxuICBcImhpZ2hsaWdodFwiLFxuICBcIm5vdGV3b3J0aHlcIixcbiAgXCJhdHRlbnRpb25cIixcbiAgXCJyZW1lbWJlclwiLFxuICBcInJlY2FsbFwiLFxuICBcInN1bW1hcnlcIixcbiAgXCJzdW1tYXJpemVcIixcbiAgXCJzdW1tYXJpc2VcIixcbiAgXCJjb25jbHVzaW9uXCIsXG4gIFwiY29uY2x1ZGVcIixcbiAgXCJ0aGVyZWZvcmVcIixcbiAgXCJ0aHVzXCIsXG4gIFwiaGVuY2VcIixcbiAgXCJvdmVyYWxsXCIsXG4gIFwib3ZlcnZpZXdcIixcbiAgXCJyZWNhcFwiLFxuICBcIuimgeeCuVwiLFxuICBcIuaAu+e7k1wiLFxuICBcIumHjeimgVwiLFxuICBcIuWFs+mUrlwiLFxuICBcIuaguOW/g1wiLFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGZpbmRDbG9zZXN0SGVhZGluZyhlbGVtZW50OiBFbGVtZW50KToge1xuICB0ZXh0OiBzdHJpbmc7XG4gIGxldmVsOiBudW1iZXI7XG59IHtcbiAgbGV0IGN1cnJlbnQ6IEVsZW1lbnQgfCBudWxsID0gZWxlbWVudDtcblxuICB3aGlsZSAoY3VycmVudCAmJiBjdXJyZW50ICE9PSBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQpIHtcbiAgICBsZXQgc2libGluZzogRWxlbWVudCB8IG51bGwgPSBjdXJyZW50LnByZXZpb3VzRWxlbWVudFNpYmxpbmc7XG4gICAgd2hpbGUgKHNpYmxpbmcpIHtcbiAgICAgIGNvbnN0IHRhZyA9IHNpYmxpbmcudGFnTmFtZS50b0xvd2VyQ2FzZSgpO1xuICAgICAgaWYgKEhFQURJTkdfVEFHUy5oYXModGFnKSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHRleHQ6IChzaWJsaW5nLnRleHRDb250ZW50ID8/IFwiXCIpLnJlcGxhY2UoL1xccysvZywgXCIgXCIpLnRyaW0oKSxcbiAgICAgICAgICBsZXZlbDogcGFyc2VJbnQodGFnWzFdLCAxMCksXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICBzaWJsaW5nID0gc2libGluZy5wcmV2aW91c0VsZW1lbnRTaWJsaW5nO1xuICAgIH1cbiAgICBjdXJyZW50ID0gY3VycmVudC5wYXJlbnRFbGVtZW50O1xuICB9XG5cbiAgcmV0dXJuIHsgdGV4dDogXCJcIiwgbGV2ZWw6IDAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdyb3VwQnlTZWN0aW9ucyhlbnRyaWVzOiBDb250ZW50RW50cnlbXSk6IENvbnRlbnRTZWN0aW9uW10ge1xuICBjb25zdCBzZWN0aW9uTWFwID0gbmV3IE1hcDxzdHJpbmcsIENvbnRlbnRTZWN0aW9uPigpO1xuXG4gIGZvciAoY29uc3QgZW50cnkgb2YgZW50cmllcykge1xuICAgIGNvbnN0IGhlYWRpbmcgPSBmaW5kQ2xvc2VzdEhlYWRpbmcoZW50cnkuZWxlbWVudCk7XG4gICAgY29uc3Qga2V5ID0gYCR7aGVhZGluZy5sZXZlbH06JHtoZWFkaW5nLnRleHR9YDtcblxuICAgIGxldCBzZWN0aW9uID0gc2VjdGlvbk1hcC5nZXQoa2V5KTtcbiAgICBpZiAoIXNlY3Rpb24pIHtcbiAgICAgIHNlY3Rpb24gPSB7IGhlYWRpbmc6IGhlYWRpbmcudGV4dCwgaGVhZGluZ0xldmVsOiBoZWFkaW5nLmxldmVsLCBpdGVtczogW10gfTtcbiAgICAgIHNlY3Rpb25NYXAuc2V0KGtleSwgc2VjdGlvbik7XG4gICAgfVxuICAgIHNlY3Rpb24uaXRlbXMucHVzaChlbnRyeS50ZXh0KTtcbiAgfVxuXG4gIHJldHVybiBbLi4uc2VjdGlvbk1hcC52YWx1ZXMoKV07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmaWx0ZXJCeUtleXdvcmRzKFxuICBzZWN0aW9uczogQ29udGVudFNlY3Rpb25bXSxcbiAga2V5d29yZHM6IHN0cmluZ1tdID0gREVGQVVMVF9LRVlXT1JEUyxcbik6IENvbnRlbnRTZWN0aW9uW10ge1xuICBpZiAoa2V5d29yZHMubGVuZ3RoID09PSAwKSByZXR1cm4gc2VjdGlvbnM7XG5cbiAgcmV0dXJuIHNlY3Rpb25zXG4gICAgLm1hcCgoc2VjdGlvbikgPT4gKHtcbiAgICAgIC4uLnNlY3Rpb24sXG4gICAgICBpdGVtczogc2VjdGlvbi5pdGVtcy5maWx0ZXIoKHRleHQpID0+XG4gICAgICAgIGtleXdvcmRzLnNvbWUoKGt3KSA9PiB0ZXh0LnRvTG93ZXJDYXNlKCkuaW5jbHVkZXMoa3cudG9Mb3dlckNhc2UoKSkpLFxuICAgICAgKSxcbiAgICB9KSlcbiAgICAuZmlsdGVyKChzZWN0aW9uKSA9PiBzZWN0aW9uLml0ZW1zLmxlbmd0aCA+IDApO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdmFsaWRhdGVDb250ZW50KFxuICBlbnRyaWVzOiBDb250ZW50RW50cnlbXSxcbiAga2V5d29yZHM6IHN0cmluZ1tdID0gREVGQVVMVF9LRVlXT1JEUyxcbik6IHN0cmluZ1tdIHtcbiAgaWYgKGVudHJpZXMubGVuZ3RoID09PSAwKSByZXR1cm4gW107XG5cbiAgY29uc3Qgc2VjdGlvbnMgPSBncm91cEJ5U2VjdGlvbnMoZW50cmllcyk7XG4gIGNvbnN0IGZpbHRlcmVkU2VjdGlvbnMgPSBmaWx0ZXJCeUtleXdvcmRzKHNlY3Rpb25zLCBrZXl3b3Jkcyk7XG5cbiAgcmV0dXJuIGZpbHRlcmVkU2VjdGlvbnMuZmxhdE1hcCgoc2VjdGlvbikgPT4gc2VjdGlvbi5pdGVtcyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBleHRyYWN0S2V5d29yZHMoXG4gIHRleHRzOiBzdHJpbmdbXSxcbiAgc3RvcHdvcmRzPzogc3RyaW5nW10sXG4pOiBzdHJpbmdbXSB7XG4gIGNvbnN0IGxhbmdTdG9wd29yZHMgPSBzdG9wd29yZHMgPz8gW1xuICAgIC4uLmVuZyxcbiAgICAuLi5wb3IsXG4gICAgLi4ucG9yQnIsXG4gICAgLi4uc3BhLFxuICAgIC4uLmZyYSxcbiAgXTtcblxuICBjb25zdCB0b2tlbnMgPSB0ZXh0c1xuICAgIC5mbGF0TWFwKCh0ZXh0KSA9PlxuICAgICAgdGV4dFxuICAgICAgICAudG9Mb3dlckNhc2UoKVxuICAgICAgICAuc3BsaXQoL1tcXHMsLjs6IT8oKVxcW1xcXXt9XCInJ1wiXCJcXC9cXFxcfGB+QCMkJV4mKis9PD5dKy8pLFxuICAgIClcbiAgICAuZmlsdGVyKFxuICAgICAgKHdvcmQpID0+XG4gICAgICAgIHdvcmQubGVuZ3RoID4gMiAmJlxuICAgICAgICAvW2EtekEtWlxcdTAwQzAtXFx1MDI0RlxcdTRlMDAtXFx1OWZmZl0vLnRlc3Qod29yZCksXG4gICAgKTtcblxuICBjb25zdCBmaWx0ZXJlZCA9IHJlbW92ZVN0b3B3b3Jkcyh0b2tlbnMsIGxhbmdTdG9wd29yZHMpO1xuXG4gIGNvbnN0IGZyZXE6IFJlY29yZDxzdHJpbmcsIG51bWJlcj4gPSB7fTtcbiAgZm9yIChjb25zdCB3b3JkIG9mIGZpbHRlcmVkKSB7XG4gICAgZnJlcVt3b3JkXSA9IChmcmVxW3dvcmRdID8/IDApICsgMTtcbiAgfVxuXG4gIHJldHVybiBPYmplY3QuZW50cmllcyhmcmVxKVxuICAgIC5zb3J0KChbLCBhXSwgWywgYl0pID0+IGIgLSBhKVxuICAgIC5tYXAoKFt3b3JkXSkgPT4gd29yZCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZFN0b3BQYXlsb2FkKFxuICB1cmw6IHN0cmluZyxcbiAgZW50cmllczogQ29udGVudEVudHJ5W10sXG4pOiBTdG9wUGF5bG9hZCB7XG4gIGNvbnN0IHNlY3Rpb25zID0gZ3JvdXBCeVNlY3Rpb25zKGVudHJpZXMpO1xuICBjb25zdCBhbGxUZXh0cyA9IHNlY3Rpb25zLmZsYXRNYXAoKHMpID0+IHMuaXRlbXMpO1xuICBjb25zdCBrZXl3b3JkcyA9IGV4dHJhY3RLZXl3b3JkcyhhbGxUZXh0cyk7XG5cbiAgcmV0dXJuIHtcbiAgICB1cmwsXG4gICAgc3RvcHBlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG4gICAgdG90YWxFbGVtZW50czogZW50cmllcy5sZW5ndGgsXG4gICAgc2VjdGlvbnMsXG4gICAga2V5d29yZHMsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhZ2dyZWdhdGVQYXlsb2FkcyhcbiAgcGF5bG9hZHM6IHsgdXJsOiBzdHJpbmc7IHNlY3Rpb25zOiBDb250ZW50U2VjdGlvbltdOyBrZXl3b3Jkczogc3RyaW5nW10gfVtdLFxuKTogQWdncmVnYXRlZFBheWxvYWQge1xuICBjb25zdCBwYWdlczogUmVjb3JkPHN0cmluZywgUGFnZUdyb3VwPiA9IHt9O1xuXG4gIGZvciAoY29uc3QgcCBvZiBwYXlsb2Fkcykge1xuICAgIGlmICghcGFnZXNbcC51cmxdKSB7XG4gICAgICBwYWdlc1twLnVybF0gPSB7XG4gICAgICAgIHNlY3Rpb25zOiBbLi4ucC5zZWN0aW9uc10sXG4gICAgICAgIGtleXdvcmRzOiBbLi4ucC5rZXl3b3Jkc10sXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBleGlzdGluZyA9IHBhZ2VzW3AudXJsXTtcbiAgICAgIGV4aXN0aW5nLnNlY3Rpb25zLnB1c2goLi4ucC5zZWN0aW9ucyk7XG4gICAgICBjb25zdCBzZWVuID0gbmV3IFNldChleGlzdGluZy5rZXl3b3Jkcyk7XG4gICAgICBmb3IgKGNvbnN0IGt3IG9mIHAua2V5d29yZHMpIHtcbiAgICAgICAgaWYgKCFzZWVuLmhhcyhrdykpIHtcbiAgICAgICAgICBleGlzdGluZy5rZXl3b3Jkcy5wdXNoKGt3KTtcbiAgICAgICAgICBzZWVuLmFkZChrdyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHN0b3BwZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgIHBhZ2VzLFxuICB9O1xufVxuIiwiaW1wb3J0IHtcblx0Y3JlYXRlU3RhcnRUcmFja2luZ01lc3NhZ2UsXG5cdGNyZWF0ZVN0b3BUcmFja2luZ01lc3NhZ2UsXG5cdGNyZWF0ZVRvZ2dsZU1haW5QYW5lbE1lc3NhZ2UsXG5cdGlzR2V0TW9uaXRvcmluZ1Nlc3Npb25TdGF0dXNNZXNzYWdlLFxuXHRpc1N0YXJ0TW9uaXRvcmluZ1Nlc3Npb25NZXNzYWdlLFxuXHRpc1N0b3BNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UsXG5cdGlzU3RvcFBheWxvYWRNZXNzYWdlLFxuXHRpc1RhYlBheWxvYWRNZXNzYWdlLFxuXHRpc1ZpZXdlZENvbnRlbnRNZXNzYWdlLFxufSBmcm9tIFwiLi4vc3JjL2NvbnRlbnQvbWVzc2FnZXNcIjtcbmltcG9ydCB7IGFnZ3JlZ2F0ZVBheWxvYWRzIH0gZnJvbSBcIi4uL3NyYy9jb250ZW50L2NvbnRlbnRWYWxpZGF0b3JcIjtcblxuY29uc3QgQVBJX1VSTCA9IFwiaHR0cHM6Ly9hcmlhLWJhY2tlbmQtb2JkbS5vbnJlbmRlci5jb20vYXBpL3NlYXJjaFwiO1xuY29uc3QgU0VTU0lPTl9FTUFJTF9LRVkgPSBcImFyaWE6c2Vzc2lvbi1lbWFpbFwiO1xuY29uc3QgTU9OSVRPUklOR19BQ1RJVkVfS0VZID0gXCJhcmlhOm1vbml0b3JpbmctYWN0aXZlXCI7XG5jb25zdCBWSUVXRURfQ09OVEVOVF9TVE9SQUdFX0tFWSA9IFwiYXJpYTp2aWV3ZWQtY29udGVudFwiO1xuY29uc3QgU0VTU0lPTl9QQVlMT0FEU19LRVkgPSBcImFyaWE6c2Vzc2lvbi1wYXlsb2Fkc1wiO1xuY29uc3QgTUFYX1BBR0VTID0gMjU7XG5jb25zdCBNQVhfQkxPQ0tTX1BFUl9QQUdFID0gNTAwO1xuXG50eXBlIFZpZXdlZFBhZ2UgPSB7XG5cdHVybDogc3RyaW5nO1xuXHR1cGRhdGVkQXQ6IHN0cmluZztcblx0Y29udGVudDogc3RyaW5nW107XG59O1xuXG50eXBlIFZpZXdlZENvbnRlbnRTdG9yYWdlID0gUmVjb3JkPHN0cmluZywgVmlld2VkUGFnZT47XG5cbnR5cGUgVGFiUGF5bG9hZCA9IHtcblx0dXJsOiBzdHJpbmc7XG5cdHNlY3Rpb25zOiB7IGhlYWRpbmc6IHN0cmluZzsgaGVhZGluZ0xldmVsOiBudW1iZXI7IGl0ZW1zOiBzdHJpbmdbXSB9W107XG5cdGtleXdvcmRzOiBzdHJpbmdbXTtcbn07XG5cbmxldCBpc01vbml0b3JpbmdBY3RpdmUgPSBmYWxzZTtcbmxldCBjb2xsZWN0ZWRQYXlsb2FkczogVGFiUGF5bG9hZFtdID0gW107XG5sZXQgYWdncmVnYXRpb25UaW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0VGltZW91dD4gfCBudWxsID0gbnVsbDtcblxuY29uc3QgcGVyc2lzdE1vbml0b3JpbmdBY3RpdmUgPSBhc3luYyAoYWN0aXZlOiBib29sZWFuKSA9PiB7XG5cdGlzTW9uaXRvcmluZ0FjdGl2ZSA9IGFjdGl2ZTtcblx0YXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLnNldCh7IFtNT05JVE9SSU5HX0FDVElWRV9LRVldOiBhY3RpdmUgfSk7XG59O1xuXG5jb25zdCBicm9hZGNhc3RUb0FsbFRhYnMgPSBhc3luYyAobWVzc2FnZTogdW5rbm93bikgPT4ge1xuXHRjb25zdCB0YWJzID0gYXdhaXQgYnJvd3Nlci50YWJzLnF1ZXJ5KHt9KTtcblx0Zm9yIChjb25zdCB0YWIgb2YgdGFicykge1xuXHRcdGlmICghdGFiLmlkKSBjb250aW51ZTtcblx0XHRicm93c2VyLnRhYnMuc2VuZE1lc3NhZ2UodGFiLmlkLCBtZXNzYWdlKS5jYXRjaCgoKSA9PiB7XG5cdFx0XHQvLyBUYWIgZG9lcyBub3Qgc3VwcG9ydCBjb250ZW50IHNjcmlwdFxuXHRcdH0pO1xuXHR9XG59O1xuXG5jb25zdCBzYXZlVmlld2VkQ29udGVudCA9IGFzeW5jICh1cmw6IHN0cmluZywgY29udGVudDogc3RyaW5nW10pID0+IHtcblx0Y29uc3Qgc3RvcmVkID0gYXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLmdldChWSUVXRURfQ09OVEVOVF9TVE9SQUdFX0tFWSk7XG5cdGNvbnN0IHBhZ2VzID0gKHN0b3JlZFtWSUVXRURfQ09OVEVOVF9TVE9SQUdFX0tFWV0gPz8ge30pIGFzIFZpZXdlZENvbnRlbnRTdG9yYWdlO1xuXHRjb25zdCBjdXJyZW50ID0gcGFnZXNbdXJsXSA/PyB7IHVybCwgdXBkYXRlZEF0OiBcIlwiLCBjb250ZW50OiBbXSB9O1xuXHRjb25zdCBrbm93bkNvbnRlbnQgPSBuZXcgU2V0KGN1cnJlbnQuY29udGVudCk7XG5cblx0Zm9yIChjb25zdCBibG9jayBvZiBjb250ZW50KSB7XG5cdFx0aWYgKGJsb2NrKSBrbm93bkNvbnRlbnQuYWRkKGJsb2NrKTtcblx0fVxuXG5cdHBhZ2VzW3VybF0gPSB7XG5cdFx0dXJsLFxuXHRcdHVwZGF0ZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuXHRcdGNvbnRlbnQ6IFsuLi5rbm93bkNvbnRlbnRdLnNsaWNlKC1NQVhfQkxPQ0tTX1BFUl9QQUdFKSxcblx0fTtcblxuXHRjb25zdCBwYWdlRW50cmllcyA9IE9iamVjdC5lbnRyaWVzKHBhZ2VzKS5zb3J0KFxuXHRcdChbLCBmaXJzdF0sIFssIHNlY29uZF0pID0+XG5cdFx0XHRuZXcgRGF0ZShzZWNvbmQudXBkYXRlZEF0KS5nZXRUaW1lKCkgLSBuZXcgRGF0ZShmaXJzdC51cGRhdGVkQXQpLmdldFRpbWUoKSxcblx0KTtcblx0YXdhaXQgYnJvd3Nlci5zdG9yYWdlLmxvY2FsLnNldCh7XG5cdFx0W1ZJRVdFRF9DT05URU5UX1NUT1JBR0VfS0VZXTogT2JqZWN0LmZyb21FbnRyaWVzKHBhZ2VFbnRyaWVzLnNsaWNlKDAsIE1BWF9QQUdFUykpLFxuXHR9KTtcbn07XG5cbmNvbnN0IHBlcnNpc3RQYXlsb2FkcyA9IGFzeW5jIChwYXlsb2FkczogVGFiUGF5bG9hZFtdKSA9PiB7XG5cdGF3YWl0IGJyb3dzZXIuc3RvcmFnZS5sb2NhbC5zZXQoeyBbU0VTU0lPTl9QQVlMT0FEU19LRVldOiBwYXlsb2FkcyB9KTtcbn07XG5cbmNvbnN0IHJlYWRQZXJzaXN0ZWRQYXlsb2FkcyA9IGFzeW5jICgpOiBQcm9taXNlPFRhYlBheWxvYWRbXT4gPT4ge1xuXHRjb25zdCBzdG9yZWQgPSBhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuZ2V0KFNFU1NJT05fUEFZTE9BRFNfS0VZKTtcblx0cmV0dXJuIChzdG9yZWRbU0VTU0lPTl9QQVlMT0FEU19LRVldID8/IFtdKSBhcyBUYWJQYXlsb2FkW107XG59O1xuXG5jb25zdCBjbGVhclBlcnNpc3RlZFBheWxvYWRzID0gYXN5bmMgKCkgPT4ge1xuXHRhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwucmVtb3ZlKFNFU1NJT05fUEFZTE9BRFNfS0VZKTtcbn07XG5cbmNvbnN0IGZsdXNoQWdncmVnYXRpb24gPSBhc3luYyAoKSA9PiB7XG5cdGlmIChhZ2dyZWdhdGlvblRpbWVyICE9PSBudWxsKSB7XG5cdFx0Y2xlYXJUaW1lb3V0KGFnZ3JlZ2F0aW9uVGltZXIpO1xuXHRcdGFnZ3JlZ2F0aW9uVGltZXIgPSBudWxsO1xuXHR9XG5cblx0Y29uc3QgcGVyc2lzdGVkID0gYXdhaXQgcmVhZFBlcnNpc3RlZFBheWxvYWRzKCk7XG5cdGNvbnN0IGFsbFBheWxvYWRzID0gWy4uLnBlcnNpc3RlZCwgLi4uY29sbGVjdGVkUGF5bG9hZHNdO1xuXHRjb2xsZWN0ZWRQYXlsb2FkcyA9IFtdO1xuXG5cdGlmIChhbGxQYXlsb2Fkcy5sZW5ndGggPT09IDApIHJldHVybjtcblxuXHRjb25zdCBhZ2dyZWdhdGVkID0gYWdncmVnYXRlUGF5bG9hZHMoYWxsUGF5bG9hZHMpO1xuXHRjb25zb2xlLmxvZyhcIkFSSUEgYWdncmVnYXRlZCBwYXlsb2FkOlwiLCBKU09OLnN0cmluZ2lmeShhZ2dyZWdhdGVkLCBudWxsLCAyKSk7XG5cdGF3YWl0IGNsZWFyUGVyc2lzdGVkUGF5bG9hZHMoKTtcblxuXHRjb25zdCBzdG9yZWQgPSBhd2FpdCBicm93c2VyLnN0b3JhZ2UubG9jYWwuZ2V0KFNFU1NJT05fRU1BSUxfS0VZKTtcblx0Y29uc3QgZW1haWwgPSBzdG9yZWRbU0VTU0lPTl9FTUFJTF9LRVldIGFzIHN0cmluZyB8IHVuZGVmaW5lZDtcblx0aWYgKGVtYWlsKSB7XG5cdFx0ZmV0Y2goQVBJX1VSTCwge1xuXHRcdFx0bWV0aG9kOiBcIlBPU1RcIixcblx0XHRcdGhlYWRlcnM6IHsgXCJDb250ZW50LVR5cGVcIjogXCJhcHBsaWNhdGlvbi9qc29uXCIgfSxcblx0XHRcdGJvZHk6IEpTT04uc3RyaW5naWZ5KHsgZW1haWwsIHNlY3Rpb25zOiBhZ2dyZWdhdGVkLnBhZ2VzIH0pLFxuXHRcdH0pLmNhdGNoKChlcnIpID0+IGNvbnNvbGUuZXJyb3IoXCJBUklBIHNlbmQgc2Vzc2lvbiBlcnJvcjpcIiwgZXJyKSk7XG5cdH1cbn07XG5cbmNvbnN0IGNvbGxlY3RQYXlsb2FkID0gKHBheWxvYWQ6IFRhYlBheWxvYWQpID0+IHtcblx0Y29sbGVjdGVkUGF5bG9hZHMucHVzaChwYXlsb2FkKTtcblx0dm9pZCBwZXJzaXN0UGF5bG9hZHMoY29sbGVjdGVkUGF5bG9hZHMpO1xuXHRpZiAoYWdncmVnYXRpb25UaW1lciAhPT0gbnVsbCkgY2xlYXJUaW1lb3V0KGFnZ3JlZ2F0aW9uVGltZXIpO1xuXHRhZ2dyZWdhdGlvblRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB2b2lkIGZsdXNoQWdncmVnYXRpb24oKSwgMjAwMCk7XG59O1xuXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVCYWNrZ3JvdW5kKCgpID0+IHtcblx0dm9pZCBicm93c2VyLnN0b3JhZ2UubG9jYWwuZ2V0KE1PTklUT1JJTkdfQUNUSVZFX0tFWSkudGhlbigocmVzdWx0KSA9PiB7XG5cdFx0aXNNb25pdG9yaW5nQWN0aXZlID0gcmVzdWx0W01PTklUT1JJTkdfQUNUSVZFX0tFWV0gPT09IHRydWU7XG5cdH0pO1xuXG5cdGJyb3dzZXIuYWN0aW9uLm9uQ2xpY2tlZC5hZGRMaXN0ZW5lcigodGFiKSA9PiB7XG5cdFx0aWYgKCF0YWIuaWQpIHJldHVybjtcblxuXHRcdGJyb3dzZXIudGFicy5zZW5kTWVzc2FnZSh0YWIuaWQsIGNyZWF0ZVRvZ2dsZU1haW5QYW5lbE1lc3NhZ2UoKSkuY2F0Y2goKCkgPT4ge1xuXHRcdFx0Ly8gUMOhZ2luYXMgZG8gbmF2ZWdhZG9yIGUgb3V0cmFzIFVSTHMgcmVzdHJpdGFzIG7Do28gYWNlaXRhbSBjb250ZW50IHNjcmlwdHMuXG5cdFx0fSk7XG5cdH0pO1xuXG5cdGJyb3dzZXIucnVudGltZS5vbk1lc3NhZ2UuYWRkTGlzdGVuZXIoKG1lc3NhZ2UsIHNlbmRlcikgPT4ge1xuXHRcdGlmIChpc0dldE1vbml0b3JpbmdTZXNzaW9uU3RhdHVzTWVzc2FnZShtZXNzYWdlKSkge1xuXHRcdFx0cmV0dXJuIGlzTW9uaXRvcmluZ0FjdGl2ZTtcblx0XHR9XG5cblx0XHRpZiAoaXNTdGFydE1vbml0b3JpbmdTZXNzaW9uTWVzc2FnZShtZXNzYWdlKSkge1xuXHRcdFx0dm9pZCBwZXJzaXN0TW9uaXRvcmluZ0FjdGl2ZSh0cnVlKTtcblx0XHRcdHZvaWQgYnJvYWRjYXN0VG9BbGxUYWJzKGNyZWF0ZVN0YXJ0VHJhY2tpbmdNZXNzYWdlKCkpO1xuXHRcdFx0cmV0dXJuO1xuXHRcdH1cblxuXHRcdGlmIChpc1N0b3BNb25pdG9yaW5nU2Vzc2lvbk1lc3NhZ2UobWVzc2FnZSkpIHtcblx0XHRcdHZvaWQgcGVyc2lzdE1vbml0b3JpbmdBY3RpdmUoZmFsc2UpO1xuXHRcdFx0dm9pZCBicm9hZGNhc3RUb0FsbFRhYnMoY3JlYXRlU3RvcFRyYWNraW5nTWVzc2FnZSgpKTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cblx0XHRpZiAoaXNUYWJQYXlsb2FkTWVzc2FnZShtZXNzYWdlKSkge1xuXHRcdFx0Y29sbGVjdFBheWxvYWQoe1xuXHRcdFx0XHR1cmw6IG1lc3NhZ2UudXJsLFxuXHRcdFx0XHRzZWN0aW9uczogbWVzc2FnZS5zZWN0aW9ucyxcblx0XHRcdFx0a2V5d29yZHM6IG1lc3NhZ2Uua2V5d29yZHMsXG5cdFx0XHR9KTtcblx0XHRcdHJldHVybjtcblx0XHR9XG5cblx0XHRpZiAoIXNlbmRlci50YWI/LmlkKSByZXR1cm47XG5cblx0XHRpZiAoaXNWaWV3ZWRDb250ZW50TWVzc2FnZShtZXNzYWdlKSkge1xuXHRcdFx0cmV0dXJuIHNhdmVWaWV3ZWRDb250ZW50KG1lc3NhZ2UudXJsLCBtZXNzYWdlLmNvbnRlbnQpO1xuXHRcdH1cblxuXHRcdGlmIChpc1N0b3BQYXlsb2FkTWVzc2FnZShtZXNzYWdlKSkge1xuXHRcdFx0Y29uc29sZS5sb2coXCJBUklBIHN0b3AgcGF5bG9hZDpcIiwgbWVzc2FnZSk7XG5cdFx0fVxuXHR9KTtcbn0pO1xuIiwiLy8gc3JjL2luZGV4LnRzXG52YXIgX01hdGNoUGF0dGVybiA9IGNsYXNzIHtcbiAgY29uc3RydWN0b3IobWF0Y2hQYXR0ZXJuKSB7XG4gICAgaWYgKG1hdGNoUGF0dGVybiA9PT0gXCI8YWxsX3VybHM+XCIpIHtcbiAgICAgIHRoaXMuaXNBbGxVcmxzID0gdHJ1ZTtcbiAgICAgIHRoaXMucHJvdG9jb2xNYXRjaGVzID0gWy4uLl9NYXRjaFBhdHRlcm4uUFJPVE9DT0xTXTtcbiAgICAgIHRoaXMuaG9zdG5hbWVNYXRjaCA9IFwiKlwiO1xuICAgICAgdGhpcy5wYXRobmFtZU1hdGNoID0gXCIqXCI7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGdyb3VwcyA9IC8oLiopOlxcL1xcLyguKj8pKFxcLy4qKS8uZXhlYyhtYXRjaFBhdHRlcm4pO1xuICAgICAgaWYgKGdyb3VwcyA9PSBudWxsKVxuICAgICAgICB0aHJvdyBuZXcgSW52YWxpZE1hdGNoUGF0dGVybihtYXRjaFBhdHRlcm4sIFwiSW5jb3JyZWN0IGZvcm1hdFwiKTtcbiAgICAgIGNvbnN0IFtfLCBwcm90b2NvbCwgaG9zdG5hbWUsIHBhdGhuYW1lXSA9IGdyb3VwcztcbiAgICAgIHZhbGlkYXRlUHJvdG9jb2wobWF0Y2hQYXR0ZXJuLCBwcm90b2NvbCk7XG4gICAgICB2YWxpZGF0ZUhvc3RuYW1lKG1hdGNoUGF0dGVybiwgaG9zdG5hbWUpO1xuICAgICAgdmFsaWRhdGVQYXRobmFtZShtYXRjaFBhdHRlcm4sIHBhdGhuYW1lKTtcbiAgICAgIHRoaXMucHJvdG9jb2xNYXRjaGVzID0gcHJvdG9jb2wgPT09IFwiKlwiID8gW1wiaHR0cFwiLCBcImh0dHBzXCJdIDogW3Byb3RvY29sXTtcbiAgICAgIHRoaXMuaG9zdG5hbWVNYXRjaCA9IGhvc3RuYW1lO1xuICAgICAgdGhpcy5wYXRobmFtZU1hdGNoID0gcGF0aG5hbWU7XG4gICAgfVxuICB9XG4gIGluY2x1ZGVzKHVybCkge1xuICAgIGlmICh0aGlzLmlzQWxsVXJscylcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIGNvbnN0IHUgPSB0eXBlb2YgdXJsID09PSBcInN0cmluZ1wiID8gbmV3IFVSTCh1cmwpIDogdXJsIGluc3RhbmNlb2YgTG9jYXRpb24gPyBuZXcgVVJMKHVybC5ocmVmKSA6IHVybDtcbiAgICByZXR1cm4gISF0aGlzLnByb3RvY29sTWF0Y2hlcy5maW5kKChwcm90b2NvbCkgPT4ge1xuICAgICAgaWYgKHByb3RvY29sID09PSBcImh0dHBcIilcbiAgICAgICAgcmV0dXJuIHRoaXMuaXNIdHRwTWF0Y2godSk7XG4gICAgICBpZiAocHJvdG9jb2wgPT09IFwiaHR0cHNcIilcbiAgICAgICAgcmV0dXJuIHRoaXMuaXNIdHRwc01hdGNoKHUpO1xuICAgICAgaWYgKHByb3RvY29sID09PSBcImZpbGVcIilcbiAgICAgICAgcmV0dXJuIHRoaXMuaXNGaWxlTWF0Y2godSk7XG4gICAgICBpZiAocHJvdG9jb2wgPT09IFwiZnRwXCIpXG4gICAgICAgIHJldHVybiB0aGlzLmlzRnRwTWF0Y2godSk7XG4gICAgICBpZiAocHJvdG9jb2wgPT09IFwidXJuXCIpXG4gICAgICAgIHJldHVybiB0aGlzLmlzVXJuTWF0Y2godSk7XG4gICAgfSk7XG4gIH1cbiAgaXNIdHRwTWF0Y2godXJsKSB7XG4gICAgcmV0dXJuIHVybC5wcm90b2NvbCA9PT0gXCJodHRwOlwiICYmIHRoaXMuaXNIb3N0UGF0aE1hdGNoKHVybCk7XG4gIH1cbiAgaXNIdHRwc01hdGNoKHVybCkge1xuICAgIHJldHVybiB1cmwucHJvdG9jb2wgPT09IFwiaHR0cHM6XCIgJiYgdGhpcy5pc0hvc3RQYXRoTWF0Y2godXJsKTtcbiAgfVxuICBpc0hvc3RQYXRoTWF0Y2godXJsKSB7XG4gICAgaWYgKCF0aGlzLmhvc3RuYW1lTWF0Y2ggfHwgIXRoaXMucGF0aG5hbWVNYXRjaClcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBob3N0bmFtZU1hdGNoUmVnZXhzID0gW1xuICAgICAgdGhpcy5jb252ZXJ0UGF0dGVyblRvUmVnZXgodGhpcy5ob3N0bmFtZU1hdGNoKSxcbiAgICAgIHRoaXMuY29udmVydFBhdHRlcm5Ub1JlZ2V4KHRoaXMuaG9zdG5hbWVNYXRjaC5yZXBsYWNlKC9eXFwqXFwuLywgXCJcIikpXG4gICAgXTtcbiAgICBjb25zdCBwYXRobmFtZU1hdGNoUmVnZXggPSB0aGlzLmNvbnZlcnRQYXR0ZXJuVG9SZWdleCh0aGlzLnBhdGhuYW1lTWF0Y2gpO1xuICAgIHJldHVybiAhIWhvc3RuYW1lTWF0Y2hSZWdleHMuZmluZCgocmVnZXgpID0+IHJlZ2V4LnRlc3QodXJsLmhvc3RuYW1lKSkgJiYgcGF0aG5hbWVNYXRjaFJlZ2V4LnRlc3QodXJsLnBhdGhuYW1lKTtcbiAgfVxuICBpc0ZpbGVNYXRjaCh1cmwpIHtcbiAgICB0aHJvdyBFcnJvcihcIk5vdCBpbXBsZW1lbnRlZDogZmlsZTovLyBwYXR0ZXJuIG1hdGNoaW5nLiBPcGVuIGEgUFIgdG8gYWRkIHN1cHBvcnRcIik7XG4gIH1cbiAgaXNGdHBNYXRjaCh1cmwpIHtcbiAgICB0aHJvdyBFcnJvcihcIk5vdCBpbXBsZW1lbnRlZDogZnRwOi8vIHBhdHRlcm4gbWF0Y2hpbmcuIE9wZW4gYSBQUiB0byBhZGQgc3VwcG9ydFwiKTtcbiAgfVxuICBpc1Vybk1hdGNoKHVybCkge1xuICAgIHRocm93IEVycm9yKFwiTm90IGltcGxlbWVudGVkOiB1cm46Ly8gcGF0dGVybiBtYXRjaGluZy4gT3BlbiBhIFBSIHRvIGFkZCBzdXBwb3J0XCIpO1xuICB9XG4gIGNvbnZlcnRQYXR0ZXJuVG9SZWdleChwYXR0ZXJuKSB7XG4gICAgY29uc3QgZXNjYXBlZCA9IHRoaXMuZXNjYXBlRm9yUmVnZXgocGF0dGVybik7XG4gICAgY29uc3Qgc3RhcnNSZXBsYWNlZCA9IGVzY2FwZWQucmVwbGFjZSgvXFxcXFxcKi9nLCBcIi4qXCIpO1xuICAgIHJldHVybiBSZWdFeHAoYF4ke3N0YXJzUmVwbGFjZWR9JGApO1xuICB9XG4gIGVzY2FwZUZvclJlZ2V4KHN0cmluZykge1xuICAgIHJldHVybiBzdHJpbmcucmVwbGFjZSgvWy4qKz9eJHt9KCl8W1xcXVxcXFxdL2csIFwiXFxcXCQmXCIpO1xuICB9XG59O1xudmFyIE1hdGNoUGF0dGVybiA9IF9NYXRjaFBhdHRlcm47XG5NYXRjaFBhdHRlcm4uUFJPVE9DT0xTID0gW1wiaHR0cFwiLCBcImh0dHBzXCIsIFwiZmlsZVwiLCBcImZ0cFwiLCBcInVyblwiXTtcbnZhciBJbnZhbGlkTWF0Y2hQYXR0ZXJuID0gY2xhc3MgZXh0ZW5kcyBFcnJvciB7XG4gIGNvbnN0cnVjdG9yKG1hdGNoUGF0dGVybiwgcmVhc29uKSB7XG4gICAgc3VwZXIoYEludmFsaWQgbWF0Y2ggcGF0dGVybiBcIiR7bWF0Y2hQYXR0ZXJufVwiOiAke3JlYXNvbn1gKTtcbiAgfVxufTtcbmZ1bmN0aW9uIHZhbGlkYXRlUHJvdG9jb2wobWF0Y2hQYXR0ZXJuLCBwcm90b2NvbCkge1xuICBpZiAoIU1hdGNoUGF0dGVybi5QUk9UT0NPTFMuaW5jbHVkZXMocHJvdG9jb2wpICYmIHByb3RvY29sICE9PSBcIipcIilcbiAgICB0aHJvdyBuZXcgSW52YWxpZE1hdGNoUGF0dGVybihcbiAgICAgIG1hdGNoUGF0dGVybixcbiAgICAgIGAke3Byb3RvY29sfSBub3QgYSB2YWxpZCBwcm90b2NvbCAoJHtNYXRjaFBhdHRlcm4uUFJPVE9DT0xTLmpvaW4oXCIsIFwiKX0pYFxuICAgICk7XG59XG5mdW5jdGlvbiB2YWxpZGF0ZUhvc3RuYW1lKG1hdGNoUGF0dGVybiwgaG9zdG5hbWUpIHtcbiAgaWYgKGhvc3RuYW1lLmluY2x1ZGVzKFwiOlwiKSlcbiAgICB0aHJvdyBuZXcgSW52YWxpZE1hdGNoUGF0dGVybihtYXRjaFBhdHRlcm4sIGBIb3N0bmFtZSBjYW5ub3QgaW5jbHVkZSBhIHBvcnRgKTtcbiAgaWYgKGhvc3RuYW1lLmluY2x1ZGVzKFwiKlwiKSAmJiBob3N0bmFtZS5sZW5ndGggPiAxICYmICFob3N0bmFtZS5zdGFydHNXaXRoKFwiKi5cIikpXG4gICAgdGhyb3cgbmV3IEludmFsaWRNYXRjaFBhdHRlcm4oXG4gICAgICBtYXRjaFBhdHRlcm4sXG4gICAgICBgSWYgdXNpbmcgYSB3aWxkY2FyZCAoKiksIGl0IG11c3QgZ28gYXQgdGhlIHN0YXJ0IG9mIHRoZSBob3N0bmFtZWBcbiAgICApO1xufVxuZnVuY3Rpb24gdmFsaWRhdGVQYXRobmFtZShtYXRjaFBhdHRlcm4sIHBhdGhuYW1lKSB7XG4gIHJldHVybjtcbn1cbmV4cG9ydCB7XG4gIEludmFsaWRNYXRjaFBhdHRlcm4sXG4gIE1hdGNoUGF0dGVyblxufTtcbiJdLCJ4X2dvb2dsZV9pZ25vcmVMaXN0IjpbMCwxLDIsNCw3XSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7O0NDZ0JBLElBQU0sVURmaUIsV0FBVyxTQUFTLFNBQVMsS0FDaEQsV0FBVyxVQUNYLFdBQVc7OztDRUZmLFNBQVMsaUJBQWlCLEtBQUs7RUFDOUIsSUFBSSxPQUFPLFFBQVEsT0FBTyxRQUFRLFlBQVksT0FBTyxFQUFFLE1BQU0sS0FBSztFQUNsRSxPQUFPOzs7O0NDSFIsSUFBYSw0QkFBNEI7Q0FNekMsSUFBYSx5QkFBeUI7Q0FDdEMsSUFBYSx3QkFBd0I7Q0FPckMsSUFBYSxzQ0FBOEQsRUFDMUUsTUFBTSwyQkFDTjtDQXlCRCxJQUFhLDBCQUNaLFlBRUEsT0FBTyxZQUFZLFlBQ25CLFlBQVksUUFDWixVQUFVLFdBQ1YsU0FBUyxXQUNULGFBQWEsV0FDYixRQUFRLFNBQUEseUJBQ1IsT0FBTyxRQUFRLFFBQVEsWUFDdkIsTUFBTSxRQUFRLFFBQVEsUUFBUSxJQUM5QixRQUFRLFFBQVEsT0FBTyxTQUFTLE9BQU8sU0FBUyxTQUFTO0NBdUQxRCxJQUFhLHdCQUNaLFlBRUEsT0FBTyxZQUFZLFlBQ25CLFlBQVksUUFDWixVQUFVLFdBQ1YsUUFBUSxTQUFBLHVCQUNSLFNBQVMsV0FDVCxlQUFlLFdBQ2YsbUJBQW1CLFdBQ25CLGNBQWMsV0FDZCxjQUFjO0NBVWYsSUFBYSxvQ0FBMEQsRUFDdEUsTUFBTSx3QkFDTjtDQUVELElBQWEsbUNBQXdELEVBQ3BFLE1BQU0sdUJBQ047Q0FvQ0QsSUFBYSx1QkFDWixZQUVBLE9BQU8sWUFBWSxZQUNuQixZQUFZLFFBQ1osVUFBVSxXQUNWLFFBQVEsU0FBQSwyQkFDUixTQUFTLFdBQ1QsY0FBYyxXQUNkLGNBQWM7Q0FFZixJQUFhLHVDQUNaLFlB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