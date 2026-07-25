import { mountContentApp } from "../src/content/mountContentApp";

export default defineContentScript({
	matches: ["<all_urls>"],
	main: mountContentApp,
});
