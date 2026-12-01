import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { IconButton } from "@mui/material";
import { useEffect, useState } from "react";
import {
	clearAuthSession,
	getAuthToken,
	getAuthUser,
	saveAuthSession,
	type AuthUser,
} from "../../content/AuthManager";
import {
	Box,
	Caption,
	FieldInput,
	FieldLabel,
	GroupCard,
	PrimaryButton,
	SecondaryButton,
	Stack,
	Typography,
	useTokens,
} from "./ui";

const API_AUTH = "https://aria-backend-obdm.onrender.com/api/auth";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SessionSettingsViewProps = {
	onStart: () => void;
};

const SessionSettingsView = ({ onStart }: SessionSettingsViewProps) => {
	const t = useTokens();
	const [showPassword, setShowPassword] = useState(false);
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
		<Stack spacing={1.75} sx={{ px: 2.25, pt: 2, pb: 2.5 }}>
			{user?.email ? (
				<>
					<GroupCard>
						<Stack spacing={0.5} sx={{ p: 2 }}>
							<Typography
								component="div"
								sx={{
									fontSize: 11,
									fontWeight: 700,
									letterSpacing: "0.14em",
									textTransform: "uppercase",
									color: t.success,
								}}
							>
								Conta conectada
							</Typography>
							<Typography
								component="div"
								sx={{ fontSize: 18, fontWeight: 800, color: t.text }}
							>
								{user.name || user.email}
							</Typography>
							<Typography
								component="div"
								sx={{ fontSize: 13.5, color: t.textMuted, pt: 0.5 }}
							>
								{user.email}
							</Typography>
						</Stack>
					</GroupCard>
					<SecondaryButton
						startIcon={<LogoutOutlinedIcon />}
						onClick={() => void handleLogout()}
					>
						Sair
					</SecondaryButton>
				</>
			) : (
				<>
					<Box>
						<FieldLabel>E-mail</FieldLabel>
						<FieldInput
							ariaLabel="E-mail"
							type="email"
							placeholder="seu@email.com"
							value={email}
							disabled={loading}
							onChange={setEmail}
						/>
					</Box>
					<Box>
						<FieldLabel>Senha</FieldLabel>
						<FieldInput
							ariaLabel="Senha"
							type={showPassword ? "text" : "password"}
							placeholder="Sua senha"
							value={password}
							disabled={loading}
							onChange={setPassword}
							endAdornment={
								<IconButton
									size="small"
									aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
									onClick={() => setShowPassword((current) => !current)}
									sx={{ color: t.textMuted, mr: -0.5 }}
								>
									{showPassword ? (
										<VisibilityOffOutlinedIcon fontSize="small" />
									) : (
										<VisibilityOutlinedIcon fontSize="small" />
									)}
								</IconButton>
							}
						/>
					</Box>
					<PrimaryButton
						loading={loading}
						disabled={loading || !email.trim() || !password}
						onClick={() => void handleLogin()}
					>
						Entrar
					</PrimaryButton>
				</>
			)}
			{error && <Caption color={t.danger} align="center">{error}</Caption>}
			{success && <Caption color={t.success} align="center">{success}</Caption>}
			{!user?.email && (
				<Caption align="center">Sua senha não fica salva na extensão.</Caption>
			)}
		</Stack>
	);
};

export default SessionSettingsView;
