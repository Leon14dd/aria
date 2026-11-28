import { defineConfig } from "wxt";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    action: {},
    permissions: ["storage", "downloads"],
    host_permissions: [
      "https://generativelanguage.googleapis.com/*",
      "https://aria-backend-obdm.onrender.com/*",
    ],
  },
});
