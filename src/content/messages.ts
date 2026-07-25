export const TOGGLE_MAIN_PANEL_MESSAGE = "ARIA_TOGGLE_MAIN_PANEL";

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
