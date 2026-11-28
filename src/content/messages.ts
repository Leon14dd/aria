export const TOGGLE_MAIN_PANEL_MESSAGE = "ARIA_TOGGLE_MAIN_PANEL";
export const VIEWED_CONTENT_MESSAGE = "ARIA_VIEWED_CONTENT";
export const START_MONITORING_SESSION_MESSAGE = "ARIA_START_MONITORING_SESSION";
export const STOP_MONITORING_SESSION_MESSAGE = "ARIA_STOP_MONITORING_SESSION";
export const GET_MONITORING_SESSION_STATUS_MESSAGE = "ARIA_GET_MONITORING_SESSION_STATUS";
export const STOP_PAYLOAD_MESSAGE = "ARIA_STOP_PAYLOAD";
export const START_TRACKING_MESSAGE = "ARIA_START_TRACKING";
export const STOP_TRACKING_MESSAGE = "ARIA_STOP_TRACKING";
export const SEND_TAB_PAYLOAD_MESSAGE = "ARIA_SEND_TAB_PAYLOAD";
export const SUMMARY_STATUS_MESSAGE = "ARIA_SUMMARY_STATUS";
export const OPEN_TAB_MESSAGE = "ARIA_OPEN_TAB";

export type ToggleMainPanelMessage = {
	type: typeof TOGGLE_MAIN_PANEL_MESSAGE;
};

export const createToggleMainPanelMessage = (): ToggleMainPanelMessage => ({
	type: TOGGLE_MAIN_PANEL_MESSAGE,
});

export const isToggleMainPanelMessage = (
	message: unknown,
): message is ToggleMainPanelMessage =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	message.type === TOGGLE_MAIN_PANEL_MESSAGE;

export type ViewedContentMessage = {
	type: typeof VIEWED_CONTENT_MESSAGE;
	url: string;
	content: string[];
};

export const createViewedContentMessage = (
	url: string,
	content: string[],
): ViewedContentMessage => ({
	type: VIEWED_CONTENT_MESSAGE,
	url,
	content,
});

export const isViewedContentMessage = (
	message: unknown,
): message is ViewedContentMessage =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	"url" in message &&
	"content" in message &&
	message.type === VIEWED_CONTENT_MESSAGE &&
	typeof message.url === "string" &&
	Array.isArray(message.content) &&
	message.content.every((item) => typeof item === "string");

type MonitoringSessionMessage = {
	type:
		| typeof START_MONITORING_SESSION_MESSAGE
		| typeof STOP_MONITORING_SESSION_MESSAGE
		| typeof GET_MONITORING_SESSION_STATUS_MESSAGE;
};

export const createStartMonitoringSessionMessage = (): MonitoringSessionMessage => ({
	type: START_MONITORING_SESSION_MESSAGE,
});

export const createStopMonitoringSessionMessage = (): MonitoringSessionMessage => ({
	type: STOP_MONITORING_SESSION_MESSAGE,
});

export const createGetMonitoringSessionStatusMessage = (): MonitoringSessionMessage => ({
	type: GET_MONITORING_SESSION_STATUS_MESSAGE,
});

export const isMonitoringSessionMessage = (
	message: unknown,
): message is MonitoringSessionMessage =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	(message.type === START_MONITORING_SESSION_MESSAGE ||
		message.type === STOP_MONITORING_SESSION_MESSAGE ||
		message.type === GET_MONITORING_SESSION_STATUS_MESSAGE);

export type StopPayloadMessage = {
	type: typeof STOP_PAYLOAD_MESSAGE;
	url: string;
	stoppedAt: string;
	totalElements: number;
	sections: { heading: string; headingLevel: number; items: string[] }[];
	keywords: string[];
};

export const createStopPayloadMessage = (
	url: string,
	stoppedAt: string,
	totalElements: number,
	sections: { heading: string; headingLevel: number; items: string[] }[],
	keywords: string[],
): StopPayloadMessage => ({
	type: STOP_PAYLOAD_MESSAGE,
	url,
	stoppedAt,
	totalElements,
	sections,
	keywords,
});

export const isStopPayloadMessage = (
	message: unknown,
): message is StopPayloadMessage =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	message.type === STOP_PAYLOAD_MESSAGE &&
	"url" in message &&
	"stoppedAt" in message &&
	"totalElements" in message &&
	"sections" in message &&
	"keywords" in message;

export type StartTrackingMessage = {
	type: typeof START_TRACKING_MESSAGE;
};

export type StopTrackingMessage = {
	type: typeof STOP_TRACKING_MESSAGE;
};

export const createStartTrackingMessage = (): StartTrackingMessage => ({
	type: START_TRACKING_MESSAGE,
});

export const createStopTrackingMessage = (): StopTrackingMessage => ({
	type: STOP_TRACKING_MESSAGE,
});

export const isStartTrackingMessage = (
	message: unknown,
): message is StartTrackingMessage =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	message.type === START_TRACKING_MESSAGE;

export const isStopTrackingMessage = (
	message: unknown,
): message is StopTrackingMessage =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	message.type === STOP_TRACKING_MESSAGE;

export type TabPayloadMessage = {
	type: typeof SEND_TAB_PAYLOAD_MESSAGE;
	url: string;
	sections: { heading: string; headingLevel: number; items: string[] }[];
	keywords: string[];
};

export const createTabPayloadMessage = (
	url: string,
	sections: { heading: string; headingLevel: number; items: string[] }[],
	keywords: string[],
): TabPayloadMessage => ({
	type: SEND_TAB_PAYLOAD_MESSAGE,
	url,
	sections,
	keywords,
});

export const isTabPayloadMessage = (
	message: unknown,
): message is TabPayloadMessage =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	message.type === SEND_TAB_PAYLOAD_MESSAGE &&
	"url" in message &&
	"sections" in message &&
	"keywords" in message;

export type SummaryStatus = "generating" | "success" | "error";

export type SummaryStatusMessage = {
	type: typeof SUMMARY_STATUS_MESSAGE;
	status: SummaryStatus;
	message: string;
	resumoId?: string;
};

export const createSummaryStatusMessage = (
	status: SummaryStatus,
	message: string,
	resumoId?: string,
): SummaryStatusMessage => ({
	type: SUMMARY_STATUS_MESSAGE,
	status,
	message,
	...(resumoId ? { resumoId } : {}),
});

export const isSummaryStatusMessage = (
	message: unknown,
): message is SummaryStatusMessage =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	message.type === SUMMARY_STATUS_MESSAGE &&
	"status" in message &&
	(message.status === "generating" ||
		message.status === "success" ||
		message.status === "error") &&
	"message" in message &&
	typeof message.message === "string";

export const isGetMonitoringSessionStatusMessage = (
	message: unknown,
): boolean =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	message.type === GET_MONITORING_SESSION_STATUS_MESSAGE;

export const isStartMonitoringSessionMessage = (
	message: unknown,
): boolean =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	message.type === START_MONITORING_SESSION_MESSAGE;

export const isStopMonitoringSessionMessage = (
	message: unknown,
): boolean =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	message.type === STOP_MONITORING_SESSION_MESSAGE;

export type OpenTabMessage = {
	type: typeof OPEN_TAB_MESSAGE;
	url: string;
};

export const createOpenTabMessage = (url: string): OpenTabMessage => ({
	type: OPEN_TAB_MESSAGE,
	url,
});

export const isOpenTabMessage = (
	message: unknown,
): message is OpenTabMessage =>
	typeof message === "object" &&
	message !== null &&
	"type" in message &&
	"url" in message &&
	message.type === OPEN_TAB_MESSAGE &&
	typeof message.url === "string" &&
	message.url.trim().length > 0;
