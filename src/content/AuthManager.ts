export const AUTH_TOKEN_KEY = "aria:auth-token";
export const AUTH_USER_KEY = "aria:auth-user";
export const LEGACY_EMAIL_KEY = "aria:session-email";

export const AUTH_STORAGE_KEYS = [
	AUTH_TOKEN_KEY,
	AUTH_USER_KEY,
	LEGACY_EMAIL_KEY,
];

export type AuthUser = {
	id?: string;
	name?: string;
	email?: string;
};

export async function saveAuthSession(
	token: string,
	user: AuthUser,
): Promise<void> {
	const email = (user.email ?? "").trim();
	await browser.storage.local.set({
		[AUTH_TOKEN_KEY]: token.trim(),
		[AUTH_USER_KEY]: {
			id: (user.id ?? "").trim(),
			name: (user.name ?? "").trim(),
			email,
		},
		// Compatibilidade com sessões antigas (só e-mail).
		[LEGACY_EMAIL_KEY]: email,
	});
}

export async function getAuthToken(): Promise<string | null> {
	const result = await browser.storage.local.get(AUTH_TOKEN_KEY);
	const token = result[AUTH_TOKEN_KEY];
	return typeof token === "string" && token.trim() ? token.trim() : null;
}

export async function getAuthUser(): Promise<AuthUser | null> {
	const result = await browser.storage.local.get(AUTH_USER_KEY);
	const user = result[AUTH_USER_KEY];
	return user && typeof user === "object" ? (user as AuthUser) : null;
}

export async function isAuthenticated(): Promise<boolean> {
	const [token, user] = await Promise.all([getAuthToken(), getAuthUser()]);
	return Boolean(token || user?.email?.trim());
}

export async function clearAuthSession(): Promise<void> {
	await browser.storage.local.remove(AUTH_STORAGE_KEYS);
}
