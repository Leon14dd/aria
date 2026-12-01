import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import BrightnessMediumOutlinedIcon from "@mui/icons-material/BrightnessMediumOutlined";
import HelpOutlinedIcon from "@mui/icons-material/HelpOutlined";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import VpnKeyOutlinedIcon from "@mui/icons-material/VpnKeyOutlined";
import { Switch, useTheme } from "@mui/material";
import { useEffect, useState } from "react";
import {
	AUTH_STORAGE_KEYS,
	getAuthUser,
	isAuthenticated,
} from "../../content/AuthManager";
import { createOpenTabMessage } from "../../content/messages";
import { ARIA_LOGIN_URL } from "../../content/urls";
import { GroupCard, MenuRow, SectionLabel, Stack, useTokens } from "./ui";
import type { SettingsView } from "./types";

type SettingsMenuProps = {
	navigate: (view: SettingsView) => void;
	onToggleTheme: () => void;
};

const SettingsMenu = ({ navigate, onToggleTheme }: SettingsMenuProps) => {
	const t = useTokens();
	const isDark = useTheme().palette.mode === "dark";
	const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
	const [userEmail, setUserEmail] = useState<string | null>(null);

	useEffect(() => {
		let isMounted = true;

		const checkAuth = async () => {
			const [authenticated, user] = await Promise.all([
				isAuthenticated(),
				getAuthUser(),
			]);
			if (!isMounted) return;
			setIsLoggedIn(authenticated);
			setUserEmail(user?.email?.trim() || null);
		};

		void checkAuth();

		const handleStorageChange = (
			changes: Record<string, unknown>,
			areaName: string,
		) => {
			if (areaName !== "local") return;
			if (AUTH_STORAGE_KEYS.some((key) => key in changes)) void checkAuth();
		};

		browser.storage.onChanged.addListener(handleStorageChange);
		return () => {
			isMounted = false;
			browser.storage.onChanged.removeListener(handleStorageChange);
		};
	}, []);

	const openRegisterPage = () => {
		void browser.runtime.sendMessage(createOpenTabMessage(ARIA_LOGIN_URL));
	};

	return (
		<Stack spacing={2.25} sx={{ px: 2.25, pt: 2, pb: 2.5 }}>
			<Stack>
				<SectionLabel>Geral</SectionLabel>
				<GroupCard>
					<MenuRow
						icon={<VpnKeyOutlinedIcon />}
						title="API Key"
						required
						subtitle="Chave de acesso da IA"
						onClick={() => navigate("apiKey")}
					/>
					<MenuRow
						icon={<AccountCircleOutlinedIcon />}
						title="Sessão"
						subtitle={isLoggedIn && userEmail ? userEmail : "Sua conta no ARIA"}
						onClick={() => navigate("session")}
					/>
					{isLoggedIn === false && (
						<MenuRow
							icon={<PersonAddOutlinedIcon />}
							title="Criar conta"
							subtitle="Cadastre-se no ARIA"
							onClick={openRegisterPage}
						/>
					)}
					<MenuRow
						icon={<PeopleOutlinedIcon />}
						title="Sobre nós"
						subtitle="O que é o ARIA"
						onClick={() => navigate("about")}
					/>
				</GroupCard>
			</Stack>

			<Stack>
				<SectionLabel>Ajuda e aparência</SectionLabel>
				<GroupCard>
					<MenuRow
						icon={<HelpOutlinedIcon />}
						title="Tutorial"
						subtitle="Como usar a extensão"
						onClick={() => navigate("tutorial")}
					/>
					<MenuRow
						icon={<BrightnessMediumOutlinedIcon />}
						title="Tema escuro"
						subtitle="Ativa o modo noturno"
						trailing={
							<Switch
								checked={isDark}
								onChange={onToggleTheme}
								slotProps={{ input: { "aria-label": "Alternar tema escuro" } }}
								sx={{
									width: 44,
									height: 26,
									p: 0,
									flexShrink: 0,
									"& .MuiSwitch-switchBase": {
										p: "3px",
										"&.Mui-checked": {
											transform: "translateX(18px)",
											color: "#fff",
											"& + .MuiSwitch-track": {
												bgcolor: t.primary,
												opacity: 1,
											},
										},
									},
									"& .MuiSwitch-thumb": {
										width: 20,
										height: 20,
										bgcolor: "#fff",
										boxShadow: "0 1px 3px rgba(0,0,0,.3)",
									},
									"& .MuiSwitch-track": {
										borderRadius: "13px",
										bgcolor: t.switchOff,
										opacity: 1,
									},
								}}
							/>
						}
					/>
				</GroupCard>
			</Stack>
		</Stack>
	);
};

export default SettingsMenu;
