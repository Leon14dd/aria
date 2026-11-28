export const API_KEY_STORAGE_KEY = "aria:api-key";

export async function saveApiKey(apiKey: string) {
  const value = apiKey.trim();

  if (!value) {
    throw new Error("A chave de API não pode estar vazia.");
  }

  await browser.storage.local.set({
    [API_KEY_STORAGE_KEY]: value,
  });
}

export async function getApiKey(): Promise<string | null> {
  const result = await browser.storage.local.get(API_KEY_STORAGE_KEY);
  return (result[API_KEY_STORAGE_KEY] as string) ?? null;
}

export async function removeApiKey() {
  await browser.storage.local.remove(API_KEY_STORAGE_KEY);
}
