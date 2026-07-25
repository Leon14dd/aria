import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import BrightnessMediumOutlinedIcon from "@mui/icons-material/BrightnessMediumOutlined";
import HelpOutlinedIcon from "@mui/icons-material/HelpOutlined";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import VpnKeyOutlinedIcon from "@mui/icons-material/VpnKeyOutlined";
import { Button, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import type { SettingsView } from "./types";

type SettingsMenuProps = {
	navigate: (view: SettingsView) => void;
	onToggleTheme: () => void;
};

const SettingsMenu = ({ navigate, onToggleTheme }: SettingsMenuProps) => (
	<Stack spacing={1.25} sx={{ p:2, pt: 0 }}>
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
			<Typography variant="caption">Session</Typography>
		</Button>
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

export default SettingsMenu;
