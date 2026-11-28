const THEME_MODE_KEY = "aria:theme-mode";

export type ThemeMode = "light" | "dark";

const isThemeMode = (value: unknown): value is ThemeMode =>
  value === "light" || value === "dark";

export async function saveThemeMode(mode: ThemeMode): Promise<void> {
  await browser.storage.local.set({ [THEME_MODE_KEY]: mode });
}

export async function getThemeMode(): Promise<ThemeMode | null> {
  const result = await browser.storage.local.get(THEME_MODE_KEY);
  const value = result[THEME_MODE_KEY];
  return isThemeMode(value) ? value : null;
}