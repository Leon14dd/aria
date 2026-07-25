import { createToggleMainPanelMessage } from "../src/content/messages";

export default defineBackground(() => {
	browser.action.onClicked.addListener((tab) => {
		if (!tab.id) return;

		browser.tabs.sendMessage(tab.id, createToggleMainPanelMessage()).catch(() => {
			// Some pages do not allow content scripts, so there may be no listener.
		});
	});

	browser.runtime.onMessage.addListener( async (message, sender, sendResponse) => {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    
    browser.tabs.sendMessage(tab.id!, message);
  });

	browser.action.onClicked.addListener((tab) => {
		browser.tabs.sendMessage(tab.id!, { action: "toggle-ui" });
	});
});

/*
export default defineBackground(() => {
  browser.action.onClicked.addListener((tab) => {
	browser.tabs.sendMessage(tab.id!, { action: "toggle-ui" });
  });

  // background.js
  browser.runtime.onMessage.addListener( async (message, sender, sendResponse) => {
	const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    
	browser.tabs.sendMessage(tab.id!, message);
  });
});
*/