import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CloseIcon from "@mui/icons-material/Close";
import { IconButton, Stack, Tooltip, Typography } from "@mui/material";

type PanelHeaderProps = {
	title: string;
	canGoBack?: boolean;
	onBack: () => void;
	onClose: () => void;
};

const PanelHeader = ({ title, canGoBack, onBack, onClose }: PanelHeaderProps) => (
	<Stack
		direction="row"
		spacing={1}
		sx={{
			alignItems: "center",
			justifyContent: "space-between",
			px: 2,
			py: 1.5,
		}}
	>
		<Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
			{canGoBack && (
				<Tooltip title="Back">
					<IconButton color="inherit" aria-label="Back to settings" onClick={onBack}>
						<ArrowBackIcon />
					</IconButton>
				</Tooltip>
			)}
			<Typography variant="h2" component="h2" color="textPrimary">
				{title}
			</Typography>
		</Stack>
		<Tooltip title="Close">
			<IconButton color="inherit" aria-label="Close settings" onClick={onClose}>
				<CloseIcon />
			</IconButton>
		</Tooltip>
	</Stack>
);

export default PanelHeader;
