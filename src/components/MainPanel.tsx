import CloseIcon from "@mui/icons-material/Close";
import SettingsIcon from "@mui/icons-material/Settings";
import {
	CircularProgress,
	Container,
	IconButton,
	Paper,
	Stack,
	Tooltip,
	Typography,
} from "@mui/material";

type MainPanelProps = {
	onClose: () => void;
	onOpenSettings: () => void;
};

const MainPanel = ({ onClose, onOpenSettings }: MainPanelProps) => (
	<Container fixed maxWidth="xs" disableGutters>
		<Paper elevation={1}>
			<Stack
				spacing={1}
				direction="row"
				sx={{
					p: 2,
					justifyContent: "space-between",
					alignItems: "center",
				}}
			>
				<Stack direction="row" sx={{ alignItems: "center" }} spacing={2}>
					<CircularProgress color="inherit" aria-label="Loading" size={20} />
					<Typography variant="h3" component="h2" color="textPrimary">
						Setting up
					</Typography>
				</Stack>
				<Stack direction="row" spacing={1}>
					<Tooltip title="Settings">
						<IconButton color="inherit" aria-label="Open settings" onClick={onOpenSettings}>
							<SettingsIcon />
						</IconButton>
					</Tooltip>
					<Tooltip title="Close">
						<IconButton color="inherit" aria-label="Close panel" onClick={onClose}>
							<CloseIcon />
						</IconButton>
					</Tooltip>
				</Stack>
			</Stack>
		</Paper>
	</Container>
);

export default MainPanel;
