import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import {
	Button,
	CircularProgress,
	Stack,
	TextField,
	Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import {
	clearAuthSession,
	getAuthToken,
	getAuthUser,
	saveAuthSession,
	type AuthUser,
} from "../../content/AuthManager";

const API_AUTH = "https://aria-backend-obdm.onrender.com/api/auth";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SessionSettingsViewProps = {
	onStart: () => void;
};

const SessionSettingsView = ({ onStart }: SessionSettingsViewProps) => {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [user, setUser] = useState<AuthUser | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	useEffect(() => {
		let isMounted = true;
		void Promise.all([getAuthUser(), getAuthToken()]).then(
			([storedUser, token]) => {
				if (!isMounted || !storedUser || !token) return;
				setUser(storedUser);
				setEmail(storedUser.email ?? "");
			},
		);
		return () => {
			isMounted = false;
		};
	}, []);

	const handleLogin = async () => {
		const trimmed = email.trim().toLowerCase();
		if (!EMAIL_REGEX.test(trimmed)) {
			setError("Informe um e-mail válido.");
			return;
		}
		if (password.length < 6) {
			setError("A senha deve ter pelo menos 6 caracteres.");
			return;
		}

		setLoading(true);
		setError("");
		setSuccess("");

		try {
			const response = await fetch(`${API_AUTH}/login`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email: trimmed, password }),
			});
			const data = (await response.json()) as {
				token?: string;
				nome?: string;
				erro?: string;
			};

			if (!response.ok || !data.token) {
				setError(data.erro ?? "E-mail ou senha inválidos.");
				return;
			}

			// Valida o JWT no backend antes de confiar nele.
			const meResponse = await fetch(`${API_AUTH}/me`, {
				headers: { Authorization: `Bearer ${data.token}` },
			});
			if (!meResponse.ok) {
				await clearAuthSession();
				setError("Sessão inválida. Faça login novamente.");
				return;
			}
			const me = (await meResponse.json()) as {
				user_id?: number;
				name?: string;
				email?: string;
			};

			await saveAuthSession(data.token, {
				id: String(me.user_id ?? ""),
				name: me.name ?? data.nome,
				email: me.email ?? trimmed,
			});

			setUser({
				id: String(me.user_id ?? ""),
				name: me.name ?? data.nome,
				email: me.email ?? trimmed,
			});
			setPassword("");
			setSuccess(`Bem-vindo, ${me.name ?? data.nome ?? "usuário"}!`);
			setTimeout(onStart, 900);
		} catch {
			setError("Erro de conexão com o servidor.");
		} finally {
			setLoading(false);
		}
	};

	const handleLogout = async () => {
		await clearAuthSession();
		setUser(null);
		setEmail("");
		setPassword("");
		setError("");
		setSuccess("Sessão encerrada.");
	};

	return (
		<Stack spacing={1.5} sx={{ p: 2, pt: 0 }}>
			{user?.email ? (
				<>
					<Typography variant="body2">
						Conectado como <strong>{user.name || user.email}</strong>
					</Typography>
					<Typography variant="caption" color="text.secondary">
						{user.email}
					</Typography>
					<Button
						fullWidth
						variant="outlined"
						color="inherit"
						startIcon={<LogoutOutlinedIcon />}
						onClick={() => void handleLogout()}
					>
						Logout
					</Button>
				</>
			) : (
				<>
					<TextField
						label="E-mail"
						variant="outlined"
						fullWidth
						size="small"
						type="email"
						value={email}
						disabled={loading}
						onChange={(e) => setEmail(e.target.value)}
					/>
					<TextField
						label="Senha"
						variant="outlined"
						fullWidth
						size="small"
						type="password"
						value={password}
						disabled={loading}
						onChange={(e) => setPassword(e.target.value)}
					/>
					<Button
						fullWidth
						variant="outlined"
						color="inherit"
						endIcon={
							loading ? (
								<CircularProgress size={16} />
							) : (
								<ArrowForwardOutlinedIcon />
							)
						}
						disabled={loading || !email.trim() || !password}
						onClick={() => void handleLogin()}
					>
						Entrar
					</Button>
				</>
			)}
			{error && (
				<Typography variant="caption" color="error">
					{error}
				</Typography>
			)}
			{success && (
				<Typography variant="caption" color="success.main">
					{success}
				</Typography>
			)}
		</Stack>
	);
};

export default SessionSettingsView;
