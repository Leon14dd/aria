import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import BrightnessMediumOutlinedIcon from "@mui/icons-material/BrightnessMediumOutlined";
import HelpOutlinedIcon from "@mui/icons-material/HelpOutlined";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import VpnKeyOutlinedIcon from "@mui/icons-material/VpnKeyOutlined";
import { Button, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import {
	AUTH_STORAGE_KEYS,
	isAuthenticated,
} from "../../content/AuthManager";
import { createOpenTabMessage } from "../../content/messages";
import { ARIA_LOGIN_URL } from "../../content/urls";
import type { SettingsView } from "./types";

type SettingsMenuProps = {
	navigate: (view: SettingsView) => void;
	onToggleTheme: () => void;
};

const SettingsMenu = ({ navigate, onToggleTheme }: SettingsMenuProps) => {
	const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

	useEffect(() => {
		let isMounted = true;

		const checkAuth = async () => {
			const authenticated = await isAuthenticated();
			if (isMounted) setIsLoggedIn(authenticated);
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
		<Stack spacing={1.25} sx={{ p: 2, pt: 0 }}>
			<Button
				fullWidth
				variant="outlined"
				startIcon={<VpnKeyOutlinedIcon />}
				color="inherit"
				sx={{ justifyContent: "start" }}
				onClick={() => navigate("apiKey")}
			>
				<Typography variant="caption">API Key</Typography>
				<Typography color="error">*</Typography>
			</Button>
			<Button
				fullWidth
				variant="outlined"
				startIcon={<AccountCircleOutlinedIcon />}
				color="inherit"
				sx={{ justifyContent: "start" }}
				onClick={() => navigate("session")}
			>
				<Typography variant="caption">account</Typography>
			</Button>
			{isLoggedIn === false && (
				<Button
					fullWidth
					variant="outlined"
					startIcon={<PersonAddOutlinedIcon />}
					color="inherit"
					sx={{ justifyContent: "start" }}
					onClick={openRegisterPage}
				>
					<Typography variant="caption">register</Typography>
				</Button>
			)}
			<Button
				fullWidth
				variant="outlined"
				startIcon={<PeopleOutlinedIcon />}
				color="inherit"
				sx={{ justifyContent: "start" }}
				onClick={() => navigate("about")}
			>
				<Typography variant="caption">About us</Typography>
			</Button>
			<Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
				<Button
					variant="outlined"
					startIcon={<HelpOutlinedIcon />}
					color="inherit"
					sx={{ justifyContent: "start" }}
					onClick={() => navigate("tutorial")}
				>
					<Typography variant="caption">Tutorial</Typography>
				</Button>
				<Tooltip title="Switch color theme">
					<IconButton color="inherit" aria-label="Switch color theme" onClick={onToggleTheme}>
						<BrightnessMediumOutlinedIcon />
					</IconButton>
				</Tooltip>
			</Stack>
		</Stack>
	);
};

export default SettingsMenu;
