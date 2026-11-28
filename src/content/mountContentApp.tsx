import createCache from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import ReactDOM from "react-dom/client";
import type { ContentScriptContext } from "wxt/utils/content-script-context";
import ContentApp from "./ContentApp";

export const mountContentApp = (ctx: ContentScriptContext) => {
	const host = document.createElement("div");
	host.id = "aria-extension-root";
	host.style.position = "fixed";
	host.style.top = "16px";
	host.style.right = "16px";
	host.style.zIndex = "2147483647";
	host.style.width = "264px";
	host.style.maxWidth = "calc(100vw - 32px)";
	host.style.boxSizing = "border-box";
	document.body.appendChild(host);

	const shadow = host.attachShadow({ mode: "open" });
	const container = document.createElement("div");
	container.style.width = "100%";
	container.style.boxSizing = "border-box";
	shadow.appendChild(container);

	const cache = createCache({
		key: "aria",
		container: shadow,
	});

	const root = ReactDOM.createRoot(container);
	root.render(
		<CacheProvider value={cache}>
			<ContentApp ctx={ctx} />
		</CacheProvider>,
	);

	ctx.onInvalidated(() => {
		root.unmount();
		host.remove();
	});
};
