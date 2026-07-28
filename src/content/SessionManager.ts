const SESSION_EMAIL_KEY = "aria:session-email";

export async function saveSessionEmail(email: string): Promise<void> {
  await browser.storage.local.set({ [SESSION_EMAIL_KEY]: email.trim() });
}

export async function getSessionEmail(): Promise<string | null> {
  const result = await browser.storage.local.get(SESSION_EMAIL_KEY);
  return (result[SESSION_EMAIL_KEY] as string) ?? null;
}

export async function removeSessionEmail(): Promise<void> {
  await browser.storage.local.remove(SESSION_EMAIL_KEY);
}
